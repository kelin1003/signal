# @signal/ui

Styles, tokens, themes and functions for network operations interfaces. The components are native HTML. The package has no dependencies. It is experimental.

## Start

```js
import '@signal/ui/styles.css'
import '@signal/ui/folio.css' // Optional: the Folio theme
import { formatValue, openDialog } from '@signal/ui'
```

```html
<html lang="en" data-look="folio" data-theme="auto">
<span class="sg-status" data-state="stale">Stale</span>
```

Without a bundler, copy `dist` to your site and link `styles.css`. All entries also load in Node, for a server that renders the page.

## Entries

| Entry | Content |
| --- | --- |
| `@signal/ui` | Functions for values, order and states, and for the behavior of dialogs, tabs, overlays, menus, the combobox, tables, the time range and the event log |
| `@signal/ui/styles.css` | All components. Use `@signal/ui/css/<file>.css` for a part. |
| `@signal/ui/folio.css` | The Folio theme |
| `@signal/ui/trend`, `@signal/ui/topology` | Register the `<sg-trend>` chart and the `<sg-topology>` map |
| `@signal/ui/tokens`, `tokens.json`, `colors.json` | Typed names and values of the tokens |
| `@signal/ui/theme` | `checkTheme` and the color calculations |
| `@signal/ui/catalogue.json` | Markup, attributes, keys and rules of each component |
| `@signal/ui/custom-elements.json` | The manifest of the custom elements |
| `@signal/ui/deprecations.json` | Old names with their replacements. `@signal/tools` reads it. |
| `@signal/ui/vscode.html-custom-data.json`, `@signal/ui/vscode.css-custom-data.json` | Attributes and variables for the completion list of VS Code |

The attributes and parts in the catalogue are the public interface. Other classes and the internal elements of a chart can change.

## Rules

- Set `data-state` for a network state. Do not select a color.
- A missing value is null. `formatValue` writes Missing, and the chart shows a gap. Never replace null with zero.
- Old data is stale, and stale is never normal.
- Load your reset in a layer before Signal. An unlayered reset wins against each component.

## Draw a trend

```html
<figure>
  <figcaption>Delay rose from 32 to 84 ms. No reading at 10:01 UTC. Threshold 80 ms.</figcaption>
  <sg-trend></sg-trend>
</figure>
```

```js
import '@signal/ui/trend'

document.querySelector('sg-trend').model = {
  label: 'Delay',
  unit: 'ms',
  threshold: 80,
  samples: [32, null, 84].map((value, i) => ({ atMs: Date.UTC(2026, 0, 1, 10, i), value })),
}
```

Put a table with the same values in the figure, so that the data is available without scripts. Give the times in increasing order. Assign a new object when the data changes. The time zone is UTC by default.

## More

The [documentation](https://kelin1003.github.io/signal/) has a page for each component, the styling rules, the themes, the supported browsers and the migration from version 0.1. The archive has the Inter font and its license.
