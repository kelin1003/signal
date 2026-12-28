import { shell } from '../operations/shell.mjs';
import { snapshot, replayMinutes, formatTime, threshold } from '@signal/incident-model';
import { formatValue } from '@signal/ui';

export function report(minute) {
  const { time, north, sites } = snapshot(minute);
  const state = north.status.toLowerCase();
  const evidence = ['stale', 'unknown'].includes(state) ? ` data-state="${state}"` : '';
  const rows = north.samples.map(({atMs, value}) => {
    const event = atMs === north.openedAtMs ? 'Warning opened' :
      atMs === north.closedAtMs ? 'Warning cleared' :
      value === null ? 'No measurement' : value > threshold ? 'Above threshold' : 'Within limit';
    return `<tr><th scope="row">${formatTime(atMs)}</th><td data-numeric>${value === null ? 'Missing' : formatValue(value) + ' ms'}</td><td>${event}</td></tr>`;
  }).join('');
  return `<!doctype html>
<html lang="en" data-look="folio" data-theme="light">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>North 07 · ${time} UTC · Signal handover</title>
  <link rel="icon" href="../signal.svg">
  <link rel="stylesheet" href="../ui/styles.css">
  <link rel="stylesheet" href="../ui/folio.css">
  <link rel="stylesheet" href="./report.css">
  <link rel="stylesheet" href="../operations/operations.css">
  <script type="module" src="../operations/operations.js"></script>
  <script type="module" src="./enhance.js"></script>
</head>
<body>
${shell('report', minute)}
<main id="overview" tabindex="-1">
  <button class="sg-button" id="print" hidden>Print</button>
  <div class="eyebrow">Shift handover · Synthetic data</div>
  <h1>North 07 <span class="sg-status" data-state="${state}">${north.status}</span></h1>
  <p>15 January 2026 · Snapshot at ${time} UTC</p>
  <p id="receipt" hidden></p>
  <nav aria-label="Snapshot time (UTC)">${replayMinutes.map(m => `<a href="./${m}.html" ${m === minute ? 'aria-current="page"' : ''}>${snapshot(m).time}</a>`).join('')}</nav>
  <template id="comparison-template">
  <section id="comparison" aria-labelledby="comparison-title">
    <h2 id="comparison-title">Site comparison</h2>
    <p></p>
    <table class="sg-table">
      <caption class="sg-visually-hidden">Selected site observations</caption>
      <thead><tr><th scope="col">Site</th><th scope="col">At ${time} UTC</th><th scope="col">Readings in window (UTC · ms)</th></tr></thead>
      <tbody>${sites.map(site => `<tr data-site="${site.id}"><th scope="row">${site.name}</th>
        <td><span class="sg-status" data-state="${site.status.toLowerCase()}">${site.status}</span></td>
        <td>${site.samples.map(({atMs, value}) => `<span data-time="${atMs}">${formatTime(atMs)} · ${value === null ? 'Missing' : formatValue(value)}</span>`).join(' ')}</td></tr>`).join('')}</tbody>
    </table>
  </section>
  </template>
  <div class="layout">
    <section>
      <dl class="sg-metric"${evidence}><dt>${north.stale ? 'Last known' : 'Latest'} p95 latency</dt>
        <dd>${formatValue(north.latency)}${north.latency !== null ? ' ms' : ''}</dd><dd>${north.lastTime} UTC</dd>
      </dl>
      <figure>
        <sg-trend></sg-trend>
        <figcaption>${north.summary}</figcaption>
      </figure>
      <aside class="sg-notice" data-state="${state}">
        <strong>Suggested check · Simulation</strong>
        <div>${north.recommendation}</div>
      </aside>
      <h2>How to interpret this report</h2>
      <p>Two consecutive minutes above ${threshold} ms open a warning. Two at or below it clear the warning. A missing minute breaks either run. A reading older than two minutes cannot establish current health.</p>
    </section>
    <section>
      <table class="sg-table">
        <caption>Minute readings</caption>
        <thead><tr><th scope="col">UTC</th><th scope="col" data-numeric>p95</th><th scope="col">Observation</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>
  </div>
</main>

<script type="application/json" id="series">${JSON.stringify(north.model).replaceAll('<','\\u003c')}</script>
</body></html>`;
}
