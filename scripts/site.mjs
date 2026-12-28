import { shell } from '../apps/operations/shell.mjs';
import { pages } from '../apps/docs/reference.mjs';
import { buildAlarms } from '../apps/alarms/build.mjs';
import { mkdir, copyFile, cp, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayMinutes } from '@signal/incident-model';
import { render } from '../apps/docs/home.mjs';
import { report } from '../apps/report/render.mjs';
import { index, llms } from '../apps/docs/assistants.mjs';

// An old file would stay in the published site. Storybook writes its own directory at the same time.
for (const name of await readdir('dist').catch(() => [])) {
  if (name !== 'storybook') await rm('dist/' + name, { recursive: true, force: true });
}
await mkdir('dist/report', {recursive:true});
await cp('apps/console/dist', 'dist/console', { recursive:true });
const ui = dirname(fileURLToPath(import.meta.resolve('@signal/ui/styles.css')));
await cp(ui, 'dist/ui', { recursive:true });
await copyFile('public/signal.svg', 'dist/signal.svg');
await mkdir('dist/docs', {recursive:true});
await copyFile('tokens/art.css', 'dist/docs/art.css');
await cp('examples/themes', 'dist/themes', { recursive:true, filter: file => !file.endsWith('.md') });
await cp('apps/docs/figma', 'dist/docs/figma', { recursive:true });
for (const file of ['home.css','interactions.js','showcase.js']) await copyFile('apps/docs/' + file, 'dist/docs/' + file);
// A browser cannot find a package by its name.
await writeFile('dist/docs/form.js', (await readFile('apps/docs/examples/form.js', 'utf8')).replace("'@signal/ui'", "'../ui/index.js'"));
await writeFile('dist/index.html', render());
for (const page of pages) await writeFile(`dist/${page.slug}.html`, render(page));
await writeFile('dist/llms.txt', llms);
await writeFile('dist/components.json', JSON.stringify(index, null, 2) + '\n');
await mkdir('dist/start', {recursive:true});
await copyFile('apps/docs/examples/static.html', 'dist/start/static.html');
await copyFile('docs/accessibility.md','dist/accessibility.md');
await copyFile('CONTRIBUTING.md','dist/CONTRIBUTING.md');
await mkdir('dist/operations', {recursive:true});
for (const file of ['operations.css','operations.js','receipts.js']) await copyFile('apps/operations/'+file, 'dist/operations/'+file);
await buildAlarms();
for (const file of ['report.css','enhance.js']) await copyFile('apps/report/' + file, 'dist/report/' + file);
for (const minute of replayMinutes) await writeFile(`dist/report/${minute}.html`, report(minute));
await cp('examples/maintenance', 'dist/maintenance', { recursive:true });

const maintenance = await readFile('examples/maintenance/index.html', 'utf8');
await writeFile('dist/maintenance/index.html', maintenance.replace('<!-- operations -->', shell('maintenance')));
