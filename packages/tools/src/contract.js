import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/**
 * @typedef {{ name: string, on?: string, values?: string[], default?: string, description: string }} Attribute
 * @typedef {{ name: string, selector: string, markup: string, attributes?: Attribute[], parts?: { selector: string }[] }} Entry
 * @typedef {{ kind: string, name: string, replacement?: string, since: string, removal: string, note?: string }} Deprecation
 * @typedef {object} Contract
 * @property {Set<string>} classes
 * @property {Set<string>} tokens
 * @property {Map<string, Map<string, Set<string>>>} values The valid values, by class or element name and by attribute.
 * @property {Map<string, Set<string>>} settings The valid values of the attributes that work on each element.
 * @property {Deprecation[]} deprecations
 */

const { resolve } = createRequire(import.meta.url);

/** @param {string} file */
function read(file) {
  try {
    return readFileSync(resolve(`@signal/ui/${file}`), 'utf8');
  } catch (cause) {
    throw new Error(`@signal/tools: cannot read @signal/ui/${file}. Install the version of @signal/ui that belongs to this version of @signal/tools.`, { cause });
  }
}

/** @type {Contract | undefined} */
let contract;

/** The names that the installed version of @signal/ui publishes. */
export function loadContract() {
  return contract ??= createContract({
    css: read('styles.css') + read('folio.css'),
    catalogue: JSON.parse(read('catalogue.json')),
    deprecations: JSON.parse(read('deprecations.json')),
    tokens: JSON.parse(read('tokens.json')),
  });
}

/**
 * @param {{ css: string, catalogue: Entry[], deprecations: Deprecation[], tokens: { scale: object, color: Record<string, { light: object }> } }} source
 * @returns {Contract}
 */
export function createContract({ css, catalogue, deprecations, tokens }) {
  const published = catalogue.flatMap(entry => [entry.selector, ...(entry.parts ?? []).map(part => part.selector)]).join(' ');
  const markup = catalogue.flatMap(entry => [...entry.markup.matchAll(/class="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/)));

  /** @type {Contract['values']} */
  const values = new Map();
  for (const { selector, attributes = [] } of catalogue) {
    const owner = selector.replace(/^\./, '');
    const known = values.get(owner) ?? new Map();
    values.set(owner, known);
    for (const { name, on, values: list } of attributes) {
      // ARIA has more values than the catalogue shows. An attribute with "on" belongs to a different element.
      if (list && !on && name.startsWith('data-')) known.set(name, new Set([...known.get(name) ?? [], ...list]));
    }
  }

  // data-look is not here, because a product can add a theme with its own name.
  /** @type {Contract['settings']} */
  const settings = new Map();
  for (const [, name, value] of css.matchAll(/\[(data-(?:theme|density|contrast))="([\w-]+)"\]/g)) {
    settings.set(name, (settings.get(name) ?? new Set()).add(value));
  }

  return {
    classes: new Set([...`${css} ${published}`.matchAll(/\.(sg-[\w-]+)/g)].map(match => match[1]).concat(markup.filter(name => name.startsWith('sg-')))),
    tokens: new Set([...Object.keys(tokens.scale), ...Object.keys(tokens.color.base.light)].map(name => `--sg-${name}`)),
    values,
    settings,
    deprecations,
  };
}

/** @param {string} a @param {string} b */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/**
 * The known name that is most like the unknown name, or null when no name is near.
 * @param {string} name
 * @param {Iterable<string>} known
 */
export function nearest(name, known) {
  let limit = Math.min(3, Math.floor(name.replace(/^(--)?sg-/, '').length / 2));
  let result = null;
  for (const candidate of known) {
    const steps = distance(name, candidate);
    if (steps <= limit) {
      limit = steps - 1;
      result = candidate;
    }
  }
  return result;
}
