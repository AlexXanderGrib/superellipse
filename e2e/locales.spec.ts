import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const site = 'https://superellipse.xxhax.com';

test.describe('prerendered editor', () => {
	test.use({ javaScriptEnabled: false });

	for (const [path, lang, title, guide, topic, next] of [
		['/', 'en', 'Superellipse Generator', 'Guide', 'Which format should I export?', '/ru/'],
		['/ru/', 'ru', 'Генератор суперэллипсов', 'Справка', 'Какой формат выбрать?', '/']
	]) {
		test(
			'includes the guide and locale metadata without JavaScript at ' + path,
			async ({ page }) => {
				await page.goto(path + '?power=3');
				await expect(page.locator('html')).toHaveAttribute('lang', lang);
				await expect(page).toHaveTitle(title);
				await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site + path);
				for (const [locale, href] of [
					['en', '/'],
					['ru', '/ru/'],
					['x-default', '/']
				]) {
					await expect(page.locator(`link[hreflang="${locale}"]`)).toHaveAttribute(
						'href',
						site + href
					);
				}
				await expect(page.getByRole('link')).toHaveAttribute('href', next);
				await page.getByRole('button', { name: guide }).click();
				const dialog = page.getByRole('dialog');
				await expect(dialog.locator('summary')).toHaveCount(4);
				await dialog.getByText(topic).click();
				await expect(dialog.getByText('superellipse(2)', { exact: true })).toBeVisible();
			}
		);
	}
});

test('publishes discovery files and rejects unsupported paths', async ({ request }) => {
	const robots = await request.get('/robots.txt');
	expect(robots.headers()['content-type']).toContain('text/plain');
	expect(await robots.text()).toContain('Sitemap: ' + site + '/sitemap.xml');
	const sitemap = await request.get('/sitemap.xml');
	expect(sitemap.headers()['content-type']).toContain('xml');
	expect((await sitemap.text()).match(/<loc>.*?<\/loc>/g)).toEqual([
		`<loc>${site}/</loc>`,
		`<loc>${site}/ru/</loc>`
	]);
	// Cloudflare Pages disables its SPA fallback when this file exists at the site root.
	expect(await readFile('build/404.html', 'utf8')).toContain('href="/ru/"');
	for (const url of ['/missing', '/ru/unknown/', '/fr/']) {
		expect((await request.get(url)).status()).toBe(404);
	}
});

test('switching language keeps toolbar buttons and sidebar actions in place', async ({ page }) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const positions = async () => {
		await page.evaluate(() => document.fonts.ready);
		return page
			.locator('header > button, header > a, aside .heading button')
			.evaluateAll((buttons) =>
				buttons.map((button) => {
					const { x, width } = button.getBoundingClientRect();
					return [x, width, button.querySelector('svg')?.getBoundingClientRect().x];
				})
			);
	};
	for (const width of [1280, 741, 390, 360, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const before = await positions();
		await page.getByRole('link', { name: 'Русский' }).click();
		await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
		expect(await positions(), `viewport width ${width}`).toEqual(before);
		await page.getByRole('link', { name: 'English' }).click();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	}
});

test('switches language offline without losing the local photo or export settings', async ({
	page,
	context
}) => {
	await context.grantPermissions(['clipboard-write', 'clipboard-read']);
	await page.goto('/?power=4.5&width=640', { waitUntil: 'networkidle' });
	await page.evaluate(async () => {
		await navigator.serviceWorker.ready;
	});
	await page.locator('#image').setInputFiles('static/icon-180x180.png');
	await page.getByText('Replace image').waitFor();
	await page.getByLabel('Format').selectOption({ label: 'Clip path' });
	await context.setOffline(true);
	await page.getByRole('link', { name: 'Русский' }).click();
	await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
	await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', site + '/ru/');
	await expect(page.getByRole('button', { name: 'Заменить изображение' })).toBeVisible();
	await expect(page.getByLabel('Формат')).toHaveValue('Clip path');
	await page.getByRole('button', { name: 'Показать код' }).click();
	await expect(page.getByRole('textbox', { name: 'Код' })).toHaveValue(/objectBoundingBox/);
	await page.keyboard.press('Escape');
	await page.getByRole('button', { name: 'Поделиться' }).click();
	await expect(page.getByRole('status')).toContainText('без изображения');
	const link = await page.evaluate(() => navigator.clipboard.readText());
	expect(new URL(link).pathname).toBe('/ru/');
	expect(link).not.toMatch(/image|data:/);
	await page.goto(link);
	await page.reload();
	await expect(page.locator('#power')).toHaveValue('4.5');
	await expect(page.getByLabel('Ширина', { exact: true })).toHaveValue('640');
	await expect(page.getByRole('button', { name: 'Загрузить изображение' })).toBeVisible();
	await page.getByRole('link', { name: 'English' }).click();
	await expect(page).toHaveTitle('Superellipse Generator');
	await expect(page.locator('#power')).toHaveValue('4.5');
});

test('supports keyboard navigation in the guide and returns focus to the editor', async ({
	page
}) => {
	await page.goto('/', { waitUntil: 'networkidle' });
	const open = page.getByRole('button', { name: 'Guide' });
	await open.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
	await dialog.getByText('How do I mask a photo?').focus();
	await page.keyboard.press('Enter');
	await expect(dialog.getByText(/transparent corners/)).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(open).toBeFocused();
	await expect(page.locator('#power')).toHaveValue('5');
	await expect(page.getByText('Download SVG', { exact: true })).toBeInViewport({ ratio: 1 });
});

test.describe('small screen guide', () => {
	test.use({
		isMobile: true,
		hasTouch: true,
		viewport: { width: 320, height: 640 },
		colorScheme: 'dark'
	});
	test('keeps the preview in place and applies only the chosen exponent', async ({ page }) => {
		await page.goto('/ru/?power=2&width=480', { waitUntil: 'networkidle' });
		const open = page.getByRole('button', { name: 'Справка' });
		await open.tap();
		const guide = page.getByRole('dialog');
		await guide.locator('summary').first().tap();
		await expect(guide.locator('figure')).toBeVisible();
		expect(await guide.evaluate((el) => el.scrollWidth)).toBe(
			await guide.evaluate((el) => el.clientWidth)
		);
		await guide.getByRole('button', { name: '4', exact: true }).tap();
		await expect(guide).toBeHidden();
		await expect(page.locator('#power')).toHaveValue('4');
		await expect(page.getByLabel('Ширина', { exact: true })).toHaveValue('480');
		await page.getByRole('button', { name: 'Отменить' }).tap();
		await expect(page.locator('#power')).toHaveValue('2');
		expect(await page.evaluate(() => [document.body.scrollWidth, scrollY])).toEqual([320, 0]);
	});
});
