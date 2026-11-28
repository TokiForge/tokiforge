import harbor from '../../../examples/storefront/tokens.json';
import orchard from '../../../examples/storefront/orchard/tokens.json';

export const brands = { Harbor: harbor, Orchard: orchard };
export type Brand = keyof typeof brands;
export type Tokens = typeof harbor;
export interface Snapshot {
  id: string;
  name: string;
  brand: Brand;
  savedAt: string;
  tokens: Tokens;
}
const prefix = 'tokiforge.storefront.snapshot.v1.';

export function resolveColor(tokens: Tokens, path: string): string {
  const visited = new Set<string>();
  while (!visited.has(path)) {
    visited.add(path);
    let node: unknown = tokens;
    for (const key of path.split('.')) {
      if (!node || typeof node !== 'object' || !Object.prototype.hasOwnProperty.call(node, key)) throw new Error('Missing color: ' + path);
      node = (node as Record<string, unknown>)[key];
    }
    const value = (node as { $value?: string })?.$value;
    if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) return value;
    const alias = typeof value === 'string' && /^\{([^{}]+)\}$/.exec(value);
    if (!alias) throw new Error('Invalid color: ' + path);
    path = alias[1];
  }
  throw new Error('Circular color reference: ' + path);
}

export function readSnapshots(): Snapshot[] {
  const snapshots: Snapshot[] = [];
  try {
    for (const key of Object.keys(localStorage).filter(key => key.startsWith(prefix))) {
      try {
        const item = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (!item || key !== prefix + item.id || !Object.prototype.hasOwnProperty.call(brands, item.brand) ||
          typeof item.name !== 'string' || typeof item.savedAt !== 'string') continue;
        for (const path of ['color.action.primary', 'button.background', 'button.text']) resolveColor(item.tokens, path);
        snapshots.push(item);
      } catch { /* Skip a damaged entry and keep the other snapshots available. */ }
    }
  } catch { /* Storage may be disabled. */ }
  return snapshots.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export function saveSnapshot(brand: Brand, name: string, tokens: Tokens): Snapshot {
  const snapshot = { id: crypto.randomUUID(), brand, name: name.trim(), savedAt: new Date().toISOString(), tokens };
  localStorage.setItem(prefix + snapshot.id, JSON.stringify(snapshot));
  return snapshot;
}
