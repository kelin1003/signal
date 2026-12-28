// Write an archive of each public package. Copies get the version of the archive, so the checkout does not change.
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { run } from './parallel.mjs';
import { archiveVersion, peerRange, publicPackages } from './version.mjs';

/** Pack all public packages. Return the name, the directory and the archive of each one. */
export async function pack(destination) {
  const version = archiveVersion();
  const temporary = await mkdtemp(join(tmpdir(), 'signal-pack-'));
  try {
    await mkdir(destination, { recursive: true });
    return await Promise.all(publicPackages().map(async ({ name, directory }) => {
      const copy = join(temporary, basename(directory));
      await cp(directory, copy, { recursive: true, filter: file => basename(file) !== 'node_modules' });
      const manifest = JSON.parse(await readFile(join(copy, 'package.json'), 'utf8'));
      manifest.version = version;
      // These ranges have the workspace protocol, which has no meaning outside this repository.
      if (manifest.peerDependencies?.['@signal/ui']) manifest.peerDependencies['@signal/ui'] = peerRange(version);
      if (manifest.devDependencies?.['@signal/ui']) manifest.devDependencies['@signal/ui'] = version;
      await writeFile(join(copy, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');
      const output = await run('pnpm', ['--dir', copy, 'pack', '--json', '--pack-destination', resolve(destination)]);
      return { name, directory, version, archive: JSON.parse(output).filename };
    }));
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  for (const { name, version, archive } of await pack(process.argv[2] ?? 'artifacts')) console.log(`${name} ${version}: ${archive}`);
}
