import type { DesignTokens } from '@tokiforge/core/runtime';

export const defaultTokens: DesignTokens = {
  color: {
    primary: { value: '#fb7185', type: 'color' },
    secondary: { value: '#38bdf8', type: 'color' },
    success: { value: '#4ade80', type: 'color' },
    warning: { value: '#fbbf24', type: 'color' },
    danger: { value: '#f87171', type: 'color' },
    text: {
      primary: { value: '#fafafa', type: 'color' },
      secondary: { value: '#a1a1aa', type: 'color' },
      muted: { value: '#71717a', type: 'color' },
    },
    background: {
      base: { value: '#09090b', type: 'color' },
      raised: { value: '#111113', type: 'color' },
      card: { value: '#18181b', type: 'color' },
    },
    border: {
      default: { value: '#27272a', type: 'color' },
      brand: { value: 'rgba(251,113,133,0.4)', type: 'color' },
    },
  },
  typography: {
    fontFamily: {
      sans: { value: "'Plus Jakarta Sans', system-ui, sans-serif", type: 'fontFamily' },
      mono: { value: "'JetBrains Mono', ui-monospace, monospace", type: 'fontFamily' },
    },
    fontSize: {
      xs: { value: '0.75rem', type: 'dimension' },
      sm: { value: '0.8125rem', type: 'dimension' },
      md: { value: '0.875rem', type: 'dimension' },
      lg: { value: '1.0625rem', type: 'dimension' },
      xl: { value: '1.25rem', type: 'dimension' },
      '2xl': { value: '1.5rem', type: 'dimension' },
      '3xl': { value: '2rem', type: 'dimension' },
    },
    fontWeight: {
      regular: { value: '400', type: 'fontWeight' },
      medium: { value: '500', type: 'fontWeight' },
      semibold: { value: '600', type: 'fontWeight' },
      bold: { value: '700', type: 'fontWeight' },
    },
    lineHeight: {
      tight: { value: '1.2', type: 'custom' },
      normal: { value: '1.5', type: 'custom' },
      relaxed: { value: '1.7', type: 'custom' },
    },
  },
  spacing: {
    '1': { value: '0.25rem', type: 'dimension' },
    '2': { value: '0.5rem', type: 'dimension' },
    '3': { value: '0.75rem', type: 'dimension' },
    '4': { value: '1rem', type: 'dimension' },
    '5': { value: '1.25rem', type: 'dimension' },
    '6': { value: '1.5rem', type: 'dimension' },
    '8': { value: '2rem', type: 'dimension' },
    '10': { value: '2.5rem', type: 'dimension' },
    '12': { value: '3rem', type: 'dimension' },
  },
  radius: {
    sm: { value: '6px', type: 'dimension' },
    md: { value: '8px', type: 'dimension' },
    lg: { value: '10px', type: 'dimension' },
    xl: { value: '12px', type: 'dimension' },
    full: { value: '9999px', type: 'dimension' },
  },
  shadow: {
    sm: { value: '0 1px 2px rgba(0,0,0,0.35)', type: 'custom' },
    md: { value: '0 8px 20px rgba(0,0,0,0.28)', type: 'custom' },
    lg: { value: '0 16px 40px rgba(0,0,0,0.35)', type: 'custom' },
  },
};
