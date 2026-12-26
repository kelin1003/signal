// Build both real consumers outside the workspace. Only host-side dependencies
// are linked, so an undeclared UI dependency or missing packed export fails here.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { packageSizes } from './package-sizes.mjs';
import { replayMinutes } from '@signal/incident-model';

const temporary = mkdtempSync(join(tmpdir(), 'signal-consumers-'));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const npm = (cwd, ...args) => execFileSync('npm', [
  ...args, '--offline', '--ignore-scripts', '--no-audit', '--no-fund',
  '--cache', join(temporary, 'cache'),
], { cwd, encoding: 'utf8' });

function link(directory, name, source = '.') {
  const target = join(directory, 'node_modules', name);
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(resolve(source, 'node_modules', name), target, 'dir');
}

function install(name, archive) {
  const directory = join(temporary, 'apps', name);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'package.json'), '{"private":true,"type":"module"}');
  npm(directory, 'install', '--no-save', '--package-lock=false', archive);
  link(directory, '@signal/incident-model');
  return directory;
}

async function verifyMetadata(ui) {
  const metadata = json(join(ui, 'package.json'));
  const manifest = json(join(ui, metadata.customElements));
  const styles = readFileSync(join(ui, metadata.exports['./styles.css']), 'utf8');
  const api = await import(pathToFileURL(join(ui, metadata.exports['.'].default)));
  const catalogue = json(join(ui, 'catalogue.json'));
  const storyIndex = 'dist/storybook/index.json';
  const stories = existsSync(storyIndex) ? json(storyIndex).entries : null;
  const colors = json(join(ui, metadata.exports['./colors.json']));
  const folio = readFileSync(join(ui, metadata.exports['./folio.css']), 'utf8');
  for (const mode of ['light','dark']) assert.ok(folio.includes(colors.folio[mode].brand));
  assert.equal(new Set(catalogue.map(item => item.name)).size, catalogue.length);
  assert.equal(new Set(catalogue.flatMap(item => [item.story, item.failure])).size, catalogue.length * 2);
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
    }
  }
}

function checkSizes(dist) {
  const {core, trend} = packageSizes(dist);
  console.log(`Packed files, gzip bytes: controls and styles ${core}, additional trend ${trend}. Font (WOFF2) measured separately: ${readFileSync(join(dist, 'inter-latin-wght-normal.woff2')).length} bytes.`);
  assert.ok(core <= 20 * 1024 && trend <= 30 * 1024, 'UI size budget exceeded');
}

try {
  const [{ filename }] = JSON.parse(npm('packages/ui', 'pack', '--json', '--pack-destination', temporary));
  const archive = join(temporary, filename);
  const consoleDir = install('console', archive);
  const operations = join(temporary, 'apps/operations');
  cpSync('apps/operations', operations, { recursive:true });
  link(operations, '@signal/incident-model');
  const host = json('apps/console/package.json');
  for (const name of Object.keys({ ...host.dependencies, ...host.devDependencies })) {
    if (!name.startsWith('@signal/')) link(consoleDir, name, 'apps/console');
  }
  link(consoleDir, 'vite');
  cpSync('tsconfig.base.json', join(temporary, 'tsconfig.base.json'));
  for (const file of ['src', 'public', 'index.html', 'vite.config.ts', 'tsconfig.json']) {
    cpSync(join('apps/console', file), join(consoleDir, file), { recursive: true });
  }
  for (const [bin, arg] of [['tsc', '--noEmit'], ['vite', 'build']]) {
    execFileSync(resolve('node_modules/.bin', bin), [arg], { cwd: consoleDir, stdio: 'inherit' });
  }

  const reportDir = install('handover', archive);
  const ui = join(reportDir, 'node_modules/@signal/ui');
  await verifyMetadata(ui);
  checkSizes(join(ui, 'dist'));
  cpSync(join(ui, 'dist'), join(reportDir, 'ui'), { recursive: true });
  const source = join(reportDir, 'report');
  cpSync('apps/operations', join(reportDir, 'operations'), { recursive:true });
  cpSync('apps/report', source, { recursive: true });
  const { report } = await import(pathToFileURL(join(source, 'render.mjs')));
  for (const minute of replayMinutes) {
    const html = report(minute);
    assert.match(html, /<table\b/);
    assert.match(html, /<sg-trend>/);
    writeFileSync(join(source, minute + '.html'), html);
  }
  console.log(`${filename} passed React production build and ${replayMinutes.length} static handover builds.`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
