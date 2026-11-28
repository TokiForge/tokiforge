import { ColorUtils, indexTokenPaths, type DesignTokens } from '@tokiforge/core/node';

/** Prepare the sRGB color values consumed by the native exporters without altering web outputs. */
export function nativeTokens(tokens: DesignTokens): DesignTokens {
  const copy = structuredClone(tokens);
  for (const [path, token] of indexTokenPaths(copy)) {
    if (token.type !== 'color' && !path.includes('color')) continue;
    const value = token.value;
    let rgb = typeof value === 'string' ? ColorUtils.parseColor(value) : null;
    if (value && typeof value === 'object' && 'colorSpace' in value) {
      const channels = value.components;
      if (value.colorSpace === 'srgb' && Array.isArray(channels) && channels.length === 3 &&
        channels.every(c => typeof c === 'number' && c >= 0 && c <= 1)) {
        rgb = { r: channels[0] * 255, g: channels[1] * 255, b: channels[2] * 255 };
      } else if (typeof value.hex === 'string') {
        rgb = ColorUtils.parseColor(value.hex);
      }
      if (rgb && typeof value.alpha === 'number') rgb.a = value.alpha;
    }
    if (!rgb) throw new Error('Native output requires an sRGB color or hex fallback at ' + path);
    token.value = ColorUtils.rgbToHex(rgb);
    if (rgb.a !== undefined && rgb.a < 1) token.value += Math.round(rgb.a * 255).toString(16).padStart(2, '0');
  }
  return copy;
}
