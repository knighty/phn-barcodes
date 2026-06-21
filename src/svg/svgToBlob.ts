
export function svgToBlob(svg: Node) {
	const data = (new XMLSerializer()).serializeToString(svg);
	const svgBlob = new Blob([data], {
		type: 'image/svg+xml;charset=utf-8'
	});
	return svgBlob;
}
