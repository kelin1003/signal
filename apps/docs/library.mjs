// Facts about the built packages. The pages read them here, so a page cannot disagree with the library.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import tokens from '@signal/ui/tokens.json' with { type: 'json' };
import { archiveVersion } from '../../scripts/version.mjs';

export const repository = 'https://github.com/kelin1003/signal/blob/main/';
export const dist = dirname(fileURLToPath(import.meta.resolve('@signal/ui/styles.css')));
const read = file => readFileSync(file, 'utf8');
export const version = archiveVersion();

/** The same unit as the limits in scripts/size-budgets.json. */
export const kilobytes = bytes => (bytes / 1024).toFixed(1) + ' KB';
const gzip = text => gzipSync(text).length;
export const styleSize = name => gzip(read(join(dist, 'css', name + '.css')));
export const completeStyleSize = gzip(read(join(dist, 'styles.css')));
export const styleSizes = readdirSync(join(dist, 'css')).map(file => styleSize(file.slice(0, -4)));

/** The public path of a component page, from the ID of its story. */
export const slugOf = entry => 'component-' + entry.story.slice('components-'.length).split('--')[0];
export const customElements = catalogue.filter(entry => entry.register);

const example = name => `packages/react/examples/${name}.tsx`;
/** The tested React example of a component, or null when the package has none. */
export const reactExample = name => name && existsSync(example(name)) ? read(example(name)).trim() : null;

/** The tokens that a style file reads, in the order of the token list. */
export function tokensOf(styles) {
  const used = new Set([...read(join(dist, 'css', styles + '.css')).matchAll(/var\(--sg-([\w-]+)/g)].map(match => match[1]));
  return tokenNames.filter(name => used.has(name));
}
export const tokenNames = [...Object.keys(tokens.color.base.light), ...Object.keys(tokens.scale)];

const declarations = new Map();
for (const file of readdirSync(dist).filter(name => name.endsWith('.d.ts'))) {
  const source = ts.createSourceFile(file, read(join(dist, file)), ts.ScriptTarget.Latest, true);
  for (const node of source.statements) {
    if ((ts.isFunctionDeclaration(node) || ts.isTypeAliasDeclaration(node)) && node.name) declarations.set(node.name.text, node);
  }
}

/** A declaration with each Signal type that it needs, as the package publishes them. */
export function signature(name) {
  const found = new Set();
  (function add(key) {
    const node = declarations.get(key);
    if (!node || found.has(key)) return;
    found.add(key);
    (function visit(child) {
      if (ts.isTypeReferenceNode(child)) add(child.typeName.getText());
      ts.forEachChild(child, visit);
    })(node);
  })(name);
  if (!found.size) throw Error(`The package has no declaration of ${name}. Correct "helpers" in packages/ui/catalogue.json.`);
  return [...found].map(key => declarations.get(key).getFullText().trim().replace(/^export (declare )?/m, '')).join('\n\n');
}
