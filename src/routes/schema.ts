import * as v from 'valibot';

export const SIZE_MIN = 16;
export const SIZE_MAX = 2048;
export const N_MIN = 0.01;
export const N_MAX = 10;
const dimension = v.pipe(v.number(), v.safeInteger(), v.minValue(SIZE_MIN), v.maxValue(SIZE_MAX));
const color = v.pipe(v.string(), v.regex(/^#[0-9a-f]{6}$/i));
export const schema = v.object({
	width: dimension,
	height: dimension,
	power: v.pipe(v.number(), v.minValue(N_MIN), v.maxValue(N_MAX)),
	fill: color,
	transparent: v.boolean(),
	stroke: color,
	weight: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(12)),
	precision: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(5))
});
export type Settings = v.InferOutput<typeof schema>;
export type Shape = Settings & { image?: string };
export const defaults: Settings = {
	width: 512,
	height: 512,
	power: 5,
	fill: '#006EFF',
	transparent: false,
	stroke: '#152443',
	weight: 0,
	precision: 3
};

export function settings(input: unknown) {
	const result = v.safeParse(schema, input);
	return result.success ? result.output : null;
}

export function readURL(url: URL) {
	const values = Object.entries(defaults).map(([key, fallback]) => {
		const raw = url.searchParams.get(key);
		if (!raw) return [key, fallback];
		const value =
			typeof fallback === 'number'
				? Number(raw)
				: typeof fallback === 'boolean'
					? raw === 'true'
					: raw;
		const parsed = v.safeParse(schema.entries[key as keyof Settings], value);
		return [key, parsed.success ? parsed.output : fallback];
	});
	return v.parse(schema, Object.fromEntries(values));
}

export function sharePath(pathname: string, shape: Shape) {
	const query = new URLSearchParams();
	for (const [key, value] of Object.entries(v.parse(schema, shape))) query.set(key, String(value));
	return pathname + '?' + query;
}

export function shareURL(url: URL, shape: Shape) {
	return url.origin + sharePath(url.pathname, shape);
}
