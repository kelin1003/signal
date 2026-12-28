# Releasing Signal

The result of a release is one archive for each public package: `@signal/ui`, `@signal/react` and `@signal/tools`. All three have the same version. No workflow publishes a package.

## Open decisions

Only the maintainer can make these decisions. Until then, use the archives for evaluation only.

- **License.** The repository has no license, so nobody has permission to use, copy or change the code outside the limits of the law. The packages have no `license` field. The Inter font in `@signal/ui` has its own license, and the archive contains it.
- **npm scope.** Make sure that you own the `@signal` scope on the public registry. A different scope changes each import path.
- **Publication.** `publishConfig.access` is `restricted`. There is no registry, no token and no provenance configuration.

## Prepare

1. Create a release branch from `main`.
2. Run `pnpm verify`. Look at each screenshot difference.
3. Do the [accessibility checks](accessibility.md) for each changed component, and write the results in the pull request.
4. Run `pnpm release:rehearse`. It uses all pending changesets on a copy, makes two more releases after it, and prints each version. It fails if a package reaches 1.0 without a decision.
5. Run `pnpm release:version`. Changesets writes the versions and the changelogs, and removes the used changesets. The command also sets the `@signal/ui` range of the other packages to the same minor release, such as `~0.2.0`. If the command stops before the end, restore the files with Git and run it again.
6. Read the changelogs. Each incompatible change has the old name, the new name and the migration.
7. Check each `removal` version in `packages/ui/deprecations.json`.
8. Run `pnpm build` and `pnpm check`. The new versions change `tests/public-api.json`. Review the difference, and run `pnpm api:update`.
9. Run `pnpm verify` again, and merge the branch after the review.

## Make the archives

1. Check out the merged commit in a clean directory, and run `pnpm install --frozen-lockfile`.
2. Run `pnpm pack:all`. The archives are in `artifacts/`. Do not use `npm pack` or `pnpm pack`, because only this command writes the correct version and the correct ranges.
3. Run `pnpm verify:package`. It makes its own archives from the same files and uses them outside the workspace.
4. Write down the checksums with `shasum -a 256 artifacts/*.tgz`.
5. Add a Git tag to the commit, for example `v0.2.0`. Keep the archives and the checksums with the tag.

A released archive never changes. A correction is a new version.

## The version of an archive

The sources keep the version of the last release until step 5 of the preparation. An archive must not have that version when it contains later changes. So `pnpm pack:all` and the site use this rule:

- No pending changeset: the archive has the plain version, such as `0.2.0`.
- Pending changesets: the archive is a preview, such as `0.2.0-next.g1a2b3c4`. The first part is the next version that the changesets give. The last part is the short commit, after the letter `g`. A copy of the files without Git gives `0.2.0-next.local`.

The packages of one preview accept only each other. The packages of a release accept each correction of the same minor release. The checkout does not change.

Commit your changes before you make a preview for a different person, because the version names the commit and not the changes after it. A preview has no changelog. Its changes are in `.changeset/`.

## Update a product

1. Install the three archives of the same version.
2. Run `signal migrate src` to see the replacements, and `signal migrate src --write` to write them. The command only lists the names without the prefix `sg-`, because your product can use the same names. Check them, and then add `--unprefixed`.
3. Run `signal check src` and the type check of the product.

## Roll back

A product:

1. Restore the previous lockfile and the previous archives.
2. Restore the markup of the previous version, because `signal migrate` changes names in one direction only.

The library:

1. Tell the consumers which version is wrong, and which version to use.
2. Revert the change on `main`, and add a changeset that explains the correction.
3. Release a patch version. Do not change or replace the wrong archive.

The documentation site:

1. Revert the change on `main` and push.
2. The workflow "Verify Signal and publish Pages" runs automatically and publishes after all checks pass (you can also re-run it manually on `main` if needed).
