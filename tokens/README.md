# Tokens

The files in this directory are the source of each color, size and type style in Signal. They use the
[Design Tokens format](https://www.designtokens.org/tr/2025.10/). CSS, TypeScript, JSON and the Figma
library come from the same files.

| Level | Files | Contents |
| --- | --- | --- |
| Reference | `reference/color.json` | The palette. A name gives a hue and a step, and has no meaning. |
| System | `system/light.json`, `system/dark.json`, `system/foundation.json`, `system/compact.json` | Roles with a purpose, such as `danger-bg` or `cell-padding`. |
| Theme | `themes/<name>.json`, `themes/<name>.light.json`, `themes/<name>.dark.json` | The roles that a theme changes. |
| Preference | `preferences/contrast.light.json`, `preferences/contrast.dark.json` | The roles that change for more contrast. |

Components use system roles only. There is no component level, because a cascade layer already lets a
product change one component with a usual CSS rule.

## Color is for state. Interaction is ink.

An operator must see an alarm color first. For this reason, buttons, links and selections use `accent`,
which is the text color of the theme. Focus and data series use blue. `brand` and `art` are for identity
and decoration, and never for a control or a state.

## Add a theme

A theme in `themes/` goes into the package. A product that has its own theme does not need this directory. It writes one
CSS file, as in the [example themes](../examples/themes/README.md).

1. Copy the three `themes/folio` files and change the name.
2. Change the roles that differ. Refer to a reference color, or write a color value.
3. Run `pnpm tokens`.

The build finds the new files. It writes `<name>.css`, and `data-look="<name>"` selects the theme. No code
changes. The build stops when the theme breaks one of these rules, and the message gives the two roles:

- Text has a contrast of 4.5, or 7 when the user asks for more contrast.
- Controls, focus and data series have a contrast of 3, or 4.5.
- Interaction and data series do not look like danger, major, warning or success.
- Two data series look different, also with protanopia, deuteranopia and tritanopia.
- Two states look different with normal color vision. The color of `major` can be nearer to `danger` and `warning`, because
  this severity is between them.

The build does not compare two states with a color vision deficiency. Some of their colors then look the same, so each state
also has a word and a sign.

A product can run the same rules in its own tests with `checkTheme` from `@signal/ui/theme`.

## Output

`pnpm tokens` writes `tokens/dist/`. Do not edit that directory.

| File | Use |
| --- | --- |
| `tokens.css` | The variables, without components |
| `<theme>.css` | One theme |
| `tokens.js`, `tokens.d.ts` | Typed references for style properties |
| `tokens.json` | Resolved values, descriptions and types for tools and Figma |
| `palettes.json` | The colors of each theme and mode |

`art.css` has the colors for the artwork of the documentation. It is not in the package.

Print uses the light mode with more contrast, also for a dark page.

Each color is one `light-dark()` value. `data-theme` sets `color-scheme`, so a light region in a dark page
gets the correct colors in each theme.
