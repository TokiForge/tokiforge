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

function renderOutputs(projectPath: string) {
  const configPath = path.join(projectPath, 'tokiforge.config.json');

  if (!fs.existsSync(configPath)) {
    throw new Error('tokiforge.config.json not found. Run "tokiforge init" first.');
  }

  const config: Config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  const inputPath = path.resolve(projectPath, config.input);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Token file not found: ${inputPath}`);
  }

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

  return outputs;
}

function resolveSafeOutputPath(projectPath: string, file: string): string {
  const root = path.resolve(projectPath);
  const destination = path.resolve(root, file);
  const rel = path.relative(root, destination);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`Unsafe output path escapes project directory: ${file}`);
  }
  return destination;
}

export function checkBuild(projectPath: string, checkPath?: (file: string) => void) {
  const files: { file: string; status: 'missing' | 'stale' }[] = [];
  for (const [file, content] of renderOutputs(projectPath)) {
    const destination = resolveSafeOutputPath(projectPath, file);
    checkPath?.(destination);
    if (!fs.existsSync(destination)) files.push({ file, status: 'missing' });
    else if (!fs.statSync(destination).isFile() || !fs.readFileSync(destination).equals(Buffer.from(content))) {
      files.push({ file, status: 'stale' });
    }
  }
  return { current: files.length === 0, files };
}

export async function buildCommand(projectPath = process.cwd(), { check = false } = {}): Promise<void> {
  if (check) {
    const { files } = checkBuild(projectPath);
    if (files.length) throw new Error(files.map(({ file, status }) =>
      (status === 'missing' ? 'Missing: ' : 'Stale: ') + file).join('\n'));
    console.log('Generated outputs are current.');
    return;
  }
  for (const [file, content] of renderOutputs(projectPath)) {
    const destination = resolveSafeOutputPath(projectPath, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content);
    console.log('Generated ' + file);
  }
  console.log('Build complete!');
}
