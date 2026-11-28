import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('downloaded storefront tokens reproduce both checkout previews in the CLI', async ({ page }) => {
  await page.goto('http://127.0.0.1:4328');
  await page.getByRole('button', { name: 'Storefront', exact: true }).click();
  const brand = page.getByRole('combobox', { name: 'Brand' });
  await brand.selectOption('Orchard');
  await expect(page.locator('.storefront-checkout').first()).toHaveCSS('background-color', 'rgb(39, 97, 70)');
  await brand.selectOption('Harbor');
  await page.getByLabel('color.action.primary').fill('#eeeeee');
  for (const preview of await page.locator('.storefront-checkout').all()) {
    await expect(preview).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  }
  await expect(page.getByText(/Below AA/)).toBeVisible();
  const pending = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download tokens' }).click();
  const download = await pending;
  const dir = mkdtempSync(path.join(tmpdir(), 'storefront-'));
  try {
    await download.saveAs(path.join(dir, 'tokens.json'));
    copyFileSync(path.resolve('examples/storefront/tokiforge.config.json'), path.join(dir, 'tokiforge.config.json'));
    const cli = path.resolve('packages/cli/dist/cli.js');
    for (const command of ['validate', 'build']) execFileSync(process.execPath, [cli, command], { cwd: dir });
    expect(readFileSync(path.join(dir, 'dist/tokens.css'), 'utf8')).toContain('--hf-button-background: #eeeeee;');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
