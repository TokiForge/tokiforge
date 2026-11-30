# Release v2.5.1

TokiForge 2.5.1 is a patch release focused on security fixes and dependency updates.

- CLI previews render imported data as text and listen on loopback.
- Tokens Studio imports reject unsafe object paths. Playground previews apply validated share data through CSS declarations.
- Astro validates static CSS filenames before writing. The docs build supports explicit TypeScript imports in the VitePress config.

# Release v2.5.0

Added token inspection, native exports, and storefront previews.

# Release v2.4.0 - Runtime/Node Split, Modern CSS & Adapter Unification (2026-09-26)

## Overview

TokiForge **2.4.0** splits browser vs Node APIs, ships modern CSS export (`color-mix`, `@layer`, `@container`), unifies remaining adapters on `ThemeController`, and aligns all publishable packages and docs to **2.4.0**.

### Highlights

#### 1. Core entry points & bundle budgets
- `@tokiforge/core/runtime` for apps: `ThemeRuntime`, `ThemeController`, `TokenExporter`, `ColorUtils`, `AccessibilityUtils`. Theme switching is **2.7 KB gzipped**.
- `@tokiforge/core/tools` for browser-safe build/analysis helpers: `SSRUtils`, analytics, semantic layers, versioning, registry, iOS/Android/RN exporters.
- `@tokiforge/core/node` for CLI and file-based parsing (`TokenParser`, `FigmaDiff`, `CICDValidator`).
- `size-limit` enforces tree-shaken budgets in CI (`pnpm size`): `/runtime` ≤ 3 KB, adapters ≤ 4 KB.
- Obsolete browser `fs`/`path` stubs removed.

#### 2. Modern CSS & tokens
- Export helpers for `color-mix()`, `@layer`, and `@container`.
- Deeper DTCG support plus prefers/container responsive breakpoints.
- CLI `build` emits responsive and state-aware CSS.

#### 3. Adapters & tooling
- Vue, Angular, Emotion, and styled-components use `ThemeController`.
- React / Next / Remix: `watchSystemTheme`, `storageKey`; Next / Remix re-export `SSRUtils`.
- Storybook `register` export; Astro `generateStaticCSS` writes files.
- Tailwind peer: `^3 || ^4`.
- Tests for FigmaDiff, CICDValidator, IDESupport; Angular tests enabled.
- Docs site: prebuilt `@tokiforge/core/runtime` resolution, lazy-loaded playground and seasonal overlay, config split into `head.ts`/`nav.ts`, unused `vite`/`vitest` deps removed.

#### 4. Fixes
- Emotion / styled-components `switchTheme` applies the correct theme name.
- Docs APIs for ResponsiveTokens, FigmaDiff, and CICD match the code.

See [CHANGELOG.md](CHANGELOG.md) for the full list.

### Install

```bash
npm install @tokiforge/core@^2.4.0
# or with your framework adapter, e.g.
npm install @tokiforge/react@^2.4.0
```

---

# Release v2.2.4 - Monorepo Version Alignment & Robust Recovery (2026-05-19)

## Overview

Complete monorepo alignment, automatic browser-cache hot-reload chunk recovery, full repository SEO optimization, and port standardizations. All publishable packages and docs set to **2.2.4**.

### Changes Implemented

#### 1. Hot Reload (HMR) Cache Mismatch Recovery
- Added a robust `lazyWithRetry()` dynamic importer helper in `packages/playground/src/App.tsx`.
- Automatically catches asset loading failures, tracks attempts via Session Storage, and performs a graceful one-time reload to pull fresh bundles, preventing runtime browser tab blackouts.

#### 2. Fully Search-Engine Optimized Playground Page
- Complete SEO enhancements in `packages/playground/index.html`:
  - Structured JSON-LD metadata schema for `WebApplication` indexing.
  - Social sharing integrations via standardized OpenGraph and Twitter Card properties.
  - Standardized HTML5 `<link rel="canonical">` element, robot instructions, and `<noscript>` fallback containers.

#### 3. Monorepo Alignment & Dependencies Cleanups
- Bumped all 19 workspace `package.json` configurations and peer cross-package dependencies to **`v2.2.4`**.
- Resolved peer dependency conflicts with `eslint-plugin-react-hooks` by aligning root ESLint to `^9.39.2`.
- Purged all redundant and untracked `package-lock.json` configurations to keep `pnpm-lock.yaml` as the ultra-clean single source of truth.
- Aligned Playwright visual E2E test suite environment settings with Vite configurations to serve cleanly on standard port **`5173`**.

