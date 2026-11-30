import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense, type ReactNode } from 'react';
import { TokenExporter } from '@tokiforge/core/runtime';
import type { DesignTokens } from '@tokiforge/core/runtime';
import { readTokensFromUrl } from './share-url';
import { defaultTokens } from './default-tokens';
import { setTokenValue } from './token-tree';
import { useTokenBrowser } from './use-token-browser';
import './App.css';

export { defaultTokens };

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (error) {
      console.error('Dynamic import failed:', error);
      const hasReloaded = sessionStorage.getItem('tf-import-reload-attempted');
      if (!hasReloaded) {
        sessionStorage.setItem('tf-import-reload-attempted', 'true');
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });
}

const AIGenerator = lazyWithRetry(() => import('./panels/AIGenerator'));
const VisualEditor = lazyWithRetry(() => import('./panels/VisualEditor'));
const TokenManager = lazyWithRetry(() => import('./panels/TokenManager'));
const ExportPanel = lazyWithRetry(() => import('./panels/ExportPanel'));
const AccessibilityPanel = lazyWithRetry(() => import('./panels/AccessibilityPanel'));
const AnalyticsPanel = lazyWithRetry(() => import('./panels/AnalyticsPanel'));
const CollabPanel = lazyWithRetry(() => import('./panels/CollabPanel'));
const StorefrontPanel = lazyWithRetry(() => import('./panels/StorefrontPanel'));
const ComponentsPanel = lazyWithRetry(() => import('./panels/ComponentsPanel'));
const FigmaPanel = lazyWithRetry(() => import('./panels/FigmaPanel'));
const SettingsPanel = lazyWithRetry(() => import('./panels/SettingsPanel'));

type PanelId =
  | 'storefront'
  | 'home'
  | 'ai'
  | 'editor'
  | 'tokens'
  | 'export'
  | 'a11y'
  | 'analytics'
  | 'collab'
  | 'components'
  | 'figma'
  | 'settings';

type IconName = 'search' | 'sun' | 'moon' | 'more';

const TABS: Array<{ id: PanelId; label: string }> = [
  { id: 'home', label: 'Playground' },
  { id: 'storefront', label: 'Storefront' },
  { id: 'editor', label: 'Editor' },
  { id: 'ai', label: 'AI' },
  { id: 'components', label: 'Components' },
  { id: 'a11y', label: 'A11y' },
  { id: 'export', label: 'Export' },
  { id: 'analytics', label: 'Analytics' },
];

const MORE_TABS: Array<{ id: PanelId; label: string }> = [
  { id: 'tokens', label: 'Token Manager' },
  { id: 'figma', label: 'Figma Sync' },
  { id: 'collab', label: 'Collaboration' },
  { id: 'settings', label: 'Settings' },
];

const PALETTE_COMMANDS = [
  ...TABS.map((t) => ({ label: `Open ${t.label}`, desc: t.label, panel: t.id })),
  ...MORE_TABS.map((t) => ({ label: `Open ${t.label}`, desc: t.label, panel: t.id })),
];

function Icon({ name }: { name: IconName }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'search') {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4 4" />
      </svg>
    );
  }
  if (name === 'sun') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
      </svg>
    );
  }
  if (name === 'moon') {
    return (
      <svg {...common}>
        <path d="M18 14.5A7.5 7.5 0 1 1 9.5 6 6 6 0 0 0 18 14.5z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function tokenValue(tokens: DesignTokens, path: string, fallback: string): string {
  const parts = path.split('.');
  let cur: unknown = tokens;
  for (const p of parts) {
    if (!cur || typeof cur !== 'object') return fallback;
    cur = (cur as Record<string, unknown>)[p];
  }
  if (cur && typeof cur === 'object' && 'value' in (cur as object)) {
    return String((cur as { value: unknown }).value);
  }
  return fallback;
}

function PanelLoader() {
  return (
    <div style={{ height: '100%', display: 'grid', placeItems: 'center', gap: 10 }}>
      <div className="tf-spinner" />
      <span style={{ color: 'var(--tf-text-3)', fontSize: 13 }}>Loading…</span>
    </div>
  );
}

function CommandPalette({ onClose, onNav }: { onClose: () => void; onNav: (p: PanelId) => void }) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(0);
  const filtered = PALETTE_COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowDown') setFocused((f) => Math.min(f + 1, filtered.length - 1));
      if (e.key === 'ArrowUp') setFocused((f) => Math.max(f - 1, 0));
      if (e.key === 'Enter' && filtered[focused]) {
        onNav(filtered[focused].panel);
        onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filtered, focused, onClose, onNav]);

  return (
    <div className="tf-palette-backdrop" onClick={onClose} role="presentation">
      <div className="tf-palette" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <input
          className="tf-palette-input"
          autoFocus
          placeholder="Go to…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFocused(0);
          }}
        />
        <div className="tf-palette-results">
          <div className="tf-palette-group-label">Pages</div>
          {filtered.map((cmd, i) => (
            <div
              key={cmd.label}
              className={`tf-palette-item${i === focused ? ' focused' : ''}`}
              onClick={() => {
                onNav(cmd.panel);
                onClose();
              }}
              onMouseEnter={() => setFocused(i)}
            >
              <span className="tf-palette-item-label">{cmd.label}</span>
              <span className="tf-palette-item-desc">{cmd.desc}</span>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--tf-text-3)', fontSize: 13 }}>No results</div>
          )}
        </div>
      </div>
    </div>
  );
}

