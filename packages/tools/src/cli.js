#!/usr/bin/env node
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { loadContract } from './contract.js';
import { findProblems, hideComments, ownVariables, shared } from './check.js';

const help = `Check and migrate the use of Signal in HTML, CSS, JavaScript and TypeScript.

Usage
  signal check <paths>              Find unknown classes, tokens and values, deprecated
                                    names, and icon buttons without a name.
  signal migrate <paths>            Show the replacement of each deprecated name.
  signal migrate <paths> --write    Write the replacements to the files.
  signal migrate <paths> --unprefixed
                                    Also replace names without the prefix "sg-". Your product can
                                    use the same names, so read the list before you add --write.

Options
  -h, --help                        Show this text.

A path is a file or a directory. The command does not read node_modules, dist or
directories that start with a dot. It skips a file that is not UTF-8, and names it.
It does not use the network.

Exit codes
  0  No problems. "migrate" also returns 0 when it finds names to replace.
  1  "check" found problems.
  2  The command is not correct, or a directory has no supported file.
`;

const extensions = new Set(['.html', '.htm', '.vue', '.svelte', '.css', '.scss', '.less', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.mts', '.cts']);

class UsageError extends Error {}

/** @param {string} path @returns {string[]} */
function filesOf(path) {
  const found = files(path);
  if (!found.length) throw new UsageError(`"${path}" has no supported file. Use ${[...extensions].join(' ')}.`);
  return found;
}

/** @param {string} path @returns {string[]} */
function files(path) {
  const stats = statSync(path, { throwIfNoEntry: false });
  if (!stats) throw new UsageError(`"${path}" does not exist. Give the path of a file or a directory.`);
  if (stats.isFile()) {
    if (!extensions.has(extname(path))) throw new UsageError(`"${path}" has no supported extension. Use ${[...extensions].join(' ')}.`);
    return [path];
  }
  return readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap(entry => {
    if (entry.isDirectory()) return /^(node_modules|dist|\..*)$/.test(entry.name) ? [] : files(join(path, entry.name));
    return entry.isFile() && extensions.has(extname(entry.name)) ? [join(path, entry.name)] : [];
  });
}

/** The text of a file, or null when its bytes are not UTF-8. A later write would damage them. @param {Buffer} bytes */
function decode(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** @param {number} count @param {string} noun */
const counted = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`;

/** @param {string} text @param {number} offset */
function position(text, offset) {
  const start = text.lastIndexOf('\n', offset - 1) + 1;
  const end = text.indexOf('\n', offset);
  return {
    line: text.slice(0, offset).split('\n').length,
    column: offset - start + 1,
    start,
    end: end < 0 ? text.length : end,
  };
}

/** @param {string} text @param {import('./check.js').Problem[]} problems */
function replace(text, problems) {
  let result = text;
  for (const { start, end, fix } of problems.toReversed()) result = result.slice(0, start) + fix + result.slice(end);
  return result;
}

/** @param {string[]} args */
function run(args) {
  /** @type {{ values: { help?: boolean, write?: boolean, unprefixed?: boolean }, positionals: string[] }} */
  let input;
  try {
    input = parseArgs({ args, allowPositionals: true, options: { help: { type: 'boolean', short: 'h' }, write: { type: 'boolean' }, unprefixed: { type: 'boolean' } } });
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  const { values, positionals: [command, ...paths] } = input;
  if (values.help || !command) {
    console.log(help);
    return values.help ? 0 : 2;
  }
  if (command !== 'check' && command !== 'migrate') throw new UsageError(`"${command}" is not a command. Use "check" or "migrate".`);
  if (!paths.length) throw new UsageError(`"signal ${command}" has no path. Add a file or a directory, for example "signal ${command} src".`);
  if (values.write && command === 'check') throw new UsageError('"check" does not change files. Use "signal migrate <paths> --write".');
  if (values.unprefixed && command === 'check') throw new UsageError('"--unprefixed" belongs to "signal migrate". "check" always reports these names.');

  const contract = loadContract();
  const sources = [...new Set(paths.flatMap(filesOf))].flatMap(path => {
    const name = relative('', path) || path;
    const text = decode(readFileSync(path));
    if (text === null) {
      console.log(`Skipped: ${name}. The file is not UTF-8. Convert it to UTF-8.`);
      return [];
    }
    return [{ path: name, text, code: hideComments(text, extname(path).slice(1)) }];
  });
  const own = new Set(sources.flatMap(({ code }) => ownVariables(code, contract)));
  const results = sources.map(source => ({ ...source, problems: findProblems(source.code, contract, own) }));

  if (command === 'check') {
    let count = 0;
    for (const { path, text, problems } of results) {
      for (const { rule, start, message } of problems) {
        const { line, column } = position(text, start);
        console.log(`${path}:${line}:${column}  ${rule}  ${message}`);
        count++;
      }
    }
    console.log(`${count ? '\n' : ''}Checked ${counted(sources.length, 'file')}: ${counted(count, 'problem')}.`);
    return count ? 1 : 0;
  }

  let changes = 0;
  let changed = 0;
  /** @type {string[]} */
  const held = [];
  for (const { path, text, problems } of results) {
    const fixes = [];
    for (const problem of problems) {
      if (!problem.fix) continue;
      const name = text.slice(problem.start, problem.end);
      if (values.unprefixed || !shared(name)) fixes.push(problem);
      else held.push(`${path}:${position(text, problem.start).line}  ${name} → ${problem.fix}`);
    }
    if (!fixes.length) continue;
    changes += fixes.length;
    changed++;
    const lines = Map.groupBy(fixes, problem => position(text, problem.start).line);
    for (const [line, group] of lines) {
      const { start, end } = position(text, group[0].start);
      const before = text.slice(start, end);
      const after = replace(before, group.map(problem => ({ ...problem, start: problem.start - start, end: problem.end - start })));
      console.log(`${path}:${line}\n- ${before.trim()}\n+ ${after.trim()}`);
    }
    if (values.write) writeFileSync(path, replace(text, fixes));
  }
  const total = `${counted(changes, 'replacement')} in ${counted(changed, 'file')}`;
  console.log(!changes ? `Checked ${counted(sources.length, 'file')}: ${held.length ? 'no names with the prefix "sg-" to replace' : 'no deprecated names to replace'}.`
    : values.write ? `\nWrote ${total}.` : `\nFound ${total}. No file changed. Add --write to write them.`);
  if (held.length) {
    console.log(`\nNot changed, because the names have no prefix "sg-" and can belong to the product:\n${held.join('\n')}\nCheck them. Then add --unprefixed to replace them.`);
  }
  for (const name of own) {
    console.log(`Not changed: ${name}. These files define a variable with this name, so it can belong to the product. Check it by hand.`);
  }
  for (const { name, replacement, kind, note } of contract.deprecations) {
    if (replacement && (kind === 'class' || kind === 'variable')) continue;
    console.log(`Not automatic: ${kind} "${name}". ${replacement ? `Use "${replacement}".` : 'It has no replacement.'} ${note ?? ''}`.trim());
  }
  return 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(`signal: ${error instanceof Error ? error.message : error}`);
  if (error instanceof UsageError) console.error('Run "signal --help" for the commands.');
  process.exitCode = 2;
}
