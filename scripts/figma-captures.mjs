import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { crc32 } from 'node:zlib';

const directory = 'apps/docs/figma';
const code = await readFile('dist/figma/code.js', 'utf8');
const { presentation, sets, collections } = JSON.parse(code.match(/^const kit = (.*);$/m)[1]);
const { revision, sheets } = presentation;

function inspect(bytes) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Expected a PNG');
  let offset = 8;
  let type;
  while (offset < bytes.length) {
    const end = offset + 8 + bytes.readUInt32BE(offset);
    type = bytes.toString('ascii', offset + 4, offset + 8);
    assert.equal(crc32(bytes.subarray(offset + 4, end)), bytes.readUInt32BE(end), 'Damaged PNG');
    offset = end + 4;
  }
  assert.equal(type, 'IEND');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.ok(width >= 600 && height >= 300 && Math.max(width, height) <= 8192);
  return { width, height, sha256: createHash('sha256').update(bytes).digest('hex') };
}

const path = process.argv[2];
const capture = path && JSON.parse(await readFile(path, 'utf8'));
if (capture) assert.equal(capture.revision, revision, 'Export again with the current plugin.');
const assets = {};
const files = new Map();
for (const name of Object.keys(sheets)) {
  const filename = directory + '/' + name + '.png';
  const bytes = capture ? Buffer.from(capture.images[name], 'base64') : await readFile(filename);
  assets[name] = inspect(bytes);
  files.set(filename, bytes);
}
const color = collections.find(c => c.key === 'color');
const aliases = ['accent', 'brand', 'warning'].map(name => {
  const { values } = color.variables.find(v => v.name === name);
  return [name, ...['folio/light', 'folio/dark'].map(mode => values[mode].alias.replace('reference/', ''))];
});
const manifest = { revision, aliases, sets: sets.length, variants: sets.reduce((n, s) => n + s.variants.length, 0), assets };
const output = directory + '/captures.json';
if (capture) {
  for (const [filename, bytes] of files) await writeFile(filename, bytes);
  await writeFile(output, JSON.stringify(manifest, null, 2) + '\n');
} else {
  const images = (await readdir(directory)).filter(name => /\.png$/i.test(name)).sort();
  assert.deepEqual(images, Object.keys(sheets).map(name => name + '.png').sort(), 'Only exported sheets belong in the Figma gallery.');
  assert.deepEqual(JSON.parse(await readFile(output, 'utf8')), manifest, 'Refresh Figma captures. See docs/figma.md.');
}
console.log('Checked ' + files.size + ' documentation sheets.');
