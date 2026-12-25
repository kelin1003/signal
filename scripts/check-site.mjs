import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { pages } from '../apps/docs/reference.mjs';
import { directions } from '../apps/docs/home.mjs';

const paths = ['index.html', ...pages.map(page => page.slug+'.html'),
  ...directions.map(name => 'directions/'+name.toLowerCase()+'.html')];
const entries = JSON.parse(await readFile('dist/storybook/index.json','utf8')).entries;
assert.equal(new Set(paths).size, paths.length, 'Duplicate documentation path');
const links = new Set();
for (const path of paths) {
  const source = await readFile('dist/'+path,'utf8');
  const base = new URL(path, 'https://signal.invalid/preview/');
  for (const [,href] of source.matchAll(/<a\b[^>]*?href="([^"]+)"/g)) {
    const url = new URL(href, base);
    assert.ok(url.origin === base.origin && url.pathname.startsWith('/preview/'), path+' breaks subpath hosting at '+href);
    const target = 'dist/'+url.pathname.slice('/preview/'.length);
    const route = url.searchParams.get('path');
    if (route?.startsWith('/story/')) assert.ok(entries[route.slice(7)], 'Missing story '+route);
    links.add(target.endsWith('/') ? target+'index.html' : target);
  }
}
for (const file of links) assert.ok((await stat(file)).isFile(), 'Missing documentation destination '+file);
console.log(`Checked ${paths.length} documentation pages and studies against ${links.size} local destinations.`);
