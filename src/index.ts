import JsBarcode from "jsbarcode";
import { html } from "./html";
import { combineLatest, concatMap, delay, distinctUntilChanged, filter, from, fromEvent, map, Observable, of, startWith, switchMap, tap, withLatestFrom } from "rxjs";
import styles from './style.css';

const options = {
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

function save(data: Blob, filename: string) {
	var a = document.createElement("a");
	document.body.appendChild(a);
	a.style = "display: none";
	const url = window.URL.createObjectURL(data);
	a.href = url;
	a.download = filename;
	a.click();
	window.URL.revokeObjectURL(url);
	a.remove();
}

function svgToBlob(svg: Node) {
	const data = (new XMLSerializer()).serializeToString(svg);
	const svgBlob = new Blob([data], {
		type: 'image/svg+xml;charset=utf-8'
	});
	return svgBlob;
}

type Handler = {
	name: string,
	connect: (options: {
		itemName: Observable<string>,
		poNumber: Observable<string>,
		scale: Observable<number>
	}) => void | Observable<any>;
	init: () => HTMLElement;
	update: (code: string) => void;
	download: (parameters: {
		code: string,
		itemName: string
	}) => void
}

function createElementFromHTML(htmlString: String): HTMLElement {
	var div = document.createElement('div');
	div.innerHTML = htmlString.trim();

	// Change this to div.childNodes to support multiple top-level nodes.
	return div.firstChild as HTMLElement;
}

function initUPC(type: "big" | "small", name: string) {
	const barWidth = 3;
	const barcodeWidth = 95 * barWidth;
	const innerMargin = 10;
	const width = barcodeWidth + 40 + innerMargin * 2;
	const borderWidth = 5;
	const height = type == "big" ? 280 : 230;
	const labelWidth = width;
	const labelHeight = height - 28;
	const topHeight = 45;
	const labelFontSize = 26;
	const innerHeight = labelHeight - topHeight - borderWidth - innerMargin * 2;
	const element = createElementFromHTML(html`<svg data-downloadable width="${width}px" height="${height}px" x="0px" y="0px" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" version="1.1">
  <rect x="0" y="0" width="${labelWidth}" height="${labelHeight}" fill="#333"></rect>
  <rect x="${borderWidth}" y="${topHeight}" width="${labelWidth - borderWidth * 2}" height="${labelHeight - topHeight - borderWidth}" fill="white"></rect>
  <text style="font-family:'${options.fontFamilyLabelItemNumber}';" font-family="${options.fontFamilyLabelItemNumber}" font-size="${labelFontSize}" text-anchor="left" x="10" y="${topHeight / 2 + labelFontSize / 2.5}" fill="#fff" data-item-name>Item: M09999-A0T</text>
  <text style="font-family:'${options.fontFamilyLabelItemNumber}';" font-family="${options.fontFamilyLabelItemNumber}" font-size="${labelFontSize}" text-anchor="end" x="${width - 10}" y="${topHeight / 2 + labelFontSize / 2.5}" fill="#fff" data-po-number>POXXXX</text>
  <text style="font-family:'${options.fontFamilyLabelDesigned}'; font-weight: bold;" font-family="${options.fontFamilyLabelDesigned}" font-weight="bold" font-size="${labelFontSize}" text-anchor="left" x="0" y="${height - 2}">DESIGNED IN THE USA</text>
  <g transform="translate(${width - innerMargin - borderWidth},${topHeight + innerMargin})">
  <text style="font-family:'${options.fontFamilyLabelMadeIn}'" font-family="${options.fontFamilyLabelMadeIn}" transform="rotate(-90)" font-size="${labelFontSize}" text-anchor="end">Made In China</text>
  </g>
  <svg id="barcode-individual"></svg>
</svg>`);

	const e = element.querySelector<SVGElement>("svg")!;
	const itemNameElement = element.querySelector<SVGTextElement>("[data-item-name]")!;
	const poNumberElement = element.querySelector<SVGTextElement>("[data-po-number]")!;

	return {
		name: `${name} Barcode`,
		init() {
			return element;
		},
		connect(options) {
			options.itemName.subscribe(name => itemNameElement.textContent = `Item: ${name}`);
			options.poNumber.subscribe(name => poNumberElement.textContent = `PO${name}`);
			options.scale.subscribe(scale => {
				element.setAttribute("width", (width * scale).toFixed());
				element.setAttribute("height", (height * scale).toFixed());
			});
		},
		update(code) {
			try {
				JsBarcode(e, code, {
					format: "UPC",
					textMargin: 0,
					height: innerHeight - 35,
					width: barWidth,
					fontSize: 32,
					background: "#fff",
					fontOptions: "bold",
					font: options.fontFamilyBarcode,
					flat: true,
					margin: 0
				});
				e.setAttribute("x", `${innerMargin + borderWidth}`);
				e.setAttribute("y", `${topHeight + innerMargin}`);
				e.querySelector<SVGTextElement>("text")!.style.letterSpacing = "6px";
				e.querySelector<SVGTextElement>("text")!.style.fontFamily = `"${options.fontFamilyBarcode}"`;
			} catch (e) {

			}
		},
		download(params) {
			save(svgToBlob(element), `${name}-${params.code}.svg`);
		},
	} satisfies Handler
}

function initITF(prefix: number, name: string) {
	const barcodeHeight = 120;
	const width = 330;
	const height = barcodeHeight + 85;
	const topBorderWidth = 10;
	const topBorderHeight = barcodeHeight + topBorderWidth;
	const bottomBorderWidth = 5;
	const bottomBorderHeight = 30;
	const bottomBorderY = height - bottomBorderHeight - bottomBorderWidth / 2;
	const element = createElementFromHTML(html`<svg data-downloadable xmlns="http://www.w3.org/2000/svg" version="1.1" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
		<rect x="0" width="100%" height="100%" fill="white"/>
		<svg></svg>
		<rect x="${topBorderWidth / 2}" y="${topBorderWidth / 2}" width="${width - topBorderWidth}" height="${topBorderHeight}" style="fill:transparent;stroke-width:${topBorderWidth};stroke:rgb(0,0,0)" />
		<rect x="${bottomBorderWidth / 2}" y="${bottomBorderY}" width="${width - bottomBorderWidth}" height="${bottomBorderHeight}" style="fill:transparent;stroke-width:${bottomBorderWidth};stroke:rgb(0,0,0)" />
		<text style="font-family:'${options.fontFamilyLabel}'; font-weight: bold;" font-size="22" text-anchor="middle" x="${width / 2}" y="${bottomBorderY + bottomBorderHeight / 2 + 7}">SCC - 14</text>
	</svg>`);
	const e = element.querySelector<SVGElement>("svg")!;

	return {
		name: name,
		init() {
			return element;
		},
		connect(options) {
			options.scale.subscribe(scale => {
				element.setAttribute("width", (width * scale).toFixed());
				element.setAttribute("height", (height * scale).toFixed());
			});
		},
		update(code) {
			try {
				JsBarcode(e, `${prefix}${code}`, {
					format: "ITF14",
					textMargin: 7,
					background: "#fff",
					fontOptions: "bold",
					font: options.fontFamilyBarcode,
					fontSize: 25,
					margin: 0,
					height: barcodeHeight,
				});
				e.setAttribute("width", `${width}`);
				e.setAttribute("y", `${topBorderWidth}`);
				e.querySelector<SVGTextElement>("text")!.style.letterSpacing = "9px";
				e.querySelector<SVGTextElement>("text")!.style.fontFamily = `"${options.fontFamilyBarcode}"`;
			} catch (e) {

			}
		},
		download(params) {
			save(svgToBlob(element), `${name.replace(" ", "")}-${params.code}.svg`);
		},
	} satisfies Handler
}

function observeInputValue(element: HTMLInputElement) {
	return fromEvent(element, "input").pipe(
		map(() => element.value),
		startWith(element.value)
	);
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