import fs from 'node:fs';
import path from 'node:path';
import { indexTokenPaths, traceTokenPath, TokenParser } from '@tokiforge/core/node';

export function projectInput(input?: string): string {
  if (input) return path.resolve(input);
  const config = 'tokiforge.config.json';
  return path.resolve(fs.existsSync(config) ? JSON.parse(fs.readFileSync(config, 'utf8')).input ?? 'tokens.json' : 'tokens.json');
}

export function describeToken(name: string, file: string) {
  const raw = TokenParser.parse(file, { expandReferences: false });
  const { paths, error } = traceTokenPath(indexTokenPaths(raw), name);
  if (error) throw new Error(error);
  const value = indexTokenPaths(TokenParser.expandReferences(raw)).get(name)!.value;
  return { token: name, chain: paths, value, source: file };
}

export function explainToken(name: string, file: string): string {
  const { chain, value } = describeToken(name, file);
  return [chain.join(' → '), 'Value: ' + JSON.stringify(value), 'Source: ' + file].join('\n');
}
