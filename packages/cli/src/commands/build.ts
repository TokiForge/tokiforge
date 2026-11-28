import { projectCSS, type CssOptions } from './project-css.js';
import { nativeTokens } from './native-tokens.js';
import * as fs from 'node:fs';
import * as path from 'path';
import { TokenParser, TokenExporter, ResponsiveTokens, PlatformExporter } from '@tokiforge/core/node';
import type { TokenExportOptions, Breakpoint } from '@tokiforge/core/node';

interface Config extends CssOptions {
  input: string;
  output: {
    css?: string;
    js?: string;
    ts?: string;
    scss?: string;
    json?: string;
    ios?: string;
    android?: string;
    'react-native'?: string;
    /** Extra CSS with @media / @container / state rules */
    responsiveCss?: string;
  };
  breakpoints?: Breakpoint[];
  /** Emit responsive + state CSS next to the main CSS file (default: true when css output is set) */
  responsive?: boolean;
}

export async function buildCommand(projectPath: string = process.cwd(), { check = false } = {}): Promise<void> {
  const configPath = path.join(projectPath, 'tokiforge.config.json');

  if (!fs.existsSync(configPath)) {
    console.error('tokiforge.config.json not found. Run "tokiforge init" first.');
    process.exit(1);
  }

  const config: Config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  const inputPath = path.resolve(projectPath, config.input);

  if (!fs.existsSync(inputPath)) {
    console.error(`Token file not found: ${inputPath}`);
    process.exit(1);
  }

  console.log('Parsing tokens...');
  const raw = TokenParser.parse(inputPath, { expandReferences: false });
  const tokens = TokenParser.expandReferences(raw);

  const platforms = {
    ios: { colorFormat: 'uicolor' },
    android: { format: 'xml' },
    'react-native': { format: 'typescript' },
  } as const;
  const nativePlatforms = (Object.keys(platforms) as Array<keyof typeof platforms>)
    .filter(platform => config.output[platform]);
  const native = nativePlatforms.length ? nativeTokens(tokens) : tokens;

  const outputs = new Map<string, string>();

  const formats: Array<{ format: TokenExportOptions['format']; path?: string }> = [
    { format: 'css', path: config.output.css },
    { format: 'js', path: config.output.js },
    { format: 'ts', path: config.output.ts },
    { format: 'scss', path: config.output.scss },
    { format: 'json', path: config.output.json },
  ];

  for (const { format, path: outputPath } of formats) {
    if (!outputPath) continue;

    const options: TokenExportOptions = {
      format,
      prefix: config.prefix || 'hf',
      selector: config.selector || ':root',
      variables: format === 'js' || format === 'ts',
      layer: format === 'css' ? config.layer : undefined,
    };

    const content = format === 'css'
      ? projectCSS(raw, tokens, { ...options, liveAliases: config.liveAliases })
      : TokenExporter.export(tokens, options);
    outputs.set(outputPath, content);
  }

  for (const platform of nativePlatforms) {
    const filename = config.output[platform];
    if (!filename) continue;
    const content = PlatformExporter.export(native, platform, platforms[platform]);
    outputs.set(filename, content);
  }

  const shouldResponsive =
    config.responsive !== false && Boolean(config.output.css || config.output.responsiveCss);
  if (shouldResponsive) {
    const prefix = config.prefix || 'hf';
    const responsiveCss = [
      ResponsiveTokens.generateResponsiveCSS(tokens, config.breakpoints ?? [], prefix),
      ResponsiveTokens.generateStateCSS(tokens, prefix),
    ]
      .filter(Boolean)
      .join('\n\n');

    const responsivePath =
      config.output.responsiveCss ||
      (config.output.css
        ? path.join(path.dirname(config.output.css), 'tokens.responsive.css')
        : 'dist/tokens.responsive.css');
    outputs.set(responsivePath, responsiveCss);
  }

  const drift: string[] = [];
  for (const [filename, content] of outputs) {
    const destination = path.resolve(projectPath, filename);
    if (check) {
      if (!fs.existsSync(destination)) drift.push('Missing: ' + filename);
      else if (!fs.statSync(destination).isFile() || !fs.readFileSync(destination).equals(Buffer.from(content))) {
        drift.push('Stale: ' + filename);
      }
    } else {
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, content);
      console.log('Generated ' + filename);
    }
  }
  if (drift.length) throw new Error(drift.join('\n'));
  console.log(check ? 'Generated outputs are current.' : 'Build complete!');
}
