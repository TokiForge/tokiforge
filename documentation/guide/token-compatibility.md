# Design token compatibility

The CLI accepts JSON and YAML token trees. These examples describe the subset of the Design Tokens Community Group’s stable 2025.10 reports exercised by TokiForge. [Format module](https://www.designtokens.org/tr/2025.10/format/) · [Color module](https://www.designtokens.org/tr/2025.10/color/)

| Input | Verified behavior |
| --- | --- |
| A whole-token alias such as `{palette.brand}` | Chained aliases resolve to the final value in CSS. |
| `{campaign.$root}` | Resolves the explicitly named root token of a group. |
| `"$extends": "{palette}"` | Inherits a local group, including its type, and merges nested overrides. Missing targets and circular inheritance produce errors. |
| Structured `srgb` and `display-p3` colors | Three numeric channels and optional numeric alpha produce a CSS `color()` value. Other structured spaces and nonnumeric channels produce a validation error with the token path. |
| CSS colors such as `#234c87` | Accepted by TokiForge as a convenient string value. |

The runnable examples live in `examples/storefront` and `examples/storefront/compatibility`. The second fixture combines inherited groups, root references, and structured colors. JSON Pointer group references and resolver documents fall outside this compatibility profile.

## Reproduce the storefront in five minutes

1. From the repository root, run `pnpm install --frozen-lockfile`, then `pnpm --filter "tokiforge-cli..." build`.
2. Run `pnpm --filter @tokiforge/playground dev --open`. Open **Storefront**, select **Harbor**, and change **color.action.primary** to a pale color. Both checkout buttons update and the contrast readout drops. Switch to **Orchard** to compare the second brand.
3. Click **Download tokens**. Put the downloaded file in a fresh folder next to a copy of `examples/storefront/tokiforge.config.json`. Alternatively, use the checked-in example directly with the commands below.
4. In the example directory run the built CLI. The following paths assume `examples/storefront` as the working directory.

```sh
node ../../packages/cli/dist/cli.js validate
node ../../packages/cli/dist/cli.js build
node ../../packages/cli/dist/cli.js watch tokens.json tokens.generated
```

A low-contrast edit can fail accessibility validation. Restore the original color to get a passing report. Inspect `--hf-button-background` in `dist/tokens.css` and `tokens.generated/tokens.css`. Both match the checkout color. Watch reads the matching project’s CSS prefix, selector, and layer. Standalone watch retains its unprefixed variable names. Stop watch with Ctrl+C.

## Review a palette edit

For a sample change, set Harbor’s `palette.brand.$value` to `#eeeeee`. The token-diff workflow follows the reference through `color.action.primary` to `button.background`, names the checkout button in Light and Dark, and flags white text crossing below the 4.5:1 normal-text threshold. Component names, theme labels, and foreground/background paths come from the adjacent `token-usage.json`. Add these bindings for the components your design system uses.

To run the workflow’s report locally, build core and run `node packages/cli/scripts/review-tokens.mjs <base-commit>` from the repository root. It compares committed changes through HEAD. CI runs the same fixture through build and watch and exercises the browser preview and adapters in Chromium.

## Inspect and rename tokens

From a directory with `tokiforge.config.json`, run:

```sh
tokiforge explain button.background
tokiforge rename palette.brand palette.primary --dry-run
```

`explain` prints the whole-token alias chain, final value, and source file. Use `--input <file>` to choose a different JSON or YAML input. In Harbor the checkout background resolves through `color.action.primary` to `palette.brand` and produces `#234c87`.

`rename` reads a JSON token file and its adjacent `token-usage.json` and prints a JSON Patch for each affected file. It previews exact token references and foreground/background bindings. A conflicting destination or a change to another token’s resolved value stops the preview. The command leaves the files on disk untouched.

## Save a storefront snapshot

In **Storefront**, select a brand, edit its action color, enter a snapshot name, and choose **Save snapshot**. Continue editing to compare the saved and current checkout colors and contrast ratios. **Restore snapshot** loads the saved tokens into the selected brand’s editable preview. Saved snapshots persist in that browser, and the Collaboration panel lists their timestamps.

## Build native outputs

Add any of these paths to the existing `output` object in `tokiforge.config.json` and run `tokiforge build`. Harbor and Orchard include all three.

```json
{
  "ios": "dist/DesignTokens.swift",
  "android": "dist/values/tokens.xml",
  "react-native": "dist/tokens.native.ts"
}
```

The outputs use the existing UIKit Swift, Android XML resource, and React Native TypeScript exporters. Explicit or inherited token types help the exporters identify colors outside a group named `color`. Native colors use sRGB. Supply the structured color’s hex fallback for Display P3 values.

## Check generated files in CI

Run `tokiforge build --check` in a configured project. It renders the same web, responsive, and native files as `build` in memory, then compares their bytes with the configured destinations. It prints every missing or stale output and exits nonzero on drift. Use `tokiforge build` to regenerate the files.

## Audit application CSS and find usages

Try these commands in `examples/storefront`:

```sh
tokiforge audit-css checkout.css
tokiforge usages button.background checkout.css
tokiforge usages palette.brand checkout.css
```

The legacy checkout’s `#234c87` matches `button.background`, `color.action.primary`, and `palette.brand`. The audit lists all three candidates so you can choose the intended level of the design system. It also reports unmatched hex colors, common color functions, and common dimensions. It compares emitted CSS values, normalizing hexadecimal case and shorthand. Both inspection commands are read-only.

Pass CSS files, directories, or both. With no paths, the CLI walks the current directory. Recursive scans skip dot directories, dependencies, common build directories, and the configured CSS outputs. You can explicitly name a generated CSS file to inspect it. Use `--input <file>` to choose tokens or `--prefix <name>` to override the project prefix.

`usages` lists the declaration’s file, line, selector, property, and referenced variable. A reference to `--hf-button-background` is direct for `button.background` and indirect for `palette.brand`. Indirect results follow whole-token aliases and custom-property declarations in the scanned CSS. These are possible dependencies across the scanned stylesheets. The browser’s selector matching and cascade determine which declaration applies on a particular element.

## Keep CSS aliases live

Set `liveAliases` in `tokiforge.config.json` to an array of whole-token alias paths, or use `true` to retain every whole-token alias. The default is flattened CSS. Build, watch, and build checks share this setting. Native and other exports keep their resolved values.

```json
{
  "input": "tokens.json",
  "output": { "css": "dist/shop.css" },
  "selector": ".shop",
  "liveAliases": ["color.action.primary", "button.background"]
}
```

Each selected alias and its target must emit a single CSS variable. Select each link you want to stay live. For the example above, put `.shop` on each storefront container and apply a merchant override to that same element:

```css
.shop.orchard { --hf-palette-brand: #276146; }
.checkout { background-color: var(--hf-button-background); }
```

The Orchard checkout follows its new palette color while Harbor keeps the original blue. Scope the generated declarations to the element where you override the palette: custom-property aliases declared only on `:root` are computed there before descendants inherit them.
