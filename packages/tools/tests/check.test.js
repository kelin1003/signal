import { describe, expect, test } from 'vitest';
import { loadContract, createContract, nearest } from '../src/contract.js';
import { findProblems, hideComments } from '../src/check.js';

const contract = createContract({
  css: '.sg-visually-hidden {} .sg-button[data-variant="primary"] {} .sg-field {} [data-theme="dark"] {} [data-theme="light"] {} [data-theme="auto"] {}',
  catalogue: [
    { name: 'Action', selector: '.sg-button', markup: '<button class="sg-button"></button>', attributes: [
      { name: 'data-variant', values: ['primary', 'quiet', 'danger'], description: '' },
      { name: 'aria-busy', values: ['true'], description: '' },
    ] },
    { name: 'Icon Button', selector: '.sg-icon-button', markup: '<button class="sg-button sg-icon-button sg-hook"></button>' },
  ],
  deprecations: [
    { kind: 'class', name: 'sg-btn', replacement: 'sg-button', since: '0.2.0', removal: '0.3.0' },
    { kind: 'class', name: 'folio-mark', replacement: 'sg-mark', since: '0.2.0', removal: '0.2.0' },
    { kind: 'variable', name: '--sg-ink', replacement: '--sg-text', since: '0.2.0', removal: '0.3.0' },
    { kind: 'variable', name: '--label', replacement: '--sg-mono', since: '0.2.0', removal: '0.2.0' },
    { kind: 'class', name: 'sg-gone', since: '0.2.0', removal: '0.3.0', note: 'Use a list.' },
  ],
  tokens: { scale: { 'space-1': {}, mono: {} }, color: { base: { light: { text: '', danger: '' } } } },
});

/** @param {string} text @param {string} [extension] */
const find = (text, extension = 'js') => findProblems(hideComments(text, extension), contract)
  .map(({ rule, start, end }) => `${rule} ${text.slice(start, end)}`);

describe('known-class', () => {
  test.each([
    ['HTML', '<div class="sg-buton other"></div>'],
    ['an unquoted value', '<div class=sg-buton>'],
    ['JSX', '<div className="sg-buton" />'],
    ['a JSX expression', '<div className={clsx("sg-button", { "sg-buton": wrong })} />'],
    ['a template expression', '`<div class="sg-button ${wrong ? "sg-buton" : ""}">`'],
    ['an escaped string', String.raw`"<div class=\"sg-buton\">"`],
    ['classList', 'node.classList.add("sg-button", "sg-buton")'],
    ['className', "node.className = 'sg-buton'"],
    ['a className property', "createElement('div', { className: 'sg-buton' })"],
    ['setAttribute', "node.setAttribute('class', 'sg-buton')"],
    ['a selector', "root.querySelector('div.sg-buton > a')"],
    ['CSS', '.panel .sg-buton:hover { color: red }'],
  ])('finds an unknown class in %s', (_, text) => {
    expect(find(text)).toEqual(['known-class sg-buton']);
  });

  test.each([
    ['a dynamic name', '`<div class="sg-buton-${name}">`'],
    ['a name with a suffix', "'<div class=\"sg-buton' + suffix + '\">'"],
    ['a class of the product', '<div class="button my-sg-buton">'],
    ['a class that only the catalogue markup uses', '<div class="sg-hook">'],
    ['a custom element', "document.createElement('sg-other')"],
    ['a comment', '// <div class="sg-buton">\n/* .sg-buton */'],
  ])('accepts %s', (_, text) => {
    expect(find(text)).toEqual([]);
  });

  test('ignores HTML comments and keeps the offsets of later text', () => {
    expect(find('<!-- <i class="sg-one"> -->\n<i class="sg-buton">', 'html')).toEqual(['known-class sg-buton']);
  });

  test('does not read a URL or a glob as a comment', () => {
    expect(find("const a = 'https://x.test'; b('src/**', '<i class=\"sg-buton\">', '**/x')")).toEqual(['known-class sg-buton']);
  });

  test('gives the cause and the correction', () => {
    const [near] = findProblems('<i class="sg-buton">', contract);
    expect(near).toMatchObject({ message: '"sg-buton" is not a Signal class. Use "sg-button".', suggestions: ['sg-button'] });
    const [far] = findProblems('<i class="sg-calendar">', contract);
    expect(far.message).toContain('Use a class from @signal/ui/catalogue.json');
  });
});

