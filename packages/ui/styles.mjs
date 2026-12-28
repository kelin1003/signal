import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

// Later files refine earlier ones, for example a drawer refines a dialog.
const order = [
  'action', 'field', 'choice', 'status', 'severity', 'notice', 'metric', 'table',
  'dialog', 'overlay', 'combobox', 'time-range', 'progress', 'navigation', 'shell', 'content',
  'trend', 'topology', 'log',
];
const files = (await readdir('./src/styles')).map(file => file.replace(/\.css$/, ''));
const forgotten = files.filter(name => !order.includes(name));
if (forgotten.length) throw Error(`Add ${forgotten.join(', ')} to the order in packages/ui/styles.mjs.`);

const tokens = '../../tokens/dist';
const [layers] = (await readFile(`${tokens}/tokens.css`, 'utf8')).split('\n');
const parts = await Promise.all(order.map(name => readFile(`./src/styles/${name}.css`, 'utf8')));
const directional = order.filter((name, index) => /:dir\((ltr|rtl)\)/.test(parts[index]));
if (directional.length) throw Error(`Use logical properties in place of :dir() in ${directional.join(', ')}. A bundler for older browsers replaces it with a list of languages.`);
await mkdir('./dist/css', { recursive: true });
await Promise.all(order.map((name, index) => writeFile(`./dist/css/${name}.css`, `${layers}\n${parts[index]}`)));
await writeFile('./dist/styles.css', [await readFile(`${tokens}/tokens.css`, 'utf8'), ...parts].join('\n'));

for (const file of ['tokens.css', 'tokens.js', 'tokens.d.ts', 'tokens.json', 'folio.css']) {
  await copyFile(`${tokens}/${file}`, `./dist/${file}`);
}
await copyFile(`${tokens}/palettes.json`, './dist/colors.json');

const inter = '../../node_modules/@fontsource-variable/inter';
const font = 'inter-latin-wght-normal.woff2';
await copyFile(`${inter}/files/${font}`, `./dist/${font}`);
await copyFile(`${inter}/LICENSE`, './dist/inter-LICENSE.txt');
