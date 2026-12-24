# Signal

A design system for network operations. Eight native patterns and components support a React console, a static shift report and an interactive Storybook catalogue. All telemetry is synthetic.

**Try North 07.** At 10:05 UTC the site is reporting 88 ms. Advance to 10:08 without receiving another measurement. The chart preserves the gap, the warning stays in history and the suggested check changes to the monitoring feed. Advance twice more to see why one fresh observation is insufficient to close the incident.

![Signal console showing North 07 and a gap at 10:02](tests/visual.spec.ts-snapshots/current-chromium-darwin.png)

## Run locally

Use Node 24 or Node 22.18+ and pnpm 12.18.0. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview
```

| Open with the preview running | What to try |
| --- | --- |
| [Design system](http://127.0.0.1:4173/) | Browse Folio in light or dark mode, search the catalogue and try North 07 |
| [Operations console](http://127.0.0.1:4173/console/) | Sort, filter to warnings, open North 07, advance and reset |
| [Static handover](http://127.0.0.1:4173/report/8.html) | Compare readings with JavaScript disabled |
| [Trend story](http://127.0.0.1:4173/storybook/?path=/story/components-trend--overview) | Change the cutoff, theme, density or direction, then inspect the failure case |
| [Maintenance handover](http://127.0.0.1:4173/maintenance/) | Complete a checklist composed from the public recipes |

For rapid changes use `pnpm dev` for the console alone or `pnpm storybook` for the catalogue after building the libraries. Rebuild shared sources with `pnpm build:libs`. The full production build in `dist/` uses relative links and can be served under a subpath.

## Use the package

Run `pnpm pack:ui` to create a local archive in `artifacts/`. Install that archive in an ESM application. See the [consumer guide](packages/ui/README.md) for the HTML evidence and typed chart input.

```js
import '@signal/ui/styles.css'
import '@signal/ui/trend'
```

The chart is the only registered custom element. Buttons, links, labelled fields, tables and dialogs use browser semantics. Read the [architectural decisions](docs/decisions/architecture.md), [pattern catalogue](packages/ui/catalogue.json) and [incident rules](packages/incident-model/src/incident.ts).

## Verify a change

```sh
pnpm exec playwright install --only-shell chromium firefox webkit
pnpm verify
```

Verification builds the hosts, checks API and type contracts, runs unit tests, installs the packed UI into two temporary consumers, rehearses a patch release in isolation and executes browser tests. The browser tests use port 4173. Stop any unrelated server on that port first.

- `pnpm check` checks lint, story and test types, and the public surface after a build. Review contract changes before regenerating the fixture with `pnpm api:update`.
- `pnpm e2e` tests the built site. Browser journeys run on three engines. The story scans run in Chromium. Pixel comparisons use macOS Chromium references with bundled Inter.
- `pnpm benchmark` measures the 100-row sort helper and DOM reorder through two animation frames. It writes 30 warm samples to `artifacts/benchmark.json`. This lab fixture excludes React and does not measure real user experience.
- [Manual accessibility protocol](docs/accessibility.md) lists screen reader and human checks still needed for the WCAG 2.2 AA target.
- [Contribution and release guide](CONTRIBUTING.md) describes stability, changesets, compatibility and rollback.
- [Agent instructions](AGENTS.md) and the [maintenance exercise](examples/maintenance/README.md) explain discovery, adoption and self-check limitations.

## Status

This is an independent, experimental local preview. No package or public demo has been released. The project name, package scope and open-source license need confirmation before distribution. The UI archive includes the Inter font license.