function Workbench({
  tokens,
  setTokens,
  toast,
}: {
  tokens: DesignTokens;
  setTokens: (t: DesignTokens) => void;
  toast: (m: string, t?: 'success' | 'error' | 'info') => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>('color.primary');
  const [draft, setDraft] = useState(() => tokenValue(tokens, 'color.primary', '#fb7185'));

  const { flat, groups } = useTokenBrowser(tokens, query);

  useEffect(() => {
    setDraft(tokenValue(tokens, selected, ''));
  }, [selected, tokens]);

  const primary = tokenValue(tokens, 'color.primary', '#fb7185');
  const secondary = tokenValue(tokens, 'color.secondary', '#38bdf8');
  const text = tokenValue(tokens, 'color.text.primary', '#fafafa');
  const muted = tokenValue(tokens, 'color.text.secondary', '#a1a1aa');
  const card = tokenValue(tokens, 'color.background.card', '#18181b');
  const radius = tokenValue(tokens, 'radius.md', '8px');
  const colors = useMemo(() => flat.filter((t) => t.isColor).slice(0, 12), [flat]);

  function applyEdit() {
    setTokens(setTokenValue(tokens, selected, draft));
    toast('Token updated', 'success');
  }

  return (
    <div className="tf-bench">
      <aside className="tf-bench-side">
        <div className="tf-bench-side-head">
          <h2>Tokens</h2>
          <span>{flat.length}</span>
        </div>
        <div className="tf-bench-search">
          <input
            className="tf-input"
            aria-label="Filter tokens"
            placeholder="Filter tokens"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="tf-bench-list">
          {groups.length === 0 && <p className="tf-empty-results" role="status">No matching tokens</p>}
          {groups.map(([group, items]) => (
            <div className="tf-group" key={group}>
              <div className="tf-group-title">{group}</div>
              {items.map((t) => (
                <button
                  key={t.path}
                  type="button"
                  className={`tf-token${selected === t.path ? ' selected' : ''}`}
                  aria-pressed={selected === t.path}
                  onClick={() => setSelected(t.path)}
                >
                  {t.isColor ? (
                    <span className="tf-color-dot" style={{ background: t.value }} />
                  ) : (
                    <span className="tf-color-dot" style={{ background: 'var(--tf-line)' }} />
                  )}
                  <span className="tf-token-name">{t.path}</span>
                  <span className="tf-token-val">{t.value}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </aside>

      <section className="tf-bench-canvas">
        <div className="tf-bench-canvas-head">
          <div>
            <h2>Live preview</h2>
            <p>Changes apply instantly to this canvas.</p>
          </div>
          <span className="tf-badge">runtime</span>
        </div>

        <div className="tf-bench-canvas-body">
          <div className="tf-preview-block">
            <h3>Buttons</h3>
            <div className="tf-preview-row">
              <button className="tf-preview-btn" style={{ background: primary, color: '#fff', borderRadius: radius }}>
                Primary
              </button>
              <button
                className="tf-preview-btn"
                style={{ background: secondary, color: '#0a0a0a', borderRadius: radius }}
              >
                Secondary
              </button>
              <button
                className="tf-preview-btn"
                style={{
                  background: 'transparent',
                  color: primary,
                  border: `1px solid ${primary}`,
                  borderRadius: radius,
                }}
              >
                Outline
              </button>
              <button
                className="tf-preview-btn"
                style={{
                  background: 'transparent',
                  color: muted,
                  border: '1px solid var(--tf-line)',
                  borderRadius: radius,
                }}
              >
                Ghost
              </button>
            </div>
          </div>

          <div className="tf-preview-block">
            <h3>Surfaces</h3>
            <div className="tf-preview-row">
              <div className="tf-preview-card" style={{ background: card, color: text, borderColor: 'var(--tf-line)' }}>
                <h4>Card surface</h4>
                <p style={{ color: muted }}>Typography and background tokens drive this block.</p>
              </div>
              <div className="tf-preview-card" style={{ background: card, color: text, borderColor: primary }}>
                <h4 style={{ color: primary }}>Accent border</h4>
                <p style={{ color: muted }}>Uses color.primary for emphasis.</p>
              </div>
            </div>
          </div>

          <div className="tf-preview-block">
            <h3>Palette</h3>
            <div className="tf-swatch-row">
              {colors.map((c) => (
                <button
                  key={c.path}
                  type="button"
                  className="tf-swatch tf-tooltip"
                  data-tip={`${c.path}: ${c.value}`}
                  style={{ background: c.value }}
                  onClick={() => setSelected(c.path)}
                  aria-label={c.path}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="tf-edit-bar">
          <label>
            <span className="hint">{selected}</span>
            <input
              className="tf-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyEdit();
              }}
            />
          </label>
          <button className="tf-btn tf-btn-primary" type="button" onClick={applyEdit}>
            Apply
          </button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [tokens, setTokens] = useState<DesignTokens>(() => readTokensFromUrl() ?? defaultTokens);
  const [activePanel, setActivePanel] = useState<PanelId>('home');
  const [palette, setPalette] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toasts, setToasts] = useState<Array<{ id: number; msg: string; type: 'success' | 'error' | 'info' }>>([]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'tokiforge-theme';
    style.setAttribute('data-tokiforge-runtime', '');
    style.textContent = ':root {}';
    document.head.appendChild(style);

    const rule = style.sheet?.cssRules[0] as CSSStyleRule | undefined;
    if (rule) {
      for (const [name, value] of Object.entries(TokenExporter.flattenTokens(tokens))) {
        rule.style.setProperty('--' + name, value);
      }
    }
    window.dispatchEvent(new CustomEvent('tokiforge:theme-change', {
      detail: { theme: 'current', tokens },
    }));
    return () => style.remove();
  }, [tokens]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setPalette((p) => !p);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    sessionStorage.removeItem('tf-import-reload-attempted');
  }, []);

  const toast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  function renderPanel(): ReactNode {
    if (activePanel === 'home') {
      return <Workbench tokens={tokens} setTokens={setTokens} toast={toast} />;
    }
    return (
      <div className="tf-main-scroll">
        <Suspense fallback={<PanelLoader />}>
          {activePanel === 'ai' && <AIGenerator tokens={tokens} setTokens={setTokens} toast={toast} />}
          {activePanel === 'editor' && <VisualEditor tokens={tokens} setTokens={setTokens} toast={toast} />}
          {activePanel === 'tokens' && <TokenManager tokens={tokens} setTokens={setTokens} toast={toast} />}
          {activePanel === 'export' && <ExportPanel tokens={tokens} toast={toast} />}
          {activePanel === 'a11y' && <AccessibilityPanel tokens={tokens} toast={toast} />}
          {activePanel === 'analytics' && <AnalyticsPanel tokens={tokens} />}
          {activePanel === 'collab' && <CollabPanel toast={toast} />}
          {activePanel === 'storefront' && <StorefrontPanel />}
          {activePanel === 'components' && <ComponentsPanel tokens={tokens} />}
          {activePanel === 'figma' && <FigmaPanel tokens={tokens} toast={toast} />}
          {activePanel === 'settings' && <SettingsPanel theme={theme} setTheme={setTheme} toast={toast} />}
        </Suspense>
      </div>
    );
  }

  const activeInMore = MORE_TABS.some((t) => t.id === activePanel);

  return (
    <div className="tf-app">
      <header className="tf-header">
        <a
          className="tf-brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePanel('home');
          }}
        >
          <span className="tf-brand-mark">TF</span>
          <span className="tf-brand-name">TokiForge</span>
        </a>

        <nav className="tf-tabs" aria-label="Primary">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`tf-tab${activePanel === tab.id ? ' active' : ''}`}
              onClick={() => setActivePanel(tab.id)}
            >
              {tab.label}
            </button>
          ))}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className={`tf-tab${activeInMore ? ' active' : ''}`}
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
            >
              More
            </button>
            {moreOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  minWidth: 180,
                  background: 'var(--tf-bg-card)',
                  border: '1px solid var(--tf-line)',
                  borderRadius: 10,
                  padding: 6,
                  zIndex: 30,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.3)',
                }}
              >
                {MORE_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className="tf-tab"
                    style={{ width: '100%', justifyContent: 'flex-start', display: 'flex' }}
                    onClick={() => {
                      setActivePanel(tab.id);
                      setMoreOpen(false);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="tf-header-actions">
          <button className="tf-icon-btn" type="button" onClick={() => setPalette(true)} aria-label="Search (Ctrl+K)" title="Ctrl+K">
            <Icon name="search" />
          </button>
          <button
            className="tf-icon-btn"
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label="Toggle theme"
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <button className="tf-btn tf-btn-primary tf-btn-sm" type="button" onClick={() => setActivePanel('export')}>
            Export
          </button>
        </div>
      </header>

      <main className="tf-main">{renderPanel()}</main>

      {palette && (
        <CommandPalette
          onClose={() => setPalette(false)}
          onNav={(p) => {
            setActivePanel(p);
            setPalette(false);
          }}
        />
      )}

      <div className="tf-toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`tf-toast tf-toast-${t.type}`}>
            <span className="tf-toast-msg">{t.msg}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
