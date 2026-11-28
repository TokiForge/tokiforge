# TokiForge playground

The playground lets you edit design tokens, preview them through the core theme runtime, and export the result. The commands below run from the repository root.

## Run locally

Use Node.js 22.12 or newer and pnpm 9. Install the workspace dependencies and build core before starting Vite. The playground imports core through its compiled package entry point.

```sh
pnpm install --frozen-lockfile
npm run build:core
npm run dev --workspace @tokiforge/playground
```

Open the local URL printed by Vite (normally http://localhost:5173). Rebuild core after changing its source to pick up the changes in the dev server.

## Edit and export a token

1. In **Playground**, filter for `color.primary` and select its row.
2. Enter `#2457a7` in the value field. Choose **Apply** or press Enter to update the live theme.
3. Open **Export** and select **JSON Tokens**. Find the edited value under `color.primary.value`. Use **Download** to keep a copy. Edits live in the current page session.
4. To add or delete a token, open **More → Token Manager**. A dotted path such as `color.brand.accent` creates a nested token. Changes there also appear in the workbench and exports.

## Test and build

```sh
npm test --workspace @tokiforge/playground -- --run
npm test --workspace @tokiforge/playground
npm run build --workspace @tokiforge/playground
npm run preview --workspace @tokiforge/playground
```

The first command runs the suite once. The second starts Vitest in watch mode in an interactive terminal. The production build writes to `packages/playground/dist`. See the [deployment guide](./DEPLOYMENT.md) for hosting instructions.

## Extend the playground

- [App.tsx](src/App.tsx) owns the current tokens and passes them to panels. Register a new panel alongside the existing navigation entries and lazy imports.
- [token-tree.ts](src/token-tree.ts) provides traversal and immutable value updates. Preserve the original value type and token metadata when extending these helpers. [use-token-browser.ts](src/use-token-browser.ts) builds the display and search rows.
- [export-output.ts](src/export-output.ts) generates file contents. To add a format, implement its output there, register its label and extension in [ExportPanel.tsx](src/panels/ExportPanel.tsx), and add a fixture to [export-output.test.ts](src/__tests__/export-output.test.ts).
- [workbench-flow.test.tsx](src/__tests__/workbench-flow.test.tsx) renders the app with shared tokens, edits through the UI, and checks the runtime CSS and JSON export. Extend this test when changing how panels share state. Component tests run in a simulated DOM. Use the repository's Playwright suites for browser rendering.
