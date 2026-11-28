import { projectCSS } from './project-css.js';
import fs from 'node:fs';
import path from 'path';
import { TokenParser, TokenExporter, type DesignTokens } from '@tokiforge/core/node';

export async function watchCommand(input = 'tokens.json', output = 'tokens.generated', debounce = 300) {
  try {
    if (!fs.existsSync(input)) {
      throw new Error(`Tokens file not found: ${input}`);
    }

    console.log(`👀 Watching ${input} for changes...`);
    console.log(`💾 Output directory: ${output}`);

    // eslint-disable-next-line no-undef
    let timeout: NodeJS.Timeout;
    let lastContent: string | undefined;

    const handleChange = async () => {
      try {
        const newContent = fs.readFileSync(input, 'utf-8');

        if (newContent === lastContent) {
          return;
        }

        const format = /\.ya?ml$/i.test(input) ? 'yaml' : 'json';
        const raw = TokenParser.parseContent(newContent, { format, expandReferences: false });
        const resolved = TokenParser.expandReferences(raw);
        const tokens = format === 'json' ? JSON.parse(newContent) : resolved;
        const config = findBuildOptions(input);
        const css = projectCSS(raw, resolved, config);

        // Create output directory if it doesn't exist
        if (!fs.existsSync(output)) {
          fs.mkdirSync(output, { recursive: true });
        }

        // Generate various export formats
        generateFormats(tokens, output, css, resolved);
        lastContent = newContent;

        console.log(`✅ [${new Date().toLocaleTimeString()}] Tokens updated`);
      } catch (error) {
        console.error(`❌ Error processing tokens:`, error);
      }
    };

    const watcher = fs.watch(path.dirname(path.resolve(input)), (_, filename) => {
      if (filename && filename !== path.basename(input)) return;
      clearTimeout(timeout);
      timeout = setTimeout(handleChange, debounce);
    });

    // Handle process termination
    process.on('SIGINT', () => {
      console.log('\n👋 Stopping watch...');
      watcher.close();
      process.exit(0);
    });

    // Initial generation
    await handleChange();
  } catch (error) {
    console.error(`❌ Error starting watch:`, error);
    process.exit(1);
  }
}

function findBuildOptions(input: string) {
  for (const dir of new Set([path.dirname(path.resolve(input)), process.cwd()])) {
    const file = path.join(dir, 'tokiforge.config.json');
    if (!fs.existsSync(file)) continue;
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (config.input && path.resolve(dir, config.input) === path.resolve(input)) {
      return { prefix: config.prefix || 'hf', selector: config.selector || ':root', layer: config.layer, liveAliases: config.liveAliases };
    }
  }
  return { prefix: '' };
}

function generateFormats(tokens: unknown, outputDir: string, css: string, resolved: DesignTokens) {
  // Generate TypeScript
  const ts = generateTypeScript(tokens);
  fs.writeFileSync(path.join(outputDir, 'tokens.ts'), ts);

  // Generate JSON
  fs.writeFileSync(
    path.join(outputDir, 'tokens.json'),
    JSON.stringify(tokens, null, 2)
  );

  // Generate CSS
  fs.writeFileSync(path.join(outputDir, 'tokens.css'), css);

  // Generate SCSS
  const scss = Object.entries(TokenExporter.flattenTokens(resolved, ''))
    .map(([key, value]) => `$${key.replace(/-/g, '_')}: ${value};`).join('\n');
  fs.writeFileSync(path.join(outputDir, 'tokens.scss'), scss);
}

function generateTypeScript(tokens: unknown): string {
  return `// Auto-generated on ${new Date().toISOString()}

export const tokens = ${JSON.stringify(tokens, null, 2)};

export type Tokens = typeof tokens;
`;
}
