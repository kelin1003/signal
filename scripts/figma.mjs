import { presentation } from '../figma/presentation.mjs';
import { execFileSync } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { snapshot } from '@signal/incident-model';
import { bundle, createKit, inventory } from '../figma/kit.mjs';
import { connect } from '../figma/code-connect/build.mjs';

/** The public documentation. Each component set links to its page here. */
const site = 'https://kelin1003.github.io/signal/';
const output = 'dist/figma';
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const folder = async path => Object.fromEntries(await Promise.all((await readdir(path)).filter(file => file.endsWith('.json'))
  .map(async file => [file.slice(0, -5), await json(join(path, file))])));

const system = await folder('tokens/system');
const preferences = await folder('tokens/preferences');
const tokens = await json('tokens/dist/tokens.json');
const catalogue = await json('packages/ui/catalogue.json');
const input = {
  tokens, catalogue, site,
  sources: {
    reference: await json('tokens/reference/color.json'),
    system: { light: system.light, dark: system.dark },
    foundation: system.foundation,
    density: Object.fromEntries(Object.keys(tokens.density).map(name => [name, system[name]])),
    contrast: { light: preferences['contrast.light'], dark: preferences['contrast.dark'] },
    themes: await folder('tokens/themes'),
  },
  mark: (await json('tokens/mark.json')).path,
  states: [5, 8, 9, 10].map(minute => {
    const { north, time } = snapshot(minute);
    return { time, lastTime: north.lastTime, latency: north.latency, summary: north.summary,
      threshold: north.model.threshold, samples: north.samples.map(s => s.value) };
  }),
};
const { kit, warnings } = createKit(input);
kit.presentation = presentation(kit);
for (const warning of warnings) console.warn('Figma: ' + warning);

await mkdir(output, { recursive: true });
await copyFile('figma/manifest.json', join(output, 'manifest.json'));
await writeFile(join(output, 'code.js'), bundle(kit, await readFile('figma/plugin.ts', 'utf8')));
const { collections, text, effects, skipped } = kit;
await writeFile(join(output, 'tokens.json'), JSON.stringify({ collections, textStyles: text, effectStyles: effects, skipped }, null, 2) + '\n');
const guide = await readFile('docs/figma.md', 'utf8') + inventory(kit);
await writeFile(join(output, 'README.md'), guide);
await writeFile('dist/figma.md', guide);
const archive = execFileSync('zip', ['-q', '-X', '-', 'manifest.json', 'code.js', 'tokens.json', 'README.md'], { cwd: output });
await writeFile('dist/signal-figma.zip', archive);

await rm('dist/figma-code-connect', { recursive: true, force: true });
const connected = await connect('dist/figma-code-connect');
console.log(`Figma plugin ready in ${output} and dist/signal-figma.zip: ${kit.sets.length} component sets, ${collections.reduce((sum, c) => sum + c.variables.length, 0)} variables. ${connected}`);
