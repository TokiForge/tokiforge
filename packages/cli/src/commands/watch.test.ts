import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it, vi } from 'vitest';
import { fileURLToPath } from 'node:url';
import { CICDValidator, TokenParser, TokenExporter } from '@tokiforge/core/node';
import { buildCommand } from './build';
import { watchCommand } from './watch';

it('generates standalone formats at startup and matches build CSS for every storefront fixture', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokiforge-watch-'));
  const input = path.join(dir, 'input.json');
  const output = path.join(dir, 'output');
  const watch = vi.spyOn(fs, 'watch');
  const signals = vi.spyOn(process, 'on');
  try {
    const tokens = { first: { value: 'red' }, second: { $value: 'red' } };
    fs.writeFileSync(input, JSON.stringify(tokens));
    await watchCommand(input, output);
    expect(fs.readdirSync(output).sort()).toEqual(['tokens.css', 'tokens.json', 'tokens.scss', 'tokens.ts']);
    for (const name of ['first', 'second']) {
      expect(fs.readFileSync(path.join(output, 'tokens.css'), 'utf8')).toContain(`--${name}: red;`);
      expect(fs.readFileSync(path.join(output, 'tokens.scss'), 'utf8')).toContain(`$${name}: red;`);
    }
    const fixture = fileURLToPath(new URL('../../../../examples/storefront/', import.meta.url));
    fs.writeFileSync(path.join(dir, 'tokiforge.config.json'), JSON.stringify({
      input: 'input.json', output: { css: 'dist/tokens.css' },
    }));
    for (const [brand, expected] of [
      ['', '#234c87'], ['orchard', '#276146'], ['compatibility', 'color(srgb 0 0.25 0.5)'],
    ]) {
      fs.copyFileSync(path.join(fixture, brand, 'tokens.json'), input);
      expect(CICDValidator.validateFile(input).valid).toBe(true);
      await buildCommand(dir);
      await vi.waitFor(() => {
        const css = fs.readFileSync(path.join(output, 'tokens.css'), 'utf8');
        expect(css).toContain(`--hf-button-background: ${expected};`);
        expect(css).toBe(fs.readFileSync(path.join(dir, 'dist/tokens.css'), 'utf8'));
      }, { timeout: 3000 });
    }
    fs.writeFileSync(path.join(dir, 'tokiforge.config.json'), JSON.stringify({
      input: 'input.json', output: { css: 'dist/tokens.css' }, selector: '.shop', liveAliases: true,
    }));
    fs.copyFileSync(path.join(fixture, 'tokens.json'), input);
    await buildCommand(dir);
    await vi.waitFor(() => {
      const css = fs.readFileSync(path.join(output, 'tokens.css'), 'utf8');
      expect(css).toContain('--hf-button-background: var(--hf-color-action-primary);');
      expect(css).toBe(fs.readFileSync(path.join(dir, 'dist/tokens.css'), 'utf8'));
    }, { timeout: 3000 });
  } finally {
    watch.mock.results[0]?.value?.close();
    const handler = signals.mock.calls.find(([event]) => event === 'SIGINT')?.[1];
    if (handler) process.off('SIGINT', handler);
    watch.mockRestore();
    signals.mockRestore();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

it('resolves explicit root references and reports unsupported DTCG paths', () => {
  const parsed = TokenParser.parseContent(JSON.stringify({
    brand: { $root: { $value: '#234c87' } }, ink: { $value: '{brand.$root}' },
  }));
  expect(parsed.ink).toMatchObject({ value: '#234c87' });
  expect(() => TokenParser.parseContent(JSON.stringify({ a: { $extends: '{b}' }, b: { $extends: '{a}' } }))).toThrow('Circular group inheritance');
  expect(() => TokenParser.parseContent('{"theme":{"$extends":"{base}"}}')).toThrow('theme.$extends');
  expect(() => TokenParser.parseContent(JSON.stringify({
    brand: { $type: 'color', $value: { colorSpace: 'unknown', components: [0, 0, 1] } },
  }))).toThrow('at brand');
});

it('exports inherited structured colors and local overrides', () => {
  const tokens = TokenParser.parseContent(JSON.stringify({
    palette: { $type: 'color', main: { $value: { colorSpace: 'display-p3', components: [0, 1, 0], alpha: 0.5 } } },
    alternate: { $extends: '{palette}', ink: { $value: '#333333' } },
  }));
  const css = TokenExporter.exportCSS(tokens);
  expect(css).toContain('--hf-alternate-main: color(display-p3 0 1 0 / 0.5);');
  expect(css).toContain('--hf-alternate-ink: #333333;');
});
