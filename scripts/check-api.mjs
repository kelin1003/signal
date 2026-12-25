import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = file => readFile('packages/ui/' + file, 'utf8');
const pkg = JSON.parse(await read('package.json'));
const catalogue = JSON.parse(await read('catalogue.json'));
const css = await read('dist/styles.css') + await read('dist/folio.css');
const surface = {
  entries: Object.keys(pkg.exports),
  types: (await read('dist/index.d.ts')).trim().split('\n'),
  elements: JSON.parse(await read('dist/custom-elements.json')).modules.flatMap(m => m.declarations)
    .map(({ tagName, members }) => ({ tagName, members })),
  variables: [...new Set(css.match(/--sg-[\w-]+(?=:)/g))].sort(),
  patterns: catalogue.map(({name, selector, variants, tones, helpers, story, failure})=>({name, selector, variants, tones, helpers, story, failure})),
};
const path = 'tests/public-api.json';
const current = JSON.stringify(surface, null, 2) + '\n';
if (process.argv.includes('--write')) {
  await writeFile(path, current);
} else {
  assert.equal(current, await readFile(path, 'utf8'), 'Review the public API diff and migration impact before using pnpm api:update');
}
