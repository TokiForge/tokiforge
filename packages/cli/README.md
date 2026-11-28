# tokiforge-cli

**CLI tool for TokiForge design token management. Initialize, build, validate, analyze, and manage design tokens from the command line.**

Command-line tool for TokiForge design tokens (v2.5.0).

## Installation

```bash
npm install -g tokiforge-cli
```

Or use with npx:

```bash
npx tokiforge-cli init
```

## Commands

### `tokiforge init`

Initialize TokiForge in your project. Creates `tokens.json` and `tokiforge.config.json`.

```bash
tokiforge init
```

### `tokiforge build`

Build and export tokens to various formats (CSS, JS, TS, SCSS, JSON). In v2.4.0, build also emits responsive and interactive-state CSS when those token definitions are present.

```bash
tokiforge build
```

### `tokiforge dev`

Start a development server with live theme preview.

```bash
tokiforge dev
```

### `tokiforge lint`

Validate token consistency and accessibility.

```bash
tokiforge lint
```

## Configuration

Edit `tokiforge.config.json` to configure:

- Input token file path
- Output file paths for different formats
- Theme definitions
- CSS variable prefix and selector

### Check outputs and inspect CSS

Run `tokiforge build --check` to detect stale or missing generated files in CI.
Use `tokiforge audit-css src` to find hard-coded CSS values and candidate tokens.
Use `tokiforge usages button.background src` to locate direct and indirect variable references.
The optional `liveAliases` project setting preserves selected whole-token references as CSS variables.
See the [storefront examples and configuration](https://github.com/TokiForge/tokiforge/blob/main/documentation/guide/token-compatibility.md).

## Local MCP server

Run `tokiforge mcp --project /absolute/path/to/project` through a client that supports MCP over stdio. The server reads the project’s configured token input, or `tokens.json` by default. Each call reads the current files. All tools are read-only.

| Tool | Purpose |
| --- | --- |
| `tokiforge_list_tokens` | Discover sorted token paths, optionally filtered by group. |
| `tokiforge_explain_token` | Inspect a token’s alias chain, resolved value, and source file. |
| `tokiforge_audit_css` | Find hard-coded CSS and matching token paths. |
| `tokiforge_find_usages` | Locate direct and possible indirect CSS references to a token. |

List, audit, and usage tools accept `offset` and `limit` (default 30, maximum 100). Use the returned `nextOffset` to fetch another page.

For a source checkout, run `pnpm install --frozen-lockfile` and `pnpm --filter "tokiforge-cli..." build` at the repository root. For clients using the `mcpServers` configuration format, replace the absolute paths below with your checkout and project directories:

```json
{
  "mcpServers": {
    "tokiforge": {
      "command": "node",
      "args": [
        "/absolute/path/to/tokiforge/packages/cli/dist/cli.js",
        "mcp",
        "--project",
        "/absolute/path/to/tokiforge/examples/storefront"
      ]
    }
  }
}
```

Ask the client “Which token gives the checkout button its background color, and where is it used?” To verify the connection locally, run `pnpm --filter tokiforge-cli test:mcp` after building the workspace dependencies.
