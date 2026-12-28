// Install the archives of all public packages in products outside the workspace, and use them there.
// Only host-side dependencies are linked, so an undeclared dependency or a missing file fails here.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { replayMinutes } from '@signal/incident-model';
import { checkSizes, measureSizes } from './package-sizes.mjs';
import { pack } from './pack.mjs';
import { parts, run } from './parallel.mjs';
import { peerRange } from './version.mjs';
import { checkPage } from './verify-page.mjs';

const temporary = await mkdtemp(join(tmpdir(), 'signal-consumers-'));
const at = (...path) => join(temporary, ...path);
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const bin = name => resolve('node_modules/.bin', name);

async function link(product, name, source = '.') {
  const target = at(product, 'node_modules', name);
  await mkdir(dirname(target), { recursive: true });
  await symlink(resolve(source, 'node_modules', name), target, 'dir');
}

async function install(product, archives) {
  await mkdir(at(product), { recursive: true });
  await writeFile(at(product, 'package.json'), '{"private":true,"type":"module"}');
  // The host supplies peer dependencies such as React.
  await run('npm', ['install', '--no-save', '--package-lock=false', '--legacy-peer-deps', '--offline', '--ignore-scripts',
    '--no-audit', '--no-fund', '--cache', at(`${product}-cache`), ...archives], { cwd: at(product) });
}

/** Each import path of a package, with the file in the archive. A pattern gives one path for each file. */
async function exportsOf(directory) {
  const manifest = json(join(directory, 'package.json'));
  const paths = await Promise.all(Object.entries(manifest.exports).map(async ([name, target]) => {
    const file = target.default ?? target;
    const path = manifest.name + name.slice(1);
    if (!file.includes('*')) return [{ path, file, types: target.types }];
    const [before, after] = file.split('*');
    return (await readdir(join(directory, before))).filter(item => item.endsWith(after))
      .map(item => ({ path: path.replace('*', item.slice(0, -after.length)), file: before + item }));
  }));
  return paths.flat();
}

async function checkArchive({ archive, directory: source, version }) {
  const files = (await run('tar', ['-tzf', archive])).trim().split('\n').map(file => file.replace('package/', ''));
  const manifest = JSON.parse(await run('tar', ['-xzOf', archive, 'package/package.json']));
  const text = JSON.stringify(manifest);
  assert.ok(!text.includes('workspace:'), `${manifest.name}: the packed manifest contains the workspace protocol. Pack with scripts/pack.mjs.`);
  assert.equal(manifest.version, version, `${manifest.name}: the archive has a wrong version.`);
  assert.ok(manifest.files.includes('CHANGELOG.md'), `${manifest.name}: add CHANGELOG.md to "files", because it contains the migrations.`);
  for (const field of ['name', 'version', 'description', 'keywords', 'type', 'files', 'exports', 'publishConfig']) {
    assert.ok(manifest[field], `${manifest.name}: add "${field}" to package.json.`);
  }
  assert.equal(manifest.repository?.directory, source, `${manifest.name}: repository.directory must be ${source}.`);
  const peer = manifest.peerDependencies?.['@signal/ui'];
  if (peer) assert.equal(peer, peerRange(version), `${manifest.name}: the archives must accept only the @signal/ui version that belongs to them.`);
  const wrong = files.filter(file => /\.map$|\.test\.|(^|\/)(tests?|node_modules)\/|(^|\/)\.|tsconfig|\.config\.|(?<!\.d)\.[mc]?tsx?$/.test(file));
  assert.deepEqual(wrong, [], `${manifest.name}: the archive contains private files.`);
  // The build does not empty dist, so a file of a removed module can stay there.
  const stale = files.filter(file => /^dist\/[\w-]+\.js$/.test(file) && file !== 'dist/tokens.js'
    && !['ts', 'tsx'].some(type => existsSync(join(source, file.replace('dist/', 'src/').replace(/js$/, type)))));
  assert.deepEqual(stale, [], `${manifest.name}: delete ${source}/dist and build again. These modules have no source.`);
  const targets = Object.values(manifest.exports).flatMap(target => typeof target === 'string' ? [target] : Object.values(target));
  for (const target of targets.filter(item => !item.includes('*'))) {
    assert.ok(files.includes(target.slice(2)), `${manifest.name}: the archive does not contain ${target}.`);
  }
  return `${manifest.name} ${manifest.version}: ${files.length} files${manifest.license ? '' : ', no license (open decision)'}`;
}

