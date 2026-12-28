# @signal/tools

Lint rules and migrations for products that use `@signal/ui`. The rules read the catalogue, the tokens and the list of deprecated names of the installed `@signal/ui`, so they agree with its version. The package has no dependencies, does not use the network, and does not go to the browser. It is experimental.

## ESLint

```js
import signal from '@signal/tools/eslint'
import typescript from 'typescript-eslint'

export default [
  { files: ['**/*.{ts,tsx,jsx}'], languageOptions: { parser: typescript.parser } },
  signal.configs.recommended,
]
```

| Rule | It finds |
| --- | --- |
| `@signal/known-class` | A class that starts with `sg-` and does not exist |
| `@signal/known-value` | A value that an attribute does not have, such as `data-variant="primray"` |
| `@signal/known-token` | A variable that starts with `--sg-` and does not exist |
| `@signal/no-deprecated` | A name that a later version removes. `eslint --fix` replaces it. |
| `@signal/icon-button-name` | An icon button without an accessible name |

ESLint 9 or later is necessary. The second line is for TypeScript and JSX, and needs the packages `typescript` and `typescript-eslint`. Without this line, ESLint does not check `.ts` and `.tsx` files, and gives no message. Install `typescript@5.9`, because `typescript-eslint` 8 does not accept TypeScript 7.

## Command

The same rules for HTML, CSS and component files:

```sh
signal check src
```

The command lists the names to replace, and writes them only with `--write`:

```sh
signal migrate src
signal migrate src --write
```

Some old names have no prefix `sg-`, and your product can use the same names. The command lists them and does not replace them. Check the list, and then add `--unprefixed`.

`signal check` returns 1 when it finds a problem, and 2 when it cannot read the paths, so a pipeline can stop. Each command gives a message for a file that is not UTF-8, and skips it. `signal --help` gives all options.

## Limits

The rules read class names in HTML, `className`, `classList`, `setAttribute` and selectors. They do not find a name in a different place, such as `const look = 'sg-buton'`. Write the name directly in `className`.
