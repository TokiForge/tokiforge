import { useMemo } from 'react';
import type { DesignTokens } from '@tokiforge/core/runtime';

export function setTokenValue(tokens: DesignTokens, path: string, value: string): DesignTokens {
  const parts = path.split('.');
  function setNested(obj: DesignTokens, keys: string[]): DesignTokens {
    const [head, ...rest] = keys;
    if (rest.length === 0) {
      const prev = (obj[head] as Record<string, unknown> | undefined) ?? {};
      return { ...obj, [head]: { ...prev, value } };
    }
    return { ...obj, [head]: setNested(((obj[head] as DesignTokens) ?? {}) as DesignTokens, rest) };
  }
  return setNested(tokens, parts);
}

export type FlatToken = { path: string; value: string; isColor: boolean; type?: string; group: string };

function flattenTokens(obj: DesignTokens, prefix = ''): FlatToken[] {
  const out: FlatToken[] = [];
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const node = val as Record<string, unknown>;
    if ('value' in node) {
      const value = String(node.value);
      out.push({
        path,
        value,
        type: typeof node.type === "string" ? node.type : undefined,
        isColor: value.startsWith('#') || value.startsWith('rgb') || value.startsWith('hsl'),
        group: path.split('.')[0],
      });
    } else {
      out.push(...flattenTokens(val as DesignTokens, path));
    }
  }
  return out;
}

export function useTokenBrowser(tokens: DesignTokens, query: string) {
  const flat = useMemo(() => flattenTokens(tokens), [tokens]);
  const groups = useMemo(() => {
    const search = query.toLowerCase();
    const map = new Map<string, FlatToken[]>();
    for (const t of flat) {
      if (!t.path.toLowerCase().includes(search) && !t.value.toLowerCase().includes(search)) continue;
      const list = map.get(t.group) ?? [];
      list.push(t);
      map.set(t.group, list);
    }
    return [...map.entries()];
  }, [flat, query]);
  return { flat, groups };
}
