---
name: signal-consumer
description: Build or adapt a Signal consumer using the published markup, tokens and public APIs. Use for interface composition or adoption exercises in this repository.
---

Work from the Signal repository root and run `pnpm build` first. Find a component in `packages/ui/catalogue.json`. The catalogue gives the markup, a script for each component with a function, the attributes with their values, the keyboard contract, when to use a component, when not to use it, and the React name. `packages/ui/dist/custom-elements.json` describes the properties of the elements, and `packages/ui/dist/tokens.json` describes the tokens.

Load `@signal/ui/styles.css` once, or `@signal/ui/tokens.css` with the files in `@signal/ui/css/`. In React, use `@signal/react` and the examples in `packages/react/examples/`. A static page can use the emitted CSS and the font beside it. Use public classes and CSS variables. Keep new domain behavior and layout local to the consumer. Put a CSS reset into a layer before `signal.tokens`.

Write a state with `data-state` and an alarm severity with `data-severity`. Do not choose a color for a state. Translate the names of a data source at the border of the product. Use `--sg-accent` for interaction. Do not use a state color, `--sg-brand` or `--sg-art` for a control.

For trends and maps, register `@signal/ui/trend` or `@signal/ui/topology` before rendering, assign a replacement model property, and keep the caption and the table readable without the graphic. Treat null as missing, zero as measured, and stale numbers as historical. Keep incident rules in the shared model.

For a form, start from `packages/react/examples/Form.tsx`, or from `apps/docs/examples/form.html` and `form.js`. Show each error at its question and in one summary. The rules are in `apps/docs/forms.mjs`, which makes the page `dist/forms.html`.

Run `pnpm exec signal check <paths>` on the consumer. The command finds unknown classes, values and tokens. For Folio, import `@signal/ui/folio.css` after the base styles and put `data-look="folio"` on the same element as `data-theme`. For a product theme, start from a file in `examples/themes/` and check its colors with `checkTheme` from `@signal/ui/theme`. Keep generated files out of consumer imports.

For an adoption exercise, limit edits to the consumer and its tests. Record any public contract that cannot support the task. Check the keyboard flow, dark and narrow layouts, and script failure on static pages. Report the commands, what failed and what nobody verified. Label self-tests and disclose prior access to implementation code.
