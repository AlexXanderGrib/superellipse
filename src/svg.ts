import type { Shape } from './routes/schema';
import { pathData, polygon, round } from './ellipse';

export const formats = ['SVG', 'PNG', 'SVG path', 'Clip path', 'CSS', 'React', 'Svelte'] as const;
export type Format = (typeof formats)[number];
export const nameOf = (s: Shape) => `superellipse-${s.width}x${s.height}-${s.power}`;
export const pathFor = (s: Shape) =>
	pathData(s.width, s.height, s.power, s.precision, s.weight / 2);
const idFor = (s: Shape) => nameOf(s).replace('.', '-') + '-clip';
export const fillFor = (s: Shape) => (s.image || s.transparent ? 'none' : s.fill);

type VectorFormat = 'SVG' | 'React' | 'Svelte';

export function draw(s: Shape, mode: VectorFormat = 'SVG') {
	return render(s, mode, pathFor(s), s.image);
}

// All serialized values are ASCII. Count the image URL without inserting
// a potentially multi-megabyte string into the template on every edit.
export function svgSize(s: Shape, path: string) {
	return render(s, 'SVG', path, '').length + (s.image?.length ?? 0);
}

function render(s: Shape, mode: VectorFormat, path: string, href?: string) {
	const { width: w, height: h, image, weight, stroke } = s;
	const react = mode === 'React';
	const id = mode === 'SVG' ? idFor(s) : '{clipId}';
	const border = weight
		? ` stroke="${stroke}" ${react ? 'strokeWidth' : 'stroke-width'}="${weight}" ${react ? 'strokeLinejoin' : 'stroke-linejoin'}="round"`
		: '';
	const clip = react ? 'id={clipId}' : `id="${id}"`;
	const ref = react ? 'clipPath={"url(#" + clipId + ")"}' : `clip-path="url(#${id})"`;
	const masked = image
		? `  <defs><clipPath ${clip}><path d="${path}" /></clipPath></defs>
  <image width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" href="${href}" ${ref} />
`
		: '';
	const element =
		image && !weight
			? ''
			: `  <path d="${path}" fill="${fillFor(s)}"${border} />
`;
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
${masked}${element}</svg>`;
	if (react)
		return (
			(image ? 'import { useId } from "react";\n\n' : '') +
			'export default function Superellipse() {\n' +
			(image ? '  const clipId = useId();\n' : '') +
			'  return (\n    ' +
			svg.replaceAll('\n', '\n    ') +
			'\n  );\n}'
		);
	if (mode === 'Svelte' && image)
		return '<script>\n  const clipId = $props.id();\n</script>\n\n' + svg;
	return svg;
}

export function snippet(s: Shape, format: Format) {
	const { width, height, power, precision } = s;
	if (format === 'SVG path') return pathFor(s);
	if (format === 'Clip path')
		return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0">
  <defs>
    <clipPath id="${idFor(s)}" clipPathUnits="objectBoundingBox">
      <path d="${pathData(width, height, power, precision, 0, true)}" />
    </clipPath>
  </defs>
</svg>`;
	if (format === 'CSS')
		return `.superellipse {
  width: ${width}px;
  height: ${height}px;
  background-color: ${s.transparent ? 'transparent' : s.fill};
  clip-path: ${polygon(width, height, power, precision)};
}

@supports (corner-shape: superellipse(1)) {
  .superellipse {
    clip-path: none;
    border-radius: 50%;
    corner-shape: superellipse(${round(Math.log2(power), 6)});
  }
}`;
	return draw(s, format === 'PNG' ? 'SVG' : format);
}

export const clipExample = (s: Shape) => `clip-path: url(#${idFor(s)});`;
