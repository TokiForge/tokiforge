import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { TokenExporter } from '@tokiforge/core/runtime';
import type { ThemeConfig, DesignTokens } from '@tokiforge/core/runtime';

export interface TokiForgeOptions {
  config: ThemeConfig;
  /** Write one CSS file per theme under `cssOutputDir` */
  generateStaticCSS?: boolean;
  /** Directory relative to the project root (default: `public/tokiforge`) */
  cssOutputDir?: string;
  /** CSS variable prefix (default: `hf`) */
  prefix?: string;
  /** localStorage / cookie key for the selected theme */
  storageKey?: string;
  /** Follow OS color scheme when no persisted theme exists */
  watchSystemTheme?: boolean;
}

function resolveProjectRoot(root: URL | string): string {
  if (typeof root === 'string') return root;
  return fileURLToPath(root);
}

export default function tokiforge(options: TokiForgeOptions): AstroIntegration {
  const prefix = options.prefix ?? 'hf';
  const storageKey = options.storageKey ?? 'tokiforge-theme';
  const cssOutputDir = options.cssOutputDir ?? 'public/tokiforge';
  const watchSystemTheme = options.watchSystemTheme ?? false;

  return {
    name: '@tokiforge/astro',
    hooks: {
      'astro:config:setup': ({ injectScript }) => {
        injectScript(
          'page',
          `
          import { ThemeController, ThemeRuntime } from '@tokiforge/core/runtime';

          const config = ${JSON.stringify(options.config)};
          const controller = new ThemeController(config, {
            selector: ':root',
            prefix: ${JSON.stringify(prefix)},
            storageKey: ${JSON.stringify(storageKey)},
            persist: true,
            watchSystemTheme: ${JSON.stringify(watchSystemTheme)},
            runtime: new ThemeRuntime(config),
          });

          controller.init();

          // Compat surface for existing docs that call applyTheme(name, selector, prefix)
          const api = Object.assign(controller, {
            applyTheme(themeName) {
              controller.setTheme(themeName);
              return Promise.resolve();
            },
          });

          window.__tokiforge = api;
        `
        );
      },

      'astro:config:done': ({ config }) => {
        if (!options.generateStaticCSS) return;

        const outDir = path.resolve(resolveProjectRoot(config.root), cssOutputDir);
        const files = new Map<string, string>();
        const filenames = new Set<string>();
        for (const theme of options.config.themes) {
          const name = theme.name;
          const filename = name + '.css';
          const normalized = filename.normalize('NFC').toLowerCase();
          const stem = name.split('.')[0].trimEnd();
          if (
            !/^[\p{L}\p{M}\p{N}_ .-]+$/u.test(name) ||
            name !== name.trim() ||
            /^\.+$/.test(name) ||
            /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])$/i.test(stem) ||
            normalized === 'themes.css' ||
            filenames.has(normalized)
          ) {
            throw new Error('Invalid or duplicate static CSS theme name: ' + name);
          }
          filenames.add(normalized);
          files.set(filename, TokenExporter.exportCSS(theme.tokens as DesignTokens, {
            selector: '[data-theme="' + name + '"]',
            prefix,
          }));
        }
        files.set('themes.css', [...files.values()].join('\n\n'));

        fs.mkdirSync(outDir, { recursive: true });
        const stagingDir = fs.mkdtempSync(path.join(outDir, '.tokiforge-css-'));
        try {
          for (const [filename, css] of files) {
            fs.writeFileSync(path.join(stagingDir, filename), css, { encoding: 'utf-8', flag: 'wx' });
          }
          for (const filename of files.keys()) {
            fs.renameSync(path.join(stagingDir, filename), path.join(outDir, filename));
          }
        } finally {
          fs.rmSync(stagingDir, { recursive: true, force: true });
        }
      },
    },
  };
}

export function getThemeFromCookies(
  cookies: { get: (name: string) => { value?: string } | null | undefined },
  cookieName: string = 'tokiforge-theme'
): string | null {
  return cookies.get(cookieName)?.value || null;
}

export function setThemeCookie(theme: string, cookieName: string = 'tokiforge-theme'): string {
  if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(cookieName)) {
    throw new Error(`Invalid cookie name: ${cookieName}`);
  }
  for (let i = 0; i < theme.length; i++) {
    const code = theme.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || theme[i] === ';') {
      throw new Error(`Invalid theme value for cookie: ${theme}`);
    }
  }
  return `${cookieName}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax`;
}
