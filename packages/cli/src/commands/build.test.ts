import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { initCommand } from './init.js';
import { buildCommand } from './build.js';

describe('buildCommand', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tokiforge-build-test-'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation((code?: any) => {
      throw new Error(`Process exit: ${code}`);
    });
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    vi.restoreAllMocks();
  });

  it('should build tokens when config exists', async () => {
    const configPath = path.join(tempDir, 'tokiforge.config.json');
    const tokensPath = path.join(tempDir, 'tokens.json');
    const tokens = {
      color: {
        primary: { value: '#7C3AED', type: 'color' },
      },
    };

    fs.writeFileSync(tokensPath, JSON.stringify(tokens, null, 2));
    fs.writeFileSync(configPath, JSON.stringify({
      input: './tokens.json',
      output: {
        css: './dist/tokens.css',
        js: './dist/tokens.js',
      },
    }, null, 2));

    await buildCommand(tempDir);

    const cssPath = path.join(tempDir, 'dist/tokens.css');
    const jsPath = path.join(tempDir, 'dist/tokens.js');

    expect(fs.existsSync(cssPath)).toBe(true);
    expect(fs.existsSync(jsPath)).toBe(true);

    const css = fs.readFileSync(cssPath, 'utf-8');
    expect(css).toContain(':root {');
    // Token exporter generates CSS variables based on token structure
    // The format may vary, so we check for the color value instead
    expect(css).toContain('#7C3AED');
    expect(css).toContain('--hf-');
  });

  it('checks starter project outputs without writing and rebuilds them after an edit', async () => {
    await initCommand(tempDir);
    const check = () => buildCommand(tempDir, { check: true });
    const cssPath = path.join(tempDir, 'dist', 'tokens.css');
    await expect(check()).rejects.toThrow(/Missing: .*tokens\.css/);
    expect(fs.existsSync(cssPath)).toBe(false);

    await buildCommand(tempDir);
    await check();
    const original = fs.readFileSync(cssPath, 'utf8');
    const input = path.join(tempDir, 'tokens.json');
    const tokens = JSON.parse(fs.readFileSync(input, 'utf8'));
    tokens.color.primary.value = '#123abc';
    fs.writeFileSync(input, JSON.stringify(tokens));

    await expect(check()).rejects.toThrow(/Stale: .*tokens\.css/);
    expect(fs.readFileSync(cssPath, 'utf8')).toBe(original);
    await buildCommand(tempDir);
    expect(fs.readFileSync(cssPath, 'utf8')).toContain('--hf-color-primary: #123abc');
    await check();
  });

  it('should throw error when config not found', async () => {
    await expect(buildCommand(tempDir)).rejects.toThrow();
  });

  it('should throw error when tokens file not found', async () => {
    const configPath = path.join(tempDir, 'tokiforge.config.json');
    fs.writeFileSync(configPath, JSON.stringify({
      input: './nonexistent.json',
      output: { css: './dist/tokens.css' },
    }, null, 2));

    await expect(buildCommand(tempDir)).rejects.toThrow();
  });
});