describe('known-value', () => {
  test.each([
    ['HTML', '<button class="sg-button" data-variant="primry">', 'primry'],
    ['any order', '<button data-variant="primry" class="sg-button">', 'primry'],
    ['a selector', '.sg-button[data-variant="primry"] {}', 'primry'],
    ['a theme on any element', '<main data-theme="drak">', 'drak'],
  ])('finds an invalid value in %s', (_, text, value) => {
    expect(find(text)).toEqual([`known-value ${value}`]);
  });

  test.each([
    '<button class="sg-button" data-variant="quiet" aria-busy="false">',
    '<div class="card" data-variant="primry">',
    '<button class="sg-button" data-variant="${variant}">',
    '<button className="sg-button" data-variant={variant}>',
    '<main data-look="own-theme" data-theme="auto">',
  ])('accepts %s', text => {
    expect(find(text)).toEqual([]);
  });

  test('lists the valid values', () => {
    expect(findProblems('<button class="sg-button" data-variant="primry">', contract)[0].message)
      .toBe('data-variant="primry" is not valid on sg-button. Use primary, quiet, or danger.');
  });
});

test('known-token finds unknown variables only', () => {
  expect(find('a { color: var(--sg-txt); margin: var( --sg-space-1, 4px); top: var(--own) }', 'css')).toEqual(['known-token --sg-txt']);
  expect(find('`var(--sg-space-${step})`')).toEqual([]);
});

describe('no-deprecated', () => {
  test('finds classes and variables, and gives the replacement', () => {
    expect(find('<i class="sg-btn folio-mark" style="color: var(--sg-ink); font: var(--label)">'))
      .toEqual(['no-deprecated sg-btn', 'no-deprecated folio-mark', 'no-deprecated --sg-ink', 'no-deprecated --label']);
    expect(findProblems('<i class="sg-gone">', contract)[0]).toMatchObject({
      fix: undefined, message: '"sg-gone" is deprecated since 0.2.0. It has no replacement. Version 0.3.0 or a later version removes it. Use a list.',
    });
  });

  test('leaves a variable that the product defines', () => {
    expect(find(':root { --label: serif } p { font-family: var(--label) }', 'css')).toEqual([]);
    expect(find("run('--label')")).toEqual([]);
    expect(find("node.style.setProperty('--label', font); a = 'var(--label)'")).toEqual([]);
  });
});

test('a fallback in var() is not a definition', () => {
  expect(find('h1 { font: var(--label, serif) } h2 { font: var( --label , serif) } h3 { font: var(--label) }', 'css'))
    .toEqual(['no-deprecated --label', 'no-deprecated --label', 'no-deprecated --label']);
});

test.each(['<%= tone %>', '{{ tone }}', '{% if a %}danger{% endif %}', '${tone}'])('a value with the template %s is not complete', value => {
  expect(find(`<button class="sg-button sg-buton-${value}" data-variant="${value}">`, 'html')).toEqual([]);
});

describe('icon-button-name', () => {
  test.each([
    '<button class="sg-button sg-icon-button"><svg></svg></button>',
    '<button class="sg-icon-button" aria-label="">',
    '<button className="sg-icon-button" onClick={() => a > b} />',
    '<button class="sg-icon-button"><span class="sg-visually-hidden"> </span></button><span class="sg-visually-hidden">Text</span>',
  ])('reports %s', text => {
    expect(find(text)).toEqual(['icon-button-name <button']);
  });

  test.each([
    '<button class="sg-icon-button" aria-label="Refresh">',
    '<button className="sg-icon-button" aria-labelledby={id} />',
    '<button className="sg-icon-button" {...props} />',
    '<button class="sg-icon-button" :aria-label="name">',
    '<button class="sg-icon-button" ${attributes}>',
    '<button class="sg-icon-button"><svg></svg><span class="sg-visually-hidden">Refresh</span></button>',
    '<button className="sg-icon-button"><svg /><VisuallyHidden>{label}</VisuallyHidden></button>',
  ])('accepts %s', text => {
    expect(find(text)).toEqual([]);
  });
});

test('comparisons and generics are not tags', () => {
  expect(find('for (let i = 0; i <n; i++) { const m = new Map<string, Set<number>>(); }')).toEqual([]);
});

test('nearest prefers the closest name and ignores distant names', () => {
  expect(nearest('sg-buton', ['sg-badge', 'sg-button', 'sg-buttons'])).toBe('sg-button');
  expect(nearest('sg-x', ['sg-log'])).toBeNull();
});

test('each replacement in the published registry exists', () => {
  const published = loadContract();
  for (const { kind, name, replacement } of published.deprecations) {
    if (!replacement) continue;
    const known = kind === 'variable' ? published.tokens : published.classes;
    if (kind === 'variable' || kind === 'class') expect(known, `${name} → ${replacement}`).toContain(replacement);
  }
});
