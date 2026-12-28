# Contributing to Signal

Start with the task. Say who needs the change, what the existing components cannot do, and where a second product or page has the same need. Logic that only one product needs stays in that product.

The owner of the repository, `@kelin1003`, is the maintainer. The maintainer decides about proposals, the status of a component, deprecations, screenshot references and releases. The answer to a proposal is accept, extend, defer or decline, with a short reason in the issue.

## Make a change

1. Install with `pnpm install --frozen-lockfile`, and install the browsers as the README shows.
2. Change the component, its catalogue entry, its types, its story and its tests together. Each component has a live story and a failure case. When a behavior exists in HTML and in React, change the two versions together, and add its steps to `tests/behavior.spec.ts`.
3. Use tokens for each value. Use native HTML before ARIA.
4. Run `pnpm check` while you work, and `pnpm verify` before you ask for a review.
5. Run `pnpm exec changeset` for each change that a consumer can see. Write what changes, and what the consumer must do.
6. In the documentation, write how to use a component, what it supports and its known problems. Write test results in the pull request.

Look at each changed screenshot in context, also in dark and compact views. Never update all references to make a check pass.

Each component has two reference pictures, one in the Folio look and one in the dark base look. After the maintainer approves a change, make only the pictures of that component again:

```sh
pnpm exec playwright test tests/components.spec.ts --project chromium --grep "appearance of Badge" --update-snapshots
```

The pictures need Chromium on macOS. On a computer of a developer, 8 different pixels are permitted. In CI, 100 are permitted, because its Mac has a different processor. A small icon has fewer pixels than that, so run `pnpm verify` on macOS before you merge a change of a style.

## Commands

The times are from one 12-core computer with a warm cache. They are not a promise.

- `pnpm build:libs` (3 s): tokens and packages.
- `pnpm check` (3 s): catalogue, ESLint, `signal check`, types and the public API.
- `pnpm test` (2 s): rules, helpers and tools.
- `pnpm check:sizes` (1 s): the size of each file, entry and single import, with its limit.
- `pnpm verify:package` (4 s): the archives in products outside the workspace.
- `pnpm release:rehearse` (2 s): all pending changesets, in a copy.
- `pnpm build` (30 s): libraries, site and Storybook.
- `pnpm verify` (several minutes): everything, with all browser tests.

`pnpm verify` runs independent parts at the same time and prints the name of each part that fails. `pnpm e2e` runs only the browser tests. The browser tests use port 4173. Set `SIGNAL_PORT` to use a different port.

`pnpm check` compares the public API with `tests/public-api.json`. If the difference is intended, run `pnpm api:update` and explain the change in the pull request.

`pnpm check:sizes` reads its limits from `scripts/size-budgets.json`. A new file or export needs a limit. Raise a limit only with a reason in the pull request.

## Contracts

These are contracts with consumers: import paths, documented classes, attributes and tokens, element properties and events, accessible semantics, and keyboard behavior. The internal DOM of a custom element is not a contract.

All public packages have the same version number. During 0.x, an incompatible change is a minor release with a migration note, and a compatible correction is a patch release. From 1.0, an incompatible change is a major release, an addition or a deprecation is a minor release, and a compatible correction is a patch release.

## From experimental to stable

Each component is experimental today. The maintainer can change the status in `packages/ui/catalogue.json` to `stable` when all these statements are true:

- Two products or pages use the component through the public packages.
- Its contract did not change in the last minor release.
- Its catalogue entry has `useWhen`, `avoidWhen`, `keyboard` and `attributes`, and each known problem has an issue.
- Its tests pass in Chromium, Firefox and WebKit. They cover the keyboard, right-to-left text, a width of 320 CSS pixels, 200% text and forced colors.
- An axe scan of its story and of its failure case finds no violation.
- A person did the [accessibility checks](docs/accessibility.md) with VoiceOver and Safari, and with NVDA and Firefox. The pull request gives the versions and the result.
- Its files are inside their size limits.

A component that no longer meets a statement gets a known problem first. The maintainer then decides about the status.

## Deprecate a name

1. Add the new name. The old name continues to work.
2. Add an entry to `packages/ui/deprecations.json` with `kind`, `name`, `replacement`, `since`, `removal` and `note`. The existing entries show the format.
3. Run `pnpm exec signal migrate <paths>` to see the replacements in this repository, and add `--write` to write them. For a name without the prefix `sg-`, also add `--unprefixed`.
4. Write a changeset with the old name, the new name and the earliest removal version.

`removal` is the earliest version without the old name. During 0.x it is at least one minor release after `since`. From 1.0 it is the next major release or later. A name that no release contained can go at once, and then both fields have the same version.

The ESLint rule `@signal/no-deprecated` and `signal migrate` read this file from the installed package. They replace names of the kinds `class` and `variable`. `signal migrate` prints each entry of a different kind, so that a person can change it. For a function, a property or a type, also add a `@deprecated` comment, because editors show it.

## Checks on GitHub

Each pull request and each push to `main` runs the checks: static checks and unit tests with Node 22 and 24, the package verification, the browser tests in Chromium, Firefox and WebKit on Linux, the screenshot references on macOS, and the site build. A new commit stops the checks of the previous one.

The same workflow publishes the documentation site to GitHub Pages automatically on pushes to `main` (or manual `workflow_dispatch` runs on `main`) only after all checks pass. If any check fails, the live site stays untouched. No workflow publishes a package.

Dependabot proposes updates each week, in groups, and waits at least seven days after a release. A separate workflow reviews new dependencies in a pull request and audits the locked dependencies each week.

## Release

[Releasing Signal](https://github.com/kelin1003/signal/blob/main/docs/releasing.md) gives the steps from a changeset to an archive, and the rollback. [Support](https://github.com/kelin1003/signal/blob/main/docs/support.md) gives the browser range, the React and Node range, and the version policy. Report a vulnerability as [the security policy](https://github.com/kelin1003/signal/blob/main/SECURITY.md) describes, and not in an issue.
