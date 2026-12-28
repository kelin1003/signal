# Working on Signal

Build independent, accessible network operations interfaces using synthetic data. Keep proprietary third-party code, credentials, private identifiers and internal integrations outside this project. Use public documentation for research. No deployment, package publication or Git push without explicit permission.

## Start here

- Read [architecture decisions](docs/decisions/architecture.md) and the relevant story. Current behavior lives in tests and decisions.
- For consumer work use [signal-consumer](.agents/skills/signal-consumer/SKILL.md). Discover markup in `packages/ui/catalogue.json`. Use the generated Custom Elements Manifest for element properties.
- Keep telemetry rules in `packages/incident-model`, browser UI in `packages/ui`, typed React components in `packages/react`, checks for consumers in `packages/tools`, and product layout in the apps. No package has a runtime dependency. React and ESLint are peer dependencies. Import only through public package exports.
- Never replace null with zero, infer current health from stale evidence, or infer recovery from one observation. Preserve a usable script-free report.
- Keep theme colors in `tokens/`. Color is for state and `--sg-accent` is for interaction. Write a state with `data-state` and an alarm severity with `data-severity`. Generated output in dist directories will be overwritten.

## Verify

Run `pnpm install --frozen-lockfile` and the browser setup in the README on a new checkout. Use `pnpm check` for the fast static checks, `pnpm test` for rules, `pnpm build:site` for host changes, and `pnpm build:stories` for documentation after building the libraries. Run `pnpm verify` before handoff. Restart the preview after rebuilding if the server cached files.

In the handoff, explain changed behavior, affected public contracts, verification evidence and anything untested. Do not write in the documentation what is tested or not tested. Inspect screenshot differences before proposing new references. Keep visual approval, release decisions and deprecations with the maintainer. Record recurring adoption problems in the relevant story, test or skill.
