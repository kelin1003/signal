import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';
import { snapshot } from '@signal/incident-model';

const output = 'dist/figma';
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const { folio } = await json('tokens/dist/palettes.json');
const overrides = await json('tokens/folio.json');
const css = await readFile('tokens/dist/tokens.css', 'utf8');
const folioCSS = await readFile('tokens/dist/folio.css', 'utf8');

function pixels(source, key) {
  const result = source.match(new RegExp('--sg-' + key + ':\\s*(\\d+)px;'));
  if (!result) throw Error('Missing pixel token --sg-' + key);
  return Number(result[1]);
}

const colors = {};
for (const key of new Set([...Object.keys(folio.light), ...Object.keys(folio.dark), 'art'])) {
  const values = key === 'art' ? overrides : folio;
  const pair = { light: values.light[key], dark: values.dark[key] };
  if (Object.values(pair).some(hex => !/^#[0-9a-f]{6}$/i.test(hex))) {
    throw Error('Expected light and dark Folio colors for ' + key);
  }
  colors[key] = pair;
}

const sizes = {
  radius: pixels(folioCSS, 'radius'),
  'control-height': pixels(css, 'control-height'),
  'cell-padding': pixels(css, 'cell-padding'),
  'type/label': 12,
  'type/body': 14,
  'type/metric': 28,
  'type/display': 36,
};
for (let step = 1; step <= 8; step++) sizes['space-' + step] = pixels(css, 'space-' + step);

const states = [5, 8, 9, 10].map(minute => {
  const { north, time } = snapshot(minute);
  return { time, status: north.status, lastTime: north.lastTime, latency: north.latency,
    summary: north.summary, threshold: north.model.threshold, samples: north.samples.map(s => s.value) };
});
const data = {
  colors, sizes, states,
  mark: (await json('tokens/mark.json')).path,
  catalogue: (await json('packages/ui/catalogue.json')).map(({name, selector, guidance}) => ({name, selector, guidance})),
};
const source = await readFile('figma/plugin.ts', 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2017, alwaysStrict: true },
});
const code = `(function () {
"use strict";
const kit = ${JSON.stringify(data)};
${outputText}
})();`;

await mkdir(output, { recursive: true });
await copyFile('figma/manifest.json', join(output, 'manifest.json'));
await writeFile(join(output, 'code.js'), code);
await writeFile(join(output, 'tokens.json'), JSON.stringify({ colors, sizes }, null, 2) + '\n');
await copyFile('docs/figma.md', join(output, 'README.md'));
await copyFile('docs/figma.md', 'dist/figma.md');
const archive = execFileSync('zip', ['-q', '-X', '-', 'manifest.json', 'code.js', 'tokens.json', 'README.md'], { cwd: output });
await writeFile('dist/signal-figma.zip', archive);
console.log('Folio plugin ready in dist/figma and dist/signal-figma.zip');
