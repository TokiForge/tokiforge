import * as fs from 'node:fs';
import * as path from 'path';
import { createServer } from 'http';
import { TokenParser } from '@tokiforge/core/node';
import type { DesignTokens } from '@tokiforge/core/node';
import chokidar from 'chokidar';

const PORT = 3000;
const HOST = '127.0.0.1';

export async function devCommand(projectPath: string = process.cwd()): Promise<void> {
  const configPath = path.join(projectPath, 'tokiforge.config.json');

  if (!fs.existsSync(configPath)) {
    console.error('tokiforge.config.json not found. Run "tokiforge init" first.');
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  const inputPath = path.resolve(projectPath, config.input);

  if (!fs.existsSync(inputPath)) {
    console.error(`Token file not found: ${inputPath}`);
    process.exit(1);
  }

  const generateHTML = (tokens: DesignTokens) => {
    const themes = config.themes || [{ name: 'default', tokens }];
    const themeData = JSON.stringify(themes).replace(/</g, '\\u003c');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TokiForge Theme Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      padding: 2rem;
      background: var(--hf-color-background-default, #fff);
      color: var(--hf-color-text-primary, #000);
      transition: background 0.3s, color 0.3s;
    }
    .controls {
      margin-bottom: 2rem;
      padding: 1rem;
      background: var(--hf-color-background-muted, #f5f5f5);
      border-radius: var(--hf-radius-md, 8px);
    }
    select {
      padding: 0.5rem 1rem;
      font-size: 1rem;
      border: 2px solid var(--hf-color-primary, #7C3AED);
      border-radius: var(--hf-radius-sm, 4px);
      background: var(--hf-color-background-default, #fff);
      color: var(--hf-color-text-primary, #000);
    }
    .preview {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .card {
      padding: 1.5rem;
      border-radius: var(--hf-radius-lg, 12px);
      background: var(--hf-color-background-default, #fff);
      border: 1px solid var(--hf-color-primary, #7C3AED);
    }
    .color-swatch {
      width: 100%;
      height: 100px;
      border-radius: var(--hf-radius-md, 8px);
      margin-bottom: 0.5rem;
    }
    .token-name {
      font-weight: 600;
      margin-bottom: 0.25rem;
    }
    .token-value {
      font-family: monospace;
      font-size: 0.875rem;
      opacity: 0.7;
    }
  </style>
</head>
<body>
  <div class="controls">
    <label for="theme-select">Theme: </label>
    <select id="theme-select"></select>
  </div>
  <div class="preview" id="preview"></div>
  <script id="theme-data" type="application/json">${themeData}</script>
  <script>
    const themes = JSON.parse(document.getElementById('theme-data').textContent);
    const select = document.getElementById('theme-select');
    const preview = document.getElementById('preview');
    const styles = document.documentElement.style;
    const appliedProperties = new Set();

    for (const [index, theme] of themes.entries()) {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = theme.name;
      select.append(option);
    }

    function renderPreview(theme) {
      for (const property of appliedProperties) styles.removeProperty(property);
      appliedProperties.clear();
      preview.replaceChildren();

      function renderTokens(tokens, path = []) {
        for (const [key, token] of Object.entries(tokens)) {
          if (!token || typeof token !== 'object') continue;
          const nextPath = [...path, key];
          if (!Object.hasOwn(token, 'value')) {
            renderTokens(token, nextPath);
            continue;
          }

          if (typeof token.value !== 'string' && typeof token.value !== 'number') continue;
          const property = '--hf-' + nextPath.join('-').toLowerCase().replace(/[^a-z0-9-]/g, '-');
          styles.setProperty(property, token.value);
          appliedProperties.add(property);

          if (token.type !== 'color') continue;
          const card = document.createElement('div');
          card.className = 'card';
          const swatch = document.createElement('div');
          swatch.className = 'color-swatch';
          swatch.style.backgroundColor = token.value;
          const name = document.createElement('div');
          name.className = 'token-name';
          name.textContent = nextPath.join('.');
          const value = document.createElement('div');
          value.className = 'token-value';
          value.textContent = token.value;
          card.append(swatch, name, value);
          preview.append(card);
        }
      }

      if (theme?.tokens) renderTokens(theme.tokens);
    }

    select.addEventListener('change', () => renderPreview(themes[Number(select.value)]));
    renderPreview(themes[0]);
  </script>
</body>
</html>`;
  };

  const server = createServer((req, res) => {
    if (req.headers.host !== HOST + ':' + PORT && req.headers.host !== 'localhost:' + PORT) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(generateHTML(TokenParser.parse(inputPath)));
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(PORT, HOST, () => {
    console.log(`\nTokiForge Dev Server running at http://${HOST}:${PORT}`);
    console.log('Watching for token changes...\n');
  });

  const watcher = chokidar.watch(inputPath, { persistent: true });
  watcher.on('change', () => {
    console.log('Token file changed, reloading...');
  });

  process.on('SIGINT', () => {
    console.log('\nShutting down...');
    watcher.close();
    server.close();
    process.exit(0);
  });
}

