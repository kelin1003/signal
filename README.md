# Signal

Signal is an experimental design system for network operations interfaces by Kelin Chauhan. It has native HTML with styles, small functions for behavior, typed React components, a chart that shows missing data as a gap, and a small topology map. All telemetry is synthetic.

[Documentation](https://kelin1003.github.io/signal/) · [Storybook](https://kelin1003.github.io/signal/storybook/) · [Live demo](https://kelin1003.github.io/signal/console/?tour=1) · [North 07 case study](https://kelin1003.github.io/signal/north-07.html)

![Signal console showing North 07 and a gap at 10:02](tests/visual.spec.ts-snapshots/current-chromium-darwin.png)

## Packages

| Package | Use it for |
| --- | --- |
| [`@signal/ui`](packages/ui/README.md) | Styles, tokens, themes, functions for behavior, the chart and the topology map. It has no dependencies. |
| [`@signal/react`](packages/react/README.md) | Typed components for React 19 with the same markup |
| [`@signal/tools`](packages/tools/README.md) | Lint rules, editor data and migrations for development |

`@signal/incident-model` is private. It has the freshness and recovery rules of the example applications.

There is no registry release. There is also no license, so use the local archives for evaluation only: [Start in five minutes](https://kelin1003.github.io/signal/installation.html).

## Run the repository

You need Node 22.18 or later, pnpm 12.18.0, and the `zip` and `unzip` commands.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

Open <http://127.0.0.1:4173/>. The same server has the [console](http://127.0.0.1:4173/console/), the [alarm workspace](http://127.0.0.1:4173/alarms/), the [static report](http://127.0.0.1:4173/report/8.html), the [maintenance handover](http://127.0.0.1:4173/maintenance/), the [planner](http://127.0.0.1:4173/planner/) and [Storybook](http://127.0.0.1:4173/storybook/). Set `SIGNAL_PORT` to use a different port.

## Scripts

| Command | Result |
| --- | --- |
| `pnpm dev` | Builds the libraries and starts the console with reload |
| `pnpm storybook` | Starts Storybook. Run `pnpm build:libs` first. |
| `pnpm tokens` | Makes the CSS and JSON of the tokens, and checks each theme |
| `pnpm test` | Runs the unit tests |
| `pnpm check` | Checks the catalogue, lint rules, types and the recorded public API. It needs a build. |
| `pnpm e2e` | Runs the browser tests against the build |
| `pnpm verify` | Runs the build and all checks. Run it before a handoff. |

Before the first browser test, run `pnpm exec playwright install --only-shell chromium firefox webkit`. The image comparisons use Chromium on macOS.

## Layout

| Directory | Content |
| --- | --- |
| `packages/` | The packages above. `packages/ui/catalogue.json` describes each component. |
| `tokens/` | Token sources in the DTCG format. `tokens/themes/` has the themes. |
| `apps/` | Console, alarm workspace, static report and documentation site |
| `stories/`, `.storybook/` | Storybook, with a normal and a failure story for each component |
| `examples/` | A standalone planner, a maintenance handover and two example themes |
| `figma/` | The [Figma plugin](docs/figma.md), which reads the catalogue and the tokens |
| `tests/`, `scripts/` | Browser tests, build scripts and checks |

## Read more

- [Architecture decisions](docs/decisions/architecture.md)
- [Accessibility checks](docs/accessibility.md): the steps for a complete task with the keyboard and a screen reader
- [Contribution guide](CONTRIBUTING.md) and [instructions for coding agents](AGENTS.md)
- [Support](docs/support.md), [releases](docs/releasing.md) and [security reports](SECURITY.md)

## Publish the documentation

In the repository settings, select GitHub Actions as the source of Pages and restrict the `github-pages` environment to `main`. Every push to `main` runs the full verification suite and automatically publishes the verified `dist/` directory once all checks pass. If any check fails, the live site remains untouched. You can also trigger a manual run on `main` via `workflow_dispatch`. To roll back, revert the change on `main` and push.
