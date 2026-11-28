import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { explainToken } from './explain';
import { previewRename } from './rename';
import { buildCommand } from './build';

const fixture = fileURLToPath(new URL('../../../../examples/storefront/', import.meta.url));
let dir: string;
let input: string;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokiforge-tools-'));
  for (const name of ['tokens.json', 'tokiforge.config.json', 'token-usage.json']) {
    fs.copyFileSync(path.join(fixture, name), path.join(dir, name));
  }
  input = path.join(dir, 'tokens.json');
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

it('explains the Harbor checkout color and diagnoses broken references', () => {
  expect(explainToken('button.background', input)).toContain('button.background → color.action.primary → palette.brand\nValue: "#234c87"');
  expect(() => explainToken('unknown', input)).toThrow('Unknown token');
  fs.writeFileSync(input, '{"a":{"$value":"{b}"},"b":{"$value":"{a}"}}');
  expect(() => explainToken('a', input)).toThrow('a → b → a');
  fs.writeFileSync(input, '{"a":{"$value":"{b}"}}');
  expect(() => explainToken('a', input)).toThrow('Unknown token: a → b');
});

it('previews aliases and manifest bindings without modifying either input', () => {
  const original = fs.readFileSync(input, 'utf8');
  const manifest = path.join(dir, 'token-usage.json');
  const usage = fs.readFileSync(manifest, 'utf8');
  const [tokens] = previewRename(input, 'palette.brand', 'palette.primary');
  expect(tokens.patch).toContainEqual({ op: 'replace', path: '/color/action/primary/$value', value: '{palette.primary}' });
  const [, bindings] = previewRename(input, 'button.background', 'checkout.fill');
  expect(bindings.patch).toEqual([{ op: 'replace', path: '/0/background', value: 'checkout.fill' }]);
  expect(() => previewRename(input, 'button.background', 'palette.brand')).toThrow('collision');
  expect(fs.readFileSync(input, 'utf8')).toBe(original);
  expect(fs.readFileSync(manifest, 'utf8')).toBe(usage);
});

it('exports the same checkout color to all configured native paths', async () => {
  await buildCommand(dir);
  const read = (name: string) => fs.readFileSync(path.join(dir, 'dist', name), 'utf8');
  expect(read('DesignTokens.swift')).toContain('buttonBackground = UIColor(red: 35/255.0, green: 76/255.0, blue: 135/255.0');
  expect(read('values/tokens.xml')).toContain('<color name="button_background">#234C87</color>');
  expect(read('tokens.native.ts')).toContain("buttonBackground: '#234c87'");
});

it('preserves structured sRGB alpha in native formats', async () => {
  const tokens = JSON.parse(fs.readFileSync(input, 'utf8'));
  tokens.palette.brand.$value = { colorSpace: 'srgb', components: [1, 0, 0], alpha: 0.5 };
  fs.writeFileSync(input, JSON.stringify(tokens));
  await buildCommand(dir);
  const read = (name: string) => fs.readFileSync(path.join(dir, 'dist', name), 'utf8');
  expect(read('values/tokens.xml')).toContain('<color name="button_background">#80FF0000</color>');
  expect(read('DesignTokens.swift')).toContain('alpha: 0.5020)');
  expect(read('tokens.native.ts')).toContain("buttonBackground: '#ff000080'");
});
