# Signal

Signal is an independent design system for network operations by Kelin Chauhan. Twenty-eight native patterns and components support a React console, an alarm queue, a static shift report, a maintenance handover and a standalone window planner. All telemetry is synthetic.

[Documentation](https://kelin1003.github.io/signal/) · [North 07 case study](https://kelin1003.github.io/signal/north-07.html) · [Live demo](https://kelin1003.github.io/signal/console/?tour=1) · [Storybook](https://kelin1003.github.io/signal/storybook/)

**Try Signal Operations.** North 07 is one of eight simulated network sites. Open the overview and advance from 10:05 to 10:08 UTC. The last known latency is still 88 ms. Three samples are missing. The chart leaves a gap, the warning stays open and the next action changes to checking the feed. Acknowledge the warning in Alarms, then check the shift report. Advance twice more in the overview to see why a single fresh observation cannot close the incident.

## What to inspect

- **Product decisions.** The [incident model](packages/incident-model/src/incident.ts) owns freshness and recovery. The [trend component](packages/ui/src/trend.ts) shows gaps and supports keyboard inspection without knowing a network threshold.
- **Design handoff.** The [Figma plugin](docs/figma.md) generates editable variants from the catalogue and applies repository tokens in place. A desktop sync test preserved the edited button label and all 241 variable, component set and variant IDs in a single-mode draft.
- **Adoption.** The [planner](examples/planner/README.md) consumes a packed archive. The [static report](apps/report/render.mjs) still explains the incident with JavaScript disabled. Both are author-built examples. Independent team adoption and manual screen reader evaluation remain open.

![Signal console showing North 07 and a gap at 10:02](tests/visual.spec.ts-snapshots/current-chromium-darwin.png)

## Run locally

Use Node 24 or Node 22.18+, pnpm 12.18.0 and the zip and unzip commands. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

| Open with the preview running | What to try |
| --- | --- |
| [Design system](http://127.0.0.1:4173/) | Browse Folio in light or dark mode, search the catalogue and try North 07 |
| [Case study](http://127.0.0.1:4173/north-07.html) | Compare the same reading at two different cutoffs and trace the design decisions |
| [Foundations](http://127.0.0.1:4173/foundations.html) | Try density, direction, contrast, spacing and keyboard focus |
| [Component references](http://127.0.0.1:4173/components.html) | Filter 28 entries, switch between the working example and failure case and copy native markup |
| [Workflow guides](http://127.0.0.1:4173/patterns.html) | Follow seven complete operational patterns |
| [Operations console](http://127.0.0.1:4173/console/) | Sort, filter to warnings, open North 07, advance and reset |
| [Alarm workspace](http://127.0.0.1:4173/alarms/) | Acknowledge an alarm, replay evidence loss and export the handover |
| [Window planner](http://127.0.0.1:4173/planner/) | Try the [standalone starter](http://127.0.0.1:4173/signal-starter.zip) built from the packed UI |
| [Figma plugin](http://127.0.0.1:4173/figma.html) | Import the [development kit](docs/figma.md) into a blank draft and review token differences before applying changes |
| [Static handover](http://127.0.0.1:4173/report/8.html) | Compare readings with JavaScript disabled |
| [Trend story](http://127.0.0.1:4173/storybook/?path=/story/components-trend--overview) | Change the cutoff, theme, density or direction, then inspect the failure case |
| [Maintenance handover](http://127.0.0.1:4173/maintenance/) | Complete a checklist composed from the public recipes |

For rapid changes use `pnpm dev` for the console alone or `pnpm storybook` for the catalogue after building the libraries. Rebuild shared sources with `pnpm build:libs`. The full production build in `dist/` uses relative links and can be served under a subpath.

## Use the package

Run `pnpm pack:ui` to create a local archive in `artifacts/`. Install that archive in an ESM application. See the [consumer guide](packages/ui/README.md) for the HTML evidence and typed chart input.

```js
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import '@signal/ui/trend'
document.documentElement.dataset.look = 'folio'
```

See the [planner source](examples/planner/README.md) for a small application with a package archive and Vite as its only dependencies. The [Figma workflow](docs/figma.md) generates editable variants and bound variables from the same built palette.

The chart is the only registered custom element. Buttons, links, labelled fields, tables and dialogs use browser semantics. Read the [architectural decisions](docs/decisions/architecture.md), [pattern catalogue](packages/ui/catalogue.json) and [incident rules](packages/incident-model/src/incident.ts).

## Verify a change

```sh
pnpm exec playwright install --only-shell chromium firefox webkit
pnpm verify
```

Verification builds the hosts and local archives, exercises a simulated Figma host, checks API and type contracts, runs unit tests, installs the packed UI into two temporary consumers, rehearses a patch release in isolation and executes browser tests. The browser tests use port 4173. Stop any unrelated server on that port first.

- `pnpm check` checks lint, story and test types, and the public surface after a build. Review contract changes before regenerating the fixture with `pnpm api:update`.
- `pnpm e2e` tests the built site. Browser journeys run on three engines. The story scans run in Chromium. Pixel comparisons use macOS Chromium references with bundled Inter.
- `pnpm benchmark` measures the 100-row sort helper and DOM reorder through two animation frames. It writes 30 warm samples to `artifacts/benchmark.json`. This lab fixture excludes React and does not measure real user experience.
- [Manual accessibility protocol](docs/accessibility.md) lists screen reader and human checks still needed for the WCAG 2.2 AA target.
- [Contribution and release guide](CONTRIBUTING.md) describes stability, changesets, compatibility and rollback.
- [Agent instructions](AGENTS.md) and the [maintenance exercise](examples/maintenance/README.md) explain discovery, adoption and self-check limitations.

## Status

This is an independent experimental project. The UI package is distributed for local evaluation as a build artifact. No npm release or open-source license has been issued. The UI archive includes the Inter font license.


## GitHub Pages

The workflow verifies pushes and pull requests without deploying. For a reviewed public repository, select **Settings → Pages → GitHub Actions** and restrict the `github-pages` environment to `main`. A manual run of the verification workflow on `main` publishes the freshly verified `dist/` directory, including Storybook and local evaluation downloads. Keep the previous working commit available for rollback. Reverting a change requires a new manual deployment to update Pages.