/** Import each path in Node, where no DOM exists. */
async function checkImports(paths) {
  await writeFile(at('host/imports.mjs'), `
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const failed = [];
for (const path of ${JSON.stringify(paths.map(({ path }) => path))}) {
  const url = import.meta.resolve(path);
  assert.ok(existsSync(fileURLToPath(url)), path + ' does not exist');
  try {
    if (url.endsWith('.js')) await import(path);
    if (url.endsWith('.json')) await import(path, { with: { type: 'json' } });
  } catch (error) { failed.push(path + ': ' + error.message); }
}
assert.deepEqual(failed, [], 'An import must work in Node without a DOM');
assert.equal(typeof document, 'undefined');
`);
  await run(process.execPath, ['imports.mjs'], { cwd: at('host') });
  return `${paths.length} import paths`;
}

async function checkTypes(paths, moduleResolution) {
  const directory = `host/types-${moduleResolution}`;
  await mkdir(at(directory));
  const typed = paths.filter(({ types }) => types);
  const data = moduleResolution === 'bundler' ? paths.filter(({ file }) => file.endsWith('.json')) : [];
  const names = [...typed, ...data].map(({ path }) => path);
  await writeFile(at(directory, 'index.ts'), names.map((path, index) => `import * as entry${index} from '${path}';`).join('\n')
    + `\nexport const entries = [${names.map((_, index) => `entry${index}`).join(', ')}];\n`);
  await writeFile(at(directory, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      strict: true, noEmit: true, target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], types: [], resolveJsonModule: true,
      module: moduleResolution === 'bundler' ? 'ESNext' : 'Node16', moduleResolution,
    },
    include: ['index.ts'],
  }));
  await run(bin('tsc'), ['-p', at(directory)]);
}

/**
 * A strict package manager gives a package only the dependencies that it declares. Without the types of
 * React, each property of a component would accept each value, and skipLibCheck would hide the cause.
 */
async function checkIsolatedTypes(react) {
  // The store is outside the product, so a missing declaration cannot find the types of the product.
  const store = 'store/node_modules';
  await cp(react, at(store, '@signal/react'), { recursive: true });
  const { peerDependencies, peerDependenciesMeta = {} } = json(join(react, 'package.json'));
  for (const name of Object.keys(peerDependencies)) {
    if (name !== '@signal/ui') await link('store', name, 'packages/react');
  }
  assert.ok(peerDependenciesMeta['@types/react']?.optional, '@signal/react: make @types/react an optional peer dependency.');
  await symlink(at('plain/node_modules/@signal/ui'), at(store, '@signal/ui'), 'dir');
  await mkdir(at('isolated/node_modules/@signal'), { recursive: true });
  await symlink(at(store, '@signal/react'), at('isolated/node_modules/@signal/react'), 'dir');
  await Promise.all(['react', '@types/react'].map(name => link('isolated', name, 'packages/react')));
  await writeFile(at('isolated/index.tsx'), `
import { Button, TextField } from '@signal/react';
export const right = <TextField label="Site" onChange={event => event.target.value} />;
// @ts-expect-error A native property keeps its type.
export const disabled = <Button disabled="maybe">Go</Button>;
// @ts-expect-error An event handler is a function.
export const click = <Button onClick={42}>Go</Button>;
`);
  await writeFile(at('isolated/tsconfig.json'), JSON.stringify({
    compilerOptions: {
      strict: true, noEmit: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx', types: [], skipLibCheck: true,
    },
    files: ['index.tsx'],
  }));
  await run(bin('tsc'), ['-p', at('isolated')]);
}

