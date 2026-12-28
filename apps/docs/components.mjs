import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import manifest from '@signal/ui/custom-elements.json' with { type: 'json' };
import tokens from '@signal/ui/tokens.json' with { type: 'json' };
import { code, escape, keys, list, table } from './html.mjs';
import { checkReactReference, reactReference } from './react-api.mjs';
import { kilobytes, reactExample, repository, signature, slugOf, styleSize, tokensOf } from './library.mjs';

const byLength = catalogue.map(entry => entry.name).sort((a, b) => b.length - a.length);
const names = new RegExp(`\\b(${byLength.join('|')})\\b`, 'g');
const story = id => `./storybook/?path=/story/${id}`;

/** Link each other component that a sentence names, one time. */
function linkComponents(text, current) {
  const linked = new Set([current]);
  return escape(text).replace(names, name => {
    if (linked.has(name)) return name;
    linked.add(name);
    return `<a href="./${slugOf(catalogue.find(entry => entry.name === name))}.html">${name}</a>`;
  });
}

function preview({ name, story: overview, failure }) {
  const select = (label, key, options) => `<label class="sg-field">${label} <select class="sg-select" data-global="${key}">
    ${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>`;
  return `<div class="preview">
    <div class="preview-head"><span class="eyebrow">Live example</span>
      <label class="sg-field">State <select class="sg-select" data-story><option value="${overview}">Overview</option><option value="${failure}">Failure case</option></select></label>
      <a href="${story(overview)}" data-open-story>Storybook ↗</a>
    </div>
    <details class="sg-disclosure preview-display"><summary>Change the display</summary><div>
      ${select('Look', 'look', [['folio', 'Folio'], ['base', 'Base']])}
      ${select('Density', 'density', [['comfortable', 'Comfortable'], ['compact', 'Compact']])}
      ${select('Contrast', 'contrast', [['standard', 'Standard'], ['more', 'More']])}
      ${select('Direction', 'direction', [['ltr', 'Left to right'], ['rtl', 'Right to left']])}
    </div><p>The sample text is English. From right to left, a number or a period can change its place. Arabic text does not have this effect.</p></details>
    <iframe title="${name} interactive example"></iframe>
    <noscript><a href="${story(overview)}">The live example requires JavaScript</a></noscript>
  </div>`;
}

function usage({ name, guidance, useWhen, avoidWhen }) {
  return `<h2 id="usage">When to use it</h2>
    ${list(useWhen.map(escape))}
    ${avoidWhen.length ? `<h2 id="alternatives">When not to use it</h2>
    ${table('Situations that need a different component', ['Situation', 'Better'],
      avoidWhen.map(({ situation, instead }) => [escape(situation), linkComponents(instead, name)]))}` : ''}
    <h2 id="rules">Rules</h2><p>${escape(guidance)}</p>`;
}

const elements = manifest.modules.flatMap(module => module.declarations).filter(item => item.tagName);
const firstType = text => text?.match(/[A-Z]\w+/)?.[0];

function properties({ selector, property }) {
  const members = elements.find(item => item.tagName === selector)?.members ?? [];
  const type = firstType(members.find(item => item.name === property)?.type?.text);
  if (!type) throw Error(`The manifest has no type for ${selector}.${property}.`);
  return `<h2 id="properties">Properties</h2><p>Set a property on the element. An attribute cannot carry it.</p>
    ${table('Properties', ['Property', 'Type', 'Purpose'], members.map(member => [
      `<code>${member.name}</code>`, `<code class="wrap">${escape(member.type.text)}</code>`, escape(member.description)]))}
    ${code(signature(type))}`;
}

function eventTable({ selector, events }) {
  const sent = elements.find(item => item.tagName === selector)?.events ?? [];
  const details = events.map(event => sent.find(item => item.name === event.name)?.type.text.match(/<(\w+)>/)?.[1])
    .filter(type => type && type !== 'Error');
  return `<h2 id="events">Events</h2>${table('Events', ['Event', 'Meaning'],
    events.map(event => [`<code>${escape(event.name)}</code>`, escape(event.description)]))}
    ${details.map(type => code(signature(type))).join('')}`;
}

