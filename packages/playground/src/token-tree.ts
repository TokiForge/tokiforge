import type { DesignTokens, TokenValue } from '@tokiforge/core/runtime';

interface TokenEntry {
  path: string;
  value: TokenValue['value'];
  type?: TokenValue['type'];
}

export function flattenTokens(tokens: DesignTokens): TokenEntry[] {
  const entries: TokenEntry[] = [];

  function visit(branch: DesignTokens, prefix: string): void {
    for (const [key, node] of Object.entries(branch)) {
      if (!node || typeof node !== 'object' || Array.isArray(node)) continue;
      const path = prefix ? `${prefix}.${key}` : key;
      if ('value' in node) {
        const { value, type } = node as TokenValue;
        entries.push({ path, value, type });
      } else {
        visit(node, path);
      }
    }
  }

  visit(tokens, '');
  return entries;
}

export function setTokenValue(tokens: DesignTokens, path: string, value: string): DesignTokens {
  const parts = path.split('.');
  function setNested(obj: DesignTokens, keys: string[]): DesignTokens {
    const [head, ...rest] = keys;
    if (rest.length === 0) {
      const prev = (obj[head] as Record<string, unknown> | undefined) ?? {};
      return { ...obj, [head]: { ...prev, value } };
    }
    return { ...obj, [head]: setNested((obj[head] as DesignTokens) ?? {}, rest) };
  }
  return setNested(tokens, parts);
}
