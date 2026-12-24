import mark from '../tokens/mark.json' with { type: 'json' };
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import folio from '../tokens/folio.json' with { type: 'json' };

await mkdir('apps/console/public', { recursive: true });
await writeFile('apps/console/public/signal.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <path d="${mark.path}" stroke="${folio.light.art}" stroke-width="3.8" stroke-linecap="round"/>
</svg>`);
await copyFile('tokens/dist/folio.css', 'apps/console/public/folio.css');
