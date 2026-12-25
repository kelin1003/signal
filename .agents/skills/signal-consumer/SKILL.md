---
name: signal-consumer
description: Build or adapt a Signal consumer using the published markup, tokens and public APIs. Use for interface composition or adoption exercises in this repository.
---

Work from the Signal repository root. After `pnpm build`, inspect `packages/ui/catalogue.json` for the appropriate native markup and story ID. Read `packages/ui/dist/custom-elements.json` for element properties, `tokens/dist/colors.json` for semantic colors, and the matching story for keyboard obligations.

Load `@signal/ui/styles.css` once. A static page can use the corresponding emitted CSS and colocated font. Use public classes and CSS variables. Keep new domain behavior and layout local to the consumer.

For trends, register `@signal/ui/trend` before rendering, assign a replacement model property, and keep the caption and minute table readable without the graph. Treat null as missing, zero as measured, and stale numbers as historical. Keep incident rules in the shared model.

For an adoption exercise, limit edits to the consumer and its tests. Record any public contract that cannot support the task. Check keyboard flow, dark and narrow layouts, and script failure on static pages. Report the commands run, what failed and any missing verification. Label self-tests and disclose prior access to implementation code.

The standalone console exposed an adoption issue when its theme depended on a workspace-relative import. For Folio import `@signal/ui/folio.css` after the base styles and put `data-look="folio"` on the same root as `data-theme`. Inspect `@signal/ui/colors.json` for resolved color values. Keep generated files out of consumer imports.
