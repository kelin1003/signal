import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL(`../../examples/themes/${name}.css`, import.meta.url), 'utf8').trim();
const values = css => css.match(/--sg-[\w-]+:/g).length + ' values';
export const relay = source('relay');

const themes = {
  folio: ['Folio', 'Warm paper, a serif heading and square corners', 'In the package'],
  base: ['Base', 'Neutral ink with a sans-serif heading', 'In the package'],
  precision: ['Precision', 'Blue controls and round corners', 'Example, ' + values(source('precision'))],
  relay: ['Relay', 'Green controls and small corners', 'Example, ' + values(relay)],
};
export const choices = Object.entries(themes).map(([look, [name]]) => `<option value="${look}">${name}</option>`).join('');
export const cards = Object.entries(themes).map(([look, [name, summary, origin]]) => `<a class="sg-card" data-look="${look}" href="./console/?look=${look}">
    <span class="theme-colors" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <strong>${name}</strong><span>${summary}</span><span>${origin}</span></a>`).join('');
