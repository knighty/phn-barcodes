import { html } from "./html";
import { combineLatest, concatMap, delay, distinctUntilChanged, filter, from, fromEvent, map, of, Subject, switchMap, tap, withLatestFrom } from "rxjs";
import styles from './style.css';
import { initUPC } from "./barcode-handlers/initUPC";
import { initITF } from "./barcode-handlers/initITF";
import { createElementFromHTML, observeInputValue } from "./dom";
import type { Handler } from "./barcode-handlers/handler";

export const options = {
	fontFamilyBarcode: "DIN 2014",
	fontFamilyLabel: "DIN 2014",
	fontFamilyLabelDesigned: "DIN 2014 Narrow",
	fontFamilyLabelMadeIn: "DIN 2014 Narrow",
	fontFamilyLabelItemNumber: "DIN 2014 Narrow",
}

// const sampleData = {
// 	barcode: "81000771677",
// 	itemNumber: "M09999-A0T",
// 	poNumber: "XXXX"
//}

const sampleData = {
	barcode: "",
	itemNumber: "",
	poNumber: ""
}

window.customElements.define("x-app", class App extends HTMLElement {
	connectedCallback() {
		this.innerHTML = html`<form class="settings-form">
			<label>Filename <input name="filename" value="${localStorage.getItem("filename") ?? "$name-$barcode.svg"}" /></label>
			<label>Barcode <input name="barcode" pattern="\d{11}" value="${sampleData.barcode}" /></label>
			<label>Item Number <input name="item" value="${sampleData.itemNumber}" /></label>
			<label>PO number <input name="po" value="${sampleData.poNumber}" placeholder="XXXX" /></label>
			<label>Scale <input name="scale" type="range" min="0.5" step="0.1" max="5" value="1" /></label>
			<button data-download-all>Download All</button>
		</form>
		<div class="barcodes"></div>`;

		const options = {
			itemName: observeInputValue(this.querySelector<HTMLInputElement>("[name=item]")!),
			poNumber: observeInputValue(this.querySelector<HTMLInputElement>("[name=po]")!),
			scale: observeInputValue(this.querySelector<HTMLInputElement>("[name=scale]")!).pipe(map(v => Number(v))),
		}
		const barcodeElement = this.querySelector<HTMLInputElement>("[name=barcode]")!;
		const barcodesElement = this.querySelector<HTMLElement>(".barcodes")!;

		const handlers = [
			initUPC("big", "Regular"),
			initUPC("small", "Small"),
			initITF(20, "Master Case"),
			initITF(10, "Inner Case"),
		];

		const barcode$ = observeInputValue(barcodeElement);
		const filenameTemplate$ = observeInputValue(this.querySelector<HTMLInputElement>("[name=filename]")!);

		const downloadRequest$ = new Subject<Handler>();

		for (let handler of handlers) {
			const handlerElement = createElementFromHTML(html`
				<div class="barcode-type">
					<div class="name">${handler.name}</div>
					<div class="image"></div>
					<div class="action">
						<input name="code" pattern="\d{11}" placeholder="Barcode Override" />
						<button>Download</button>
					</div>
				</div>`);
			barcodesElement.appendChild(handlerElement);
			handlerElement.querySelector(".image")!.appendChild(handler.init());
			fromEvent(handlerElement.querySelector("button")!, "click").pipe().subscribe(e => {
				e.preventDefault();
				downloadRequest$.next(handler);
			});

			handler.connect(options);

			const manualBarcode$ = observeInputValue(handlerElement.querySelector("[name=code]")!);
			manualBarcode$.pipe(
				map(v => v != ""),
				distinctUntilChanged(),
				switchMap(v => v ? manualBarcode$ : barcode$),
				filter(value => value.length == 11),
				tap(code => handler.update(code))
			).subscribe()
		}

		fromEvent(document.querySelector("[data-download-all]")!, "click").pipe(
			tap(e => e.preventDefault()),
			switchMap(e => {
				return from(handlers).pipe(
					concatMap(handler => of(handler).pipe(
						delay(1000),
						tap(handler => downloadRequest$.next(handler))
					))
				)
			})
		).subscribe();

		downloadRequest$.pipe(
			withLatestFrom(filenameTemplate$, barcode$, options.itemName, options.poNumber)
		).subscribe(([handler, template, code, itemNumber, poNumber]) => {
			handler.download(name => template
				.replace("$name", name.replaceAll(" ", "-").toLowerCase())
				.replace("$NAME", name.replaceAll(" ", ""))
				.replace("$barcode", code)
				.replace("$item", itemNumber.toLowerCase())
				.replace("$ITEM", itemNumber)
				.replace("$po", poNumber.toLowerCase())
				.replace("$PO", poNumber))
		})

		filenameTemplate$.subscribe(v => {
			localStorage.setItem("filename", v);
		})
	}
});