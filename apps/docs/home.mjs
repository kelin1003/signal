import { operations } from './operations.mjs';
import { article, navigation, searchPages } from './reference.mjs';
import { foundations as allFoundations } from './foundations.mjs';
import mark from '../../tokens/mark.json' with { type: 'json' };
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { replayMinutes, snapshot } from '@signal/incident-model';
import { showcase } from './showcase.mjs';
import { handoff } from './handoff.mjs';
import { directions } from './directions.mjs';
import * as art from './art.mjs';
export { directions };
const descriptions = ['Trigger a command','Narrow the results','Communicate state','Present a reading','Compare records','Explore a time series','Inspect details','Explain a change'];
const foundations = ['Color','Typography','Spacing'];
const frames = replayMinutes.map(m => {
  const { time, north } = snapshot(m);
  return { ...north, time };
});
const wordmark = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="${mark.path}" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg>`;
const search = `<button type="button" class="sg-button search" aria-haspopup="dialog" aria-controls="finder" aria-keyshortcuts="/" aria-label="Search documentation"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Search</span><kbd aria-hidden="true">/</kbd></button>`;
const links = `<a href="#foundations">Foundations</a><a href="#components">Components</a><a href="#example">Playground</a>`;
const previews = [
  '<div class="swatches">'+['text','brand','mid','pale','wash'].map(key=>`<i style="background:var(--${key==='text'||key==='brand'?'sg-':''}${key})"></i>`).join('')+'</div>',
  '<div class="type">Aa <span>0123</span></div>',
  '<div class="scale">'+[4,8,12,16,24,32].map(n=>`<i style="width:${n}px"></i>`).join('')+'</div>',
];
const title = (num,text) => `<h2><small aria-hidden="true">0${num}</small>${text}</h2>`;
const modePicker = `<div class="sg-button-group modes" data-layout="segmented" data-density="compact" role="group" aria-label="Color scheme">
  <button type="button" class="sg-button" data-mode="light" aria-pressed="true" aria-label="Light mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><span>Light</span></button>
  <button type="button" class="sg-button" data-mode="dark" aria-pressed="false" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg><span>Dark</span></button>
</div>`;

const componentLink = (entry, study, story) =>
  study ? story(entry) : './component-' + entry.story.slice('components-'.length).split('--')[0] + '.html';

function overview({root, study, look, story}) {
  const precision = look==='precision';
  const relay = look==='relay';
  const fusion = look==='fusion';
  const folio = look==='folio';
  const heading = precision?'Signal<br>Design System':'Signal';
  const components = `<section id="components"><div class="row">${title(study ? 2 : 3, study ? 'Components' : 'Featured components')}${study ? '' : `<a class="more" href="./components.html">All ${catalogue.length} components →</a>`}</div>
  <div class="list">${catalogue.slice(0,8).map((entry,i)=>`<a href="${componentLink(entry, study, story)}"><span class="idx" aria-hidden="true">0${i+1}</span><strong>${entry.name}</strong><span>${descriptions[i]}</span><b aria-hidden="true">${study ? '↗' : '→'}</b></a>`).join('')}</div>
</section>`;
  const play = showcase({ study, root, title });
  const foundationSection = `<section id="foundations"><div class="row">${title(study ? 1 : 4,'Foundations')}<a href="${study ? '../storybook/?path=/story/foundations--tokens' : './foundations.html'}" class="more">${study ? 'Core tokens ↗' : `All ${allFoundations.length} foundations →`}</a></div>
<div class="tiles">${foundations.map((f,i)=>`<a class="sg-card" data-inset="none" id="${f.toLowerCase()}" href="${study ? '#'+f.toLowerCase() : './'+f.toLowerCase()+'.html'}" ${study ? `data-sample="${i}"` : ''}><div class="sample" aria-hidden="true">${previews[i]}</div><div class="tileLabel"><strong>${f}</strong><b aria-hidden="true">↗</b></div></a>`).join('')}</div>
${study ? '' : `<div class="foundation-more" aria-label="Additional foundations">${allFoundations.slice(3).map(f => `<a href="./${f.slug}.html">${f.title} <span aria-hidden="true">→</span></a>`).join('')}</div>`}
</section>`;
  const studyBanner = study ? '<p class="study-note">Compare layouts using the same chart and synthetic readings. <a href="#example">Inspect the trend →</a></p>' : '';
  return `${studyBanner}<section class="hero">
