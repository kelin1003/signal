import { mkdir, copyFile, cp, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayMinutes } from '@signal/incident-model';
import { home } from '../apps/docs/home.mjs';
import { report } from '../apps/report/render.mjs';

await mkdir('dist/report', {recursive:true});
await cp('apps/console/dist', 'dist/console', { recursive:true });
const ui = dirname(fileURLToPath(import.meta.resolve('@signal/ui/styles.css')));
await cp(ui, 'dist/ui', { recursive:true });
await copyFile('public/signal.svg', 'dist/signal.svg');
await copyFile('apps/docs/home.css', 'dist/home.css');
await writeFile('dist/index.html', home);
for (const file of ['report.css','enhance.js']) await copyFile('apps/report/' + file, 'dist/report/' + file);
for (const minute of replayMinutes) await writeFile(`dist/report/${minute}.html`, report(minute));
await cp('examples/maintenance', 'dist/maintenance', { recursive:true });
