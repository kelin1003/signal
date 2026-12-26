import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { pages } from '../apps/docs/reference.mjs';
import { directions } from '../apps/docs/home.mjs';

const paths = ['index.html', ...pages.map(page => page.slug+'.html'),
  ...directions.map(name => 'directions/'+name.toLowerCase()+'.html')];
const entries = JSON.parse(await readFile('dist/storybook/index.json','utf8')).entries;
assert.equal(new Set(paths).size, paths.length, 'Duplicate documentation path');
const links = new Set();
const external = new Set();
const allowedHosts = new Set(['github.com', 'developers.figma.com']);
for (const path of paths) {
  const source = await readFile('dist/'+path,'utf8');
  const base = new URL(path, 'https://signal.invalid/preview/');
  for (const [,href] of source.matchAll(/<(?:a|img|script|link)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {

    const url = new URL(href, base);
    if (url.origin !== base.origin) {
      assert.ok(url.protocol === 'https:' && allowedHosts.has(url.hostname) && !url.username && !url.password && !url.port, 'Unexpected destination ' + href);
      external.add(url.href);
      continue;
    }
    assert.ok(url.origin === base.origin && url.pathname.startsWith('/preview/'), path+' breaks subpath hosting at '+href);
    const target = 'dist/'+url.pathname.slice('/preview/'.length);
    const route = url.searchParams.get('path');
    if (route?.startsWith('/story/')) assert.ok(entries[route.slice(7)], 'Missing story '+route);
    links.add(target.endsWith('/') ? target+'index.html' : target);
  }
}
for (const file of links) assert.ok((await stat(file)).isFile(), 'Missing documentation destination '+file);
console.log(`Checked ${paths.length} documentation pages and studies against ${links.size} local destinations.`);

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
