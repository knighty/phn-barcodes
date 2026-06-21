import { html } from "./html";
import { combineLatest, concatMap, delay, distinctUntilChanged, filter, from, fromEvent, map, of, switchMap, tap, withLatestFrom } from "rxjs";
import styles from './style.css';
import { initUPC } from "./barcode-handlers/initUPC";
import { initITF } from "./barcode-handlers/initITF";
import { createElementFromHTML, observeInputValue } from "./dom";

export const options = {
	fontFamilyBarcode: "DIN 2014",
	fontFamilyLabel: "DIN 2014",
	fontFamilyLabelDesigned: "DIN 2014 Narrow",
	fontFamilyLabelMadeIn: "DIN 2014 Narrow",
	fontFamilyLabelItemNumber: "DIN 2014 Narrow",
}

const sampleData = {
	barcode: "81000771677",
	itemNumber: "M09999-A0T",
	poNumber: "XXXX"
}

window.customElements.define("x-app", class App extends HTMLElement {
	connectedCallback() {
		this.innerHTML = html`<form class="settings-form">
			<label>Barcode <input name="barcode" pattern="\d{11}" value="${sampleData.barcode}" /></label>
			<label>Item Name <input name="item" value="${sampleData.itemNumber}" /></label>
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
			fromEvent(handlerElement.querySelector("button")!, "click").pipe(
				withLatestFrom(observeInputValue(barcodeElement))
			).subscribe(([e, code]) => {
				e.preventDefault();
				handler.download({
					code,
					itemName: ""
				});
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
			withLatestFrom(observeInputValue(barcodeElement)),
			switchMap(([e, code]) => {
				return from(handlers).pipe(
					concatMap(handler => of(handler).pipe(
						delay(1000),
						tap(handler => handler.download({
							code,
							itemName: ""
						}))
					))
				)
			})
		).subscribe();
	}
});