---
"@signal/ui": patch
"@signal/react": patch
"@signal/tools": patch
---

Correct the documentation in the packages.

- The Table example of the catalogue sorts the raw number in `data-value`. A cell without `data-value` is a missing reading and stays last. Before, the example read the text of the cell, and a missing reading gave a wrong order. Correct your code if you copied the example.
- The README of `@signal/react` names the type packages of React and the component `SortHeader`.
- The README of `@signal/tools` shows an ESLint configuration that also checks TypeScript and JSX.
