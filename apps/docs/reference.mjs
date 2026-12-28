import { categories, components } from './components.mjs';
import { foundations } from './foundations.mjs';
import { start } from './start.mjs';
import { resources as guides, referenceDocs } from './guides.mjs';
import { engineering } from './engineering.mjs';
import { patterns } from './patterns.mjs';

const resources = [...guides, engineering];

function directory(entries) {
  return `<div class="directory">${entries.map(({slug,title,summary,aliases = []}, i)=>`
    <a href="./${slug}.html"${aliases.length > 1 ? ` data-terms="${aliases.join(' ')}"` : ''}><code>${String(i+1).padStart(2,'0')}</code>
      <span><strong>${title}</strong><span>${summary}</span></span><b aria-hidden="true">→</b></a>`).join('')}</div>`;
}

const sections = [
  { slug:'foundations', title:'Foundations', summary:'Explore the decisions behind Folio and the values that implement them.', body:directory(foundations) },
  { slug:'components', title:'Components', summary:`${components.length} native patterns and components. Each reference includes a working example, a failure case and copyable markup.`,
    body:`<label class="sg-field">Find a component<input class="sg-input" type="search" data-filter placeholder="Try switch, drawer or table"></label><p role="status" data-count></p>`
      + categories.map(group=>`<section class="category"><h2>${group}</h2>${directory(components.filter(r=>r.group===group))}</section>`).join('') },
  { slug:'patterns', title:'Patterns', summary:'Combine components into workflows for operations and documentation.', body:directory(patterns) },
];
export const pages = [...start, sections[0], ...foundations, sections[1], ...components, sections[2], ...patterns, ...resources, ...referenceDocs];
export const searchPages = pages.map(entry => [entry.name ?? entry.title, './' + entry.slug + '.html', entry.aliases]);


export function navigation(current) {
  function link({slug,title,href}) {
    const active = current?.slug === slug;
    if (slug === 'north-07') title = 'Case study: Stale data (North 07)';
    return `<li><a href="${href ?? (slug ? './'+slug+'.html' : './')}"${!href && active ? ' aria-current="page"' : ''}>${title}</a></li>`;
  }
  const group = (title, entries) => `<h3>${title}</h3><ul>${entries.map(link).join('')}</ul>`;
  return group('Get started', [{title:'Overview'}, ...start])
    + group('Foundations', current === sections[0] ? [current, ...foundations] : foundations)
    + group('Library', sections.slice(1))
    + (current?.group ? group(current.group, components.filter(r=>r.group===current.group)) : '')
    + (patterns.includes(current) ? group('Workflows',patterns) : '')
    + group('Resources',resources)
    + (referenceDocs.includes(current) ? group('Reference',referenceDocs) : '')
    + group('Signal Operations', [
      {title:'All experiences',href:'./#investigation'},
      {title:'Guided investigation ↗',href:'./console/?tour=1'},
      {title:'Maintenance handover ↗',href:'./maintenance/'},
      {title:'Interactive showcase',href:'./#example'},
      {title:'Alarm workspace ↗',href:'./alarms/'},
      {title:'Shift report ↗',href:'./report/8.html'},
      {title:'Window planner ↗',href:'./planner/'},
    ]);
}

export function article(entry) {
  const index = pages.indexOf(entry);
  const next = referenceDocs.includes(entry) ? null : pages[index + 1];
  const nextVisible = next && !referenceDocs.includes(next) ? next : null;
  const parent = entry.group ? sections[1] : patterns.includes(entry) ? sections[2] : foundations.includes(entry) ? sections[0] : null;
  const crumb = entry.eyebrow || (parent ? `<a href="./${parent.slug}.html">${parent.title}</a> / ${entry.group || 'Guide'}` : 'Signal / Documentation');
  return `<article class="reference"><div class="eyebrow">${crumb}</div><h1>${entry.title}</h1><p class="deck">${entry.summary}</p>
    ${entry.body}
    </article><footer><span>Signal · Built by Kelin Chauhan</span><span class="footer-links"><a href="https://github.com/kelin1003/signal" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="./">← Overview</a>${nextVisible ? `<a class="more" href="./${nextVisible.slug}.html">Next · ${nextVisible.title} →</a>` : ''}</span></footer>`;
}
