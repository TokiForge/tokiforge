import { generateOutput } from '../export-output';
import { flattenTokens } from '../token-tree';
import { copyText } from '../copy-text';
import { useState, useMemo } from 'react';
import type { DesignTokens } from '@tokiforge/core/runtime';

type ExportTarget = { id: string; icon: string; name: string; ext: string; desc: string; color: string; };

const TARGETS: ExportTarget[] = [
  { id: 'css',     icon: '🎨', name: 'CSS Variables',   ext: '.css',   desc: 'Custom properties',       color: 'rgba(6,182,212,0.15)'   },
  { id: 'scss',    icon: '💅', name: 'SCSS Variables',  ext: '.scss',  desc: 'Sass/SCSS variables',      color: 'rgba(245,158,11,0.15)'  },
  { id: 'tailwind',icon: '🌬️', name: 'Tailwind Config', ext: '.js',    desc: 'tailwind.config.js',       color: 'rgba(6,182,212,0.12)'   },
  { id: 'json',    icon: '📋', name: 'JSON Tokens',     ext: '.json',  desc: 'Design Tokens W3C format', color: 'rgba(124,58,237,0.15)'  },
  { id: 'ts',      icon: '💻', name: 'TypeScript',      ext: '.ts',    desc: 'TS constants + types',     color: 'rgba(59,130,246,0.15)'  },
  { id: 'react',   icon: '⚛️', name: 'React Theme',     ext: '.tsx',   desc: 'React context provider',   color: 'rgba(99,179,237,0.15)'  },
  { id: 'flutter', icon: '🐦', name: 'Flutter Tokens',  ext: '.dart',  desc: 'Dart constants',           color: 'rgba(2,132,199,0.15)'   },
  { id: 'swift',   icon: '🍎', name: 'SwiftUI',         ext: '.swift', desc: 'Swift Color/Font tokens',  color: 'rgba(239,68,68,0.12)'   },
];

interface Props { tokens: DesignTokens; toast: (m: string, t?: 'success' | 'error' | 'info') => void; }

export default function ExportPanel({ tokens, toast }: Props) {
  const [selected, setSelected] = useState('css');
  const flat = useMemo(() => flattenTokens(tokens), [tokens]);
  const code = useMemo(() => generateOutput(tokens, selected, flat), [tokens, selected, flat]);
  const target = TARGETS.find(t => t.id === selected) ?? TARGETS[0];

  function copyCode() {
    return copyText(code, toast, 'Code copied to clipboard!');
  }

  function downloadFile() {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tokiforge-tokens${target.ext}`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Downloaded tokens${target.ext}`, 'success');
  }

  const totalTokens = flat.length;
  const colorCount  = useMemo(
    () => flat.filter(t => t.type === 'color' || String(t.value).startsWith('#')).length,
    [flat]
  );

  return (
    <div style={{ padding: '2rem', maxWidth: 1000, margin: '0 auto' }}>
      <div className="tf-page-header" style={{ padding: '0 0 1.5rem', border: 'none', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="tf-page-title">📦 Multi-Framework Export</h1>
          <p className="tf-page-subtitle">Export your design tokens to any framework or platform</p>
        </div>
      </div>

      {/* Target Grid */}
      <div className="tf-export-grid" style={{ marginBottom: '1.5rem' }}>
        {TARGETS.map(t => (
          <div
            key={t.id}
            className={`tf-export-target${selected === t.id ? ' selected' : ''}`}
            style={{ borderColor: selected === t.id ? 'var(--tf-brand-light)' : undefined }}
            onClick={() => setSelected(t.id)}
          >
            <div className="tf-export-target-icon">{t.icon}</div>
            <div className="tf-export-target-name">{t.name}</div>
            <div className="tf-export-target-desc">{t.ext} · {t.desc}</div>
            {selected === t.id && <span className="tf-badge tf-badge-brand" style={{ fontSize: '0.5625rem' }}>Selected</span>}
          </div>
        ))}
      </div>

      {/* Code Output */}
      <div className="tf-code-block">
        <div className="tf-code-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '1rem' }}>{target.icon}</span>
            <span className="tf-code-lang">{target.name} — {target.ext}</span>
            <span className="tf-badge tf-badge-success" style={{ fontSize: '0.5625rem' }}>Ready</span>
          </div>
          <div style={{ display: 'flex', gap: '0.375rem' }}>
            <button className="tf-btn tf-btn-ghost tf-btn-sm" onClick={copyCode}>📋 Copy</button>
            <button className="tf-btn tf-btn-primary tf-btn-sm" onClick={downloadFile}>⬇ Download</button>
          </div>
        </div>
        <div className="tf-code-body" style={{ maxHeight: 420, overflowY: 'auto', fontSize: '0.8125rem', lineHeight: 1.7 }}>
          <code style={{ color: 'var(--tf-text-code)' }}>{code}</code>
        </div>
      </div>

      {/* Export info */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '0.75rem', marginTop: '1.5rem' }}>
        {[
          { label: 'Total Tokens', value: totalTokens,                          icon: '🪙' },
          { label: 'Color Tokens', value: colorCount,                           icon: '🎨' },
          { label: 'Output Size',  value: `${(code.length / 1024).toFixed(1)} KB`, icon: '📦' },
          { label: 'Export Format',value: target.name,                          icon: target.icon },
        ].map(s => (
          <div className="tf-stat-card" key={s.label}>
            <div style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>{s.icon}</div>
            <div className="tf-stat-value" style={{ fontSize: '1.25rem' }}>{s.value}</div>
            <div className="tf-stat-label">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
