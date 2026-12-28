# Support

This page gives the ranges that Signal is made for.

## Browsers

| Browser | First supported version | Reason |
| --- | --- | --- |
| Chrome and Edge | 125 | The colors use the CSS function `light-dark()`, which needs 123. |
| Firefox | 125 | Overlays use the native popover. |
| Safari | 17.5 | `light-dark()` |
| Safari on iOS and iPadOS | 17.5 | `light-dark()`. Before 18.3, a touch outside a popover or a menu does not close it. Its button does. |

The versions come from the public compatibility data of MDN. An older browser shows the text and the native controls without the Signal colors.

## Frameworks and tools

| Tool | Range |
| --- | --- |
| React | 19 |
| Node, for builds and server rendering | 22.18 or later |
| TypeScript | `moduleResolution` `bundler`, `node16` or `nodenext` |
| ESLint, for `@signal/tools/eslint` | 9 or later |

`@signal/ui` needs no framework. The packages are ES modules only. They have no CommonJS build.

## Versions

`@signal/ui`, `@signal/react` and `@signal/tools` have the same version number. Install the same version of each. `@signal/react` and `@signal/tools` accept only the same minor release of `@signal/ui`, and the package manager gives a warning for a different one.

- During 0.x, a minor release can contain an incompatible change. The changelog gives the migration.
- From 1.0, only a major release contains an incompatible change.
- A deprecated name stays for at least one minor release during 0.x, and until the next major release from 1.0. `signal migrate` replaces it.
- A name that no release contained can go at once. The names that 0.2.0 removes are of this type.
- A higher first browser version, or the removal of a React or Node major version, is an incompatible change.

Only the latest minor release gets corrections.

## Experimental, stable and deprecated

Each catalogue entry has a `status`.

| Status | Meaning |
| --- | --- |
| `experimental` | You can use it. The API can change in a minor release. |
| `stable` | It meets the criteria in [the contribution guide](https://github.com/kelin1003/signal/blob/main/CONTRIBUTING.md). It changes only as the version policy permits. |
| `deprecated` | It works, but a later version removes it. The entry names the alternative. |

All components are experimental at this time.