async function checkMetadata(ui) {
  const metadata = json(join(ui, 'package.json'));
  const manifest = json(join(ui, metadata.customElements));
  const styles = readFileSync(join(ui, metadata.exports['./styles.css']), 'utf8');
  const api = await import(pathToFileURL(join(ui, metadata.exports['.'].default)));
  const catalogue = json(join(ui, 'catalogue.json'));
  const storyIndex = 'dist/storybook/index.json';
  const stories = existsSync(storyIndex) ? json(storyIndex).entries : null;
  const colors = json(join(ui, metadata.exports['./colors.json']));
  const folio = readFileSync(join(ui, metadata.exports['./folio.css']), 'utf8');
  for (const mode of ['light', 'dark']) assert.ok(folio.includes(colors.folio[mode].brand));
  assert.equal(new Set(catalogue.map(item => item.name)).size, catalogue.length);
  assert.equal(new Set(catalogue.flatMap(item => [item.story, item.failure])).size, catalogue.length * 2);
  const { tags, globalAttributes } = json(join(ui, metadata.exports['./vscode.html-custom-data.json']));
  for (const entry of catalogue) {
    assert.ok(styles.includes(entry.selector), 'Missing style ' + entry.selector);
    for (const helper of entry.helpers ?? []) assert.equal(typeof api[helper], 'function', helper);
    if (stories) {
      for (const id of [entry.story, entry.failure]) assert.ok(stories[id], 'Missing story ' + id);
    }
    if (entry.register) {
      assert.ok(metadata.exports[entry.register.replace(metadata.name, '.')]);
      const element = manifest.modules.flatMap(mod => mod.declarations)
        .find(declaration => declaration.tagName === entry.selector);
      assert.ok(element?.members.some(member => member.name === entry.property && member.type?.text));
      assert.ok(tags.some(tag => tag.name === entry.selector), 'Missing editor data for ' + entry.selector);
    }
    for (const { name, values = [] } of entry.attributes ?? []) {
      if (!name.startsWith('data-')) continue;
      const known = globalAttributes.find(attribute => attribute.name === name)?.values.map(value => value.name);
      for (const value of values) assert.ok(known?.includes(value), `Missing editor data for ${name}="${value}"`);
    }
  }
  const { properties } = json(join(ui, metadata.exports['./vscode.css-custom-data.json']));
  const variables = new Set(readFileSync(join(ui, metadata.exports['./tokens.css']), 'utf8').match(/--sg-[\w-]+(?=:)/g));
  assert.deepEqual(properties.map(({ name }) => name).sort(), [...variables].sort(), 'The editor data and tokens.css have different variables');
  return stories ? undefined : 'The stories are not checked. Run pnpm build:stories first.';
}

/** Build the console in the same layout as the workspace, because its Vite file reads the shared header. */
async function checkConsole() {
  const host = 'host/apps/console';
  await cp('apps/operations', at('host/apps/operations'), { recursive: true });
  await cp('tsconfig.base.json', at('host/tsconfig.base.json'));
  await mkdir(at(host), { recursive: true });
  await Promise.all(['src', 'public', 'index.html', 'vite.config.ts', 'tsconfig.json', 'package.json']
    .map(file => cp(join('apps/console', file), at(host, file), { recursive: true })));
  await Promise.all([
    run(bin('tsc'), ['--noEmit'], { cwd: at(host) }),
    run(bin('vite'), ['build'], { cwd: at(host) }),
  ]);
}

async function checkReports() {
  await cp(at('plain/node_modules/@signal/ui/dist'), at('plain/ui'), { recursive: true });
  await cp('apps/operations', at('plain/operations'), { recursive: true });
  await cp('apps/report', at('plain/report'), { recursive: true });
  const { report } = await import(pathToFileURL(at('plain/report/render.mjs')));
  for (const minute of replayMinutes) {
    const html = report(minute);
    assert.match(html, /<table\b/);
    assert.match(html, /<sg-trend>/);
    await writeFile(at(`plain/report/${minute}.html`), html);
  }
  return `${replayMinutes.length} static reports`;
}

