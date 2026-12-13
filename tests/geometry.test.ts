import { describe, expect, it } from 'vitest';
import { pathData, polygon } from '../src/ellipse';
import { draw, snippet, clipExample, svgSize, pathFor } from '../src/svg';
import { defaults, settings, readURL, shareURL } from '../src/routes/schema';

describe('path geometry', () => {
	it('uses exact paths for ellipses and diamonds', () => {
		expect(pathData(64, 32, 1)).toBe('M64 16L32 32 0 16 32 0Z');
		expect(pathData(64, 32, 2)).toBe('M64 16A32 16 0 1 1 0 16A32 16 0 1 1 64 16Z');
	});
	it.each([0.01, 0.1, 0.5, 0.99, 1.01, 3, 5, 10])(
		'closes all four quadrants at N = %f',
		(power) => {
			const path = pathData(16, 17, power);
			expect(path).toMatch(/^M16 8.5C.* 16 8.5Z$/);
			expect(path).not.toMatch(/NaN|Infinity/);
			const coords = path.slice(1, -1).split(/[C ]/).map(Number);
			const points = Array.from({ length: coords.length / 2 }, (_, i) =>
				coords.slice(i * 2, i * 2 + 2)
			);
			expect(points).toContainEqual([8, 17]);
			expect(points).toContainEqual([0, 8.5]);
			expect(points).toContainEqual([8, 0]);
			for (const [x, y] of points) expect(x >= 0 && x <= 16 && y >= 0 && y <= 17).toBe(true);
			expect(polygon(16, 17, power, 3)).not.toMatch(/NaN|Infinity/);
		}
	);
	it.each([0.25, 0.5, 0.9, 1.05, 1.5, 3, 5, 10])(
		'tracks the analytic curve to subpixel accuracy for N = %f',
		(n) => {
			const radius = 1024;
			const coords = pathData(radius * 2, radius * 2, n, 5)
				.slice(1, -1)
				.split(/[C ]/)
				.map(Number);
			let worst = 0;
			// Check the fitted first octant. Other octants are mirrored copies.
			for (let i = 0; i < (coords.length - 2) / 8; i += 6)
				for (let step = 0; step <= 20; step++) {
					const t = step / 20,
						s = 1 - t;
					const at = (k: number) =>
						Math.abs(
							(coords[k] * s ** 3 +
								3 * coords[k + 2] * s * s * t +
								3 * coords[k + 4] * s * t * t +
								coords[k + 6] * t ** 3) /
								radius -
								1
						);
					const x = at(i),
						y = at(i + 1);
					const [u, v] = n > 1 ? [y, x] : [x, y];
					worst = Math.max(worst, Math.abs((1 - u ** n) ** (1 / n) - v) * radius);
				}
			expect(worst).toBeLessThan(0.06);
		}
	);
	it('rejects invalid dimensions and powers', () => {
		for (const x of [NaN, 0, -1, Infinity]) {
			expect(() => pathData(x, 512, 5)).toThrow();
			expect(() => pathData(512, 512, x)).toThrow();
		}
	});
});

describe('exports', () => {
	it('keeps the default SVG compact', () => {
		expect(draw(defaults).length).toBeLessThan(3500);
		expect(draw({ ...defaults, width: 2048, height: 2048 }).length).toBeLessThan(6000);
	});
	it('insets strokes and omits the fill when transparent', () => {
		const svg = draw({ ...defaults, weight: 4, transparent: true });
		expect(svg).toContain('M510 256');
		expect(svg).toContain('fill="none" stroke="#152443" stroke-width="4"');
	});
	it('includes the power in the reusable clip ID', () => {
		const shape = { ...defaults, power: 4.25 };
		expect(snippet(shape, 'Clip path')).toContain('id="superellipse-512x512-4-25-clip"');
		expect(clipExample(shape)).toContain('#superellipse-512x512-4-25-clip');
		expect(snippet(shape, 'Clip path')).toContain('M1 0.5C');
	});
	it('uses the logarithmic CSS exponent with a fallback', () => {
		const css = snippet({ ...defaults, power: 4 }, 'CSS');
		expect(css).toContain('clip-path: polygon(');
		expect(css).toContain('corner-shape: superellipse(2)');
	});
	it('uses instance-specific IDs for masked components', () => {
		const shape = { ...defaults, image: 'data:image/png;base64,abc' };
		expect(snippet(shape, 'React')).toContain('useId()');
		expect(snippet(shape, 'Svelte')).toContain('$props.id()');
	});
});

describe('settings', () => {
	it('shares all settings except the local image', () => {
		const shape = { ...defaults, power: 2.5, fill: '#434566', transparent: true };
		const link = shareURL(new URL('https://example.org/'), { ...shape, image: 'private' });
		expect(link).not.toContain('private');
		expect(readURL(new URL(link))).toEqual(shape);
	});
	it('refuses invalid input', () => {
		expect(settings({ ...defaults, width: 15.5 })).toBeNull();
		expect(settings({ ...defaults, power: NaN })).toBeNull();
		expect(readURL(new URL('https://example.org/?width=99999&fill=bad'))).toEqual(defaults);
	});
});

it('keeps valid shared colors when another parameter is invalid', () => {
	const shape = readURL(new URL('https://example.org/?fill=%23CC3355&power=0&width=640'));
	expect(shape).toEqual({ ...defaults, fill: '#CC3355', width: 640 });
});

it('counts embedded images and repeated stroke paths without serializing the image', () => {
	for (const image of [undefined, 'data:image/png;base64,abc']) {
		for (const weight of [0, 5]) {
			const shape = { ...defaults, image, weight };
			expect(svgSize(shape, pathFor(shape))).toBe(draw(shape).length);
		}
	}
});
