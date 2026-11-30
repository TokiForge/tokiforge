<div align="center">

# TokiForge

Latest stable version: **2.5.1**

**Framework-agnostic design token engine for React, Vue, Angular, Svelte & vanilla JS**

[![GitHub stars](https://img.shields.io/github/stars/TokiForge/tokiforge?style=social)](https://github.com/TokiForge/tokiforge/stargazers)
[![npm version](https://img.shields.io/npm/v/@tokiforge/core?label=version)](https://www.npmjs.com/package/@tokiforge/core)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3+-blue.svg)](https://www.typescriptlang.org/)
[![Bundle Size](https://img.shields.io/badge/bundle%20size-%3C3KB-green.svg)](https://bundlephobia.com/package/@tokiforge/core)

[Documentation](https://www.sachindilshan.com/) • [Examples](./examples) • [Report Bug](https://github.com/TokiForge/tokiforge/issues) • [Request Feature](https://github.com/TokiForge/tokiforge/issues)

</div>

<!-- SEO Meta Description -->
<meta name="description" content="TokiForge is a lightweight, framework-agnostic design token and theming engine for React, Vue, Angular, Svelte, Next.js, Remix, and more. Runtime theme switching, CSS variables, TypeScript support, and <3KB bundle size.">
<meta name="keywords" content="design tokens, theme engine, theming, CSS variables, design system, React theming, Vue theming, Angular theming, Svelte theming, runtime theming, dark mode, light mode, framework-agnostic, TypeScript, design system tools">

---

## Connect an MCP client

Run the CLI’s local MCP server to discover tokens, explain aliases, audit CSS, and find usages in your project. [Client setup and available tools](packages/cli/README.md#local-mcp-server).

## Try the storefront

From the repository root, run `pnpm install --frozen-lockfile`, then `pnpm --filter @tokiforge/core build` and `pnpm --filter @tokiforge/playground dev --open`. Open **Storefront**, choose Harbor or Orchard, and edit **color.action.primary**. Compare the checkout button in light and dark mode, read its text contrast, save a named snapshot, compare or restore an edit, and download the tokens.

[Reproduce the preview with the CLI and check token compatibility](documentation/guide/token-compatibility.md).

## Features

- **Framework-agnostic** - Works with React, Vue, Angular, Svelte, Next.js, Remix, Solid, Qwik, or vanilla JS
- **Runtime theme switching** - Change themes instantly without page reload
- **Lightweight** - Theme switching (`ThemeRuntime` + `ThemeController`) is 2.7 KB gzipped, enforced in CI with `size-limit`
- **Full TypeScript support** - Type-safe tokens with autocomplete
- **Powerful CLI** - Initialize, build, validate, and analyze tokens
- **CSS custom properties** - Native browser support with smart fallbacks
- **Dark mode ready** - Built-in light/dark theme support
- **Token versioning** - Track versions, deprecations, and migrations
- **Component theming** - Scoped themes for individual components
- **Plugin system** - Extensible with custom exporters and validators
- **Accessibility** - Built-in WCAG compliance checking and contrast analysis
- **Responsive tokens** - Breakpoint and state-aware token variations
- **Figma sync** - Compare and sync tokens with Figma designs
- **CI/CD ready** - Automated validation for PRs and pipelines
- **Analytics** - Token usage tracking and bundle impact analysis
- **Multi-team support** - Versioned token registry for design systems
- **IDE support** - Autocomplete and hover previews (VSCode ready)
- **Tailwind integration** - Generate Tailwind config from tokens

---

## Quick Start

Get started with TokiForge in minutes. TokiForge works with any JavaScript framework and provides runtime theme switching, CSS variable generation, and comprehensive token management.

### Installation

```bash
# React
npm install @tokiforge/core @tokiforge/react

# Vue
npm install @tokiforge/core @tokiforge/vue

# Angular
npm install @tokiforge/core @tokiforge/angular

# Svelte
npm install @tokiforge/core @tokiforge/svelte

# Vanilla JS / Any Framework
npm install @tokiforge/core
```

### Basic Usage

**1. Define your tokens (`tokens.json`):**

```json
{
  "color": {
    "primary": { "value": "#7C3AED", "type": "color" },
    "accent": { "value": "#06B6D4", "type": "color" },
    "text": {
      "primary": { "value": "#1F2937", "type": "color" },
      "secondary": { "value": "#6B7280", "type": "color" }
    }
  },
  "spacing": {
    "sm": { "value": "8px", "type": "dimension" },
    "md": { "value": "16px", "type": "dimension" },
    "lg": { "value": "24px", "type": "dimension" }
  },
  "radius": {
    "sm": { "value": "4px", "type": "dimension" },
    "lg": { "value": "12px", "type": "dimension" }
  }
}
```

**2. Use in React:**

```tsx
import { ThemeProvider, useToken } from "@tokiforge/react";
import tokens from "./tokens.json";

function App() {
  return (
    <ThemeProvider tokens={tokens} defaultTheme="light">
      <Button />
    </ThemeProvider>
  );
}

function Button() {
  const primaryColor = useToken("color.primary");
  const spacing = useToken("spacing.md");
  const radius = useToken("radius.lg");

  return (
    <button
      style={{
        backgroundColor: primaryColor,
        padding: spacing,
        borderRadius: radius,
      }}
    >
      Click me
    </button>
  );
}
```

**3. Switch themes at runtime:**

```tsx
import { useTheme } from "@tokiforge/react";

function ThemeSwitcher() {
  const { setTheme, currentTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(currentTheme === "light" ? "dark" : "light")}
    >
      Switch to {currentTheme === "light" ? "dark" : "light"} mode
    </button>
  );
}
```

**4. Pick the right core entry point:**

```ts
// Browser bundles — theme switching only, 2.7 KB gzipped
import { ThemeRuntime, ThemeController, TokenExporter } from "@tokiforge/core/runtime";

// Browser-safe build/analysis helpers (no fs/yaml)
import { SSRUtils, TokenAnalytics, IOSExporter } from "@tokiforge/core/tools";

// Node / CLI — file parsing and CI validation
import { TokenParser, CICDValidator } from "@tokiforge/core/node";
```

`@tokiforge/core` (default) still exports everything. Budgets for each entry are enforced in CI with `size-limit` (`pnpm size`).

**[View full documentation →](https://www.sachindilshan.com/)**

---

## Why TokiForge?

| Feature                        | TokiForge | Others                     |
| ------------------------------ | --------- | -------------------------- |
| Runtime theme switching        | Yes       | Often requires rebuild     |
| Framework-agnostic             | Yes       | Usually framework-specific |
| TypeScript support             | Yes       | Partial or manual          |
| Bundle size                    | 2.7KB     | Often larger               |
| CSS custom properties          | Yes       | JS-heavy runtime           |
| Zero JS overhead (static mode) | Yes       | Always requires JS         |

### How it compares

| Capability                          | TokiForge | next-themes | Style Dictionary | Theme UI |
| ----------------------------------- | :-------: | :---------: | :--------------: | :------: |
| Runtime theme switching             | ✅        | ✅          | ❌ (build-time)  | ✅       |
| Design token files (JSON/YAML/DTCG) | ✅        | ❌          | ✅               | ❌       |
| Framework adapters beyond React     | ✅        | ❌          | n/a              | ❌       |
| Token references / aliases          | ✅        | ❌          | ✅               | ❌       |
| Multi-format export (CSS/SCSS/TS…)  | ✅        | ❌          | ✅               | ❌       |
| Figma sync                          | ✅        | ❌          | via plugins      | ❌       |
| Accessibility checks (WCAG + APCA)  | ✅        | ❌          | ❌               | ❌       |
| `light-dark()` CSS output           | ✅        | ❌          | ❌               | ❌       |
| System-theme watching               | ✅        | ✅          | ❌               | ❌       |

Use **next-themes** if you only need a light/dark toggle in Next.js. Use **Style Dictionary** if you only need build-time token transforms. TokiForge covers both halves — a token pipeline *and* a runtime — with one consistent API.

---

## Packages

| Package                        | Description                            | npm                                                                                                                       |
| ------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `@tokiforge/core`              | Core engine (works with any framework) | [![npm](https://img.shields.io/npm/v/@tokiforge/core)](https://www.npmjs.com/package/@tokiforge/core)                   |
| `@tokiforge/react`             | React adapter with hooks               | [![npm](https://img.shields.io/npm/v/@tokiforge/react)](https://www.npmjs.com/package/@tokiforge/react)                 |
| `@tokiforge/vue`               | Vue 3 composables                      | [![npm](https://img.shields.io/npm/v/@tokiforge/vue)](https://www.npmjs.com/package/@tokiforge/vue)                     |
| `@tokiforge/angular`           | Angular service with Signals           | [![npm](https://img.shields.io/npm/v/@tokiforge/angular)](https://www.npmjs.com/package/@tokiforge/angular)             |
| `@tokiforge/svelte`            | Svelte stores                          | [![npm](https://img.shields.io/npm/v/@tokiforge/svelte)](https://www.npmjs.com/package/@tokiforge/svelte)               |
| `@tokiforge/nextjs`            | Next.js App Router adapter             | [![npm](https://img.shields.io/npm/v/@tokiforge/nextjs)](https://www.npmjs.com/package/@tokiforge/nextjs)               |
| `@tokiforge/remix`             | Remix adapter with SSR                 | [![npm](https://img.shields.io/npm/v/@tokiforge/remix)](https://www.npmjs.com/package/@tokiforge/remix)                 |
| `@tokiforge/astro`             | Astro integration                      | [![npm](https://img.shields.io/npm/v/@tokiforge/astro)](https://www.npmjs.com/package/@tokiforge/astro)                 |
| `@tokiforge/solid`             | Solid.js adapter                       | [![npm](https://img.shields.io/npm/v/@tokiforge/solid)](https://www.npmjs.com/package/@tokiforge/solid)                 |
| `@tokiforge/sveltekit`         | SvelteKit integration with SSR         | [![npm](https://img.shields.io/npm/v/@tokiforge/sveltekit)](https://www.npmjs.com/package/@tokiforge/sveltekit)         |
| `@tokiforge/storybook`         | Storybook addon                        | [![npm](https://img.shields.io/npm/v/@tokiforge/storybook)](https://www.npmjs.com/package/@tokiforge/storybook)         |
| `@tokiforge/tailwind`          | Tailwind CSS integration               | [![npm](https://img.shields.io/npm/v/@tokiforge/tailwind)](https://www.npmjs.com/package/@tokiforge/tailwind)           |
| `@tokiforge/figma`             | Figma sync & diff                      | [![npm](https://img.shields.io/npm/v/@tokiforge/figma)](https://www.npmjs.com/package/@tokiforge/figma)                 |
| `@tokiforge/emotion`           | Emotion CSS-in-JS adapter              | [![npm](https://img.shields.io/npm/v/@tokiforge/emotion)](https://www.npmjs.com/package/@tokiforge/emotion)             |
| `@tokiforge/styled-components` | styled-components adapter              | [![npm](https://img.shields.io/npm/v/@tokiforge/styled-components)](https://www.npmjs.com/package/@tokiforge/styled-components) |
| `@tokiforge/cms`               | Headless CMS integrations              | [![npm](https://img.shields.io/npm/v/@tokiforge/cms)](https://www.npmjs.com/package/@tokiforge/cms)                     |
| `@tokiforge/design-tools`      | Sketch & Adobe XD integrations         | [![npm](https://img.shields.io/npm/v/@tokiforge/design-tools)](https://www.npmjs.com/package/@tokiforge/design-tools)   |
| `tokiforge-cli`                | CLI tool for token management          | [![npm](https://img.shields.io/npm/v/tokiforge-cli)](https://www.npmjs.com/package/tokiforge-cli)                       |

---

## Architecture

```
┌──────────────────────────────┐
│      Design Tokens (JSON)    │
│   (colors, spacing, etc.)    │
└─────────────┬────────────────┘
              │
┌─────────────▼───────────────┐
│   TokiForge Core Engine     │
│  - Token Parser/Validator    │
│  - Runtime CSS Generator     │
│  - Theme Manager             │
└─────────────┬───────────────┘
              │
┌─────────────▼───────────────┐
│   Framework Adapters        │
│   (React/Vue/Angular/Svelte/Next/Remix/Solid/SvelteKit/Astro/Storybook/Emotion/styled-components)  │
└─────────────┬───────────────┘
              │
┌─────────────▼───────────────┐
│   Your Application          │
│   Using Design Tokens       │
└──────────────────────────────┘
```

---

## Framework Examples

### React

```tsx
import { ThemeProvider, useToken } from "@tokiforge/react";

function App() {
  return (
    <ThemeProvider tokens={tokens}>
      <Component />
    </ThemeProvider>
  );
}
```

### Vue

```vue
<script setup>
import { useToken } from "@tokiforge/vue";

const primaryColor = useToken("color.primary");
</script>
```

### Angular

```typescript
import { ThemeService } from '@tokiforge/angular';

constructor(private themeService: ThemeService) {
  const primaryColor = this.themeService.getToken('color.primary');
}
```

### Svelte

```svelte
<script>
  import { useToken } from '@tokiforge/svelte';
  const primaryColor = useToken('color.primary');
</script>
```

### Vanilla JS

```javascript
import { ThemeRuntime } from "@tokiforge/core";

const runtime = new ThemeRuntime(tokens);
const primaryColor = runtime.getToken("color.primary");
runtime.applyTheme("dark");
```

**[View complete examples →](./examples)**

---

## CLI Tool

Install the CLI globally:

```bash
npm install -g tokiforge-cli
```

**Commands:**

```bash
# Initialize a new token file
tokiforge init

# Build tokens to CSS/SCSS/JS
tokiforge build

# Start development server with live preview
tokiforge dev

# Validate token schema
tokiforge lint

# Validate tokens for CI/CD
tokiforge validate [--strict] [--figma]

# Compare Figma ↔ Code tokens
tokiforge figma:diff --token TOKEN --file-key KEY

# Generate token analytics
tokiforge analytics
```

---

## Documentation

- **[Getting Started](https://www.sachindilshan.com/)** - Quick setup guide
- **[Installation](https://www.sachindilshan.com/)** - Framework-specific setup
- **[React Guide](https://www.sachindilshan.com/)** - React integration
- **[Vue Guide](https://www.sachindilshan.com/)** - Vue integration
- **[Angular Guide](https://www.sachindilshan.com/)** - Angular integration
- **[Svelte Guide](https://www.sachindilshan.com/)** - Svelte integration
- **[Examples](./examples)** - Complete example projects

---

## Contributing

Contributions are welcome! Here's how you can help:

1. **Star the project** - It helps others discover TokiForge
2. **Report bugs** - Open an issue on GitHub
3. **Suggest features** - Share your ideas
4. **Submit PRs** - Fix bugs or add features
5. **Improve docs** - Help make documentation better

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

**Quick start for contributors:**

```bash
# Clone the repo
git clone https://github.com/TokiForge/tokiforge.git
cd tokiforge

# Install dependencies
npm install

# Build all packages (including playground and docs)
npm run build:all

# Or build core + framework packages only
npm run build

# Run tests
npm test
```

---

## FAQ

<details>
<summary><b>What is TokiForge?</b></summary>

TokiForge is a framework-agnostic design token and theming engine that enables runtime theme switching using CSS custom properties. It works with React, Vue, Svelte, Angular, and any other JavaScript framework.

</details>

<details>
<summary><b>How does TokiForge compare to Style Dictionary?</b></summary>

TokiForge provides runtime theme switching capabilities that Style Dictionary doesn't offer. While Style Dictionary focuses on build-time token transformation, TokiForge adds a lightweight runtime engine (2.7KB gzipped, from `@tokiforge/core/runtime`) for dynamic theme management.

</details>

<details>
<summary><b>Does TokiForge support dark mode?</b></summary>

Yes! TokiForge has built-in support for light/dark themes and can automatically generate dark themes from light theme tokens.

</details>

<details>
<summary><b>Is TokiForge production-ready?</b></summary>

Yes, TokiForge is production-ready with support for React, Vue, Svelte, and Angular. It's optimized for performance with a 2.7KB gzipped runtime footprint, enforced in CI with `size-limit`.

</details>

<details>
<summary><b>Can I use TokiForge with TypeScript?</b></summary>

Absolutely! TokiForge is written in TypeScript and provides full type safety for design tokens and theme configurations.

</details>

<details>
<summary><b>Does TokiForge work with SSR?</b></summary>

Yes, TokiForge is SSR-safe and works with Next.js, Remix, Angular SSR, and other SSR frameworks.

</details>

---

## Roadmap

### Completed (v2.4.0)

- [x] Core engine + React adapter
- [x] Vue/Svelte/Angular adapters
- [x] CLI tooling
- [x] TypeScript support
- [x] Token versioning & deprecation
- [x] Component theming
- [x] Plugin system
- [x] Accessibility dashboard
- [x] Responsive & state-aware tokens
- [x] Figma sync & diff tool
- [x] CI/CD integration
- [x] Token analytics
- [x] Versioned token registry
- [x] IDE support (API ready)
- [x] Tailwind CSS integration
- [x] Performance optimization (caching, lazy loading, compression)
- [x] Advanced accessibility (high contrast, reduced motion, color blind modes)
- [x] Advanced token features (functions, expressions, references, scoping)
- [x] Integrations (Storybook, Figma, design tools)
- [x] Next.js 14+, Remix, Astro, Solid, SvelteKit support
- [x] SSR utilities with FOUC prevention
- [x] Storybook addon with theme switcher & token viewer
- [x] Headless CMS integrations (Contentful, Strapi, Sanity)
- [x] Sketch & Adobe XD design tool adapters
- [x] Emotion & styled-components CSS-in-JS adapters
- [x] Test suites for all framework adapters
- [x] `@tokiforge/core/runtime` + `@tokiforge/core/tools` + `@tokiforge/core/node` entry points
- [x] Modern CSS export (`color-mix`, `@layer`, `@container`)
- [x] ThemeController on Vue, Angular, Emotion, and styled-components
- [x] CLI responsive/state CSS emission
- [x] Tailwind CSS v3 and v4 peer support

### In Progress

- [ ] Publish VS Code extension to the marketplace (`packages/vscode-tokiforge` is packageable via `pnpm --filter tokiforge-vscode package`)
- [ ] Advanced token governance / enterprise registry (see [enterprise guide](./documentation/guide/enterprise-and-registry.md))

### Planned

- [ ] Cloud-hosted token registry & team SSO
- [ ] Deeper Tokens Studio plugin UI polish

**[View Full Roadmap →](./ROADMAP.md)**

---

## License

AGPL-3.0 License — This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

---

## Acknowledgments

Built by the TokiForge Community.

Inspired by the intersection of **design and code**.

---

<div align="center">

**If you find TokiForge useful, please consider giving it a star on GitHub!**

[![Star History Chart](https://api.star-history.com/svg?repos=TokiForge/tokiforge&type=Date)](https://star-history.com/#TokiForge/tokiforge&Date)

</div>

