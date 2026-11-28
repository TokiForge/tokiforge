import type { DesignTokens, TokenValue } from './types';

export function indexTokenPaths(tokens: DesignTokens): Map<string, TokenValue> {
  const leaves = new Map<string, TokenValue>();
  function visit(node: unknown, path: string) {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return;
    if ('value' in node) {
      leaves.set(path, node as TokenValue);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith('$') || key === '$root') visit(child, path ? path + '.' + key : key);
    }
  }
  visit(tokens, '');
  return leaves;
}

export function traceTokenPath(leaves: Map<string, TokenValue>, start: string): { paths: string[]; error?: string } {
  const chain: string[] = [];
  const seen = new Set<string>();
  let path = start;
  while (!seen.has(path)) {
    seen.add(path);
    chain.push(path);
    const node = leaves.get(path);
    if (!node) return { paths: chain, error: 'Unknown token: ' + chain.join(' → ') };
    const reference = typeof node.value === 'string' && /^\{([^{}]+)\}$/.exec(node.value);
    if (!reference) return { paths: chain };
    path = reference[1];
  }
  chain.push(path);
  return { paths: chain, error: 'Circular alias: ' + chain.join(' → ') };
}
