# Working on Signal

Build independent, accessible network operations interfaces using synthetic data. Keep proprietary third-party code, credentials, private identifiers and internal integrations outside this project. Use public documentation for research. No deployment, package publication or Git push without explicit permission.

## Start here

- Read [architecture decisions](docs/decisions/architecture.md) and the relevant story. Current behavior lives in tests and decisions.
- For consumer work use [signal-consumer](.agents/skills/signal-consumer/SKILL.md). Discover markup in `packages/ui/catalogue.json`. Use the generated Custom Elements Manifest for element properties.
- Keep telemetry rules in `packages/incident-model`, browser UI in `packages/ui`, and product layout in the apps. Both libraries are runtime independent. Import only through public package exports.
- Never replace null with zero, infer current health from stale evidence, or infer recovery from one observation. Preserve a usable script-free report.
- Keep theme colors in `tokens/`. Generated output in dist directories will be overwritten.

## Verify

Run `pnpm install --frozen-lockfile` and the browser setup in the README on a new checkout. Use `pnpm test` for rules, `pnpm build:site` for host changes, and `pnpm build:stories` for documentation after building the libraries. Run `pnpm verify` before handoff. Restart the preview after rebuilding if the server cached files.

Explain changed behavior, affected public contracts, verification evidence and anything untested. Inspect screenshot differences before proposing new references. Keep visual approval, release decisions and deprecations with the maintainer. Record recurring adoption problems in the relevant story, test or skill.
