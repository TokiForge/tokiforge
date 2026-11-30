import type { DesignTokens } from '@tokiforge/core/runtime';

const PARAM = 'tokens';

/** UTF-8-safe base64 (plain btoa throws on non-Latin1 token descriptions). */
function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

/** Build a shareable playground URL carrying the current tokens. */
export function buildShareUrl(tokens: DesignTokens): string {
  const encoded = encodeBase64(JSON.stringify(tokens));
  return `${window.location.origin}${window.location.pathname}?${PARAM}=${encodeURIComponent(encoded)}`;
}

// Shared values are previewed and can be exported as stylesheet declarations.
const unsafeCssValue = /[;{}\\]|\/\*|\b(?:url|src|image|(?:-webkit-)?image-set)\s*\(/i;

function isTokenData(value: unknown, depth = 0, cssValue = false): boolean {
  if (depth > 64) return false;
  if (typeof value === 'string') return !cssValue || !unsafeCssValue.test(value);
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'boolean' || value === null) return true;
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).every(([key, child]) =>
    !['__proto__', 'constructor', 'prototype'].includes(key) &&
    !(cssValue && (key === 'toString' || key === 'valueOf')) &&
    isTokenData(child, depth + 1, cssValue || key === 'value' || key === '$value')
  );
}

/** Read a supported token tree from a share URL, including legacy plain-btoa links. */
export function readTokensFromUrl(search: string = window.location.search): DesignTokens | null {
  const param = new URLSearchParams(search).get(PARAM);
  if (!param) return null;

  try {
    const binary = atob(param);
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    } catch {
      text = binary;
    }
    const tokens: unknown = JSON.parse(text);
    if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens) || !isTokenData(tokens)) return null;

    return tokens as DesignTokens;
  } catch {
    console.warn('TokiForge: ignoring malformed ?tokens= share parameter');
    return null;
  }
}