See [CHANGELOG.md](CHANGELOG.md) for full details.

---

# Release v2.2.3 - Maintenance & Patch Release (2026-05-19)

## Overview

Monorepo version alignment, major code quality, type-safety, and compiler fixes. All publishable packages and docs set to **2.2.3**.

### Changes Implemented

#### 1. React Adapters & ThemeContext Fixes
- **Type Safety**: Made `children` optional in `ThemeProviderProps` to avoid type overload matching crashes in React component consumers.
- **SonarLint Conformity**:
  - Props marked as read-only (`Readonly<ThemeProviderProps>`) to respect React state model.
  - Safely removed the unused `suppressHydrationWarning` property definition.
- **Code Refactoring & Performance**:
  - Transitioned the static `ThemeRuntime` state instance initialization from `useState` to `useRef` to guarantee clean rendering without warning logs.
  - Implemented modern nullish coalescing assignments (`??=`) for clean and modern variable initialization.
  - Wrapped context object in `useMemo` to eliminate unnecessary consumer re-renders.
  - Standardized direct `undefined` comparison checks across all modules rather than relying on high-overhead `typeof` checks.

#### 2. Template Parsing & Syntax Restructuring
- **Analytics HTML Reporter**: Restructured `generateHTMLReport` to pre-calculate and pre-compute complex HTML segments inside variable blocks instead of running direct loop statements inside a template literal.

#### 3. Cognitive Complexity Decomposition
- **Modularization**: Refactored monolithic classes and highly nested operations into modular helper methods across several components:
  - `cicd-validator.ts`
  - `ios-exporter.ts`
  - `react-native-exporter.ts`
  - `responsive-tokens.ts`
  - `semantic-tokens.ts`

See [CHANGELOG.md](CHANGELOG.md) for full details.

---

# Release v2.0.2 - Patch Release (2026-05-02)

## Overview

Monorepo version alignment: all publishable packages and docs set to **2.0.2**; workspace dependency ranges and install examples updated. See [CHANGELOG.md](CHANGELOG.md) for details.

---

# Release v2.0.1 - Patch Release (2026-03-04)

## Overview

Patch release with frontend audit fixes, new plugin and provider options, and documentation updates. All packages updated to 2.0.1. See [CHANGELOG.md](CHANGELOG.md) for full 2.0.1 details.

---

# Release v2.0.0 - Major Release

## Overview

TokiForge 2.0.0 is a major milestone release marking the production-ready status of the design token and theming engine. This release consolidates all features from v1.x series and introduces comprehensive framework support, advanced accessibility features, and enterprise-grade developer tools.

## Changes Implemented

### 1. Release Automation with Changesets

- **Configuration**: [.changeset/config.json](.changeset/config.json)
  - GitHub changelog integration
  - Public access for all packages
  - Automatic version bumping with patch strategy
- **Scripts Added** (root [package.json](package.json)):
  - `npm run changeset` - Create new changeset
  - `npm run version` - Apply changesets and bump versions
  - `npm run release` - Publish to npm (manual)
  - `npm run publish:ci` - Publish via CI (automated)

### 2. CI/CD Workflows

#### CI Workflow ([.github/workflows/ci.yml](.github/workflows/ci.yml))

- **Triggers**: Push to main, pull requests
- **Matrix**: Node 18/20 × Ubuntu/Windows/macOS
- **Steps**: typecheck → lint → test → build
- **Purpose**: Catch issues before merge

#### Release Workflow ([.github/workflows/release.yml](.github/workflows/release.yml))

- **Triggers**: Push to main
- **Actions**:
  - Applies changesets (version bumps)
  - Creates release PR when changesets present
  - Auto-publishes when release PR is merged
- **Requires**: `NPM_TOKEN` secret for publishing

### 3. Testing Infrastructure

#### Fixed Dependencies

- Added `jsdom` to root devDependencies
- All workspace tests now pass:
  - ✅ @tokiforge/core (37 tests)
  - ✅ @tokiforge/vue (14 tests)
  - ✅ tokiforge-cli (7 tests)
  - ⚠️ @tokiforge/angular (placeholder tests)
  - ⚠️ @tokiforge/tailwind (no tests yet)

#### E2E Visual Regression Tests

