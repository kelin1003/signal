import mark from '../tokens/mark.json' with { type: 'json' };
import { mkdir, writeFile } from 'node:fs/promises';
import colors from '../tokens/dist/palettes.json' with { type: 'json' };

await mkdir('apps/console/public', { recursive: true });
await writeFile('apps/console/public/signal.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <path d="${mark.path}" stroke="${colors.folio.light.art}" stroke-width="3.8" stroke-linecap="round"/>
</svg>`);