<div class="intro"><div class="eyebrow">${precision?'Documentation':folio?'Design system / Overview':relay?'Network operations / Design system':fusion?'Design system / Network operations':'A design system for network operations'}</div>
<h1>${heading}${relay||fusion?'<span aria-hidden="true">_</span>':''}</h1>
<p>Accessible components and design foundations for ${look==='atlas'?'teams building network monitoring tools.':'network operations interfaces.'}</p>
${study ? '' : '<p class="arch">Built by Kelin Chauhan with native HTML, TypeScript and one custom element.</p>'}
<div class="actions">${study
  ? `<a class="sg-button" data-variant="primary" href="#components">Explore components <span aria-hidden="true">→</span></a><a class="secondary" href="#example">Try the playground</a>`
  : `<a class="sg-button" data-variant="primary" href="./console/?tour=1">Explore live demo <span aria-hidden="true">→</span></a><a class="secondary" href="./components.html">Browse ${catalogue.length} components →</a>`}</div></div>
${fusion ? art.relay : folio ? art.atlas : art[look]}</section>
${study ? foundationSection : operations(title) + play}
${relay||fusion?'<div class="split">'+components+play+'</div>':components+(study ? play : foundationSection)}
${study ? '<footer>Signal · Design study <a href="../design-directions.html">All directions ↗</a></footer>' : `
${handoff(title)}
<section id="architecture">
  ${title(6,'Engineering and accessibility')}
  <p class="section-lead">Explore the keyboard interactions, contrast checks and compatibility tests behind the library.</p>
  <div class="actions">
    <a class="secondary" href="./engineering.html">Engineering →</a>
    <a class="secondary" href="./design-directions.html">Design directions →</a>
    <a class="secondary" href="./patterns.html">Workflow patterns →</a>
    <a class="secondary" href="./adoption.html">Adoption guide →</a>
  </div>
</section>
<footer><span>Signal · Built by Kelin Chauhan · Synthetic network data</span><span class="footer-links"><a href="https://github.com/kelin1003/signal" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a><a href="./design-directions.html">Design directions ↗</a><a href="./storybook/">Explore Storybook ↗</a></span></footer>`}`;
}

export function render(name, { study = false, page } = {}) {
  const root = study ? '..' : '.';
  const switcher = study && `<nav class="switch" aria-label="Visual directions"><span>Design study</span>${directions.map((item,i)=>`<a href="./${item.toLowerCase()}.html" ${item===name?'aria-current="page"':''}><b>${String.fromCharCode(65 + i)}</b>${item}</a>`).join('')}<a class="switch-back" href="../">← Back to docs</a></nav>`;
  const story = entry => root + '/storybook/?path=/story/' + entry.story;
  const searchList = [['Overview',page?'./':'#top'],[study ? 'Trend playground' : 'Interactive showcase',page?'./#example':'#example'],['Alarm workspace',root+'/alarms/'],['Network console',root + '/console/'],['Window planner',root + '/planner/'],['Shift report',root + '/report/5.html'],['Maintenance handover',root + '/maintenance/'],['Storybook',root + '/storybook/'],...(study ? catalogue.slice(0,8).map(e=>[e.name,story(e)]) : searchPages)];
  const menu = study ? '' : navigation(page);
  const look = name.toLowerCase();
  const precision = look === 'precision';
  const relay = look === 'relay';
  const dualTheme = look === 'fusion' || look === 'folio';
  return `<!doctype html>
