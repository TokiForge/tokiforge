import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { TokenParser } from '@tokiforge/core/node';
import { describeImpact } from './token-impact.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const base = git('merge-base', process.argv[2], 'HEAD').trim();
const files = git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD', '--',
  ':(glob)**/tokens.json', ':(glob)**/tokens.yaml', ':(glob)**/tokens.yml', ':(glob)examples/**/tokens*.json').split('\0').filter(Boolean);
function read(ref, file) {
  return git('ls-tree', '-z', ref, '--', file) ? git('show', ref + ':' + file) : null;
}
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
console.log('## Design token changes');
for (const file of files) {
  const format = /\.ya?ml$/.test(file) ? 'yaml' : 'json';
  const parse = ref => TokenParser.parseContent(read(ref, file) ?? '{}', { format, expandReferences: false });
  const manifest = path.posix.join(path.posix.dirname(file), 'token-usage.json');
  const usage = JSON.parse(read('HEAD', manifest) ?? read(base, manifest) ?? '[]');
  console.log('<h3>' + escape(file) + '</h3>');
  console.log('<pre>' + escape(describeImpact(parse(base), parse('HEAD'), usage)) + '</pre>');
}
