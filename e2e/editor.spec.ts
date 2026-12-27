import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
});

test('edits safely, locks dimensions, and restores settings', async ({ page }) => {
	const w = page.getByLabel('Width', { exact: true }),
		h = page.getByLabel('Height', { exact: true });
	await w.fill('512.1');
	await w.blur();
	await expect(w).toHaveValue('512');
	await page.getByLabel('Lock aspect ratio').click();
	await w.fill('256');
	await expect(h).toHaveValue('256');
	await page.getByRole('button', { name: 'Star', exact: true }).click();
	await page.getByLabel('Undo').click();
	await expect(page.locator('#power')).toHaveValue('5');
	await page.keyboard.press('Control+Shift+z');
	await expect(page.locator('#power')).toHaveValue('0.5');
	await page.getByText('Presets', { exact: true }).click();
	await page.getByLabel('Preset name').fill('Badge');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await page.reload({ waitUntil: 'networkidle' });
	await page.getByText('Presets', { exact: true }).click();
	await page.getByText('Badge', { exact: true }).click();
	await expect(w).toHaveValue('256');
	await expect(page.locator('#power')).toHaveValue('0.5');
});

test('exports masked images, component code and scaled PNGs', async ({ page }) => {
	await page.locator('#image').setInputFiles('static/icon-180x180.png');
	await expect(page.getByText('Replace image')).toBeVisible();
	const select = page.getByLabel('Format');
	for (const [format, needle] of [
		['React', 'useId()'],
		['Svelte', '$props.id()'],
		['SVG', 'data:image/png'],
		['CSS', 'clip-path: polygon('],
		['Clip path', 'objectBoundingBox'],
		['SVG path', 'M512 256']
	]) {
		await select.selectOption({ label: format });
		await page.getByText('View code').click();
		await expect(page.getByRole('textbox', { name: 'Code' })).toHaveValue(
			new RegExp(needle.replace(/[($)]/g, '\\$&'))
		);
		await page.keyboard.press('Escape');
	}
	await select.selectOption({ label: 'PNG' });
	await page.getByRole('combobox', { name: 'Scale' }).selectOption({ label: '2×' });
	const pending = page.waitForEvent('download');
	await page.getByText('Download PNG').click();
	const file = await pending;
	expect(file.suggestedFilename()).toMatch(/\.png$/);
	const data = await readFile(await file.path(), 'base64');
	const info = await page.evaluate(async (data) => {
		const image = await createImageBitmap(
			await (await fetch('data:image/png;base64,' + data)).blob()
		);
		const canvas = document.createElement('canvas');
		canvas.width = image.width;
		canvas.height = image.height;
		const ctx = canvas.getContext('2d')!;
		ctx.drawImage(image, 0, 0);
		return [
			image.width,
			image.height,
			ctx.getImageData(0, 0, 1, 1).data[3],
			ctx.getImageData(512, 512, 1, 1).data[3]
		];
	}, data);
	expect(info).toEqual([1024, 1024, 0, 255]);
});

test('shared URLs work offline and keep local images private', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await page.locator('#power').fill('3.25');
	await page.locator('#image').setInputFiles('static/icon-180x180.png');
	await page.getByText('Replace image').waitFor();
	await page.getByRole('button', { name: 'Share link' }).click();
	const link = await page.evaluate(() => navigator.clipboard.readText());
	expect(link).toContain('power=3.25');
	expect(link).not.toContain('image');
	await context.setOffline(true);
	await page.goto(link);
	await page.reload();
	await expect(page.locator('#power')).toHaveValue('3.25');
	await expect(page.getByRole('button', { name: 'Upload image' })).toBeVisible();
});

test('mobile layout fits and supports dark mode', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 740 });
	await page.getByLabel('Dark mode').click();
	await expect(page.locator('html')).toHaveClass(/dark/);
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(320);
});

test('copies the edited SVG and keeps export controls visible on short desktops', async ({
	page,
	context
}) => {
	await page.setViewportSize({ width: 1280, height: 720 });
	await expect(page.getByText('Download SVG', { exact: true })).toBeInViewport({ ratio: 1 });
	await context.grantPermissions(['clipboard-write', 'clipboard-read']);
	await page.getByRole('button', { name: 'Squircle' }).click();
	await page.locator('#fill').fill('CC4455');
	await page.getByLabel('Stroke width').fill('4');
	await page.getByRole('combobox', { name: 'Precision' }).selectOption({ label: '1 decimal' });
	await page.getByLabel('Copy SVG', { exact: true }).click();
	await expect(page.getByRole('status')).toContainText('SVG copied');
	const svg = await page.evaluate(() => navigator.clipboard.readText());
	expect(svg).toContain('fill="#CC4455"');
	expect(svg).toContain('stroke-width="4"');
	expect(svg).not.toMatch(/\d+\.\d{2}/);
	await page.getByLabel('Zoom in').click();
	await expect(page.getByText('125%')).toBeVisible();
	await page.keyboard.press('0');
	await expect(page.getByText('100%')).toBeVisible();
});

test.describe('mobile touch controls', () => {
	test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });

	test('tapping a preset shows only the selected style', async ({ page }) => {
		const star = page.getByRole('button', { name: 'Star', exact: true });
		const circle = page.getByRole('button', { name: 'Circle', exact: true });
		const selectedColor = await page
			.getByRole('button', { name: 'Round', exact: true })
			.locator('span')
			.evaluate((el) => getComputedStyle(el).backgroundColor);
		await star.tap();
		await expect(star).toHaveAttribute('aria-pressed', 'true');
		await expect(star).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)');
		await expect(star.locator('span')).toHaveCSS('background-color', selectedColor);
		await circle.tap();
		await expect(star).toHaveAttribute('aria-pressed', 'false');
		await expect(circle).toHaveAttribute('aria-pressed', 'true');
		await expect(page.locator('#power')).toHaveValue('2');
	});

	test('changing viewport height mid-scroll keeps the presets in place', async ({ page }) => {
		const top = () => page.locator('.presets').evaluate((el) => el.getBoundingClientRect().top);
		await page.evaluate(() => window.scrollTo(0, 160));
		const before = await top();
		for (const height of [770, 844]) {
			await page.setViewportSize({ width: 390, height });
			expect(await top()).toBeCloseTo(before, 0);
			expect(await page.evaluate(() => scrollY)).toBe(160);
		}
		await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'none');
	});
});
