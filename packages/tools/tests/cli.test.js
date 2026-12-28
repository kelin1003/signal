import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
let cwd = '';
beforeEach(() => { cwd = mkdtempSync(join(tmpdir(), 'signal-tools-')); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });

/** @param {string} path @param {string} text */
function file(path, text) {
  mkdirSync(join(cwd, path, '..'), { recursive: true });
  writeFileSync(join(cwd, path), text);
}
/** @param {string[]} args */
const signal = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });

test('check gives the file and the line, and skips generated files', () => {
  file('src/page.html', '<p>\n<button class="sg-buton">Go</button>\n');
  file('src/dist/page.html', '<b class="sg-buton">');
  file('src/node_modules/x/page.html', '<b class="sg-buton">');
  const { status, stdout } = signal('check', 'src');
  expect(stdout).toBe('src/page.html:2:16  known-class  "sg-buton" is not a Signal class. Use "sg-button".\n\nChecked 1 file: 1 problem.\n');
  expect(status).toBe(1);
});

test('check returns 0 without problems', () => {
  file('a.css', 'p { color: var(--sg-text) }');
  expect(signal('check', 'a.css')).toMatchObject({ status: 0, stdout: 'Checked 1 file: 0 problems.\n' });
});

test('migrate shows the changes first and writes them on request', () => {
  const before = '.logo .folio-mark, .folio-mark { font-family: var(--display) }\n';
  file('a.css', before);
  const held = signal('migrate', '.', '--write');
  expect(held.stdout).toContain('a.css:1  folio-mark → sg-mark');
  expect(held.stdout).toContain('Then add --unprefixed to replace them.');
  expect(readFileSync(join(cwd, 'a.css'), 'utf8')).toBe(before);

  const dry = signal('migrate', '.', '--unprefixed');
  expect(dry.stdout).toContain('+ .logo .sg-mark, .sg-mark { font-family: var(--sg-display) }');
  expect(dry.stdout).toContain('Found 3 replacements in 1 file. No file changed.');
  expect(dry.status).toBe(0);
  expect(readFileSync(join(cwd, 'a.css'), 'utf8')).toBe(before);

  expect(signal('migrate', '.', '--unprefixed', '--write').stdout).toContain('Wrote 3 replacements in 1 file.');
  expect(readFileSync(join(cwd, 'a.css'), 'utf8')).toBe('.logo .sg-mark, .sg-mark { font-family: var(--sg-display) }\n');
  expect(signal('migrate', '.').stdout).toContain('no deprecated names to replace');
});

test('migrate leaves a variable that another file of the product defines', () => {
  file('theme.css', ':root { --label: serif }');
  file('a.css', 'p { font-family: var(--label) }');
  const { stdout } = signal('migrate', '.', '--unprefixed', '--write');
  expect(stdout).toContain('Not changed: --label.');
  expect(readFileSync(join(cwd, 'a.css'), 'utf8')).toContain('var(--label)');
});

test('a fallback does not stop the migration', () => {
  file('a.css', 'h1 { font: var(--display, serif) }');
  file('b.css', 'h2 { font: var(--display) }');
  expect(signal('check', '.')).toMatchObject({ status: 1, stdout: expect.stringContaining('Checked 2 files: 2 problems.') });
  signal('migrate', '.', '--unprefixed', '--write');
  expect(readFileSync(join(cwd, 'a.css'), 'utf8')).toBe('h1 { font: var(--sg-display, serif) }');
});

test('a file that is not UTF-8 stays as it is', () => {
  const bytes = Buffer.from('/* caf\xe9 */ .folio-mark {}', 'latin1');
  writeFileSync(join(cwd, 'old.css'), bytes);
  file('mark.css', '\uFEFF.folio-mark {}\r\n');
  const { stdout, status } = signal('migrate', '.', '--unprefixed', '--write');
  expect(stdout).toContain('Skipped: old.css. The file is not UTF-8.');
  expect(status).toBe(0);
  expect(readFileSync(join(cwd, 'old.css')).equals(bytes)).toBe(true);
  expect(readFileSync(join(cwd, 'mark.css'), 'utf8')).toBe('\uFEFF.sg-mark {}\r\n');
});

test('a wrong command gives the cause and the correction', () => {
  expect(signal('--help')).toMatchObject({ status: 0 });
  file('views/page.astro', '<b class="sg-buton">');
  for (const [args, message] of /** @type {[string[], string][]} */ ([
    [['fix', '.'], '"fix" is not a command'],
    [['check'], 'has no path'],
    [['check', 'missing'], '"missing" does not exist'],
    [['check', '.', '--write'], '"check" does not change files'],
    [['check', 'views'], '"views" has no supported file'],
    [['check', '.', '--unprefixed'], 'belongs to "signal migrate"'],
    [['check', '.', '--fix'], "Unknown option '--fix'"],
  ])) {
    const { status, stderr } = signal(...args);
    expect(stderr).toContain(message);
    expect(status).toBe(2);
  }
});
