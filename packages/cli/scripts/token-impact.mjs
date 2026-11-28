import { ColorUtils, TokenParser, indexTokenPaths as index, traceTokenPath } from '@tokiforge/core/node';

function ratio(leaves, usage) {
  const fg = leaves.get(usage.foreground)?.value;
  const bg = leaves.get(usage.background)?.value;
  return typeof fg === 'string' && typeof bg === 'string' ? ColorUtils.getContrastRatio(fg, bg) : 0;
}

export function describeImpact(before, after, usage = []) {
  const oldRaw = index(before);
  const newRaw = index(after);
  const oldValues = index(TokenParser.expandReferences(before));
  const newValues = index(TokenParser.expandReferences(after));
  const changed = new Set();
  const lines = [];
  for (const path of new Set([...oldValues.keys(), ...newValues.keys()])) {
    const old = oldValues.get(path);
    const next = newValues.get(path);
    if (JSON.stringify(old) === JSON.stringify(next) &&
        JSON.stringify(oldRaw.get(path)) === JSON.stringify(newRaw.get(path))) continue;
    changed.add(path);
    const source = next ? newRaw : oldRaw;
    lines.push(traceTokenPath(source, path).paths.join(' ← ') + ': ' + (JSON.stringify(old?.value) ?? '(added)') +
      ' → ' + (JSON.stringify(next?.value) ?? '(removed)'));
  }
  for (const pair of usage) {
    if (!changed.has(pair.foreground) && !changed.has(pair.background)) continue;
    const previous = ratio(oldValues, pair);
    const current = ratio(newValues, pair);
    const format = value => value ? value.toFixed(2) + ':1' : 'unavailable';
    const regression = previous >= 4.5 && current > 0 && current < 4.5;
    lines.push(pair.component + ' (' + pair.themes.join(', ') + ') · ' + pair.foreground + ' on ' +
      pair.background + ' · ' + format(previous) + ' → ' + format(current) +
      (regression ? ' · REGRESSION: below AA for normal text' : ''));
  }
  return lines.length ? lines.join('\n') : 'No token changes.';
}
