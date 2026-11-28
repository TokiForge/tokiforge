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

Inspect `--hf-button-background` in `dist/tokens.css` and `tokens.generated/tokens.css`. Both match the checkout color. Watch reads the matching project’s CSS prefix, selector, and layer. Standalone watch retains its unprefixed variable names. Stop watch with Ctrl+C.

## Review a palette edit

For a sample change, set Harbor’s `palette.brand.$value` to `#eeeeee`. The token-diff workflow follows the reference through `color.action.primary` to `button.background`, names the checkout button in Light and Dark, and flags white text crossing below the 4.5:1 normal-text threshold. Component names, theme labels, and foreground/background paths come from the adjacent `token-usage.json`. Add these bindings for the components your design system uses.

To run the workflow’s report locally, build core and run `node packages/cli/scripts/review-tokens.mjs <base-commit>` from the repository root. It compares committed changes through HEAD. CI runs the same fixture through build and watch and exercises the browser preview and adapters in Chromium.
