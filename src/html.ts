import { escapeHTML } from "./escape";

export function html(literalSections: { raw: any; }, ...substs: any[]) {
	// Use raw literal sections: we don’t want
	// backslashes (\n etc.) to be interpreted
	let raw = literalSections.raw;

	let result = '';

	substs.forEach((subst, i) => {
		let lit = raw[i];

		if (Array.isArray(subst)) {
			subst = subst.join('');
		}

		if (lit.endsWith('$')) {
			lit = lit.slice(0, -1);
		} else {
			if (typeof subst == "string") {
				subst = escapeHTML(subst);
			}
		}
		if (subst === false) {
			subst = "";
		}
		result += lit;
		result += subst;
	});
	result += raw[raw.length - 1];

	return result;
}