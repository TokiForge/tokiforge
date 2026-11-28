import fs from 'node:fs';
import path from 'node:path';
import postcss, { type Container, type Rule, type AtRule } from 'postcss';
import valueParser from 'postcss-value-parser';
import { TokenParser, TokenExporter, indexTokenPaths } from '@tokiforge/core/node';

interface Declaration {
  location: string;
  property: string;
  value: string;
  references: Set<string>;
  literals: Set<string>;
}

const ignored = new Set(['node_modules', 'dist', 'build', 'coverage', 'tokens.generated', 'test-results', 'playwright-report']);
function cssFiles(paths: string[], generated: Set<string>) {
  const files = new Set<string>();
  function visit(filename: string, explicit: boolean) {
    const stat = fs.lstatSync(filename);
    if (stat.isSymbolicLink()) return;
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(filename, { withFileTypes: true })) {
        if (entry.isDirectory() && (ignored.has(entry.name) || entry.name.startsWith('.'))) continue;
        visit(path.join(filename, entry.name), false);
      }
    } else if (stat.isFile() && /\.css$/i.test(filename) && (explicit || !generated.has(filename))) {
      files.add(filename);
    }
  }
  for (const filename of paths.length ? paths : ['.']) visit(path.resolve(filename), true);
  return [...files].sort();
}

function selector(parent?: Container): string {
  if (!parent) return '(stylesheet)';
  if (parent.type === 'rule') return (parent as Rule).selector;
  if (parent.type === 'atrule') {
    const rule = parent as AtRule;
    return '@' + rule.name + ' ' + rule.params;
  }
  return '(stylesheet)';
}

function inspect(filename: string): Declaration[] {
  const declarations: Declaration[] = [];
  postcss.parse(fs.readFileSync(filename, 'utf8'), { from: filename }).walkDecls(decl => {
    const references = new Set<string>();
    const literals = new Set<string>();
    const parsed = valueParser(decl.value);
    parsed.walk(node => {
      if (node.type === 'word' && !node.value.startsWith('--')) literals.add(node.value);
      if (node.type !== 'function') return true;
      const fn = node.value.toLowerCase();
      if (fn === 'url') return false;
      if (fn === 'var') {
        const first = node.nodes.find(child => child.type !== 'space' && child.type !== 'comment');
        if (first?.type === 'word' && first.value.startsWith('--')) references.add(first.value);
      } else if (/^(rgb|rgba|hsl|hsla|oklab|oklch|lab|lch|color)$/.test(fn)) {
        const literal = valueParser.stringify(node);
        if (!/var\s*\(/i.test(literal)) {
          literals.add(literal);
          return false;
        }
      }
      return true;
    });
    const location = path.relative(process.cwd(), filename) + ':' + decl.source!.start!.line + ' ' + selector(decl.parent);
    declarations.push({ location, property: decl.prop, value: decl.value, literals, references });
  });
  return declarations;
}

function literalKey(value: string) {
  if (/^#[0-9a-f]{3,8}$/i.test(value)) {
    const hex = value.slice(1).toLowerCase();
    return '#' + (hex.length <= 4 ? [...hex].map(c => c + c).join('') : hex);
  }
  return value;
}

type InspectionOptions = { input?: string; prefix?: string };

export function cssFindings(paths: string[], options: InspectionOptions, token?: string): string[] {
  const selectedInput = options.input && path.resolve(options.input);
  const dirs = new Set([selectedInput ? path.dirname(selectedInput) : process.cwd(), process.cwd()]);
  let dir = process.cwd();
  let config: { input?: string; prefix?: string; responsive?: boolean; output?: { css?: string; responsiveCss?: string } } = {};
  for (const candidate of dirs) {
    const file = path.join(candidate, 'tokiforge.config.json');
    if (!fs.existsSync(file)) continue;
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (selectedInput && path.resolve(candidate, parsed.input ?? 'tokens.json') !== selectedInput) continue;
    dir = candidate;
    config = parsed;
    break;
  }
  const input = selectedInput || path.resolve(dir, config.input ?? 'tokens.json');
  const prefix = options.prefix ?? config.prefix ?? 'hf';
  const raw = TokenParser.parse(input, { expandReferences: false });
  const source = indexTokenPaths(raw);
  if (token !== undefined && !source.has(token)) throw new Error('Unknown token: ' + token);
  const resolved = indexTokenPaths(TokenParser.expandReferences(raw));
  const generated = new Set<string>();
  for (const output of [config.output?.css, config.output?.responsiveCss]) {
    if (output) generated.add(path.resolve(dir, output));
  }
  if (config.output?.css && config.responsive !== false && !config.output.responsiveCss) {
    generated.add(path.resolve(dir, path.dirname(config.output.css), 'tokens.responsive.css'));
  }
  const declarations = cssFiles(paths, generated).flatMap(inspect);
  const matches = new Map<string, Set<string>>();
  const dependents = new Map<string, Set<string>>();
  const variable = (name: string) => '--' + TokenExporter.variableKey(name, prefix);
  function add(map: Map<string, Set<string>>, key: string, name: string) {
    const set = map.get(key) ?? new Set<string>();
    set.add(name);
    map.set(key, set);
  }
  const targets = new Set<string>();
  for (const [name, entry] of resolved) {
    const emitted = TokenExporter.flattenTokens({ [name]: entry }, prefix);
    const rawValue = source.get(name)?.value;
    const ref = typeof rawValue === 'string' && /^\{([^{}]+)\}$/.exec(rawValue);
    for (const [key, value] of Object.entries(emitted)) {
      add(matches, literalKey(value), name);
      const cssName = '--' + key;
      if (name === token) targets.add(cssName);
      if (ref) add(dependents, variable(ref[1]) + cssName.slice(variable(name).length), cssName);
    }
  }

  if (token !== undefined) {
    for (const item of declarations) {
      if (!item.property.startsWith('--')) continue;
      for (const ref of item.references) add(dependents, ref, item.property);
    }
    const reachable = new Set(targets);
    for (const name of reachable) {
      for (const next of dependents.get(name) ?? []) reachable.add(next);
    }
    const rows = declarations.flatMap(item => [...item.references].filter(ref => reachable.has(ref))
      .map(ref => item.location + ' · ' + item.property + ' · ' + (targets.has(ref) ? 'direct ' : 'indirect ') + ref));
    return rows;
  }

  const rows: string[] = [];
  for (const item of declarations) {
    if (!item.references.size && matches.has(literalKey(item.value))) item.literals.add(item.value);
    for (const literal of item.literals) {
      const candidates = matches.get(literalKey(literal));
      if (!candidates && !/^(?:#[\da-f]{3,8}$|(?:rgb|rgba|hsl|hsla|oklab|oklch|lab|lch|color)\(|[-+]?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|%|vh|vw|s|ms|deg)$)/i.test(literal)) continue;
      rows.push(item.location + ' · ' + item.property + ': ' + literal + ' → ' +
        (candidates ? [...candidates].sort().join(', ') : '(no exact token match)'));
    }
  }
  return rows;
}

export function inspectCss(paths: string[], options: InspectionOptions, token?: string): string {
  return cssFindings(paths, options, token).join('\n') ||
    (token === undefined ? 'No hard-coded CSS values found.' : 'No CSS usages found.');
}
