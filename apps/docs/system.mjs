import { networkStates, severities } from '@signal/ui';
import colors from '@signal/ui/colors.json' with { type: 'json' };
import tokens from '@signal/ui/tokens.json' with { type: 'json' };
import { contrastRatio } from '@signal/ui/theme';
import { code, escape, table } from './html.mjs';

const copyable = name => `<span class="token"><code>--sg-${name}</code>
  <button type="button" class="sg-button" data-variant="quiet" data-size="small" data-copy-name aria-label="Copy --sg-${name}" hidden>Copy</button></span>`;
const purpose = name => escape(tokens.descriptions[name] ?? 'Space between items, in steps of 4 px.');
const byMode = value => `<code data-value-light="${value('light')}" data-value-dark="${value('dark')}">${value('light')}</code>`;

const roles = Object.keys(colors.folio.light);
const surfaces = ['bg', 'surface', 'subtle', 'selected'];
const pairs = roles.flatMap(role => {
  if (['text', 'muted', 'accent'].includes(role)) return surfaces.map(surface => [role, surface]);
  if (roles.includes(role + '-bg')) return [[role, role + '-bg'], [role, 'surface']];
  return role.startsWith('on-') ? [[role, role.slice(3)]] : [];
});
const ratio = ([front, back], mode) => contrastRatio(colors.folio[mode][front], colors.folio[mode][back]).toFixed(1) + ':1';

const scale = Object.entries(tokens.scale);
const rows = test => scale.filter(([name, item]) => test(name, item));
const values = entries => entries.map(([name, item]) => [copyable(name), `<code>${escape(tokens.themes.folio[name] ?? item.value)}</code>`,
  tokens.density.compact[name] ? `<code>${tokens.density.compact[name]}</code>` : 'Same', purpose(name)]);
const isType = (name, item) => item.type === 'typography' || item.type === 'fontFamily';

export const tokenGuide = {
  slug: 'tokens',
  title: 'Tokens',
  summary: `The ${roles.length + scale.length} variables that carry each color, size and type style. This page comes from @signal/ui/tokens.json.`,
  body: `<p>A name gives a purpose, not a value. Use <code>--sg-danger</code> for a critical state, and not for a red decoration. The values are for Folio. Change the theme of the page to see the dark values.</p>
    <p class="sg-visually-hidden" role="status" data-copy-status></p>
    <h2 id="colors">Colors</h2>
    ${table('Color tokens', ['Token', 'Value', 'Purpose'], roles.map(name => [
      `<i class="chip" style="background:var(--sg-${name})"></i>${copyable(name)}`,
      byMode(mode => colors.folio[mode][name]), purpose(name)]))}
    <h2 id="contrast">Contrast of the pairs</h2>
    <p>Text needs 4.5:1. The build of the tokens stops when a pair is below its limit, in each theme and mode.</p>
    ${table('Contrast of color pairs', ['Text', 'Background', 'Contrast', 'Example'], pairs.map(pair => [
      `<code>${pair[0]}</code>`, `<code>${pair[1]}</code>`, byMode(mode => ratio(pair, mode)),
      `<span class="pair" style="color:var(--sg-${pair[0]});background:var(--sg-${pair[1]})">88 ms</span>`]))}
    <h2 id="type">Type</h2>
    <p>A type token sets the size, the weight, the line height and the family together: <code>font: var(--sg-type-body)</code>.</p>
    ${table('Type tokens', ['Token', 'Example', 'Purpose'], rows((name, item) => item.type === 'typography').map(([name]) => [
      copyable(name), `<span style="font:var(--sg-${name})">North 07 · 88 ms</span>`, purpose(name)]))}
    ${table('Font families', ['Token', 'Value', 'Compact', 'Purpose'], values(rows((name, item) => item.type === 'fontFamily')))}
    <h2 id="size">Space, size and effects</h2>
    ${table('Space, size and effect tokens', ['Token', 'Value', 'Compact', 'Purpose'], values(rows((name, item) => !isType(name, item))))}
    <h2 id="use">Use a token</h2>
    ${code('.site-panel {\n  padding: var(--sg-space-4);\n  font: var(--sg-type-body);\n  color: var(--sg-text);\n  background: var(--sg-surface);\n  border: 1px solid var(--sg-border);\n}')}
    <p>In TypeScript, use the typed names. An incorrect name does not compile.</p>
    ${code("import { tokens } from '@signal/ui/tokens';\n\nrow.style.background = tokens.selected;")}
    <p>A color token holds two values in one <code>light-dark()</code>. To read a resolved color in a script, use <code>@signal/ui/tokens.json</code>, or read the computed <code>color</code> of an element.</p>`,
};

