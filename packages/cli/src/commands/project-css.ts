import { indexTokenPaths, TokenExporter, traceTokenPath, type DesignTokens } from '@tokiforge/core/node';

export interface CssOptions {
  prefix?: string;
  selector?: string;
  layer?: string;
  liveAliases?: boolean | string[];
}

/** Web CSS can retain an alias while all other exporters receive fully resolved values. */
export function projectCSS(raw: DesignTokens, resolved: DesignTokens, options: CssOptions): string {
  if (!options.liveAliases) return TokenExporter.exportCSS(resolved, options);
  const source = indexTokenPaths(raw);
  const result = structuredClone(resolved);
  const output = indexTokenPaths(result);
  const variables = TokenExporter.flattenTokens(resolved, options.prefix ?? 'hf');
  const selected = options.liveAliases === true
    ? [...source].filter(([, token]) => typeof token.value === 'string' && /^\{[^{}]+\}$/.test(token.value)).map(([name]) => name)
    : options.liveAliases;
  if (!Array.isArray(selected)) throw new Error('liveAliases must be true, false or an array of token paths');
  for (const name of selected) {
    const { paths, error } = traceTokenPath(source, name);
    if (error) throw new Error(error);
    if (paths.length < 2) throw new Error('Expected a whole-token alias at ' + name);
    const target = TokenExporter.variableKey(paths[1], options.prefix);
    const ownKey = TokenExporter.variableKey(name, options.prefix);
    if (!(ownKey in variables) || !(target in variables)) {
      throw new Error('Live alias requires a single CSS variable at ' + name + ' and ' + paths[1]);
    }
    output.get(name)!.value = 'var(--' + target + ')';
  }
  return TokenExporter.exportCSS(result, options);
}
