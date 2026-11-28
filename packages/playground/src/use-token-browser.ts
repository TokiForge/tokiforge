import { useMemo } from 'react';
import type { DesignTokens } from '@tokiforge/core/runtime';

import { flattenTokens } from './token-tree';

export type FlatToken = { path: string; value: string; isColor: boolean; type?: string; group: string };

function browserTokens(tokens: DesignTokens): FlatToken[] {
  return flattenTokens(tokens).map(token => {
    const value = String(token.value);
    return {
      path: token.path,
      type: typeof token.type === 'string' ? token.type : undefined,
      value,
      group: token.path.split('.')[0],
      isColor: value.startsWith('#') || value.startsWith('rgb') || value.startsWith('hsl'),
    };
  });
}

export function useTokenBrowser(tokens: DesignTokens, query: string) {
  const flat = useMemo(() => browserTokens(tokens), [tokens]);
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
