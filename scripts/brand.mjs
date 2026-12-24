import { copyFile, mkdir } from 'node:fs/promises';
await mkdir('apps/console/public', { recursive: true });
await copyFile('public/signal.svg', 'apps/console/public/signal.svg');
