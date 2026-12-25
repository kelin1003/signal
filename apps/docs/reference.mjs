import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { code, foundations } from './foundations.mjs';
import { start, resources } from './guides.mjs';
import { patterns } from './patterns.mjs';

const groups = {
  Actions: ['Action','Icon Button','Button Group'],
  Forms: ['Text Input','Select','Checkbox','Radio','Switch','Search','Filter'],
  Feedback: ['Status','Notice','Toast','Badge','Progress','Skeleton'],
  Navigation: ['Tabs','Breadcrumbs','Pagination','Side Navigation'],
  Overlays: ['Dialog','Drawer','Tooltip','Popover'],
  'Data display': ['Table','Metric','Trend','Empty State'],
};
const names = {Action:'Button', Notice:'Alert', Table:'Data Table'};
const recipes = Object.entries(groups).flatMap(([group, items]) => items.map(name => {
  const entry = catalogue.find(e => e.name === name);
  if (!entry) throw Error('Missing component ' + name);
  const {story, failure, guidance, markup, helpers, selector, variants, tones} = entry;
  const title = names[name] || name;
  return {
    slug: 'component-' + story.slice('components-'.length).split('--')[0],
    group, title, alias:name, summary:entry.description,
    body:`<div class="preview">
      <div class="preview-head"><span class="eyebrow">Live example</span>
        <label>State <select class="sg-input" data-story><option value="${story}">Overview</option><option value="${failure}">Failure case</option></select></label>
        <a href="./storybook/?path=/story/${story}" data-open-story>Storybook ↗</a>
      </div>
      <iframe title="${title} interactive example"></iframe>
      <noscript><a href="./storybook/?path=/story/${story}">The live example requires JavaScript</a></noscript>
      </div>
      <h2>Anatomy</h2><p>${entry.anatomy}</p>
      <dl class="contract"><dt>Selector</dt><dd><code>${selector}</code></dd>
      ${variants ? `<dt>Variants</dt><dd>Default, ${variants.join(', ')}</dd>` : ''}
      ${tones ? `<dt>Tones</dt><dd>${tones.join(', ')}</dd>` : ''}
      ${helpers ? `<dt>Helpers</dt><dd><code>${helpers.join(', ')}</code></dd>` : ''}
      <dt>Maturity</dt><dd><a href="./governance.html">Experimental</a></dd></dl>
      <h2>Usage</h2><p>${guidance}</p>
      <h2>Markup</h2>${code(markup)}
      ${helpers ? code("import { "+helpers.join(', ')+" } from '@signal/ui'") : ''}
      ${name === 'Trend' ? code("import '@signal/ui/trend'\n\ndocument.querySelector('sg-trend').model = {\n  label: 'Latency', unit: 'ms', threshold: 80,\n  samples: [32, 36, null, 84, 91, 88].map((value, i) => ({\n    atMs: Date.UTC(2026, 0, 15, 10, i), value\n  }))\n}") : ''}
      <p><a href="./storybook/?path=/story/${story}">Keyboard behavior and integration examples ↗</a></p>`,
  };
}));
if (recipes.length !== catalogue.length) throw Error('Catalogue and documentation are out of sync');

function directory(entries) {
  return `<div class="directory">${entries.map(({slug,title,summary}, i)=>`
    <a href="./${slug}.html"><code>${String(i+1).padStart(2,'0')}</code>
      <span><strong>${title}</strong><span>${summary}</span></span><b aria-hidden="true">→</b></a>`).join('')}</div>`;
}

const sections = [
  { slug:'foundations', title:'Foundations', summary:'Explore the decisions behind Folio and the values that implement them.', body:directory(foundations) },
  { slug:'components', title:'Components', summary:`${recipes.length} native patterns and components. Each reference includes a working example, a failure case and copyable markup.`,
    body:`<label class="sg-field">Find a component<input type="search" data-filter placeholder="Try switch, drawer or table"></label><p role="status" data-count></p>`
      + Object.keys(groups).map(group=>`<section class="category"><h2>${group}</h2>${directory(recipes.filter(r=>r.group===group))}</section>`).join('') },
  { slug:'patterns', title:'Patterns', summary:'Combine components around a decision an operator needs to make.', body:directory(patterns) },
];
export const pages = [...start, sections[0], ...foundations, sections[1], ...recipes, sections[2], ...patterns, ...resources];
export const searchPages = pages.map(entry=>[entry.title + (entry.alias && entry.alias !== entry.title ? ' · '+entry.alias : ''), './'+entry.slug+'.html']);
export const patternLinks = directory(patterns);

export function navigation(current) {
  function link({slug,title}) {
    const active = current?.slug === slug;
    if (slug === 'north-07') title = 'North 07 case study';
    return `<a href="./${slug ? slug+'.html' : ''}" ${active ? 'class="current" aria-current="page"' : ''}>${title}</a>`;
  }
  const group = (title, entries) => `<h3>${title}</h3>${entries.map(link).join('')}`;
  return group('Get started', [{title:'Overview'}, ...start])
    + group('Foundations', foundations)
    + group('Library', sections.slice(1))
    + (current?.group ? group(current.group, recipes.filter(r=>r.group===current.group)) : '')
    + (patterns.includes(current) ? group('Workflows',patterns) : '')
    + group('Resources',resources)
    + '<h3>Examples</h3><a href="./#example">Trend playground</a><a href="./alarms/">Alarm workspace ↗</a><a href="./report/8.html">Shift handover ↗</a>';
}

export function article(entry) {
  const next = pages[pages.indexOf(entry)+1];
  const parent = entry.group ? sections[1] : patterns.includes(entry) ? sections[2] : foundations.includes(entry) ? sections[0] : null;
  const crumb = parent ? `<a href="./${parent.slug}.html">${parent.title}</a> / ${entry.group || 'Guide'}` : 'Signal / Documentation';
  return `<article class="reference"><div class="eyebrow">${crumb}</div><h1>${entry.title}</h1><p class="deck">${entry.summary}</p>
    ${entry.body}
    </article><footer><a href="./">← Overview</a>${next ? `<a class="more" href="./${next.slug}.html">Next · ${next.title} →</a>` : ''}</footer>`;
}
