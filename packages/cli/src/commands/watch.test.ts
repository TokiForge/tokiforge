import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it, vi } from 'vitest';
import { watchCommand } from './watch';

it('generates all formats at startup and accepts both token spellings', async () => {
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
  } finally {
    watch.mock.results[0]?.value?.close();
    const handler = signals.mock.calls.find(([event]) => event === 'SIGINT')?.[1];
    if (handler) process.off('SIGINT', handler);
    watch.mockRestore();
    signals.mockRestore();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
