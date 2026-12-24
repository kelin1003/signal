# Contributing to Signal

Describe the task, who needs it, the limitation in the existing patterns and a second usage if available. Keep isolated domain logic in its consumer. A maintainer can accept, extend, defer or decline a proposal with a short rationale.

For UI changes include a live story and a failure case, native keyboard behavior, supported tokens, consumer examples, tests and an accessibility note. Update the JSON catalogue and reference types. Run `pnpm verify`. Review changed pixels in context, including dark and compact views. Never regenerate baselines as a blanket fix.

## Compatibility

All pieces are experimental in the local 0.1 preview. Promote a piece after a second usage validates the API, the manual checks are recorded and an unchanged consumer fixture passes. Treat import paths, documented styles and tokens, element properties, accessible semantics and keyboard behavior as contracts. Document any deprecation with a replacement, example diff and earliest removal version.

Use `pnpm exec changeset` to describe a consumer-visible change. During 0.x use minor bumps for incompatible changes and document the migration. Compatible fixes can use patch releases. At 1.0 use SemVer major for breaks, minor for additions and deprecations, and patch for compatible fixes.

## Local release checklist

1. Run `pnpm verify`. Check the archive, API diff, visual changes and [manual checks](docs/accessibility.md). Run an old HTML and React fixture against the candidate before adopting a changed API.
2. Use `pnpm release:rehearse` for a disposable patch and changelog exercise. The real version stays unchanged. When preparing a real release, review pending changesets and use `pnpm exec changeset version` on a release branch.
3. Review the generated changelog and migration notes. Rebuild and install the new archive with `pnpm verify:package`. Obtain maintainer approval for identity, licensing, distribution and any public action.
4. Retain the previous reviewed build for rollback. Revert consumers to it on a regression and issue a corrective release. Keep released artifacts immutable.

CI runs checks only. There is no automatic registry publication or deployment.
