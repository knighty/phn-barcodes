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