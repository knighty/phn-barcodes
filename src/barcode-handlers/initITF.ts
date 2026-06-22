import JsBarcode from "jsbarcode";
import { options } from "..";
import { save } from "../dom";
import { svgToBlob } from "../svg/svgToBlob";
import { createElementFromHTML } from "../dom";
import type { Handler } from "./handler";
import { html } from "../html";

export function initITF(prefix: number, name: string) {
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
					marginBottom: 5,
					height: barcodeHeight,
				});
				e.setAttribute("width", `${width}`);
				e.setAttribute("y", `${topBorderWidth}`);
				e.querySelector<SVGTextElement>("text")!.style.letterSpacing = "9px";
				e.querySelector<SVGTextElement>("text")!.style.fontFamily = `"${options.fontFamilyBarcode}"`;
			} catch (e) {
			}
		},
		download(filenameHandler: (name:string) => string) {
			save(svgToBlob(element), filenameHandler(name));
		},
	} satisfies Handler;
}
