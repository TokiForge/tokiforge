import { expect, test } from '@playwright/test';

for (const adapter of ['react', 'nextjs', 'vue']) {
  test(adapter + ' scopes CSS, switches tenants and restores a saved preference', async ({ page }) => {
    await page.goto('/adapters/' + adapter);
    const preview = page.locator('.adapter-preview');
    await expect(preview).toHaveCSS('color', 'rgb(35, 76, 135)');
    const root = page.locator('html');
    const rootColor = await root.evaluate(el => getComputedStyle(el).getPropertyValue('--hf-color-primary'));
    expect(rootColor.trim()).toBe('#7C3AED');
    await page.getByRole('button', { name: 'Switch tenant' }).click();
    await expect(preview).toHaveCSS('color', 'rgb(39, 97, 70)');
    await page.getByRole('button', { name: 'Toggle preview' }).click();
    await expect.poll(() => preview.evaluate(el => getComputedStyle(el).getPropertyValue('--preview-accent'))).toBe('');
    expect(await root.evaluate(el => getComputedStyle(el).getPropertyValue('--hf-color-primary'))).toBe(rootColor);
    await page.evaluate(() => localStorage.setItem('preview-theme', 'dark'));
    await page.reload();
    await expect(preview).toHaveCSS('color', 'rgb(255, 255, 255)');
  });
}

test('Next.js paints the cookie theme before JavaScript and preserves it through hydration', async ({ browser, baseURL }) => {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ baseURL, javaScriptEnabled });
    try {
      await context.addCookies([{ name: 'tokiforge-theme', value: 'dark', url: baseURL! }]);
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('/');
      await expect(page.locator('main')).toHaveCSS('background-color', 'rgb(17, 24, 39)');
      if (javaScriptEnabled) {
        await expect(page.locator('style[data-tokiforge-runtime]')).toBeAttached();
        await expect(page.locator('main')).toHaveCSS('background-color', 'rgb(17, 24, 39)');
      }
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  }
});
