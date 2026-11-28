import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, afterEach, expect, it } from 'vitest';
import { buildCommand } from './build';
import { inspectCss } from './css-inspection';

const fixture = fileURLToPath(new URL('../../../../examples/storefront/', import.meta.url));
let dir: string;
let input: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokiforge-css-'));
  for (const name of ['tokiforge.config.json', 'tokens.json', 'checkout.css']) {
    fs.copyFileSync(path.join(fixture, name), path.join(dir, name));
  }
  input = path.join(dir, 'tokens.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

it('checks all configured outputs, reports every discrepancy and leaves files untouched', async () => {
  const configFile = path.join(dir, 'tokiforge.config.json');
  const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  config.responsive = true;
  Object.assign(config.output, { js: 'dist/web.js', ts: 'dist/web.ts', json: 'dist/web.json', scss: 'dist/web.scss' });
  fs.writeFileSync(configFile, JSON.stringify(config));
  await expect(buildCommand(dir, { check: true })).rejects.toThrow(/Missing: dist\/tokens.css/);
  expect(fs.existsSync(path.join(dir, 'dist'))).toBe(false);
  await buildCommand(dir);
  await buildCommand(dir, { check: true });
  const stale = path.join(dir, config.output.android);
  fs.writeFileSync(stale, 'old');
  fs.unlinkSync(path.join(dir, config.output.ts));
  const result = buildCommand(dir, { check: true });
  await expect(result).rejects.toThrow('Stale: ' + config.output.android);
  await expect(result).rejects.toThrow('Missing: ' + config.output.ts);
  expect(fs.readFileSync(stale, 'utf8')).toBe('old');
  expect(fs.existsSync(path.join(dir, config.output.ts))).toBe(false);
});

it('finds exact literals and direct, transitive and fallback var() references', () => {
  const css = path.join(dir, 'app.css');
  fs.writeFileSync(css, [
    '/* .ignored { color: var(--hf-palette-brand) } */',
    '.button { border: 1px solid #234C87; --local: var(--hf-button-background); }',
    '.direct { color: var(--other, var(--hf-palette-brand)); }',
    '.indirect { background: var(--local); }',
    '.ignore { content: "var(--hf-palette-brand)"; background: url("#234c87"); }',
  ].join('\n'));
  const options = { input };
  const audit = inspectCss([css], options);
  expect(audit).toContain('app.css:2 .button · border: #234C87 → button.background, color.action.primary, palette.brand');
  expect(audit).toContain('1px → (no exact token match)');
  expect(audit).not.toContain('.ignore');
  const usages = inspectCss([css], options, 'palette.brand');
  expect(usages).toContain('.direct · color · direct --hf-palette-brand');
  expect(usages).toContain('.indirect · background · indirect --local');
  expect(usages).not.toContain('.ignore');
  expect(() => inspectCss([css], options, 'missing')).toThrow('Unknown token');
});

it('retains only selected aliases in CSS and keeps native outputs resolved', async () => {
  const configFile = path.join(dir, 'tokiforge.config.json');
  const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
  Object.assign(config, { liveAliases: ['button.background'], prefix: 'brand', selector: '.shop', layer: 'tokens' });
  fs.writeFileSync(configFile, JSON.stringify(config));
  await buildCommand(dir);
  const css = fs.readFileSync(path.join(dir, config.output.css), 'utf8');
  expect(css).toContain('--brand-button-background: var(--brand-color-action-primary)');
  expect(css).toContain('--brand-color-action-primary: #234c87');
  expect(css).toContain('@layer tokens');
  expect(fs.readFileSync(path.join(dir, config.output.android), 'utf8')).toContain('#234C87');
  await buildCommand(dir, { check: true });
});
