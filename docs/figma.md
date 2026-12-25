# Signal · Folio for Figma

This local development plugin creates 28 editable component sets, previews and bound variables in a Figma Design file. It runs with network access disabled and uses the synthetic North 07 incident. The file itself may sync through Figma, so use a dedicated personal design file.

## Import

1. Unzip `signal-figma.zip` into a permanent folder. When working in the repository, use `dist/figma` directly.
2. In Figma Desktop open a blank design file. Use **Plugins → Development → Import plugin from manifest…** and select `manifest.json`.
3. Run **Signal · Folio → Create library or apply repository tokens** on an empty canvas. The first run creates one library board per file at the viewport center. Figma must have Inter Regular available.
4. Inspect the two previews. In the light preview, North 07 has a warning. In the dark preview, the last observation is stale. Select a Trend instance and change its State to Recovering or Recovered. Inspect its individual points in the corresponding main component. A missing minute creates a gap.
5. Insert a component from Assets. Change the containing frame’s Signal · Folio variable mode to Dark. When a file only permits one mode, the plugin instead creates separate light and dark sets bound to variables under `light/sg` and `dark/sg`. Choose the corresponding set in Assets in that case.

## Update and review

Build the UI and incident model with `pnpm build:libs`, then run `pnpm build:figma`. The builder requires the local `zip` utility. Replace the files in the same plugin folder if you installed from an archive. Keep the plugin ID unchanged. For drafts created with the Figma connector, use the current plugin build. Both hosts use the shared namespace `signal.folio.v1` for library identifiers. Earlier desktop builds cannot identify connector-created assets. All commands run in the current design file.

1. Use **Review local token differences** before applying changes. It compares Figma’s current values against the embedded build. This view is read-only. For example, edit the warning foreground in Figma, then check both modes against the proposed values.
2. If a design edit is intentional, propose the corresponding change in Git, rebuild and verify contrast and visual differences before distributing a new build. The plugin does not write the repository.
3. Run **Create library or apply repository tokens** to replace managed variable values with the embedded build and add new variables. Existing component IDs, instances, manual layout edits and unmanaged variables stay in place. Do not rename the modes or delete managed variables. Deleting and recreating a variable breaks existing bindings.
4. Review both themes. The generated `tokens.json` is a reference for the values in this specific build.

The update command deliberately preserves existing component definitions. For revised component structures, new states or a deleted board, generate a new library in a blank file and migrate intentionally. If an import is interrupted, undo the partial import before retrying.

## Scope

Each component set includes editable representative states and usage guidance. The catalogue’s Button, Alert and Data Table correspond to the package names Action, Notice and Table. The 21 semantic colors and 15 number variables cover both themes, typography, spacing, control height, cell padding and corner radius. The visual examples do not implement keyboard behavior, browser semantics or a live feed. Check the corresponding Storybook example for interaction contracts. Typography uses Georgia where available, then Times New Roman, Noto Serif or Inter. Labels prefer Roboto Mono. Type sizes are design references. Spacing, cell padding and comfortable control height use the compiled CSS values. Folio uses square corners.

The local build validates the plugin against Figma’s TypeScript definitions. Run `node --test figma/*.test.mjs` after building to exercise creation, review and updates with a simulated host. Check the actual canvas, variant switching, font availability and variable inheritance in Figma Desktop before distributing to designers.

See the [Figma plugin manifest](https://developers.figma.com/docs/plugins/manifest/), [variable collections](https://developers.figma.com/docs/plugins/api/VariableCollection/) and [combining variants](https://developers.figma.com/docs/plugins/api/properties/figma-combineasvariants/) for the host APIs.
