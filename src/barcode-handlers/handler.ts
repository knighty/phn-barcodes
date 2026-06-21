import type { Observable } from "rxjs";

export type Handler = {
	name: string;
	connect: (options: {
		itemName: Observable<string>;
		poNumber: Observable<string>;
		scale: Observable<number>;
	}) => void | Observable<any>;
	init: () => HTMLElement;
	update: (code: string) => void;
	download: (parameters: {
		code: string;
		itemName: string;
	}) => void;
};
