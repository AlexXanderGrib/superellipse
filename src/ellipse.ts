type Point = [number, number];
type Cubic = [Point, Point, Point, Point];
export const round = (value: number, precision: number) => Number(value.toFixed(precision));

// Fit one eighth of x^n + y^n = 1. Use the coordinate with the gentler
// slope as the independent variable, even for concave shapes.
function octant(n: number, tolerance: number) {
	const diagonal = 2 ** (-1 / n);
	const convex = n > 1;
	const start = convex ? 0 : 1;
	function sample(t: number): Point {
		if (t === start) return [t, convex ? 1 : 0];
		return [t, t === diagonal ? t : Math.max(0, 1 - t ** n) ** (1 / n)];
	}
	function slope([t, f]: Point) {
		return t === start ? 0 : -((t / f) ** (n - 1));
	}
	const result: Cubic[] = [];
	function fit(a: Point, b: Point, depth: number) {
		const dt = b[0] - a[0];
		// Keep the controls inside the interval to avoid overshoot near sharp tips.
		const limit = (1.5 * (b[1] - a[1])) / dt;
		const c: Point = [a[0] + dt / 3, a[1] + (Math.max(limit, slope(a)) * dt) / 3];
		const d: Point = [b[0] - dt / 3, b[1] - (Math.max(limit, slope(b)) * dt) / 3];
		const inaccurate = [0.125, 0.25, 0.5, 0.75, 0.875].some((t) => {
			const s = 1 - t;
			const estimate = s ** 3 * a[1] + 3 * s * s * t * c[1] + 3 * s * t * t * d[1] + t ** 3 * b[1];
			return Math.abs(estimate - sample(a[0] + dt * t)[1]) > tolerance;
		});
		if (inaccurate && depth < 20) {
			const mid = sample(a[0] + dt / 2);
			fit(a, mid, depth + 1);
			fit(mid, b, depth + 1);
		} else {
			const points: Cubic = [a, c, d, b];
			result.push(convex ? (points.map(([x, y]) => [y, x]) as Cubic) : points);
		}
	}
	fit(sample(start), sample(diagonal), 0);
	return result;
}

function segments(n: number, tolerance: number) {
	const eighth = octant(n, tolerance);
	return [
		...eighth,
		...eighth
			.slice()
			.reverse()
			.map(
				(curve) =>
					curve
						.slice()
						.reverse()
						.map(([x, y]) => [y, x]) as Cubic
			)
	];
}

export function pathData(
	width: number,
	height: number,
	n: number,
	precision = 3,
	inset = 0,
	normalized = false
) {
	const a = width / 2 - inset,
		b = height / 2 - inset;
	if (!(a > 0 && b > 0 && n > 0 && Number.isFinite(a + b + n)))
		throw new RangeError('Invalid shape');
	const digits = normalized ? precision + 4 : precision;
	const coord = ([x, y]: Point) =>
		round(normalized ? x / width : x, digits) + ' ' + round(normalized ? y / height : y, digits);
	const at = (x: number, y: number) => coord([width / 2 + x * a, height / 2 + y * b]);
	const right = at(1, 0),
		left = at(-1, 0);
	if (n === 1) return 'M' + right + 'L' + at(0, 1) + ' ' + left + ' ' + at(0, -1) + 'Z';
	if (n === 2) {
		const arc = 'A' + coord([a, b]) + ' 0 1 1 ';
		return 'M' + right + arc + left + arc + right + 'Z';
	}
	const quarter = segments(n, 0.04 / Math.max(a, b));
	let path = 'M' + right + 'C';
	for (let q = 0; q < 4; q++) {
		const transform = ([x, y]: Point) => {
			if (q % 2) [x, y] = [y, x];
			return at(q === 1 || q === 2 ? -x : x, q >= 2 ? -y : y);
		};
		for (const [, c, d, end] of quarter) path += [c, d, end].map(transform).join(' ') + ' ';
	}
	return path.trimEnd() + 'Z';
}

// CSS polygon fallback. Subdivide until the curve is close to the chord.
export function polygon(width: number, height: number, n: number, precision: number) {
	const points: string[] = [];
	function flatten(a: Point, b: Point, depth = 0) {
		const [x, y] = a,
			[u, v] = b;
		const t = (x + u) / 2,
			s = (y + v) / 2;
		const radius = (t ** n + s ** n) ** (1 / n);
		const mid: Point = [t / radius, s / radius];
		const error =
			Math.abs((mid[0] - x) * (v - y) - (mid[1] - y) * (u - x)) / Math.hypot(u - x, v - y);
		if (error * Math.max(width, height) > 0.4 && depth < 16) {
			flatten(a, mid, depth + 1);
			flatten(mid, b, depth + 1);
		} else quarter.push(a);
	}
	const quarter: Point[] = [];
	flatten([1, 0], [0, 1]);
	for (let q = 0; q < 4; q++)
		for (let [x, y] of quarter) {
			for (let i = 0; i < q; i++) [x, y] = [-y, x];
			points.push(
				round(50 + 50 * x, precision + 1) + '% ' + round(50 + 50 * y, precision + 1) + '%'
			);
		}
	return 'polygon(' + points.join(', ') + ')';
}
