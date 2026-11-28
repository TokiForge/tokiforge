import { describe, expect, it, vi } from 'vitest';
import { generateOutput } from '../panels/ExportPanel';
import { copyText } from '../copy-text';

describe('playground exports', () => {
  it('escapes token names and font values in TypeScript', () => {
    const font = "'Plus Jakarta Sans', sans-serif";
    const code = generateOutput({ "body's font": { value: font } }, 'ts');
    expect(code).toContain(JSON.stringify("body's font") + ': ' + JSON.stringify(font));
  });

  it('keeps translucent CSS colors in native exports', () => {
    const tokens = { border: { value: 'rgba(255, 0, 0, 0.4)', type: 'color' as const } };
    expect(generateOutput(tokens, 'flutter')).toContain('Color(0x66FF0000)');
    expect(generateOutput(tokens, 'swift')).toContain('blue: 0.000, opacity: 0.4');
  });

  it('reports clipboard denial once', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } });
    try {
      const toast = vi.fn();
      await copyText('tokens', toast, 'Copied!');
      expect(toast.mock.calls).toEqual([['Could not copy to the clipboard.', 'error']]);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