const meanings = {
  normal: ['A recent reading is in the expected range.', 'Show it only with a recent reading.'],
  warning: ['A recent reading is beyond a limit.', 'Give the value, the limit and the time.'],
  critical: ['The service is not available, or a critical limit is exceeded.', 'Put it first.'],
  stale: ['The last reading is too old to show the health now.', 'Keep the last value and its time. Check the feed first.'],
  unknown: ['There was never a reading, or the source is not known.', 'Do not show a value.'],
  maintenance: ['Planned work is in progress.', 'Give the end of the window. An alarm can still be real.'],
  acknowledged: ['A person saw the alarm. The condition can continue.', 'Give the person and the time.'],
  suppressed: ['A rule or a person hides the alarm for a period.', 'Give the reason and the end of the period.'],
  cleared: ['The condition ended, and the recovery rule is satisfied.', 'One good reading is not sufficient.'],
};
const ranks = {
  critical: 'The service has stopped. Act now.',
  major: 'The service is much worse. Act soon.',
  minor: 'There is a fault, but the service continues. Plan a repair.',
  warning: 'A fault can occur. Examine the cause.',
  indeterminate: 'The source gave no rank. Do not guess one.',
  cleared: 'An earlier alarm ended.',
};
const title = name => name[0].toUpperCase() + name.slice(1);
function explain(source, name) {
  if (!source[name]) throw Error(`Explain "${name}" in apps/docs/system.mjs. The vocabulary of @signal/ui has it.`);
  return source[name];
}

export const states = {
  slug: 'states',
  title: 'States and severities',
  summary: 'A state is the condition of a site. A severity is the rank of an alarm. Signal gives each one its color and its sign, so two teams cannot select different colors.',
  body: `<h2 id="states">Network states</h2>
    <p>Set <code>data-state</code>. Do not select a color.</p>
    ${table('Network states', ['State', 'Tone', 'Meaning', 'Rule'], Object.entries(networkStates).map(([name, tone]) => [
      `<span class="sg-status" data-state="${name}">${title(name)}</span>`, `<code>${tone}</code>`, ...explain(meanings, name)]))}
    ${code('<span class="sg-status" data-state="stale">Stale</span>')}
    <h2 id="stale">Why stale is never green</h2>
    <p>Green says that somebody measured good health a short time ago. When the feed is silent, nobody knows the health. The last value can be good, and the site can be down. A green sign then stops the operator from looking.</p>
    <ul><li>Stale and unknown use the neutral tone in a status label.</li>
      <li>In a notice, they use the warning tone, because the operator must check the feed.</li>
      <li><code>stateTone()</code> returns neutral, and not success, for a word that Signal does not know.</li></ul>
    <p>The <a href="./north-07.html">North 07 case study</a> shows the same 88 ms as a warning and as old evidence.</p>
    <h2 id="severity">Severities</h2>
    <p>A severity is the rank of an alarm. The ranks are from ITU-T X.733. The number of bars gives the rank without color.</p>
    ${table('Alarm severities', ['Severity', 'Meaning'], severities.map(name => [
      `<span class="sg-severity" data-severity="${name}">${title(name)}</span>`, explain(ranks, name)]))}
    ${code("import { compareSeverity, stateTone } from '@signal/ui';\n\nalarms.sort((a, b) => compareSeverity(a.severity, b.severity));\nstateTone('no contact'); // 'neutral'")}
    <h2 id="warning">Three words are in both lists</h2>
    <p>Critical, warning and cleared are states and also severities. Warning has a different meaning and a different color in each list:</p>
    <ul><li>The state <span class="sg-status" data-state="warning">Warning</span> says that a recent reading is beyond a limit.</li>
      <li>The severity <span class="sg-severity" data-severity="warning">Warning</span> is a low rank of an alarm. It is below minor.</li></ul>
    <p>When a table shows both, give each one its own column with a header. In the state column, write the fact, such as Above 80 ms.</p>
    <h2 id="separate">Keep three facts separate</h2>
    <p>An alarm has a severity, a condition and an acknowledgement. An acknowledged alarm can still be critical. Show the acknowledgement next to the severity, not in its place. See <a href="./alarm-management.html">Alarm management</a>.</p>`,
};
