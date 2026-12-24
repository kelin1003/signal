import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { replayMinutes, snapshot } from '@signal/incident-model';
import * as art from './art.mjs';

const directions = ['Precision','Relay','Atlas'];
const codes = ['A','B','C'];
const descriptions = ['Trigger a command','Narrow the results','Communicate state','Present a reading','Compare records','Explore a time series','Inspect details','Explain a change'];
const foundations = ['Color','Typography','Spacing'];
const frames = replayMinutes.map(m => {
  const { time, north } = snapshot(m);
  return { ...north, time };
});
const wordmark = `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 14v6m6.5-12v16M16 11v10M22.5 4v22M29 13v5" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/></svg>`;
const search = `<button class="search" aria-label="Search documentation"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>Search docs</span><kbd>/</kbd></button>`;
const story = entry => '../storybook/?path=/story/' + entry.story;
const links = `<a href="#foundations">Foundations</a><a href="#components">Components</a><a href="#example">Playground</a>`;
const previews = [
  '<div class="swatches">'+['text','brand','mid','pale','wash'].map(key=>`<i style="background:var(--${key==='text'||key==='brand'?'sg-':''}${key})"></i>`).join('')+'</div>',
  '<div class="type">Aa <span>0123</span></div>',
  '<div class="scale">'+[4,8,12,16,24,32].map(n=>`<i style="width:${n}px"></i>`).join('')+'</div>',
];
const title = (num,text) => `<h2><small>0${num}</small>${text}</h2>`;
const components = `<section id="components">${title(2,'Components')}
  <div class="list">${catalogue.map((entry,i)=>`<a href="${story(entry)}"><span class="idx">0${i+1}</span><strong>${entry.name}</strong><span>${descriptions[i]}</span><b aria-hidden="true">↗</b></a>`).join('')}</div>
</section>`;
const play = `<section id="example">${title(3,'Trend playground')}
<div class="demo"><div class="row"><h3>North 07</h3><span class="sg-status"></span>
<label>Snapshot <select class="sg-input">${replayMinutes.map(m=>`<option>${snapshot(m).time} UTC</option>`).join('')}</select></label></div>
<figure><sg-trend></sg-trend><figcaption aria-live="polite"></figcaption></figure>
<details><summary>Minute readings</summary><table class="sg-table"><thead><tr><th scope="col">UTC</th><th scope="col">p95 latency</th></tr></thead><tbody></tbody></table></details></div>
<a class="more" href="../storybook/?path=/story/components-trend--overview">Trend API and examples ↗</a></section>`;
const searchList = [['Overview','#top'],['Color, typography and spacing','#foundations'],['Trend playground','#example'],['Network console','../console/'],['Handover report','../report/5.html'],...catalogue.map(e=>[e.name,story(e)])];

export function render(name) {
  const look = name.toLowerCase();
  const precision = look==='precision';
  const relay = look==='relay';
  const heading = precision?'Signal<br>Design System':'Signal';
  return `<!doctype html>
<html lang="en" data-look="${look}" data-theme="${relay?'dark':'light'}" data-density="${relay?'compact':'comfortable'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Signal · ${name} direction</title>
<link rel="stylesheet" href="../ui/styles.css"><link rel="stylesheet" href="themes.css"><link rel="stylesheet" href="directions.css">
<script type="module" src="interactions.js"></script></head>
<body id="top">
<nav class="switch" aria-label="Visual directions"><span>Design study</span>${directions.map((item,i)=>`<a href="./${item.toLowerCase()}.html" ${item===name?'aria-current="page"':''}><b>${codes[i]}</b>${item}</a>`).join('')}</nav>
<header><div class="bar"><a href="#top" class="logo">${wordmark}Signal</a><span class="version">v0.1</span>
<nav aria-label="Documentation">${links}</nav>${search}<a class="external" href="../console/">Console ↗</a></div></header>
<div class="page">
${precision?`<aside><nav aria-label="Contents">
<h3>Get started</h3><a href="#top" class="current">Overview</a><a href="../storybook/?path=/story/introduction--start-here">Installation ↗</a>
<h3>Foundations</h3>${foundations.map(f=>`<a href="#${f.toLowerCase()}">${f}</a>`).join('')}
<h3>Components</h3>${catalogue.map(e=>`<a href="${story(e)}">${e.name}</a>`).join('')}
<h3>Examples</h3><a href="#example">Trend playground</a><a href="../report/8.html">Shift handover ↗</a></nav></aside>`:''}
<main>
<section class="hero">
<div class="intro"><div class="eyebrow">${precision?'Documentation':relay?'Network operations / Design system':'A design system for network operations'}</div>
<h1>${heading}${relay?'<span>_</span>':''}</h1>
<p>Accessible components and design foundations for ${look==='atlas'?'teams building network monitoring tools.':'network operations interfaces.'}</p>
<div class="actions"><a class="sg-button" data-variant="primary" href="#components">Explore components <span aria-hidden="true">→</span></a>
<a class="secondary" href="#example">Try the playground</a></div></div>
${art[look]}</section>
<section id="foundations"><div class="row">${title(1,'Foundations')}<a href="../storybook/?path=/story/foundations--tokens" class="more">Core tokens ↗</a></div>
<div class="tiles">${foundations.map((f,i)=>`<a id="${f.toLowerCase()}" href="#${f.toLowerCase()}" data-sample="${i}"><div class="sample" aria-hidden="true">${previews[i]}</div><div class="tileLabel"><strong>${f}</strong><b aria-hidden="true">↗</b></div></a>`).join('')}</div>
</section>
${relay?'<div class="split">'+components+play+'</div>':components+play}
<footer>Signal · Local design study <a href="../">Current documentation ↗</a></footer>
</main></div>
<dialog class="sg-dialog" id="finder" aria-labelledby="queryLabel">
<form method="dialog"><button class="close" aria-label="Close search">×</button></form>
<label class="sg-field" id="queryLabel">Search documentation<input type="search" autofocus placeholder="Find a component or foundation"></label>
<nav aria-label="Results">${searchList.map(([label,url])=>`<a href="${url}">${label}</a>`).join('')}</nav>
<p hidden>No matching pages</p></dialog>
<dialog class="sg-dialog" aria-labelledby="spec-title" id="spec">
<form method="dialog"><button class="close" aria-label="Close foundation">×</button></form>
<h2 id="spec-title"></h2><div id="spec-body"></div></dialog>
<script type="application/json" id="frames">${JSON.stringify(frames)}</script>
</body></html>`;
}
