import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { pages } from '../apps/docs/reference.mjs';
import { repository } from '../apps/docs/library.mjs';
import { index } from '../apps/docs/assistants.mjs';

const paths = ['index.html', 'start/static.html', ...pages.map(page => page.slug+'.html')];
const entries = JSON.parse(await readFile('dist/storybook/index.json','utf8')).entries;
assert.equal(new Set(paths).size, paths.length, 'Duplicate documentation path');
const links = new Set();
const ids = new Map();
const anchors = [];
const external = new Set();
const allowedHosts = new Set(['github.com', 'developers.figma.com']);
for (const path of paths) {
  const source = await readFile('dist/'+path,'utf8');
  const base = new URL(path, 'https://signal.invalid/preview/');
  const found = [...source.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
  const repeated = found.filter((id, position) => found.indexOf(id) !== position);
  assert.deepEqual(repeated, [], path + ' uses an id more than one time');
  ids.set('dist/' + path, new Set(found));
  assert.doesNotMatch(source, /<th\b[^>]*>\s*<\/th>/, path + ' has a table header without text');
  for (const [,href] of source.matchAll(/<(?:a|img|script|link)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {

    const url = new URL(href, base);
    if (url.origin !== base.origin) {
      assert.ok(url.protocol === 'https:' && allowedHosts.has(url.hostname) && !url.username && !url.password && !url.port, 'Unexpected destination ' + href);
      external.add(url.href);
      // The online check cannot see a file before its commit is public.
      if (url.href.startsWith(repository)) assert.ok(existsSync(url.href.slice(repository.length)), path + ' links to a file that is not in the repository: ' + href);
      continue;
    }
    assert.ok(url.origin === base.origin && url.pathname.startsWith('/preview/'), path+' breaks subpath hosting at '+href);
    const target = 'dist/'+url.pathname.slice('/preview/'.length);
    const route = url.searchParams.get('path');
    if (route?.startsWith('/story/')) assert.ok(entries[route.slice(7)], 'Missing story '+route);
    const file = target.endsWith('/') ? target+'index.html' : target;
    links.add(file);
    if (url.hash) anchors.push({ path, href, file, id: decodeURIComponent(url.hash.slice(1)) });
  }
}
for (const { path, href, file, id } of anchors) {
  if (ids.has(file)) assert.ok(ids.get(file).has(id), `${path} links to ${href}, but no element has the id "${id}"`);
}
// llms.txt and components.json have relative links to the same pages.
for (const [, href] of (await readFile('dist/llms.txt', 'utf8')).matchAll(/\]\(\.\/([^)]+)\)/g)) links.add('dist/' + href);
for (const { page } of index.components) links.add('dist/' + page);
for (const file of links) assert.ok((await stat(file)).isFile(), 'Missing documentation destination '+file);
console.log(`Checked ${paths.length} documentation pages against ${links.size} local destinations.`);

// Keep the normal build offline. Check network availability separately before publishing.
if (process.argv.includes('--online')) {
  for (const href of external) {
    const response = await fetch(href, { signal: AbortSignal.timeout(15000) });
    await response.body?.cancel();
    assert.ok(response.ok, href+' returned '+response.status);
    console.log(response.status, href);
  }
}

const folio = await readFile('apps/docs/home.css', 'utf8');
assert.doesNotMatch(folio, /#[a-f0-9]{3,8}\b/i, 'Use Signal theme tokens for Folio colors');
const interactions = await readFile('apps/docs/interactions.js', 'utf8');
assert.doesNotMatch(interactions, /\.showModal\s*\(/, 'Use openDialog for focus restoration');