function api(entry) {
  const { selector, attributes, parts, helpers, events } = entry;
  const attributeTable = attributes.length ? table('Attributes', ['Attribute', 'Values', 'Without it', 'Purpose'],
    attributes.map(({ name, on, values, default: fallback, description }) => [
      `<code>${name}</code>`,
      values ? values.map(value => `<code>${escape(value)}</code>`).join(' ') : 'Text, or present',
      escape(fallback ?? '—'),
      (on ? `<strong>${escape(on)}.</strong> ` : '') + escape(description),
    ])) : '<p>This component has no attributes of its own. Use the native attributes of its elements.</p>';
  return `<h2 id="anatomy">Anatomy</h2><p>${escape(entry.anatomy)}</p>
    ${table('Parts', ['Selector', 'Purpose'], [[`<code>${escape(selector)}</code>`, 'The component.'],
      ...parts.map(part => [`<code>${escape(part.selector)}</code>`, escape(part.description)])])}
    <h2 id="attributes">Attributes</h2>${attributeTable}
    ${entry.property ? properties(entry) : ''}
    ${helpers ? `<h2 id="helpers">Functions</h2>
      ${code(`import { ${helpers.join(', ')} } from '@signal/ui';`)}
      ${helpers.map(name => code(signature(name))).join('')}` : ''}
    ${events?.length ? eventTable(entry) : ''}`;
}

function accessibility({ keyboard, knownProblems = [] }) {
  const operations = keyboard.filter(item => item.keys.length);
  const notes = keyboard.length ? keyboard.filter(item => !item.keys.length).map(item => item.action) : ['This component takes no focus and has no keys.'];
  return `<h2 id="keyboard">Keyboard</h2>
    ${operations.length ? table('Keyboard operation', ['Key', 'Result'], operations.map(item => [keys(item.keys), escape(item.action)])) : ''}
    ${notes.map(note => `<p>${escape(note)}</p>`).join('')}
    <h2 id="problems">Known problems</h2>
    ${knownProblems.length ? list(knownProblems.map(escape)) : '<p>No known problems.</p>'}`;
}

function style({ name, styles, needs, status, since }) {
  const family = catalogue.filter(entry => entry.styles === styles && entry.name !== name).map(entry => entry.name);
  const used = tokensOf(styles);
  return `<h2 id="style">Style</h2>
    <dl class="contract"><dt>Style file</dt><dd><code>@signal/ui/css/${styles}.css</code></dd>
      <dt>Size</dt><dd>${kilobytes(styleSize(styles))} with gzip${family.length ? `. The file also has ${linkComponents(family.join(', '), name)}.` : ''}</dd>
      ${needs ? `<dt>Other files</dt><dd>${needs.map(file => `<code>@signal/ui/css/${file}.css</code>`).join(', ')}. The markup contains elements of these families.</dd>` : ''}
      <dt>Status</dt><dd><a href="./governance.html">${status[0].toUpperCase() + status.slice(1)}</a></dd>
      <dt>Since</dt><dd>${since}</dd></dl>
    <details class="sg-disclosure"><summary>${used.length} tokens in the style file</summary>
      ${table('Tokens', ['Token', 'Purpose'], used.map(token => [`<code>--sg-${token}</code>`, escape(tokens.descriptions[token] ?? 'Space in steps of 4 px.')]))}
    </details>
    <p>To change this component, see <a href="./styling.html">Styling and overrides</a>.</p>`;
}

function source(entry) {
  const example = reactExample(entry.react);
  return `<h2 id="code">HTML</h2>${code(entry.markup)}
    ${entry.script ? `<h2 id="script">JavaScript</h2>${code(entry.script)}` : ''}
    <h2 id="react">React</h2>
    ${example ? code(example) : '<p><code>@signal/react</code> has no component for this pattern. Write the HTML in your own component.</p>'}`;
}

const groups = Map.groupBy(catalogue, entry => entry.category);
export const categories = [...groups.keys()];
export const components = [...groups].flatMap(([group, entries]) => entries.map(entry => {
  const alias = entry.aliases?.[0];
  // Storybook has a Playground for each component with an attribute that changes its appearance.
  const playground = entry.attributes.some(item => item.values && !item.on);
  return {
    slug: slugOf(entry),
    group,
    title: alias ? `${entry.name} (${alias})` : entry.name,
    name: entry.name,
    aliases: entry.aliases ?? [],
    summary: entry.description,
    body: [
      preview(entry), usage(entry), source(entry), api(entry), reactReference(entry), accessibility(entry), style(entry),
      `<ul class="page-links">
        <li><a href="${story(entry.story)}">Storybook ↗</a></li>
        ${playground ? `<li><a href="${story(entry.story.replace('--overview', '--playground'))}">Change the attributes ↗</a></li>` : ''}
        <li><a href="${repository}packages/ui/src/styles/${entry.styles}.css" target="_blank" rel="noopener noreferrer">Source of the styles ↗</a></li>
      </ul>`,
    ].join('\n'),
  };
}));
checkReactReference();
