// Measure what a consumer downloads, and compare it with scripts/size-budgets.json.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const kb = bytes => (bytes / 1024).toFixed(2);

/** Bundle one module the way a product build does it, with tree shaking and minification. */
async function bundle(source, external = []) {
  const id = '\0consumer';
  const { output } = await build({
    configFile: false,
    logLevel: 'error',
    plugins: [{ name: 'consumer', resolveId: name => name === 'consumer' ? id : null, load: name => name === id ? source : null }],
    build: { write: false, modulePreload: false, target: 'es2022', rolldownOptions: { input: 'consumer', external } },
  });
  return gzipSync(output.map(chunk => chunk.code ?? '').join('\n')).length;
}

/** The sizes of an installed or built @signal/ui, and of @signal/react when its directory is given. */
export async function measureSizes(ui, react) {
  const css = Object.fromEntries(['styles.css', 'tokens.css', 'folio.css', 'inter-latin-wght-normal.woff2', ...readdirSync(`${ui}/dist/css`).map(file => `css/${file}`)]
    .map(file => [file, gzipSync(readFileSync(`${ui}/dist/${file}`)).length]));

  const entry = (directory, target) => JSON.stringify(resolve(directory, target.default));
  const scripts = (directory, external) => Object.entries(json(`${directory}/package.json`).exports)
    .filter(([, target]) => target.types)
    .map(async ([name, target]) => [
      `${json(`${directory}/package.json`).name}${name.slice(1)}`,
      await bundle(`import * as all from ${entry(directory, target)}; globalThis.all = all;`, external),
    ]);
  const root = json(`${ui}/package.json`).exports['.'];
  const helpers = Object.keys(await import(resolve(ui, root.default)));

  return {
    css,
    entries: Object.fromEntries(await Promise.all([...scripts(ui), ...react ? scripts(react, [/^react/, /^@signal\/ui/]) : []])),
    imports: Object.fromEntries(await Promise.all(helpers.map(async name => [
      name, await bundle(`import { ${name} } from ${entry(ui, root)}; globalThis.value = ${name};`),
    ]))),
  };
}

/** Print each size with its limit. Return the problems. */
export function checkSizes(sizes) {
  const budgets = json(new URL('./size-budgets.json', import.meta.url));
  const problems = [];
  const rows = Object.entries(sizes).flatMap(([group, files]) => {
    for (const name of Object.keys(budgets[group])) {
      if (!(name in files)) problems.push(`${group}: "${name}" does not exist. Remove its limit.`);
    }
    return Object.entries(files).map(([name, bytes]) => {
      const limit = budgets[group][name];
      if (!limit) problems.push(`${group}: "${name}" has no limit. It uses ${kb(bytes)} KB.`);
      else if (bytes > limit * 1024) problems.push(`${group}: "${name}" uses ${kb(bytes)} KB. The limit is ${limit} KB.`);
      return { group, name, 'KB gzip': kb(bytes), 'limit KB': limit ?? '-', use: limit ? `${Math.round(bytes / limit / 10.24)}%` : '-' };
    });
  });
  const width = key => Math.max(key.length, ...rows.map(row => String(row[key]).length));
  const columns = Object.keys(rows[0]).map(key => [key, width(key)]);
  const line = row => columns.map(([key, size], index) => index < 2 ? String(row[key]).padEnd(size) : String(row[key]).padStart(size)).join('  ');
  console.log([line(Object.fromEntries(columns.map(([key]) => [key, key]))), ...rows.map(line)].join('\n'));
  return problems;
}

if (import.meta.main) {
  const problems = checkSizes(await measureSizes('packages/ui', 'packages/react'));
  if (problems.length) {
    console.error(`\nCorrect the package or change scripts/size-budgets.json:\n  ${problems.join('\n  ')}`);
    process.exitCode = 1;
  }
}
