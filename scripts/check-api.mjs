// Compare every public contract of the libraries with the reviewed snapshot.
import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { basename, join, resolve } from 'node:path';
import ts from 'typescript';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const directories = (await readdir('packages')).map(name => join('packages', name));

/**
 * Read the exports of each entry, the other types of the package that they use, and the module augmentations.
 * A change of a type that no entry exports also changes what a consumer can write.
 */
function declarations(directory, entries) {
  const program = ts.createProgram(Object.values(entries), {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX, skipLibCheck: true, noEmit: true,
  });
  const checker = program.getTypeChecker();
  const own = node => node.getSourceFile().fileName.startsWith(resolve(directory) + '/');
  const target = symbol => symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  const print = nodes => nodes.map(node => node.getText().replace(/\/\*\*[\s\S]*?\*\/\s*/g, '').replace(/\s+/g, ' ')).join('\n');
  const whole = node => ts.isVariableDeclaration(node) ? node.parent.parent : node;
  const sorted = object => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a < b ? -1 : 1));

  const seen = new Set();
  const types = {};
  for (const [entry, file] of Object.entries(entries)) {
    const module = checker.getSymbolAtLocation(program.getSourceFile(file));
    types[entry] = sorted(Object.fromEntries((module ? checker.getExportsOfModule(module) : []).map(item => {
      const symbol = target(item);
      seen.add(symbol);
      return [item.name, print((symbol.declarations ?? []).map(whole))];
    })));
  }

  const augments = node => ts.isModuleDeclaration(node) && (ts.isStringLiteral(node.name) || Boolean(node.flags & ts.NodeFlags.GlobalAugmentation));
  const internal = {};
  function visit(node) {
    if (ts.isIdentifier(node)) {
      const found = checker.getSymbolAtLocation(node);
      const symbol = found && target(found);
      const nodes = (symbol?.declarations ?? []).map(whole).filter(item => own(item) && ts.isSourceFile(item.parent) && !augments(item));
      if (nodes.length && !seen.has(symbol)) {
        seen.add(symbol);
        internal[`${basename(nodes[0].getSourceFile().fileName)} ${symbol.name}`] = print(nodes);
        nodes.forEach(visit);
      }
    }
    ts.forEachChild(node, visit);
  }
  for (const symbol of [...seen]) symbol.declarations?.map(whole).filter(own).forEach(visit);

  const augmentations = {};
  for (const source of program.getSourceFiles().filter(own)) {
    for (const node of source.statements.filter(augments)) {
      augmentations[`${basename(source.fileName)} ${node.name.text}`] = print([node]);
      visit(node);
    }
  }
  return { types, internal: sorted(internal), augmentations: sorted(augmentations) };
}

const packages = {};
for (const directory of directories) {
  const manifest = await json(join(directory, 'package.json'));
  if (manifest.private) continue;
  const typed = Object.entries(manifest.exports).filter(([, target]) => target.types);
  packages[manifest.name] = {
    entries: Object.keys(manifest.exports),
    ...(manifest.peerDependencies && { peers: manifest.peerDependencies }),
    ...(manifest.bin && { commands: Object.keys(manifest.bin) }),
    ...declarations(directory, Object.fromEntries(typed.map(([entry, target]) => [entry, resolve(directory, target.types)]))),
  };
}

const ui = 'packages/ui/';
const catalogue = await json(ui + 'catalogue.json');
const styles = await readFile(ui + 'dist/styles.css', 'utf8') + await readFile(ui + 'dist/folio.css', 'utf8');
const matches = pattern => [...new Set(styles.match(pattern))].sort();
const surface = {
  packages,
  elements: (await json(ui + 'dist/custom-elements.json')).modules.flatMap(module => module.declarations)
    .filter(({ tagName }) => tagName).map(({ tagName, members, events, attributes }) => ({ tagName, members, events, attributes })),
  variables: matches(/--sg-[\w-]+(?=:)/g),
  theme: matches(/\[data-(?:theme|look|density|contrast)="[\w-]+"\]/g),
  layers: styles.slice(0, styles.indexOf('\n')),
  patterns: catalogue.map(({ name, status, selector, styles, needs, parts, attributes, helpers, register, property, events, react, story, failure }) => ({
    name, status, selector, styles, needs, parts: parts.map(part => part.selector), attributes: attributes.map(({ name, values }) => ({ name, values })),
    helpers, register, property, events: events?.map(event => event.name), react, story, failure,
  })),
  deprecations: existsSync(ui + 'deprecations.json') ? await json(ui + 'deprecations.json') : [],
};
const path = 'tests/public-api.json';
const current = JSON.stringify(surface, null, 2) + '\n';
if (process.argv.includes('--write')) await writeFile(path, current);
else if (current !== await readFile(path, 'utf8')) {
  const { stdout } = spawnSync('git', ['diff', '--no-index', '--unified=1', path, '-'], { input: current, encoding: 'utf8' });
  console.error(`The public API changed. Review the difference and the migration impact before you use "pnpm api:update".\n${stdout}`);
  process.exitCode = 1;
}
