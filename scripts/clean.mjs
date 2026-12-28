// Remove the output of the package in the current directory. An old file in dist would go into its archive.
import { rm } from 'node:fs/promises';

await rm('dist', { recursive: true, force: true });
