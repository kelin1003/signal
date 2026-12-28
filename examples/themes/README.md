# Example themes

Precision and Relay are themes that a product team could write. Each one is a CSS file with 16 values for the light mode and the dark mode. The components, the markup and the layout do not change. The files are examples and are not in the package `@signal/ui`.

To make a theme for a product:

1. Copy one file and change the name in the two selectors.
2. Change the values. The first color in `light-dark()` is for the light mode.
3. Load the file after the styles of Signal, and set `data-look` on the `html` element.
4. Run `checkTheme` from `@signal/ui/theme` on the colors in your tests.

A role that the file does not name keeps its value from the base theme. The state colors are a good example, because an operator must find the same alarm color in each product.

The hosted screens open in a theme with a link such as `console/?look=relay`.
