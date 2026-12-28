# Signal for Figma

This development plugin makes a component library in a Figma Design file. Code and design use one source: the tokens in `tokens/` and the catalogue in `packages/ui/catalogue.json`. The plugin has no network access. All data is synthetic.

## Install

1. Unzip `signal-figma.zip` into a permanent folder. In the repository, use `dist/figma`.
2. Open a Figma Design file in Figma Desktop. Use a new file for the first run.
3. Select **Plugins → Development → Import plugin from manifest…** and select `manifest.json`.
4. Run **Signal · Folio → Create or update the library**. Figma needs the font Inter.

The first run makes a board on the current page. The board has two parts:

- One component set for each catalogue entry. A list component also has a set for its item, such as Event Log Row.
- A preview of the North 07 incident in each main color mode. Light shows a warning. Dark shows stale evidence.

## Contents

The end of the `README.md` in the archive gives the number of variables, sets and variants. The build writes these numbers.

| Item | Contents |
| --- | --- |
| Collection Reference | The palette. It is hidden from publishing and from the variable picker. |
| Collection Color | The roles, as aliases to Reference. One mode for each look, light or dark, and contrast. It also has the radius and the font families, because a look changes them. |
| Collection Size | Spaces, heights, cell padding and type sizes, with the modes Comfortable and Compact. |
| Text styles | One style for each `type` token, bound to the font, size and line height variables. |
| Effect style | `elevation` |

Each variable has the description of its token. In Dev Mode, a role or a space shows its CSS variable, such as `var(--sg-danger)`. Type sizes and the width of the focus ring show no CSS variable, because CSS has them only as a part of `--sg-type-body` or `--sg-focus-ring`. Figma sizes use a root font size of 16 px. Figma has no equivalent for `motion-fast`, `layer-sticky` and `layer-overlay`.

### Names

Variant properties use the names in code, without `data-` or `aria-`: `variant=primary`, `size=small`, `state=stale`, `tone=warning`, `severity=major`. The value `default` means that the code has no attribute. Other properties are:

| Property | Meaning |
| --- | --- |
| `interaction` | `rest`, `hover`, `focus`, `disabled` or `busy`. The browser supplies the first ones. |
| `checked`, `open`, `selected`, `status` | A native state, or a state that a helper sets |
| `example` | Different content of the same component. The code has no such property. |

Labels, help text and icons are component properties. The label of Status and Severity is not a property. One property has one default text for all variants, and that text would name the wrong state. To change it, edit the text layer in the instance.

The description of each set tells you when to use the component and when not to use it. The documentation link opens its page.

### Plans and modes

