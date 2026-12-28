// The properties of the React components, from the types that @signal/react publishes.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { severities } from '@signal/ui';
import ts from 'typescript';
import { code, escape, table } from './html.mjs';
import { dist } from './library.mjs';

/** The exports that belong to the page of a component, when they are more than the "react" field of its catalogue entry. */
const related = {
  Action: ['Button', 'LinkButton'],
  Menu: ['Menu', 'MenuItem'],
  Table: ['Table', 'TableScroll', 'SortHeader', 'useTableSelection', 'useRowWindow'],
};

const directory = dirname(fileURLToPath(import.meta.resolve('@signal/react')));
const program = ts.createProgram(['index', 'trend', 'topology'].map(name => join(directory, name + '.d.ts')), {
  strict: true, noEmit: true, types: [], target: ts.ScriptTarget.ES2022, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
});
const checker = program.getTypeChecker();
const isOwn = node => dirname(node.getSourceFile().fileName) === directory;
const isSignal = node => isOwn(node) || dirname(node.getSourceFile().fileName) === dist;
const isExported = node => (ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export) !== 0;
const text = parts => ts.displayPartsToString(parts).replace(/\s+/g, ' ');

const exported = new Map();
for (const file of program.getRootFileNames()) {
  for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(file)))) {
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    if (target.valueDeclaration) exported.set(symbol.name, target.valueDeclaration);
  }
}

/** The declaration of the type that a node names, also when a different file declares it. */
function aliasOf(node) {
  const symbol = ts.isTypeReferenceNode(node) ? checker.getSymbolAtLocation(node.typeName) : undefined;
  const target = symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  return target?.declarations?.find(ts.isTypeAliasDeclaration);
}

/** The values of a type that is a list of words. */
function words(node) {
  const type = checker.getNonNullableType(checker.getTypeAtLocation(node));
  const parts = type.isUnion() ? type.types : [type];
  if (!parts.every(part => part.isStringLiteral())) return false;
  const values = parts.map(part => part.value);
  // The compiler does not keep the order of the ranks.
  const ordered = values.every(value => severities.includes(value)) ? severities.filter(name => values.includes(name)) : values;
  return ordered.map(value => `'${value}'`);
}

/** A comment can name a package. TypeScript reads "@signal/ui" as a tag. */
function comment(symbol) {
  const names = symbol.getJsDocTags(checker).filter(tag => tag.name === 'signal').map(tag => '@signal' + text(tag.text));
  return [text(symbol.getDocumentationComment(checker)), ...names].join(' ').trim();
}

/** The type as the package writes it. The words of a list are more useful than its name. */
function typeText(declaration) {
  const alias = aliasOf(declaration.type);
  const list = words(declaration.type);
  const union = [declaration.type, alias?.type].find(type => type && ts.isUnionTypeNode(type));
  if (list) return union ? union.getText().replace(/\s+/g, ' ') : list.join(' | ');
  const node = alias && isOwn(alias) && !isExported(alias) ? alias.type : declaration.type;
  return node.getText().replace(/\s+/g, ' ').replace(/NoInfer<(\w+)>/g, '$1');
}

function describeList(declaration) {
  const alias = words(declaration.type) && aliasOf(declaration.type);
  return alias && isOwn(alias) ? comment(checker.getSymbolAtLocation(alias.name)) : '';
}

function propertiesOf(component) {
  const props = checker.getTypeAtLocation(component.parameters[0]);
  const variants = props.isUnion() ? props.types : [props];
  const isRequired = name => variants.every(variant => !(checker.getPropertyOfType(variant, name).flags & ts.SymbolFlags.Optional));
  const found = new Map();
  for (const variant of variants) {
    for (const symbol of checker.getPropertiesOfType(variant)) {
      const declaration = symbol.declarations?.find(node => ts.isPropertySignature(node) && isSignal(node));
      // In a union, "never" says only that the other variant has the property.
      if (!declaration || declaration.type.kind === ts.SyntaxKind.NeverKeyword) continue;
      found.set(symbol.name, {
        name: symbol.name,
        declaration,
        type: typeText(declaration),
        required: isRequired(symbol.name),
        fallback: symbol.getJsDocTags(checker).filter(tag => tag.name === 'default').map(tag => text(tag.text))[0],
        description: comment(symbol) || describeList(declaration),
      });
    }
  }
  return [...found.values()].sort((a, b) => b.required - a.required);
}

/** The exported types of the package that a declaration names, and the types that those types name. */
function typesOf(node, found = new Set()) {
  (function visit(child) {
    const alias = aliasOf(child);
    if (alias && isOwn(alias) && isExported(alias) && !words(alias.type) && !found.has(alias)) {
      found.add(alias);
      typesOf(alias, found);
    }
    ts.forEachChild(child, visit);
  })(node);
  return found;
}
const declarationText = node => node.getFullText().trim().replace(/^export (declare )?/m, '');

function reference(name, printed) {
  const node = exported.get(name);
  const isHook = name.startsWith('use');
  const rows = isHook ? [] : propertiesOf(node);
  const types = new Set();
  for (const part of isHook ? [node] : rows.map(row => row.declaration.type)) typesOf(part, types);
  const blocks = [...isHook ? [node] : [], ...types].filter(type => !printed.has(type) && printed.add(type));
  return `<h3 id="react-${name.toLowerCase()}"><code>${name}</code></h3>
    ${isHook ? '' : `<p>${escape(comment(checker.getSymbolAtLocation(node.name)))}</p>`}
    ${rows.length ? table(`Properties of ${name}`, ['Property', 'Type', 'Default', 'Purpose'], rows.map(row => [
      `<code>${escape(row.name)}</code>`, `<code class="wrap">${escape(row.type)}</code>`,
      row.required ? 'Necessary' : row.fallback ? `<code>${escape(row.fallback)}</code>` : '—', escape(row.description) || '—'])) : ''}
    ${blocks.length ? code(blocks.map(declarationText).join('\n\n')) : ''}`;
}

const used = new Set();
export function reactReference({ name, react }) {
  if (!react) return '';
  const names = related[name] ?? [react];
  const printed = new Set();
  for (const item of names) {
    if (!exported.has(item)) throw Error(`@signal/react does not export ${item}. Correct apps/docs/react-api.mjs or the catalogue.`);
    used.add(item);
  }
  return `<h2 id="react-api">React properties</h2>
    <p>A component also accepts the native attributes of its main element. A dash says that the types give no default or no description.</p>
    ${names.map(item => reference(item, printed)).join('')}`;
}

/** Each export needs a page, so that a new component cannot stay without documentation. */
export function checkReactReference() {
  const missing = [...exported.keys()].filter(name => !used.has(name));
  if (missing.length) throw Error(`No page describes ${missing.join(', ')} of @signal/react. Add the names to "related" in apps/docs/react-api.mjs.`);
}
