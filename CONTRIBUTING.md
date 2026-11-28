# Contributing to TokiForge

Thank you for your interest in contributing to TokiForge (v2.5.0)! This document provides guidelines and instructions for contributing.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/your-username/TokiForge.git`
3. From the repository root, use Node.js 22.12 or newer and pnpm 9. Run `pnpm install --frozen-lockfile` to install the workspace dependencies.
4. Create a feature branch: `git checkout -b feat/your-feature-name`

## Development

### Building

```bash
# Build all packages (including playground and docs)
npm run build:all

# Or build core + framework packages only
npm run build
```

### Running Examples

```bash
npm run build
pnpm --dir examples/react-example dev
```

### Testing

Run these commands from the repository root:

```sh
npm run typecheck
npm test --workspace tokiforge-cli
npm test --workspace @tokiforge/playground -- --run
```

Use `npm test` to run the workspace suites. The CLI tests create isolated temporary projects. The playground tests exercise React components with the core runtime in a simulated DOM.

### Try the token build workflow

After building the workspace, open an empty directory for a sample project. Run the built CLI with Node, substituting the path to your checkout:

```sh
node "/path/to/tokiforge/packages/cli/dist/cli.js" init
node "/path/to/tokiforge/packages/cli/dist/cli.js" build
node "/path/to/tokiforge/packages/cli/dist/cli.js" build --check
```

Edit `color.primary.value` in the generated `tokens.json`, then rerun `build --check`. It reports stale outputs and exits unsuccessfully without rewriting them. Run `build` to refresh the files configured in `tokiforge.config.json`. The [CLI build tests](packages/cli/src/commands/build.test.ts) cover this sequence.

For the visual editing workflow, local server setup, and guidance on adding panels and export formats, see the [playground guide](packages/playground/README.md).

## Code Style

- Use TypeScript for all new code
- Follow the existing code style
- Write meaningful commit messages
- Add comments for complex logic

## Submitting Changes

1. Make sure your code builds: `npm run build`
2. Run linting: `npm run lint`
3. Check bundle budgets: `pnpm size` (`pnpm size:why` explains what grew; requires Node 22+). `@tokiforge/core/runtime` must stay ≤ 3 KB gzipped for `{ ThemeRuntime, ThemeController }`; put build-time helpers in `src/tools.ts`, not `src/runtime.ts`.
4. Commit your changes: `git commit -m "feat: description of changes"`
5. Push to your fork: `git push origin feat/your-feature-name`
6. Open a Pull Request

## Pull Request Guidelines

- Provide a clear description of changes
- Include examples if adding new features
- Update documentation as needed
- Ensure all tests pass

## Questions?

Feel free to open an issue for questions or discussions!