<html lang="en" data-look="${look}" data-theme="${relay?'dark':'light'}" data-density="${relay||look==='fusion'?'compact':'comfortable'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${page?.slug === 'north-07' ? 'Investigate a missing network measurement across a React console, an alarm queue and a script-free report.' : 'Signal is an independent design system for network operations. Explore native components, accessible charts and synthetic incidents.'}">
<link rel="icon" href="${root}/signal.svg">
<title>${page ? page.title + ' · Signal' : study ? `Signal · ${name} direction` : 'Signal — Design system for network operations'}</title>
<link rel="stylesheet" href="${root}/ui/styles.css"><link rel="stylesheet" href="${root}/docs/themes.css"><link rel="stylesheet" href="${root}/ui/folio.css"><link rel="stylesheet" href="${root}/docs/home.css">
${dualTheme?`<script>if (new URLSearchParams(location.search).get('theme') === 'dark') document.documentElement.dataset.theme = 'dark';</script>`:''}
<script type="module" src="${root}/docs/interactions.js"></script></head>
<body id="top" class="${study ? 'study' : 'docs'}">
<a class="skip sg-button" href="#main">Skip to content</a>
${study ? switcher : ''}
<header${study ? '' : ' class="sg-app-shell"'}><div class="${study ? 'bar' : 'sg-app-bar bar'}"><a href="${page ? './' : '#top'}" class="logo">${wordmark}Signal</a><span class="version">v0.1</span>
<nav aria-label="Documentation"${study ? '' : ' class="sg-app-nav" data-layout="inline"'}>${study ? links : '<a href="./foundations.html">Foundations</a><a href="./components.html">Components</a><a href="./patterns.html">Patterns</a>'}</nav>${search}${dualTheme?modePicker:''}${study ? '<a class="external" href="../console/?tour=1">Live demo ↗</a>' : `
<div class="quick-links">
  <a class="external" data-storybook href="./storybook/?path=/story/introduction--start-here">Storybook ↗</a>
  <a class="external" href="./console/?tour=1">Live demo ↗</a>
</div>`}</div></header>
${study ? '' : `<details class="sg-disclosure mobile-menu"><summary>Browse documentation</summary><nav class="sg-side-navigation" aria-label="Mobile contents">${menu}</nav></details>`}
<div class="page">
${!study ? `<aside><nav class="sg-side-navigation" data-density="compact" aria-label="Contents">${menu}</nav></aside>` : precision||dualTheme?`<aside><nav aria-label="Contents">
<h3>Get started</h3><a href="#top" class="current">Overview</a><a href="${root}/storybook/?path=/story/introduction--start-here">Installation ↗</a>
<h3>Foundations</h3>${foundations.map(f=>`<a href="#${f.toLowerCase()}">${f}</a>`).join('')}
<h3>Components</h3>${catalogue.slice(0,8).map(e=>`<a href="${story(e)}">${e.name}</a>`).join('')}
<h3>Examples</h3><a href="#example">Trend playground</a><a href="${root}/report/8.html">Shift handover ↗</a></nav></aside>`:''}
<main id="main" tabindex="-1">
${page ? article(page) : overview({root, study, look, story})}
</main></div>
<dialog class="sg-dialog" id="finder" aria-labelledby="queryLabel">
<form method="dialog"><button class="sg-button sg-icon-button close" data-variant="quiet" aria-label="Close search">×</button></form>
<form class="sg-search" role="search" aria-label="Documentation">
<label class="sg-field" id="queryLabel">Search documentation<input class="sg-input" type="search" autofocus placeholder="Find a guide, pattern or component"></label>
<button class="sg-button" type="submit">Search</button><button class="sg-button" type="reset">Clear</button>
</form>
<nav aria-label="Results">${searchList.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}</nav>
<p role="status" hidden>No matching pages</p></dialog>
<dialog class="sg-dialog" aria-labelledby="spec-title" id="spec">
<form method="dialog"><button class="sg-button sg-icon-button close" data-variant="quiet" aria-label="Close foundation">×</button></form>
<h2 id="spec-title" tabindex="-1"></h2><div id="spec-body"></div></dialog>
<script type="application/json" id="frames">${page ? '[]' : JSON.stringify(frames)}</script>
</body></html>`;
}
