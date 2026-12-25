import { readFile, writeFile, copyFile } from 'node:fs/promises';

const files = ['../../tokens/dist/tokens.css', './src/styles.css'];
const styles = await Promise.all(files.map(file => readFile(file, 'utf8')));
await writeFile('./dist/styles.css', styles.join('\n'));

await copyFile('../../tokens/dist/folio.css', './dist/folio.css');
await copyFile('../../tokens/dist/palettes.json', './dist/colors.json');

const inter = '../../node_modules/@fontsource-variable/inter';
const font = 'inter-latin-wght-normal.woff2';
await copyFile(`${inter}/files/${font}`, `./dist/${font}`);
await copyFile(`${inter}/LICENSE`, './dist/inter-LICENSE.txt');
