# Superellipse

Design a superellipse, mask an image, or generate a reusable shape for the web. The editor runs in the browser and works offline after the first visit to a production build on HTTPS or localhost.

Open the English editor at `/` or the Russian editor at `/ru/`. The language switch keeps your edits, uploaded image and undo history in the current tab. Shared links include the language and settings. Both editors and their guides are cached for offline use.

Use **Guide** (the book icon on mobile) to compare curves, try an exponent on your shape, or check which export to use. Picking an example changes only N and can be undone.

## Design a shape

Choose a preset or adjust the power N between 0.01 and 10. A power of 1 produces a diamond, 2 an ellipse, and 5 the rounded square used by the app icon. Very low powers produce thin, concave shapes that can become invisible at screen resolution.

Set each dimension to 16–2048 pixels. The chain button locks the current ratio. Adjust the fill, turn it off for an outline, or drop a PNG, JPEG, WebP or AVIF onto the upload button. Images are center-cropped to cover the shape and downsampled to a maximum of 4096 pixels per side. The stroke fits within the requested dimensions.

- **Presets** saves named settings in this browser.
- **Share** copies a URL with the current settings. For example, open `/?width=640&height=360&power=4`.
- **Images** stay on your device. Links and saved presets omit the image. SVG, PNG, React and Svelte exports include it.

## Export

| Format    | Use                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| SVG       | A self-contained vector file, including the masked bitmap if present                                                                       |
| PNG       | A raster export at 1× to 4× with transparent corners                                                                                       |
| SVG path  | Path data for an SVG with the displayed width and height as its viewBox                                                                    |
| Clip path | Inline the SVG definition in your HTML and apply the CSS reference shown in the editor                                                     |
| CSS       | A class with percentage-based polygon clipping and native `corner-shape` where supported. Includes the fill, excludes the image and stroke |
| React     | A JSX component. Masked images use React 18+ `useId`                                                                                       |
| Svelte    | A Svelte component. Masked images use Svelte 5.20+ `$props.id()`                                                                           |

Precision controls coordinate rounding. Clip paths use four extra decimal places because they use normalized coordinates. The preview size readout estimates the uncompressed SVG, including any embedded image.

## Shortcuts

| Keys                   | Action                                                          |
| ---------------------- | --------------------------------------------------------------- |
| Ctrl / Cmd + Z         | Undo                                                            |
| Ctrl / Cmd + Shift + Z | Redo                                                            |
| Ctrl / Cmd + S         | Download the selected format                                    |
| + / −                  | Zoom relative to the fitted preview. Drag to pan when zoomed in |
| 0                      | Reset zoom and center the shape                                 |

## Development

Use Bun 1.5.0. The version is pinned in `package.json`.

```sh
bun install --frozen-lockfile
bun run dev
```

```sh
bun run check
bun run lint
bun run test
bun run build
bun run --bun playwright install chromium
bun run test:e2e
```

Playwright starts a preview of the production build on port 4279. Set `CHROME_CHANNEL=chrome` to test with a local installation of Chrome instead. Deploy the contents of `build/` at the site root using a static host.

Cloudflare Pages builds with `bun run build`, publishes `build/`, and uses `BUN_VERSION=1.5.0`. Keep the top-level `404.html` in the upload so Pages returns a 404 for unknown paths. Both locale routes are prerendered as directories. If you change the production domain or add a locale, update the canonical and alternate URLs, `static/robots.txt` and `static/sitemap.xml` together. Shape parameters stay out of the sitemap and canonical URLs.

## Geometry

The normalized curve satisfies `|x|^N + |y|^N = 1`. The generator fits cubic Bézier segments to one eighth of the curve and mirrors them. It subdivides where sampled error exceeds 0.04 pixels before rounding. Diamonds use straight segments and ellipses use exact SVG arcs. CSS uses `log2(N)` for the native superellipse parameter.

The [project icon](static/favicon.svg) uses the outline of the E from [Montserrat Alternates Bold](https://fonts.google.com/specimen/Montserrat+Alternates) by The Montserrat Project Authors, licensed under the SIL Open Font License 1.1.
