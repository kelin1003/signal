// Run Changesets on a copy of all public packages. The checkout does not change.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { run } from './parallel.mjs';
import { nextVersion, peerRange, pendingChanges, publicPackages } from './version.mjs';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const directories = (await readdir('packages')).map(name => `packages/${name}`);
const notes = (await readdir('.changeset')).filter(file => file.endsWith('.md') && file !== 'README.md').map(file => `.changeset/${file}`);
const real = [...directories.flatMap(name => [`${name}/package.json`, `${name}/CHANGELOG.md`]), ...notes, '.changeset/config.json'].filter(existsSync);
const state = async () => {
  const hash = createHash('sha256');
  for (const file of real) hash.update(file).update(await readFile(file));
  return [hash.digest('hex'), ...directories.map(name => existsSync(`${name}/CHANGELOG.md`)), (await readdir('.changeset')).length].join();
};

const before = await state();
const cwd = await mkdtemp(join(tmpdir(), 'signal-rehearsal-'));
try {
  await writeFile(join(cwd, 'package.json'), JSON.stringify({ name: 'rehearsal', private: true }));
  await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
  for (const file of ['pnpm-workspace.yaml', ...real]) await cp(file, join(cwd, file));
  const packages = Object.fromEntries(publicPackages().map(({ name, ...item }) => [name, item]));
  const changes = pendingChanges();
  for (const { file, releases } of changes) {
    for (const { name, type } of releases) {
      assert.ok(packages[name], `${file}: "${name}" is not a public package.`);
      assert.ok(type !== 'major' || !packages[name].version.startsWith('0.'), `${file}: use minor for an incompatible change of ${name} before 1.0.`);
    }
  }
  const first = '@signal/ui';
  const add = async (type, line) => {
    await mkdir(join(cwd, '.changeset'), { recursive: true });
    await writeFile(join(cwd, '.changeset/rehearsal.md'), `---\n"${first}": ${type}\n---\n\n${line}\n`);
    return [{ file: `the ${type} exercise`, releases: [{ name: first, type }], line }];
  };

  /** Make one release in the copy, and compare it with the version that the archives promise. */
  async function release(changes) {
    const peers = (...args) => run(process.execPath, [resolve('scripts/release-peers.mjs'), ...args], { cwd });
    const { version } = await json(join(cwd, packages[first].directory, 'package.json'));
    const expected = nextVersion(version, changes);
    await peers('--open');
    await run(resolve('node_modules/.bin/changeset'), ['version'], { cwd });
    await peers();
    for (const [name, { directory }] of Object.entries(packages)) {
      const manifest = await json(join(cwd, directory, 'package.json'));
      // All public packages have one version number, and none of them reaches 1.0 by accident.
      assert.equal(manifest.version, expected, `${name}: Changesets gives an unexpected version.`);
      const changelog = await readFile(join(cwd, directory, 'CHANGELOG.md'), 'utf8');
      for (const { file, releases, line } of changes) {
        if (releases.some(item => item.name === name)) assert.ok(changelog.includes(line), `${name}: the changelog does not contain ${file}.`);
      }
      const peer = manifest.peerDependencies?.['@signal/ui'];
      if (peer) assert.equal(peer, `workspace:${peerRange(expected)}`, `${name}: the peer range does not follow @signal/ui.`);
    }
    assert.deepEqual((await readdir(join(cwd, '.changeset'))).filter(file => file.endsWith('.md') && file !== 'README.md'), []);
    console.log(`All public packages ${version} → ${expected}`);
  }

  // Without a pending change, the exercise starts from the state directly after a release.
  if (nextVersion(packages[first].version, changes)) await release(changes);
  // The next releases start from the ranges and versions of the one before.
  await release(await add('minor', 'Rehearsal of an addition.'));
  await release(await add('patch', 'Rehearsal of a correction.'));
  assert.equal(await state(), before, 'The rehearsal changed the checkout.');
  console.log(`Rehearsed ${notes.length} pending changesets and two later releases in a copy. The checkout did not change.`);
} finally {
  await rm(cwd, { recursive: true, force: true });
}