The number of modes in a collection depends on the Figma plan. In December 2026, the Figma help article 360040328273 about plans gave 10 modes for Professional and 20 for Organization. The [plugin API](https://developers.figma.com/docs/plugins/api/VariableCollection/) reports the limit, and the plugin does not contain these numbers.

When the modes do not fit, the plugin adds the first ones and names the others in its report. The order is Base light, Base dark, Folio light, Folio dark, and then more contrast. With one mode, the plugin also adds the dark values as variables in the group `dark`. The component sets then show light only. After a change of the plan, run the plugin again.

## Documentation exports

Use a disposable design file. **Update and export documentation** applies the repository build first. Run **Review the differences** before using it on a file with local edits.

The plugin draws five temporary frames from the component specifications. It resolves Folio colors and radii directly, so a single-mode file can show both palettes. Text styles and spacing use the available file settings. These static examples do not add native modes to the file. The plugin removes the frames after rendering.

1. Build the libraries and plugin, then run **Update and export documentation** in Figma Desktop.
2. Select **Save documentation captures**. The download contains PNGs and a revision fingerprint. It contains no file address or layer IDs.
3. Run `node scripts/figma-captures.mjs ~/Downloads/signal-figma-captures.json`. The importer checks the revision and all five images before replacing any files.
4. Rebuild the site. Inspect North 07, Action, the operations components and both library sheets at full size. Check wrapping, focus rings, chart gaps and stale data. The maintainer approves the visuals. Run `pnpm verify` to check the revision and file hashes.

## Update

1. Run `pnpm build:libs`, and then `pnpm build:figma`. The build needs the local `zip` utility.
2. Replace the files in the plugin folder. Keep the plugin ID.
3. Run **Review the differences**. This command does not change the file.
4. Run **Create or update the library**. The report lists each change.
5. Examine the board in each mode. Then publish the library in Figma.

The plugin restores managed values and aliases in place. Variables, styles, component sets and variants keep their IDs. Instances stay connected and retain their label overrides. A second run with the same build changes nothing.

When the code no longer has a variant, the plugin moves the component to the frame **Retired**. The component keeps its id. The maintainer decides when to delete it. A variable that the tokens no longer have stays in the file, and the report names it.

If an import stops with an error, correct the cause and run the plugin again. It continues with the missing parts.

### Files of the first release

The first release used the collection "Signal · Folio" and the property `State`. The plugin changes such a file in place:

- `State=Primary` becomes `variant=primary`, and `State=Secondary` becomes the button without a variant. The full list is in `figma/migrations.mjs`.
- A state without an equivalent goes to **Retired**, for example Dialog with `State=Stale`.
- The old layers of each variant also go to **Retired**. They have no mark that separates them from the work of a designer.
- A variable cannot move to another collection. An old size variable becomes an alias to the new variable in Size.
- In a file with one mode, the old dark sets stay as they are.

Save a version of the file before you do this.

## Who owns what

Git owns the tokens, names, descriptions and generated layers. A change in Figma does not go back to the repository.

| A designer can | Result at the next sync |
| --- | --- |
| Add pages, frames, collections, styles and layers | They stay. |
| Add a layer to a generated component | It stays, also when the code removes the layer around it. That layer is then hidden. |
| Move a set, or give it a different name | It stays. |
| Change a generated layer | The change stays until the code changes the same layer. |
| Change a managed variable, its name or its scope | The sync restores the value of the repository. The review shows it first. |
| Delete a managed set or variable | The sync makes a new one with a new id. Instances of the old one lose the connection. |

To propose a change:

1. Show the change in a branch or a copy of the Figma file.
2. Change the token or the drawing in the repository. Drawings are in `figma/drawings.mjs`.
3. Run `pnpm tokens`. It checks the contrast of each theme.
4. Examine the visual differences, and get the approval of the maintainer.
5. Build the plugin, and sync the library.

A new catalogue entry gets a set without a change of the generator. The set shows the name and one variant for each attribute value, until someone adds a drawing.

## Code Connect

Code Connect shows our code in Dev Mode. The [template files](https://developers.figma.com/docs/code-connect/template-files/) for React and HTML are in `figma/code-connect/`. They wait for a published library. `figma/code-connect/library.json` has the only placeholder.

The maintainer does these steps:

1. Sync the library, and publish it in Figma. Code Connect needs a Professional, Organization or Enterprise plan, and a Dev or Full seat.
2. In that file, run **Show ids for Code Connect**. Copy the object into `nodes` in `library.json`.
3. Put the address of the file in `file`, without `?node-id`.
4. Run `pnpm build:figma`. It writes the finished templates to `dist/figma-code-connect/`.
5. Make a Figma access token with the scopes **Code Connect: Write** and **File content: Read**. Keep it in `FIGMA_ACCESS_TOKEN`, and never in the repository.
6. Install the [Code Connect tool](https://developers.figma.com/docs/code-connect/quickstart-guide/) outside this repository.
7. Check the React files:

   ```sh
   figma connect publish --dry-run --config dist/figma-code-connect/react/figma.config.json
   ```

8. Run the command again without `--dry-run`. Then do the same for `html`.

A Professional plan permits one active framework, so publish React or HTML only. The step of the maintainer sends data to Figma. The build does not.

## Limits

- The sets show appearance. They have no keyboard behavior, focus order, live data or screen reader output. Use the documentation page for these.
- The drawings show left-to-right text only.
- The sizes in a drawing that are not tokens, such as the width of a field, are examples.
- CSS mixes two colors for the hover of a solid button. The drawing puts a transparent surface color on the fill.
- Text uses the first font of the CSS list that Figma has. When Georgia is missing, headings use another font.

## Comparison and handover

The comparison workflow uses the Combobox, Time Range, Table, Topology and Event Log sets. The Table selection example shows a mixed header and one checked site. Existing sort variants keep their keys. The time range includes an Apply action. The separate topology node and event row sets let a designer change individual sites and events.

The table example is a composition. Virtual scrolling remains browser behavior.
