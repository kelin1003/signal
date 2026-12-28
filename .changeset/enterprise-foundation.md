---
"@signal/ui": minor
---

Rebuild tokens, themes and styles as layers, and give states one language.

Changes that need work in a consumer:

- The browser range starts at Chrome and Edge 125, Firefox 125 and Safari 17.5, because each color is a `light-dark()` value.
- Buttons, links and selections use `--sg-accent` and `--sg-on-accent`. A product that recolored controls with `--sg-brand` must set the new names.
- A script that reads a color variable gets the text `light-dark(…)`. Read a computed property such as `color`, or use `@signal/ui/colors.json`.
- The catalogue has `attributes` in place of `variants` and `tones`.
- The arrow of a select is a background image. A rule with `background` removes it, so use `background-color`.
- `bindTabs` and `bindTooltip` return a control with `dispose()`. Before, they returned the function. Use `const { dispose } = bindTabs(root)`.
- A second `bind` call for the same element gives an error. Call `dispose()` before you bind the element again.

New:

- `data-state` and `data-severity` with `stateTone` and `compareSeverity`. A state that is not known is neutral, never a success.
- `data-theme="auto"`, `data-contrast="more"`, and themes, looks and densities on any element.
- One style file for each family in `@signal/ui/css/`, and `tokens.css` alone.
- `@signal/ui/tokens` with typed references, `@signal/ui/theme` with `checkTheme`, and `@signal/ui/deprecations.json`.
- Severity, Text Area, Spinner, Menu, Combobox, Time Range, Event Log and Topology.
- `bindPopover`, `bindTableSelection`, `bindVirtualRows` and `placeOverlay`.
- `bindTabs` takes `onChange`, and its control has `selected()` and `select(id)`.
- In the catalogue, `script` has an example for each component with a function, and `needs` names the other style files.

Fixed:

- A tooltip stays in the window, in a scroll container and in a dialog.
- Controls, a spinner and an invalid field keep their sign in forced colors.
- A light region in a dark page has the correct colors in each look.
- A select has the height of the other fields in WebKit. Before, it was 22 px high.
- The caption of a table starts at the edge of the table.
- `openDialog` gives the focus back to an opener in a shadow root.
- `sortRows` puts each number that is not finite last, such as the result of `Number('Missing')`.

Changes in the behavior of helpers:

- `bindTooltip` waits before it opens on hover. It closes on a press, and on Escape without an effect on a dialog around it.
- `openDialog` gives focus to the heading before the browser selects a first control.
- An error of a helper names the function, the cause and the correction.
