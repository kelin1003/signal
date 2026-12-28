// Set the @signal/ui range of the other packages before and after "changeset version".
// Changesets gives a dependent package version 1.0.0 when the new version is outside its peer range.
// So "--open" first accepts each later version, and the second call accepts only the minor release that Changesets wrote.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { peerRange } from './version.mjs';

const { version } = JSON.parse(await readFile('packages/ui/package.json', 'utf8'));
const wanted = `workspace:${process.argv.includes('--open') ? `>=${version}` : peerRange(version)}`;
for (const name of await readdir('packages')) {
  const file = `packages/${name}/package.json`;
  const source = await readFile(file, 'utf8');
  const { peerDependencies } = JSON.parse(source);
  const range = peerDependencies?.['@signal/ui'];
  // The development range has the same key, so replace only the text in the peer block.
  if (range) await writeFile(file, source.replace(/"peerDependencies": \{[^}]*\}/, block => block.replace(`"${range}"`, `"${wanted}"`)));
}
