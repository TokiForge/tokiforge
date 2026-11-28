import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { TokenParser } from '@tokiforge/core/node';
import { describeImpact } from './token-impact.mjs';

test('a palette edit reaches checkout in both themes and crosses the contrast threshold', () => {
  const fixture = new URL('../../../examples/storefront/', import.meta.url);
  const before = TokenParser.parseContent(readFileSync(new URL('tokens.json', fixture), 'utf8'), { expandReferences: false });
  const after = structuredClone(before);
  after.palette.brand.value = '#eeeeee';
  const usage = JSON.parse(readFileSync(new URL('token-usage.json', fixture), 'utf8'));
  const report = describeImpact(before, after, usage);
  assert.match(report, /button.background ← color.action.primary ← palette.brand/);
  assert.match(report, /Checkout button \(Light, Dark\)/);
  assert.match(report, /#234c87.*#eeeeee/);
  assert.match(report, /REGRESSION: below AA/);
});
