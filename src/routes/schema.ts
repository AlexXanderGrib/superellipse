import { maxValue, minValue, number, object, pipe, safeInteger } from 'valibot';

export const SIZE_MIN = 16;
export const SIZE_MAX = 2048;
export const N_MIN = 0.01;
export const N_MAX = 10;

export const schema = object({
	width: pipe(number(), safeInteger(), minValue(SIZE_MIN), maxValue(SIZE_MAX)),
	height: pipe(number(), safeInteger(), minValue(SIZE_MIN), maxValue(SIZE_MAX)),
	power: pipe(number(), minValue(N_MIN), maxValue(N_MAX))
});
