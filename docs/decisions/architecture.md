# Signal architecture decisions

These decisions describe the local 0.1 preview. Preserve the reasoning here when a later decision supersedes one.

## 001 · Native controls and one custom element

A labelled field, sortable table and modal already have browser semantics. Signal supplies namespaced styles and small helpers. The trend benefits from encapsulating SVG rendering, resize observation and selection, so it owns an autonomous custom element. An explicit browser entry keeps the package root safe to import when generating HTML.

Light DOM keeps native relationships inspectable. Cascade layers make overrides easy, so an unlayered host rule can override a component. Scope application rules narrowly and test the actual hosts. Revisit Shadow DOM for demonstrated collisions, or Lit if maintaining several reactive renderers becomes expensive.

## 002 · Shared evidence, independent views

The private incident model normalizes minute samples and derives the incident history, freshness and simulated check. Each host chooses its presentation. A clock tick extends the requested interval with nulls and preserves historical observations. The warning stays open through the first recovery observation.

The console passes a model property to a registered element in React 19. The report writes headings, numbers, observation timestamps, decisions and a table into the HTML at build time. Its module progressively adds the same SVG. A selected minute is local chart state. The chart has no network access. The one-series plot uses direct SVG paths because straight segments and gaps require little machinery. Revisit D3 scales if additional axes or more complex scales become necessary.

## 003 · One package and a public record

Ship styles, optional chart registration, types, catalogue and Custom Elements Manifest together. Only the UI package has a consumer version. Maintain one compatibility fixture per host using the packed artifact. A separate token release would make sense if a consumer requires an independent release cycle.

Native patterns require documentation beyond a custom element manifest. Storybook serves interactive examples and failure cases. The homepage links into the stories. Build output under `dist/storybook/manifests/` and `services/core/docgen/` provides discovery alongside the stable package metadata. A custom MCP service would duplicate this path without a demonstrated gap.

## 004 · Design handoff

Git owns semantic aliases. The source uses a subset of DTCG 2025.10 with opaque sRGB colors and aliases. Style Dictionary resolves references. The build checks both themes, important text pairs, graphic colors and control edges. Font, dimensions, density and motion are CSS foundations in the token build. The design is original. No external design file or credentials are required.

For a future Figma review, map the semantic key `sg.warning` to a color variable named `sg/warning` with light and dark modes, and bind the status and notice text to that variable. Compare both modes against `tokens/dist/colors.json`. Inspect the relevant selection through an approved connection, review a Git diff of the affected aliases and run the token and browser checks. Never treat a single selected mode as a complete collection export.

## 005 · Folio documentation

Folio is the default documentation design. Its serif headings, geometric artwork and warm light and dark palettes belong to the documentation site. Keep operational status and chart semantics in the shared UI library. The console, report and Storybook retain their existing themes.

The homepage and the visual studies share a renderer and playground. Only the pages under `/directions/` show the comparison controls. Keep links relative so the site works under a path prefix.

## 006 · Folio across interactive hosts

Extend decision 005 to the console and Storybook. Both opt into the same Folio aliases as the documentation homepage. The manager follows the preview theme. Keep the semantic state colors and tabular figures from the UI package, and use serif type for headings. The report, maintenance example and package defaults remain independent. The token build checks contrast for both Folio modes.

## 007 · Public opt-in theme

Consumers install the base stylesheet once and can add `@signal/ui/folio.css` to select the documentation look. `@signal/ui/colors.json` exposes both resolved palettes to documentation and validation tools. The base appearance stays compatible with the shift report. The console's isolated installation must build with no access to the workspace token directory. This replaces copying a theme into its public directory.

## 008 · Signal Operations

Extend 006 and 007 to all hosted examples. The UI stylesheet supplies a native application shell pattern. The product owns destinations, display preferences and the optional North 07 tour. Static reports render navigation and evidence at build time. The hosted planner adds navigation after packaging so consumers can install the starter without any product routes.

The incident minute travels in URLs. Acknowledgements are tab-local simulation receipts, separate from the incident model. The maintenance handover is a fixed shift record. A window draft cannot reschedule work or remove a hold.

## 009 · Documentation as a consumer

The documentation site uses the public Signal shell, navigation, form controls and dialog behavior. Folio owns the editorial grid, artwork, responsive placement and typography of the masthead. Shared CSS compositions cover cards, native disclosures, segmented choices and code blocks. These remain ordinary HTML and do not require additional custom elements. Keep examples readable without clipboard permission or scripts. Test the generated navigation and controls on every page so template changes cannot silently bypass the library.
