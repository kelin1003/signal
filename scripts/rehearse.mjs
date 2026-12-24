// Exercise Changesets in a disposable copy without versioning the actual checkout.
import { mkdtemp, mkdir, cp, readFile, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const cwd = await mkdtemp(join(tmpdir(), 'signal-rehearsal-'));
try {
  await mkdir(join(cwd, 'packages/ui'), {recursive: true});
  await mkdir(join(cwd, '.changeset'));
  for (const path of ['pnpm-workspace.yaml', 'packages/ui/package.json', '.changeset/config.json']) {
    await cp(path, join(cwd, path));
  }
  await writeFile(join(cwd, 'package.json'), JSON.stringify({ name: 'rehearsal', private: true, workspaces:['packages/*'] }));
  await symlink(resolve('node_modules'), join(cwd,'node_modules'), 'dir');
  const manifest = async () => JSON.parse(await readFile(join(cwd,'packages/ui/package.json'), 'utf8'));
  const [major, minor, patch] = (await manifest()).version.split('.').map(Number);
  const message = 'Local rehearsal of a compatible documentation correction.';
  await writeFile(join(cwd,'.changeset/local-only.md'), `---\n"@signal/ui": patch\n---\n\n${message}\n`);
  execFileSync(resolve('node_modules/.bin/changeset'), ['version'], {cwd, stdio:'inherit'});
  assert.equal((await manifest()).version, [major,minor,patch+1].join('.'));
  assert.ok((await readFile(join(cwd,'packages/ui/CHANGELOG.md'),'utf8')).includes(message));
  console.log('Verified a patch increment and changelog in a disposable workspace.');
} finally {
  await rm(cwd, { recursive:true, force:true });
}
