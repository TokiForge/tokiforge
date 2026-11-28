import { ValidationError } from './types';

type Group = Record<string, unknown>;
function isGroup(value: unknown): value is Group {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    !('value' in value) && !('$value' in value);
}

function merge(base: Group, local: Group): Group {
  return Object.fromEntries([...Object.entries(base), ...Object.entries(local).map(([key, value]) => {
    const inherited = Object.prototype.hasOwnProperty.call(base, key) ? base[key] : undefined;
    return [key, isGroup(inherited) && isGroup(value) ? merge(inherited, value) : value];
  })]);
}

/** Resolve local group references before inheriting group-level types. */
export function resolveGroups(root: Group): Group {
  const active = new Set<Group>();
  const cache = new WeakMap<Group, Group>();
  function resolve(group: Group, path: string[]): Group {
    const location = [...path, '$extends'].join('.');
    if (active.has(group)) throw new ValidationError('Circular group inheritance at ' + location, location);
    const cached = cache.get(group);
    if (cached) return cached;
    active.add(group);
    const entries = Object.entries(group).filter(([key]) => key !== '$extends');
    let result = Object.fromEntries(entries.map(([key, value]) => [
      key, !key.startsWith('$') && isGroup(value) ? resolve(value, [...path, key]) : value,
    ]));
    if ('$extends' in group) {
      const ref = group.$extends;
      const match = typeof ref === 'string' && /^\{([^{}]+)\}$/.exec(ref);
      if (!match) throw new ValidationError('Expected a local group reference at ' + location, location);
      const parts = match[1].split('.');
      let target: unknown = root;
      for (const part of parts) target = isGroup(target) && Object.prototype.hasOwnProperty.call(target, part) ? target[part] : undefined;
      if (!isGroup(target)) throw new ValidationError('Unknown group ' + ref + ' at ' + location, location);
      result = merge(resolve(target, parts), result);
    }
    active.delete(group);
    cache.set(group, result);
    return result;
  }
  return resolve(root, []);
}
