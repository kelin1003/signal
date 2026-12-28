// Check the catalogue against its schema and against the styles that it describes.
import { existsSync, readFileSync } from 'node:fs';
import { networkStates } from '../packages/ui/src/vocabulary.ts';

const directory = 'packages/ui/';
const json = file => JSON.parse(readFileSync(directory + file, 'utf8'));
const problems = [];

/** The subset of JSON Schema that catalogue.schema.json uses. */
function check(schema, value, path) {
  const type = Array.isArray(value) ? 'array' : typeof value;
  if (schema.type && type !== schema.type) return problems.push(`${path}: expected ${schema.type}, received ${type}.`);
  if (schema.enum && !schema.enum.includes(value)) problems.push(`${path}: "${value}" is not one of ${schema.enum.join(', ')}.`);
  if (schema.pattern && !new RegExp(schema.pattern).test(value)) problems.push(`${path}: "${value}" does not match ${schema.pattern}.`);
  if (type === 'array') value.forEach((item, index) => check(schema.items, item, `${path}[${item?.name ?? index}]`));
  if (type === 'object') {
    for (const key of schema.required ?? []) if (!(key in value)) problems.push(`${path}: add "${key}".`);
    for (const [key, child] of Object.entries(value)) {
      if (schema.properties[key]) check(schema.properties[key], child, `${path}.${key}`);
      else if (schema.additionalProperties === false) problems.push(`${path}: "${key}" is not a known field.`);
    }
  }
}

const catalogue = json('catalogue.json');
check(json('catalogue.schema.json'), catalogue, 'catalogue');

/** The style file of each class. The first class of a selector or of a part belongs to the family of its entry. */
const owner = new Map(catalogue.flatMap(({ selector, parts, styles }) => [selector, ...parts.map(part => part.selector)]
  .map(target => [target.match(/^\.(sg-[\w-]+)/)?.[1], styles])));

for (const { name, selector, styles, needs = [], attributes, parts, markup, script, helpers = [], register } of catalogue) {
  const calls = [...helpers, register].filter(Boolean);
  if (calls.length && !calls.some(call => script?.includes(call))) problems.push(`${name}: add a "script" that uses ${calls.join(' or ')}.`);
  const file = `${directory}src/styles/${styles}.css`;
  if (!existsSync(file)) {
    problems.push(`${name}: ${file} does not exist.`);
    continue;
  }
  const css = readFileSync(file, 'utf8');
  for (const target of [selector, ...parts.map(part => part.selector)]) {
    if (!css.includes(target)) problems.push(`${name}: ${file} has no rule for ${target}.`);
  }
  const classes = [...markup.matchAll(/class="([^"]+)"/g)].flatMap(match => match[1].split(' '));
  for (const unknown of classes.filter(item => !owner.has(item))) problems.push(`${name}: no entry has a selector or a part for .${unknown}.`);
  const missing = new Set(classes.map(item => owner.get(item)).filter(item => item && item !== styles && !needs.includes(item)));
  if (missing.size) problems.push(`${name}: the markup uses other families. Add ${[...missing].join(', ')} to "needs".`);
  for (const attribute of attributes) {
    if (!attribute.name.startsWith('data-')) continue;
    for (const value of attribute.values ?? []) {
      const plain = value === attribute.default || (attribute.name === 'data-state' && networkStates[value] === 'neutral');
      if (!plain && ![']', ' i]'].some(end => css.includes(`[${attribute.name}="${value}"${end}`))) problems.push(`${name}: ${file} has no rule for [${attribute.name}="${value}"].`);
      if (attribute.name === 'data-state' && !(value in networkStates)) problems.push(`${name}: "${value}" is not a state in vocabulary.ts.`);
    }
  }
}
if (problems.length) throw Error('Correct packages/ui/catalogue.json:\n  ' + problems.join('\n  '));
console.log(`Checked ${catalogue.length} catalogue entries.`);
