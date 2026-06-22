import JsBarcode from "jsbarcode";
import { options } from "..";
import { save } from "../dom";
import { svgToBlob } from "../svg/svgToBlob";
import { createElementFromHTML } from "../dom";
import { html } from "../html";
import type { Handler } from "./handler";

export function initUPC(type: "big" | "small", name: string) {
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
					margin: 0,
					marginBottom: 5,
				});
				e.setAttribute("x", `${innerMargin + borderWidth}`);
				e.setAttribute("y", `${topHeight + innerMargin}`);
				e.querySelector<SVGTextElement>("text")!.style.letterSpacing = "6px";
				e.querySelector<SVGTextElement>("text")!.style.fontFamily = `"${options.fontFamilyBarcode}"`;
			} catch (e) {
			}
		},
		download(filenameHandler: (name:string) => string) {
			save(svgToBlob(element), filenameHandler(name));
		},
	} satisfies Handler;
}
