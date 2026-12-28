// Calculate the version of the public packages from the pending changesets. No file changes.
// "pnpm release:rehearse" proves that Changesets gives the same next version.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = file => readFileSync(root + file, 'utf8');
const sizes = ['patch', 'minor', 'major'];

/** The name, the directory and the version of each public package. */
export const publicPackages = () => readdirSync(root + 'packages').flatMap(name => {
  const manifest = JSON.parse(read(`packages/${name}/package.json`));
  return manifest.private ? [] : [{ name: manifest.name, directory: `packages/${name}`, version: manifest.version }];
});

/** The packages, the size of the change and the first line of each pending changeset. An empty changeset has no packages. */
export const pendingChanges = () => readdirSync(root + '.changeset').filter(name => name.endsWith('.md') && name !== 'README.md').map(name => {
  const file = `.changeset/${name}`;
  const [, header, text] = read(file).match(/^---\n([\s\S]*?)---\n?([\s\S]*)$/) ?? [];
  if (header === undefined) throw new Error(`${file}: the file has no header. Use "pnpm exec changeset".`);
  const releases = [...header.matchAll(/^["']?([^"':\s]+)["']?:\s*(major|minor|patch)\s*$/gm)].map(([, name, type]) => ({ name, type }));
  if (releases.length && !text.trim()) throw new Error(`${file}: the description is missing. Write what changes for a consumer.`);
  return { file, releases, line: text.trim().split('\n')[0] };
});

/** All public packages have one version, so the largest change gives the next one. Null means that nothing is pending. */
export function nextVersion(version, changes) {
  const largest = Math.max(-1, ...changes.flatMap(({ releases }) => releases.map(({ type }) => sizes.indexOf(type))));
  const [major, minor, patch] = version.split('.').map(Number);
  return [null, `${major}.${minor}.${patch + 1}`, `${major}.${minor + 1}.0`, `${major + 1}.0.0`][largest + 1];
}

/** The commit of this checkout, or "local" for a copy of the files without Git. */
function commit() {
  try {
    return 'g' + execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'local';
  }
}

/** The version of an archive from this checkout. With pending changesets it is a preview, such as 0.2.0-next.g1a2b3c4. */
export function archiveVersion() {
  const [{ version }] = publicPackages();
  const next = nextVersion(version, pendingChanges());
  return next ? `${next}-next.${commit()}` : version;
}

/** The @signal/ui versions that the other packages accept: the same minor release, or exactly the same preview. */
export const peerRange = version => version.includes('-') ? version : `~${version}`;
