import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

export function packageSizes(dist) {
  const gzip = file => gzipSync(readFileSync(join(dist, file))).length;
  return {
    core: gzip('styles.css') + gzip('index.js'),
    trend: gzip('trend.js') + gzip('plot.js'),
  };
}