/** A product can load the tokens and one component only. */
async function checkOneComponent() {
  const root = at('host/one');
  await mkdir(root);
  await writeFile(join(root, 'index.html'), '<button class="sg-button">Go</button><script type="module" src="./main.js"></script>');
  await writeFile(join(root, 'main.js'), "import '@signal/ui/tokens.css';\nimport '@signal/ui/css/action.css';\n");
  await run(bin('vite'), ['build'], { cwd: root });
  const assets = await readdir(join(root, 'dist/assets'));
  const css = await readFile(join(root, 'dist/assets', assets.find(file => file.endsWith('.css'))), 'utf8');
  assert.match(css, /\.sg-button/);
  assert.match(css, /--sg-accent:/);
  assert.doesNotMatch(css, /\.sg-table/);
}

async function checkTools() {
  await writeFile(at('host/wrong.html'), '<button class="sg-buton">Go</button>');
  await writeFile(at('host/lint.mjs'), `
import assert from 'node:assert/strict';
import { ESLint } from 'eslint';
import signal from '@signal/tools/eslint';
const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [signal.configs.recommended] });
const [{ messages }] = await eslint.lintText('node.className = "sg-buton"');
assert.deepEqual(messages.map(item => item.ruleId), ['@signal/known-class']);
`);
  const signal = at('host/node_modules/.bin/signal');
  await Promise.all([
    run(process.execPath, ['lint.mjs'], { cwd: at('host') }),
    run(signal, ['--help'], { cwd: at('host') }),
    assert.rejects(run(signal, ['check', 'wrong.html'], { cwd: at('host') }), /known-class .*Use "sg-button"/),
  ]);
}

const start = performance.now();
try {
  const packages = await pack(temporary);
  const archives = packages.map(({ archive }) => archive);
  const uiArchive = packages.find(({ name }) => name === '@signal/ui').archive;
  const host = json('apps/console/package.json');
  await Promise.all([
    install('plain', [uiArchive]).then(() => link('plain', '@signal/incident-model')),
    install('host', archives).then(() => Promise.all([
      link('host', '@signal/incident-model'), link('host', 'vite'), link('host', 'eslint'),
      ...Object.keys({ ...host.dependencies, ...host.devDependencies })
        .filter(name => !name.startsWith('@signal/')).map(name => link('host', name, 'apps/console')),
    ])),
  ]);
  const installed = name => at('host/node_modules/@signal', name);
  const ui = at('plain/node_modules/@signal/ui');
  const paths = (await Promise.all(packages.map(({ name }) => exportsOf(at('host/node_modules', name))))).flat();

  await parts({
    'archives': async () => (await Promise.all(packages.map(checkArchive))).join('\n'),
    'imports in Node': () => checkImports(paths),
    'types with moduleResolution bundler': () => checkTypes(paths, 'bundler'),
    'types with moduleResolution node16': () => checkTypes(paths, 'node16'),
    'types with only declared dependencies': () => checkIsolatedTypes(installed('react')),
    'catalogue, elements and editor data': () => checkMetadata(ui),
    'sizes': async () => {
      const problems = checkSizes(await measureSizes(ui, installed('react')));
      assert.deepEqual(problems, [], 'Correct the package or change scripts/size-budgets.json');
    },
    'console build': checkConsole,
    'static reports': checkReports,
    'one component': checkOneComponent,
    'tools': checkTools,
    'strict CSP and separate style files': () => checkPage(ui),
  });
  console.log(`\nChecked the archives of ${packages.length} packages in ${((performance.now() - start) / 1000).toFixed(1)} s.`);
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
} finally {
  await rm(temporary, { recursive: true, force: true });
}
