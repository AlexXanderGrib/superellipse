import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });

// Hold the app bundle so the assertions inspect the prerendered UI even on fast machines.
for (const scenario of [
	{ system: 'light', saved: 'dark', expected: 'dark' },
	{ system: 'dark', saved: 'light', expected: 'light' },
	{ system: 'dark', saved: null, expected: 'dark' },
	{ system: 'dark', saved: 'blocked', expected: 'dark' }
] as const) {
	test(
		'first paint with ' + scenario.system + ' system and ' + scenario.saved + ' preference',
		async ({ page }) => {
			await page.emulateMedia({ colorScheme: scenario.system });
			await page.addInitScript((saved) => {
				if (saved === 'blocked')
					Object.defineProperty(window, 'localStorage', {
						get() {
							throw new Error('Blocked');
						}
					});
				else if (saved) localStorage.setItem('superellipse:theme', saved);
			}, scenario.saved);
			const gate = Promise.withResolvers<void>();
			await page.route('**/_app/**/*.js', async (route) => {
				await gate.promise;
				await route.continue();
			});
			await page.goto('/', { waitUntil: 'commit' });
			const color = scenario.expected === 'dark' ? 'rgb(25, 28, 35)' : 'rgb(255, 255, 255)';
			const editor = page.locator('.editor');
			const shape = page.locator('.surface svg path');
			await expect(editor).toHaveCSS('background-color', color);
			await expect(page.locator('html')).toHaveCSS('background-color', color);
			const before = await shape.boundingBox();
			expect(before!.width).toBeLessThan(390);
			gate.resolve();
			await page.waitForLoadState('networkidle');
			await expect(editor).toHaveCSS('background-color', color);
			expect(await shape.boundingBox()).toEqual(before);
			await expect(page.getByLabel('Dark mode')).toHaveAttribute(
				'aria-pressed',
				String(scenario.expected === 'dark')
			);
		}
	);
}

test('shared shapes never paint the default blue preview', async ({ page }) => {
	const gate = Promise.withResolvers<void>();
	await page.route('**/_app/**/*.js', async (route) => {
		await gate.promise;
		await route.continue();
	});
	await page.goto('/?fill=%23CC3355&power=1', { waitUntil: 'commit' });
	const preview = page.locator('.surface svg');
	await expect(preview).toHaveCSS('visibility', 'hidden');
	gate.resolve();
	await expect(preview).toBeVisible();
	await expect(preview.locator('path')).toHaveAttribute('fill', '#CC3355');
	await expect(preview.locator('path')).toHaveAttribute('d', 'M512 256L256 512 0 256 256 0Z');
});
