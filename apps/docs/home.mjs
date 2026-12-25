import { article, navigation, searchPages, patternLinks } from './reference.mjs';
import mark from '../../tokens/mark.json' with { type: 'json' };
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { replayMinutes, snapshot } from '@signal/incident-model';
import * as art from './art.mjs';

export const directions = ['Precision','Relay','Atlas','Fusion','Folio'];
const codes = ['A','B','C','D','E'];
const descriptions = ['Trigger a command','Narrow the results','Communicate state','Present a reading','Compare records','Explore a time series','Inspect details','Explain a change'];
const foundations = ['Color','Typography','Spacing'];
const frames = replayMinutes.map(m => {
  const { time, north } = snapshot(m);
  return { ...north, time };
});
const wordmark = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="${mark.path}" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg>`;
const search = `<button class="search" aria-keyshortcuts="/" aria-label="Search documentation"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Search</span><kbd aria-hidden="true">/</kbd></button>`;
const links = `<a href="#foundations">Foundations</a><a href="#components">Components</a><a href="#example">Playground</a>`;
const previews = [
  '<div class="swatches">'+['text','brand','mid','pale','wash'].map(key=>`<i style="background:var(--${key==='text'||key==='brand'?'sg-':''}${key})"></i>`).join('')+'</div>',
  '<div class="type">Aa <span>0123</span></div>',
  '<div class="scale">'+[4,8,12,16,24,32].map(n=>`<i style="width:${n}px"></i>`).join('')+'</div>',
];
const title = (num,text) => `<h2><small aria-hidden="true">0${num}</small>${text}</h2>`;
const modePicker = `<div class="modes" role="group" aria-label="Color scheme">
  <button data-mode="light" aria-pressed="true" aria-label="Light mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><span>Light</span></button>
  <button data-mode="dark" aria-pressed="false" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg><span>Dark</span></button>
</div>`;

function overview({root, study, look, story}) {
  const precision = look==='precision';
  const relay = look==='relay';
  const fusion = look==='fusion';
  const folio = look==='folio';
  const heading = precision?'Signal<br>Design System':'Signal';
  const components = `<section id="components"><div class="row">${title(2, study ? 'Components' : 'Featured components')}${study ? '' : `<a class="more" href="./components.html">All ${catalogue.length} components →</a>`}</div>
  <div class="list">${catalogue.slice(0,8).map((entry,i)=>`<a href="${story(entry)}"><span class="idx" aria-hidden="true">0${i+1}</span><strong>${entry.name}</strong><span>${descriptions[i]}</span><b aria-hidden="true">↗</b></a>`).join('')}</div>
</section>`;
  const play = `<section id="example">${title(3,'Trend playground')}
<div class="demo"><div class="row"><h3>North 07</h3><span class="sg-status"></span>
<label>Snapshot <select class="sg-input">${replayMinutes.map(m=>`<option>${snapshot(m).time} UTC</option>`).join('')}</select></label></div>
<figure><sg-trend></sg-trend><figcaption aria-live="polite"></figcaption></figure>
<details><summary>Minute readings</summary><table class="sg-table"><thead><tr><th scope="col">UTC</th><th scope="col">p95 latency</th></tr></thead><tbody></tbody></table></details></div>
<a class="more" href="${root}/storybook/?path=/story/components-trend--overview">Trend API and examples ↗</a></section>`;
  return `<section class="hero">
