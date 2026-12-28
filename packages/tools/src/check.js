import { nearest } from './contract.js';

/**
 * @typedef {'known-class' | 'known-value' | 'known-token' | 'no-deprecated' | 'icon-button-name'} Rule
 * @typedef {object} Problem
 * @property {Rule} rule
 * @property {number} start The offsets of the wrong text.
 * @property {number} end
 * @property {string} message
 * @property {string} [fix] A replacement that is always correct.
 * @property {string[]} [suggestions] Replacements that a person must select.
 * @typedef {{ name: string, start: number, value: string, valueStart: number, plain: boolean }} TagAttribute
 */

/** @param {string} text */
const blank = text => text.replace(/[^\n]/g, ' ');

/**
 * Hide comments and keep all offsets. A comment starts after a space or punctuation,
 * so a URL and a glob such as "src/**" stay.
 * @param {string} text
 * @param {string} extension
 */
export function hideComments(text, extension) {
  const code = (/** @type {string} */ source) => source
    .replace(/(?<=^|[\s;{}(,])\/\*[\s\S]*?\*\//g, blank)
    .replace(/(?<=^|\s)\/\/.*/gm, blank);
  if (/^(html?|vue|svelte)$/.test(extension)) {
    return text
      .replace(/<!--[\s\S]*?-->/g, blank)
      .replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(?=<\/\2>)/gi, (_, tag, _name, body) => tag + code(body));
  }
  return extension === 'css' ? text.replace(/\/\*[\s\S]*?\*\//g, blank) : code(text);
}

const pairs = /** @type {Record<string, string>} */ ({ '{': '}', '(': ')' });

/**
 * The offset after the bracket that closes the one at `start`. Brackets in strings do not count.
 * @param {string} text
 * @param {number} start
 */
function closing(text, start) {
  const open = text[start];
  let depth = 0;
  for (let index = start; index < text.length; index++) {
    const char = text[index];
    if (char === '"' || char === "'" || char === '`') {
      const end = quoteEnd(text, index);
      if (end < 0) return -1;
      index = end;
    } else if (char === open) depth++;
    else if (char === pairs[open] && --depth === 0) return index + 1;
  }
  return -1;
}

/**
 * The offset of the quote that closes the one at `start`. A template expression can contain quotes.
 * @param {string} text
 * @param {number} start
 * @returns {number}
 */
function quoteEnd(text, start) {
  for (let index = start + 1; index < text.length; index++) {
    if (text[index] === text[start]) return index;
    if (text[index] === '\\') index++;
    else if (text.startsWith('${', index)) {
      const end = closing(text, index + 1);
      if (end < 0) return -1;
      index = end - 1;
    }
  }
  return -1;
}

const attributeName = /[@:#*[(]?[a-zA-Z_$][\w:.$@\])-]*/y;

/**
 * Read the attributes of an HTML or JSX tag, and the offset after the tag. Text that is not a tag, such as `a < b`, returns null.
 * @param {string} text
 * @param {number} index The offset after the tag name.
 */
function readAttributes(text, index) {
  /** @type {TagAttribute[]} */
  const attributes = [];
  let open = false; // Other attributes come from an expression.
  while (index < text.length) {
    if (/\s/.test(text[index]) || text.startsWith('\\n', index)) index += text[index] === '\\' ? 2 : 1;
    else if (text[index] === '>' || text.startsWith('/>', index)) return { attributes, open, end: text.indexOf('>', index) + 1 };
    else if (text[index] === '{' || text.startsWith('${', index)) {
      open = true;
      index = closing(text, text.indexOf('{', index));
      if (index < 0) return null;
    } else {
      attributeName.lastIndex = index;
      const name = attributeName.exec(text)?.[0];
      if (!name) return null;
      const attribute = { name, start: index, value: '', valueStart: index, plain: true };
      attributes.push(attribute);
      index += name.length;
      const equals = /\s*=\s*/y;
      equals.lastIndex = index;
      const sign = equals.exec(text);
      if (!sign) continue;
      index += sign[0].length;
      const escaped = text[index] === '\\' ? 1 : 0; // class=\"sg-button\" in a string
      const char = text[index + escaped];
      let end;
      if (char === '"' || char === "'") {
        end = escaped ? text.indexOf(`\\${char}`, index + 2) : quoteEnd(text, index);
        if (end < 0) return null;
        attribute.valueStart = index + escaped + 1;
        index = end + escaped + 1;
      } else if (char === '{' || text.startsWith('${', index)) {
        attribute.plain = false;
        attribute.valueStart = index;
        end = closing(text, text.indexOf('{', index));
        if (end < 0) return null;
        index = end;
      } else {
        const bare = /[^\s"'`=<>]+/y;
        bare.lastIndex = index;
        end = index + (bare.exec(text)?.[0].length ?? 0);
        attribute.valueStart = index;
        index = end;
      }
      attribute.value = text.slice(attribute.valueStart, end);
      if (/\$\{|['"`]\s*\+|\{\{|\{%|<%/.test(attribute.value)) attribute.plain = false;
    }
  }
  return null;
}

/**
 * Text for screen readers in an element also gives it a name.
 * @param {string} text
 * @param {string} name
 * @param {number} start The offset after the start tag.
 */
function hasHiddenText(text, name, start) {
  if (text.startsWith('/>', start - 2)) return false;
  const end = text.indexOf(`</${name}`, start);
  return /<VisuallyHidden>\s*[^\s<]|\bsg-visually-hidden\b[^<>]*>\s*[^\s<]/.test(text.slice(start, end < 0 ? start : end));
}

const list = new Intl.ListFormat('en', { type: 'disjunction' });

/** @param {import('./contract.js').Deprecation} item */
function deprecationMessage({ name, replacement, since, removal, note }) {
  return `"${name}" is deprecated since ${since}. ${replacement ? `Use "${replacement}".` : 'It has no replacement.'}`
    + ` Version ${removal} or a later version removes it.${note ? ` ${note}` : ''}`;
}

/** A name without the Signal prefix can also be the name of the product. */
export const shared = (/** @type {string} */ name) => !/^(--)?sg-/.test(name);

/**
 * The deprecated variables without a Signal prefix that this text defines for itself.
 * In var(--name, serif), the comma starts a fallback and not a definition.
 * @param {string} text
 * @param {import('./contract.js').Contract} contract
 */
export function ownVariables(text, contract) {
  return contract.deprecations
    .filter(({ kind, name }) => kind === 'variable' && shared(name) && new RegExp(`(?<![\\w-]|var\\(\\s*)${name}['"]?\\s*[:,\\]]`).test(text))
    .map(({ name }) => name);
}

/**
 * Find each use of a name that Signal does not publish, or that it will remove.
 * @param {string} text The source, with its comments hidden.
 * @param {import('./contract.js').Contract} contract
 * @param {Iterable<string>} [own] Variables that the product defines.
 * @returns {Problem[]}
 */
export function findProblems(text, contract, own = ownVariables(text, contract)) {
  /** @type {Map<string, Problem>} */
  const problems = new Map();
  const ignored = new Set(own);
  const old = (/** @type {string} */ kind) => new Map(contract.deprecations.filter(item => item.kind === kind).map(item => [item.name, item]));
  const oldClasses = old('class');
  const oldVariables = old('variable');

  /** @param {Problem} problem */
  const add = problem => { problems.set(`${problem.rule} ${problem.start}`, problem); };

  /** @param {string} name @param {number} start */
  function checkClass(name, start) {
    const place = { start, end: start + name.length };
    const item = oldClasses.get(name);
    if (item) {
      add({ rule: 'no-deprecated', ...place, message: deprecationMessage(item), fix: item.replacement });
    } else if (name.startsWith('sg-') && !contract.classes.has(name)) {
      const near = nearest(name, contract.classes);
      add({
        rule: 'known-class', ...place, suggestions: near ? [near] : [],
        message: `"${name}" is not a Signal class. ${near ? `Use "${near}".` : 'Use a class from @signal/ui/catalogue.json, or a name without the "sg-" prefix.'}`,
      });
    }
  }

  /** Check the complete class names in a value. A name with a dynamic part is not complete. @param {string} value @param {number} start */
  function checkClasses(value, start) {
    for (const match of value.matchAll(/(?<![\w$}.-])[a-zA-Z][\w-]*/g)) {
      const rest = value.slice(match.index + match[0].length);
      if (!match[0].endsWith('-') && !/^(\$\{|\{\{|\{%|<%|['"`]\s*\+)/.test(rest)) checkClass(match[0], start + match.index);
    }
  }

  /** @param {string} name @param {string} value @param {number} start @param {string[]} owners */
  function checkValue(name, value, start, owners) {
    const known = owners.map(owner => contract.values.get(owner)?.get(name)).filter(values => values !== undefined);
    const setting = contract.settings.get(name);
    if (!known.length && setting) known.push(setting);
    const valid = [...new Set(known.flatMap(values => [...values]))];
    if (!value || !valid.length || valid.includes(value)) return;
    const near = nearest(value, valid);
    const owner = owners.find(item => contract.values.get(item)?.has(name));
    add({
      rule: 'known-value', start, end: start + value.length, suggestions: near ? [near] : valid,
      message: `${name}="${value}" is not valid${owner ? ` on ${owner}` : ''}. Use ${list.format(valid)}.`,
    });
  }

  for (const match of text.matchAll(/<([a-zA-Z][\w.-]*)/g)) {
    const tag = readAttributes(text, match.index + match[0].length);
    if (!tag) continue;
    const { attributes, open, end } = tag;
    const classes = attributes.filter(({ name }) => /^(:|\[)?class(Name)?\]?$/.test(name));
    for (const { value, valueStart } of classes) checkClasses(value, valueStart);
    const owners = [match[1], ...classes.flatMap(({ value }) => value.match(/(?<![\w$}.-])sg-[\w-]+/g) ?? [])];
    for (const { name, value, valueStart, plain } of attributes) {
      if (plain && name.startsWith('data-')) checkValue(name, value, valueStart, owners);
    }
    const named = attributes.some(({ name, value }) => /aria-label(ledby)?\]?$/.test(name) && value.trim());
    if (owners.includes('sg-icon-button') && !named && !open && !hasHiddenText(text, match[1], end)) {
      add({
        rule: 'icon-button-name', start: match.index, end: match.index + match[0].length,
        message: 'The icon button has no accessible name. Add aria-label with the action, for example "Refresh readings", or aria-labelledby, or text with the class sg-visually-hidden.',
      });
    }
  }

  for (const match of text.matchAll(/\bclassList\s*\.\s*(?:add|remove|toggle|contains|replace)\s*(?=\()/g)) {
    const start = match.index + match[0].length;
    const end = closing(text, start);
    if (end > 0) checkClasses(text.slice(start, end), start);
  }
  for (const match of text.matchAll(/(?:\bclassName['"]?\s*(?:\+?=(?!=)|:)|\bsetAttribute\(\s*(['"])class\1\s*,)\s*(?=['"`])/g)) {
    const start = match.index + match[0].length;
    const end = quoteEnd(text, start);
    if (end > 0) checkClasses(text.slice(start, end + 1), start);
  }

  // Selectors in style sheets, and in calls such as querySelector.
  for (const match of text.matchAll(/(?<!\w\/|\.)\.([a-zA-Z][\w-]*)(?![\w-]|\$\{|['"`]\s*\+)/g)) {
    if (match[1].startsWith('sg-') || (match[1].includes('-') && oldClasses.has(match[1]))) checkClass(match[1], match.index + 1);
  }
  for (const match of text.matchAll(/\[(data-[\w-]+)=(\\?["']?)([\w-]+)\2\]/g)) {
    const start = match.index + match[0].length - 1 - match[2].length - match[3].length;
    const compound = text.slice(Math.max(0, match.index - 200), match.index).match(/[^\s,>+~{}]*$/)?.[0] ?? '';
    checkValue(match[1], match[3], start, compound.match(/sg-[\w-]+/g) ?? []);
  }

  for (const match of text.matchAll(/(?<![\w-])--[a-zA-Z][\w-]*(?!\$\{|[\w-])/g)) {
    const [name] = match;
    if (name.endsWith('-') || ignored.has(name)) continue;
    const place = { start: match.index, end: match.index + name.length };
    const used = /var\(\s*$/.test(text.slice(Math.max(0, match.index - 20), match.index));
    const item = oldVariables.get(name);
    if (item && (used || !shared(name))) {
      add({ rule: 'no-deprecated', ...place, message: deprecationMessage(item), fix: item.replacement });
    } else if (!item && used && name.startsWith('--sg-') && !contract.tokens.has(name)) {
      const near = nearest(name, contract.tokens);
      add({
        rule: 'known-token', ...place, suggestions: near ? [near] : [],
        message: `"${name}" is not a Signal token. ${near ? `Use "${near}".` : 'Use a token from @signal/ui/tokens.json, or a name without the "--sg-" prefix.'}`,
      });
    }
  }
  return [...problems.values()].sort((a, b) => a.start - b.start);
}
