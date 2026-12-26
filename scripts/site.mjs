import { shell } from '../apps/operations/shell.mjs';
import { pages } from '../apps/docs/reference.mjs';
import { buildAlarms } from '../apps/alarms/build.mjs';
import { mkdir, copyFile, cp, writeFile, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayMinutes } from '@signal/incident-model';
import { directions, render } from '../apps/docs/home.mjs';
import { report } from '../apps/report/render.mjs';

await mkdir('dist/report', {recursive:true});
await cp('apps/console/dist', 'dist/console', { recursive:true });
const ui = dirname(fileURLToPath(import.meta.resolve('@signal/ui/styles.css')));
await cp(ui, 'dist/ui', { recursive:true });
await copyFile('public/signal.svg', 'dist/signal.svg');
await mkdir('dist/docs', {recursive:true});
await copyFile('tokens/directions.css', 'dist/docs/themes.css');
await cp('apps/docs/figma', 'dist/docs/figma', { recursive:true });
for (const file of ['home.css','interactions.js','showcase.js']) await copyFile('apps/docs/' + file, 'dist/docs/' + file);
await writeFile('dist/index.html', render('Folio'));
for (const page of pages) await writeFile(`dist/${page.slug}.html`, render('Folio', {page}));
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

await mkdir('dist/directions', {recursive:true});
for (const name of directions) {
  await writeFile(`dist/directions/${name.toLowerCase()}.html`, render(name, {study:true}));
}
