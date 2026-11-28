import { test, expect } from '@playwright/test';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, writeFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
    const validation = spawnSync(process.execPath, [cli, 'validate', '--strict'], { cwd: dir, encoding: 'utf8' });
    expect(validation.status).toBe(1);
    expect(validation.stdout).toContain('below 3:1');
    execFileSync(process.execPath, [cli, 'build'], { cwd: dir });
    expect(readFileSync(path.join(dir, 'dist/tokens.css'), 'utf8')).toContain('--hf-button-background: #eeeeee;');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('compares and restores named snapshots after reloading the playground', async ({ page }) => {
  await page.goto('http://127.0.0.1:4328');
  const storefront = page.getByRole('button', { name: 'Storefront', exact: true });
  await storefront.click();
  const color = page.getByLabel('color.action.primary', { exact: true });
  await color.fill('#000000');
  await page.getByLabel('Snapshot name').fill('Midnight');
  await page.getByRole('button', { name: 'Save snapshot' }).click();
  await color.fill('#eeeeee');
  const history = page.getByRole('region', { name: 'Snapshot history' });
  await expect(history.getByText('#000000 · contrast 21.00:1')).toBeVisible();
  await expect(history.getByText('#eeeeee · contrast 1.16:1')).toBeVisible();
  await page.getByRole('combobox', { name: 'Brand' }).selectOption('Orchard');
  await expect(history.getByRole('button', { name: 'Restore snapshot' })).toHaveCount(0);
  await page.reload();
  await storefront.click();
  await page.getByRole('button', { name: 'Restore snapshot' }).click();
  await expect(color).toHaveValue('#000000');
  await expect(page.locator('.storefront-previews').first().locator('.storefront-checkout').first())
    .toHaveCSS('background-color', 'rgb(0, 0, 0)');
});

test('one storefront can override a palette variable without changing its neighbor', async ({ page }) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'storefront-alias-'));
  try {
    copyFileSync(path.resolve('examples/storefront/tokens.json'), path.join(dir, 'tokens.json'));
    writeFileSync(path.join(dir, 'tokiforge.config.json'), JSON.stringify({
      input: 'tokens.json', output: { css: 'dist/tokens.css' }, selector: '.shop', liveAliases: true,
    }));
    execFileSync(process.execPath, [path.resolve('packages/cli/dist/cli.js'), 'build'], { cwd: dir });
    await page.setContent('<section class="shop"><button>Harbor</button></section><section class="shop"><button>Orchard</button></section>');
    await page.addStyleTag({ content: readFileSync(path.join(dir, 'dist/tokens.css'), 'utf8') +
      '\nbutton { background: var(--hf-button-background); }' });
    const harbor = page.getByRole('button', { name: 'Harbor' });
    const orchard = page.getByRole('button', { name: 'Orchard' });
    await expect(orchard).toHaveCSS('background-color', 'rgb(35, 76, 135)');
    await page.locator('.shop').nth(1).evaluate(el => (el as HTMLElement).style.setProperty('--hf-palette-brand', '#276146'));
    await expect(orchard).toHaveCSS('background-color', 'rgb(39, 97, 70)');
    await expect(harbor).toHaveCSS('background-color', 'rgb(35, 76, 135)');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
