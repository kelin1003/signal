import { operations } from './operations.mjs';
import { article, navigation, searchPages } from './reference.mjs';
import { foundations as allFoundations } from './foundations.mjs';
import mark from '../../tokens/mark.json' with { type: 'json' };
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { replayMinutes, snapshot } from '@signal/incident-model';
import { showcase } from './showcase.mjs';
import { handoff } from './handoff.mjs';
import { customElements, slugOf, version } from './library.mjs';
import { escape } from './html.mjs';
import { art } from './art.mjs';
const featured = Object.entries({
  Action: 'Trigger a command',
  Filter: 'Narrow the results',
  Status: 'Communicate state',
  Metric: 'Present a reading',
  Table: 'Compare records',
  Trend: 'Explore a time series',
  Dialog: 'Inspect details',
  Notice: 'Explain a change',
}).map(([name, summary]) => ({ ...catalogue.find(entry => entry.name === name), summary }));
const foundations = ['Color','Typography','Spacing'];
const frames = replayMinutes.map(m => {
  const { time, north } = snapshot(m);
  return { ...north, time };
});
const wordmark = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="${mark.path}" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg>`;
const search = `<button type="button" class="sg-button search" aria-haspopup="dialog" aria-controls="finder" aria-keyshortcuts="/" aria-label="Search documentation"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Search</span><kbd aria-hidden="true">/</kbd></button>`;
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

function overview() {
  return `<section class="hero">
<div class="intro"><div class="eyebrow">Design system / Overview</div>
<h1>Signal</h1>
<p>Accessible components and design foundations for network operations interfaces.</p>
<p class="arch">Built by Kelin Chauhan with native HTML, TypeScript and ${customElements.length === 1 ? 'one custom element' : customElements.length + ' custom elements'}.</p>
<div class="actions"><a class="sg-button" data-variant="primary" href="./console/?tour=1">Explore live demo <span aria-hidden="true">→</span></a><a class="secondary" href="./components.html">Browse ${catalogue.length} components →</a></div></div>
${art}</section>
${operations(title) + showcase(title)}
<section id="components"><div class="row">${title(3,'Featured components')}<a class="more" href="./components.html">All ${catalogue.length} components →</a></div>
  <div class="list">${featured.map((entry,i)=>`<a href="./${slugOf(entry)}.html"><span class="idx" aria-hidden="true">0${i+1}</span><strong>${entry.name}</strong><span>${entry.summary}</span><b aria-hidden="true">→</b></a>`).join('')}</div>
</section>
<section id="foundations"><div class="row">${title(4,'Foundations')}<a href="./foundations.html" class="more">All ${allFoundations.length} foundations →</a></div>
<div class="tiles">${foundations.map((f,i)=>`<a class="sg-card" data-inset="none" id="${f.toLowerCase()}" href="./${f.toLowerCase()}.html"><div class="sample" aria-hidden="true">${previews[i]}</div><div class="tileLabel"><strong>${f}</strong><b aria-hidden="true">↗</b></div></a>`).join('')}</div>
<div class="foundation-more" aria-label="Additional foundations">${allFoundations.filter(f => !foundations.some(name => name.toLowerCase() === f.slug)).map(f => `<a href="./${f.slug}.html">${f.title} <span aria-hidden="true">→</span></a>`).join('')}</div>
</section>
${handoff(title)}
<section id="architecture">
  ${title(6,'Engineering and accessibility')}
  <p class="section-lead">Explore the keyboard interactions, the contrast rules and the packages behind the library.</p>
  <div class="actions">
    <a class="secondary" href="./engineering.html">Engineering →</a>
    <a class="secondary" href="./theming.html#themes">Themes →</a>
    <a class="secondary" href="./patterns.html">Workflow patterns →</a>
    <a class="secondary" href="./adoption.html">Adoption guide →</a>
  </div>
</section>
<footer><span>Signal · Built by Kelin Chauhan · Synthetic network data</span><span class="footer-links"><a href="https://github.com/kelin1003/signal" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a><a href="./storybook/">Explore Storybook ↗</a></span></footer>`;
}

export function render(page) {
  const searchList = [['Overview',page?'./':'#top'],['Interactive showcase',page?'./#example':'#example'],['Alarm workspace','./alarms/'],['Network console','./console/'],['Window planner','./planner/'],['Shift report','./report/5.html'],['Maintenance handover','./maintenance/'],['Storybook','./storybook/'],...searchPages];
  const menu = navigation(page);
  return `<!doctype html>
<html lang="en" data-look="folio" data-theme="auto" data-density="comfortable">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${page?.slug === 'north-07' ? 'Investigate a missing network measurement across a React console, an alarm queue and a script-free report.' : 'Signal is an independent design system for network operations. Explore native components, accessible charts and synthetic incidents.'}">
<link rel="icon" href="./signal.svg">
<title>${page ? page.title + ' · Signal' : 'Signal — Design system for network operations'}</title>
<link rel="stylesheet" href="./ui/styles.css"><link rel="stylesheet" href="./ui/folio.css"><link rel="stylesheet" href="./docs/art.css"><link rel="stylesheet" href="./docs/home.css">
<script>
const theme = new URLSearchParams(location.search).get('theme');
document.documentElement.dataset.theme = ['light', 'dark'].includes(theme) ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
</script>
<script type="module" src="./docs/interactions.js"></script></head>
<body id="top" class="docs">
<a class="skip sg-button" href="#main">Skip to content</a>
<header class="sg-app-shell"><div class="sg-app-bar bar"><a href="${page ? './' : '#top'}" class="logo">${wordmark}Signal</a><span class="version">v${version}</span>
<nav aria-label="Documentation" class="sg-app-nav" data-layout="inline"><a href="./foundations.html">Foundations</a><a href="./components.html">Components</a><a href="./patterns.html">Patterns</a></nav>${search}${modePicker}
<div class="quick-links">
  <a class="external" data-storybook href="./storybook/?path=/story/introduction--start-here">Storybook ↗</a>
  <a class="external" href="./console/?tour=1">Live demo ↗</a>
</div></div></header>
<details class="sg-disclosure mobile-menu"><summary>Browse documentation</summary><nav class="sg-side-navigation" aria-label="Mobile contents">${menu}</nav></details>
<div class="page">
<aside><nav class="sg-side-navigation" data-density="compact" aria-label="Contents">${menu}</nav></aside>
<main id="main" tabindex="-1">
${page ? article(page) : overview()}
</main></div>
<dialog class="sg-dialog" id="finder" aria-labelledby="queryLabel">
<form method="dialog"><button class="sg-button sg-icon-button close" data-variant="quiet" aria-label="Close search">×</button></form>
<form class="sg-search" role="search" aria-label="Documentation">
<label class="sg-field" id="queryLabel">Search documentation<input class="sg-input" type="search" autofocus placeholder="Find a guide, pattern or component"></label>
<button class="sg-button" type="submit">Search</button><button class="sg-button" type="reset">Clear</button>
</form>
<nav aria-label="Results">${searchList.map(([label, url, aliases]) => `<a href="${url}">${escape(label)}${aliases?.length ? ` <span>${escape(aliases.join(', '))}</span>` : ''}</a>`).join('')}</nav>
<p role="status" hidden>No matching pages</p></dialog>
<script type="application/json" id="frames">${page ? '[]' : JSON.stringify(frames)}</script>
</body></html>`;
}
