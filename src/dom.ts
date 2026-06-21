import { fromEvent, map, startWith } from "rxjs";

export function createElementFromHTML(htmlString: String): HTMLElement {
	var div = document.createElement('div');
	div.innerHTML = htmlString.trim();

	// Change this to div.childNodes to support multiple top-level nodes.
	return div.firstChild as HTMLElement;
}

export function observeInputValue(element: HTMLInputElement) {
	return fromEvent(element, "input").pipe(
		map(() => element.value),
		startWith(element.value)
	);
}
export function save(data: Blob, filename: string) {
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
const ESC_MAP = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
} as Record<string, string>;

export function escapeHTML(s: string) {
	return s.replace(/[&<>'"]/g, function (c) {
		return ESC_MAP[c] ?? "";
	});
}