<div class="intro"><div class="eyebrow">${precision?'Documentation':folio?'Design system / Overview':relay?'Network operations / Design system':fusion?'Design system / Network operations':'A design system for network operations'}</div>
<h1>${heading}${relay||fusion?'<span aria-hidden="true">_</span>':''}</h1>
<p>Accessible components and design foundations for ${look==='atlas'?'teams building network monitoring tools.':'network operations interfaces.'}</p>
<div class="actions"><a class="sg-button" data-variant="primary" href="${study ? '#components' : './components.html'}">Explore components <span aria-hidden="true">→</span></a>
${study ? '<a class="secondary" href="#example">Try the playground</a>' : '<a class="secondary" href="./north-07.html">Investigate North 07 →</a>'}</div></div>
${fusion ? art.relay : folio ? art.atlas : art[look]}</section>
<section id="foundations"><div class="row">${title(1,'Foundations')}<a href="${study ? '../storybook/?path=/story/foundations--tokens' : './foundations.html'}" class="more">${study ? 'Core tokens ↗' : 'All foundations →'}</a></div>
<div class="tiles">${foundations.map((f,i)=>`<a id="${f.toLowerCase()}" href="${study ? '#'+f.toLowerCase() : './'+f.toLowerCase()+'.html'}" ${study ? `data-sample="${i}"` : ''}><div class="sample" aria-hidden="true">${previews[i]}</div><div class="tileLabel"><strong>${f}</strong><b aria-hidden="true">↗</b></div></a>`).join('')}</div>
</section>
${relay||fusion?'<div class="split">'+components+play+'</div>':components+play}
${study ? '<footer>Signal · Local design study <a href="../">Current documentation ↗</a></footer>' : `
<section id="investigation">
  ${title(4,'Investigate North 07')}
  <p>Open the console at 10:05 UTC and advance to 10:08. Compare the last known latency with the shift report when the monitoring feed goes silent.</p>
  <div class="actions">
    <a class="sg-button" data-variant="primary" href="./console/">Open console <span aria-hidden="true">↗</span></a>
    <a class="secondary" href="./alarms/">Alarm workspace ↗</a>
    <a class="secondary" href="./report/8.html">Shift report ↗</a>
    <a class="secondary" href="./maintenance/">Maintenance handover ↗</a>
  </div>
</section>
<section id="patterns">${title(5,'Patterns')}${patternLinks}</section>
<footer>Signal · Synthetic network data <a href="./storybook/">Explore Storybook ↗</a></footer>`}`;
}

export function render(name, { study = false, page } = {}) {
  const root = study ? '..' : '.';
  const switcher = study && `<nav class="switch" aria-label="Visual directions"><span>Design study</span>${directions.map((item,i)=>`<a href="./${item.toLowerCase()}.html" ${item===name?'aria-current="page"':''}><b>${codes[i]}</b>${item}</a>`).join('')}</nav>`;
  const story = entry => root + '/storybook/?path=/story/' + entry.story;
  const searchList = [['Overview',page?'./':'#top'],['Trend playground',page?'./#example':'#example'],['Alarm workspace',root+'/alarms/'],['Network console',root + '/console/'],['Handover report',root + '/report/5.html'],['Maintenance handover',root + '/maintenance/'],['Storybook',root + '/storybook/'],...(study ? catalogue.slice(0,8).map(e=>[e.name,story(e)]) : searchPages)];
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
<header><div class="bar"><a href="${page ? './' : '#top'}" class="logo">${wordmark}Signal</a><span class="version">v0.1</span>
<nav aria-label="Documentation">${study ? links : '<a href="./foundations.html">Foundations</a><a href="./components.html">Components</a><a href="./patterns.html">Patterns</a>'}</nav>${search}${dualTheme?modePicker:''}<a class="external" href="${root}/console/">Console ↗</a></div></header>
${study ? '' : `<details class="mobile-menu"><summary>Browse documentation</summary><nav aria-label="Mobile contents">${menu}</nav></details>`}
<div class="page">
${!study ? `<aside><nav aria-label="Contents">${menu}</nav></aside>` : precision||dualTheme?`<aside><nav aria-label="Contents">
<h3>Get started</h3><a href="#top" class="current">Overview</a><a href="${root}/storybook/?path=/story/introduction--start-here">Installation ↗</a>
<h3>Foundations</h3>${foundations.map(f=>`<a href="#${f.toLowerCase()}">${f}</a>`).join('')}
<h3>Components</h3>${catalogue.slice(0,8).map(e=>`<a href="${story(e)}">${e.name}</a>`).join('')}
<h3>Examples</h3><a href="#example">Trend playground</a><a href="${root}/report/8.html">Shift handover ↗</a></nav></aside>`:''}
<main id="main" tabindex="-1">
${page ? article(page) : overview({root, study, look, story})}
</main></div>
<dialog class="sg-dialog" id="finder" aria-labelledby="queryLabel">
<form method="dialog"><button class="close" aria-label="Close search">×</button></form>
<label class="sg-field" id="queryLabel">Search documentation<input type="search" autofocus placeholder="Find a guide, pattern or component"></label>
<nav aria-label="Results">${searchList.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}</nav>
<p hidden>No matching pages</p></dialog>
<dialog class="sg-dialog" aria-labelledby="spec-title" id="spec">
<form method="dialog"><button class="close" aria-label="Close foundation">×</button></form>
<h2 id="spec-title"></h2><div id="spec-body"></div></dialog>
<script type="application/json" id="frames">${page ? '[]' : JSON.stringify(frames)}</script>
</body></html>`;
}
