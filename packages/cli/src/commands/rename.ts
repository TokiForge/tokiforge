import fs from 'node:fs';
import path from 'node:path';
import { TokenParser, indexTokenPaths } from '@tokiforge/core/node';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type RecordNode = { [key: string]: Json };
type Operation = { op: 'add' | 'replace' | 'remove'; path: string; value?: Json };

function record(value: unknown): value is RecordNode {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function leaf(value: unknown): value is RecordNode {
  return record(value) && ('$value' in value || 'value' in value);
}
function parts(name: string) {
  const keys = name.split('.');
  if (keys.some(k => !k || /[{}]/.test(k) || ['__proto__', 'constructor', 'prototype'].includes(k) ||
    (k.startsWith('$') && k !== '$root'))) throw new Error('Invalid token path: ' + name);
  return keys;
}
function parent(tree: RecordNode, keys: string[], create: boolean) {
  let node = tree;
  for (const key of keys.slice(0, -1)) {
    if (!Object.prototype.hasOwnProperty.call(node, key) && create) node[key] = {};
    const child = node[key];
    if (!record(child) || leaf(child)) throw new Error('Expected a group at ' + key);
    node = child;
  }
  return node;
}

function rewrite(value: Json, oldName: string, newName: string, inValue = false): Json {
  if (typeof value === 'string' && inValue) {
    return value.split('{' + oldName + '}').join('{' + newName + '}');
  }
  if (Array.isArray(value)) return value.map(item => rewrite(item, oldName, newName, inValue));
  if (!record(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, child]) => {
    if (key === '$alias' && child === oldName) return [key, newName];
    if (!inValue && key.startsWith('$') && !['$value', '$root'].includes(key)) return [key, child];
    return [key, rewrite(child, oldName, newName, inValue || key === 'value' || key === '$value')];
  }));
}

function patch(before: Json, after: Json, pointer = ''): Operation[] {
  if (before === after) return [];
  if ((record(before) && record(after)) || (Array.isArray(before) && Array.isArray(after))) {
    const left = before as RecordNode;
    const right = after as RecordNode;
    const changes: Operation[] = [];
    for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
      const child = pointer + '/' + key.replace(/~/g, '~0').replace(/\//g, '~1');
      if (!Object.prototype.hasOwnProperty.call(right, key)) changes.push({ op: 'remove', path: child });
      else if (!Object.prototype.hasOwnProperty.call(left, key)) changes.push({ op: 'add', path: child, value: right[key] });
      else changes.push(...patch(left[key], right[key], child));
    }
    return changes;
  }
  return [{ op: 'replace', path: pointer, value: after }];
}

export function previewRename(file: string, oldName: string, newName: string) {
  if (path.extname(file).toLowerCase() !== '.json') throw new Error('Rename previews require a JSON token file.');
  const source = JSON.parse(fs.readFileSync(file, 'utf8')) as RecordNode;
  const previous = indexTokenPaths(TokenParser.parseContent(JSON.stringify(source)));
  if (!previous.has(oldName)) throw new Error('Unknown token: ' + oldName);
  if (previous.has(newName) || newName.startsWith(oldName + '.')) throw new Error('Destination collision: ' + newName);
  const updated = rewrite(source, oldName, newName) as RecordNode;
  const from = parts(oldName), to = parts(newName);
  const oldGroup = parent(updated, from, false);
  const token = oldGroup[from[from.length - 1]];
  if (!leaf(token)) throw new Error('Rename the original definition of ' + oldName);
  const dest = parent(updated, to, true);
  const key = to[to.length - 1];
  if (Object.prototype.hasOwnProperty.call(dest, key)) throw new Error('Destination collision: ' + newName);
  dest[key] = token;
  delete oldGroup[from[from.length - 1]];
  const next = indexTokenPaths(TokenParser.parseContent(JSON.stringify(updated)));
  if (next.size !== previous.size) throw new Error('Rename would change inherited token paths.');
  for (const [name, entry] of previous) {
    const result = next.get(name === oldName ? newName : name);
    if (!result || result.type !== entry.type || JSON.stringify(result.value) !== JSON.stringify(entry.value)) {
      throw new Error('Rename would change the resolved token ' + name);
    }
  }

  const files = [{ file, patch: patch(source, updated) }];
  const usageFile = path.join(path.dirname(file), 'token-usage.json');
  if (fs.existsSync(usageFile)) {
    const usage = JSON.parse(fs.readFileSync(usageFile, 'utf8'));
    if (!Array.isArray(usage)) throw new Error('Expected an array in ' + usageFile);
    const changed = usage.map(pair => {
      const copy = { ...pair };
      for (const field of ['foreground', 'background']) if (copy[field] === oldName) copy[field] = newName;
      return copy;
    });
    const changes = patch(usage, changed);
    if (changes.length) files.push({ file: usageFile, patch: changes });
  }
  return files;
}