- **Config**: [playwright.config.ts](playwright.config.ts)
- **Tests**: [e2e/visual.spec.ts](e2e/visual.spec.ts)
- **Scripts**:
  - `npm run test:e2e` - Run e2e tests
  - `npm run test:e2e:ui` - Interactive UI mode
  - `npm run test:e2e:debug` - Debug mode
- **Coverage**: Playground theme switching, visual regression

### 4. Version Bumps (v1.2.0 → v1.2.1)

All packages bumped to 1.2.1 with changelogs:

- @tokiforge/core
- @tokiforge/react
- @tokiforge/vue
- @tokiforge/svelte
- @tokiforge/angular
- @tokiforge/tailwind
- @tokiforge/figma
- tokiforge-cli

### 5. Documentation

- Updated [documentation/README.md](documentation/README.md) with release process
- Documented Changesets workflow and CI requirements

## Test Results

### Unit Tests ✅

```
@tokiforge/core      37 passed
@tokiforge/vue       14 passed
tokiforge-cli         7 passed
@tokiforge/tailwind  0 (passWithNoTests)
@tokiforge/angular   placeholder only
```

### Builds ✅

All packages built successfully with `npm run build:all`

## Publishing Checklist

### Prerequisites

- [ ] Add `NPM_TOKEN` to GitHub repository secrets
  - Go to: Settings → Secrets and variables → Actions
  - Create secret: `NPM_TOKEN` with your npm access token
- [ ] Verify default branch is `main`

### Commit and Push

```powershell
# Stage all changes
git add .

# Commit with conventional commit message
git commit -m "chore: setup Changesets automation and bump to v1.2.1

- Add Changesets for automated versioning
- Add CI workflows for lint/test/build
- Add Release workflow for automated publishing
- Fix test dependencies (jsdom)
- Add Playwright config for e2e tests
- Bump all packages to v1.2.1"

# Push to trigger CI and release
git push origin main
```

### What Happens Next

1. **CI Workflow** runs: typecheck, lint, test, build (5-10 min)
2. **Release Workflow** runs:
   - Since we already ran `npm run version`, packages are at 1.2.1
   - Will publish directly to npm if NPM_TOKEN is set
3. **Docs Workflow** (existing): deploys documentation site

### Manual Publish (Fallback)

If CI publishing fails or you prefer manual control:

```powershell
# Ensure everything is built
npm run build:all

# Publish all packages
npm run publish:all
```

## Future Workflow

### Adding Changes

```powershell
# Make your code changes...

# Create a changeset describing the change
npm run changeset
# Select packages affected
# Choose bump type: patch/minor/major
# Write summary

# Commit changeset with your code
git add .
git commit -m "feat: add new feature"
git push
```

### Releasing

```powershell
# CI will detect changesets and create a "Version Packages" PR
# Review and merge the PR → automatic publish to npm
```

## Next Steps (Optional)

### High Priority

1. **Add real tests** for @tokiforge/angular and adapters
2. **Expand docs**: CLI reference, SSR guides, Tailwind v4
3. **Implement roadmap CLI features**: generate:types, watch, migrate

### Pre-release Strategy

For major changes (semantic tokens revamp, Tailwind v4):

```powershell
# Enter pre-release mode
npx changeset pre enter beta

# Create changesets as usual
npm run changeset

# Version and publish betas
npm run version
git push

# Exit pre-release mode when ready for stable
npx changeset pre exit
```

## Package Versions

| Package             | Old   | New   |
| ------------------- | ----- | ----- |
| @tokiforge/core     | 1.2.0 | 1.2.1 |
| @tokiforge/react    | 1.2.0 | 1.2.1 |
| @tokiforge/vue      | 1.2.0 | 1.2.1 |
| @tokiforge/svelte   | 1.2.0 | 1.2.1 |
| @tokiforge/angular  | 1.2.0 | 1.2.1 |
| @tokiforge/tailwind | 1.2.0 | 1.2.1 |
| @tokiforge/figma    | 1.2.0 | 1.2.1 |
| tokiforge-cli       | 1.2.0 | 1.2.1 |

## Files Changed

- `.changeset/` (new directory)
- `.github/workflows/ci.yml` (new)
- `.github/workflows/release.yml` (new)
- `package.json` (scripts, devDeps)
- `playwright.config.ts` (new)
- `e2e/visual.spec.ts` (new)
- `documentation/README.md` (release docs)
- `packages/*/package.json` (version bumps)
- `packages/*/CHANGELOG.md` (new changelogs)

---

**Ready to publish!** Follow the commit instructions above to trigger the automated release pipeline.
