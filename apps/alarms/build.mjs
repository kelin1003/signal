import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { formatTime, replayMinutes, snapshot } from '@signal/incident-model';

export async function buildAlarms() {
  const frames = replayMinutes.map(minute => {
    const { time, north } = snapshot(minute);
    return {
      minute, time, site: north.name, opened: formatTime(north.openedAtMs),
      cleared: north.closedAtMs === null ? null : formatTime(north.closedAtMs),
      summary: north.summary, suggestion: north.recommendation, stale: north.stale,
      model: north.model,
      readings: north.samples.map(({atMs, value}) => [formatTime(atMs), value]),
    };
  });
  await mkdir('dist/alarms', {recursive: true});
  for (const file of ['workspace.css', 'workspace.js']) {
    await copyFile('apps/alarms/' + file, 'dist/alarms/' + file);
  }
  await writeFile('dist/alarms/index.html', `<!doctype html>
<html lang="en" data-look="folio" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Alarm workspace · Signal</title>
  <link rel="stylesheet" href="../ui/styles.css">
  <link rel="stylesheet" href="../ui/folio.css">
  <link rel="stylesheet" href="./workspace.css">
  <script type="module" src="./workspace.js"></script>
</head>
<body>
  <header>
    <nav aria-label="Signal">
      <a href="../" class="wordmark"><span class="folio-mark" aria-hidden="true"></span>Signal</a>
      <a id="console" href="../console/">Console</a>
      <a href="./" aria-current="page">Alarms</a>
      <a href="../">Docs</a>
      <button class="sg-button" id="theme" hidden>Dark mode</button>
    </nav>
  </header>
  <main>
    <div class="titlebar">
      <div>
        <div class="eyebrow">Operations / Synthetic data</div>
        <h1>Alarm workspace</h1>
      </div>
      <button id="handover" class="sg-button" aria-haspopup="dialog" hidden>Shift handover</button>
    </div>
    <p class="sg-notice" id="fallback">The interactive queue requires JavaScript.
      <a href="../report/5.html">Read the 10:05 UTC handover for North 07</a>.
    </p>
    <div role="status" class="sg-visually-hidden" id="announcement"></div>
    <div id="app" hidden>
      <div class="controls">
        <span>15 January 2026 · <strong id="time"></strong></span>
        <button class="sg-button" id="advance"></button>
        <label class="sg-field">Simulation
          <select id="simulation">
            <option value="normal">Operator</option>
            <option value="readonly">Read-only</option>
            <option value="loading">Loading</option>
            <option value="error">Request failed</option>
          </select>
        </label>
      </div>
      <div id="notice" class="sg-notice" hidden><span></span> <button id="retry" class="sg-button"></button></div>
      <div id="workspace">
        <div id="pending" hidden aria-hidden="true">
          <span class="sg-skeleton"></span>
          <span class="sg-skeleton"></span>
          <span class="sg-skeleton"></span>
        </div>
        <section aria-labelledby="queue" id="list">
          <div class="queue-heading">
            <h2 id="queue" tabindex="-1">Alarm queue</h2>
            <span id="count"></span>
          </div>
          <form class="filters" role="search" autocomplete="off">
            <label class="sg-field">Search alarms<input type="search" placeholder="Site or alarm" id="search"></label>
            <label class="sg-field">Workflow
              <select id="filter">
                <option value="All">All alarms</option>
                <option>Unacknowledged</option>
                <option>Acknowledged</option>
                <option>Cleared</option>
              </select>
            </label>
            <button id="clear" class="sg-button" type="reset">Clear</button>
          </form>
          <div class="table-wrap" role="region" tabindex="0" aria-label="Alarm results">
            <table class="sg-table">
              <caption class="sg-visually-hidden">Alarms in priority order. Open times in UTC.</caption>
              <thead><tr><th scope="col">Alarm</th><th scope="col">Priority</th><th scope="col">Opened</th><th scope="col">Workflow</th></tr></thead>
              <tbody id="rows"></tbody>
            </table>
          </div>
          <div id="empty" class="sg-empty-state" hidden><strong>No matching alarms</strong><p>Clear the filters to see all records.</p></div>
          <p class="note">Acknowledging an alarm records who has seen it. Only evidence can clear it. Changes are local to this replay.</p>
        </section>
        <section id="detail" aria-labelledby="subject">
          <div id="meta" class="eyebrow"></div>
          <h2 id="subject" tabindex="-1"></h2>
          <div class="actions"><span class="sg-status" id="state"></span><button class="sg-button" data-variant="primary" id="ack">Acknowledge</button></div>
          <p id="receipt"></p>
          <p id="summary"></p>
          <figure>
            <sg-trend dir="ltr"></sg-trend>
            <figcaption></figcaption>
          </figure>
          <details id="readings">
            <summary>Minute readings</summary>
            <table class="sg-table">
              <caption class="sg-visually-hidden">North 07 p95 latency</caption>
              <thead><tr><th scope="col">Time (UTC)</th><th scope="col">Latency</th></tr></thead>
              <tbody></tbody>
            </table>
          </details>
          <div class="sg-notice" id="next"><strong>Next check · Simulated</strong><p></p></div>
          <p class="links"><a id="report">Evidence report ↗</a><a href="#queue">Back to queue ↑</a></p>
        </section>
      </div>
    </div>
  </main>
  <dialog class="sg-dialog" aria-labelledby="handover-title">
    <h2 id="handover-title" tabindex="-1">Shift handover</h2>
    <p>All alarms, including records outside the current filter.</p>
    <pre id="brief"></pre>
    <form method="dialog"><a id="download" class="sg-button" data-variant="primary">Download text</a><button class="sg-button">Close</button></form>
  </dialog>
  <script type="application/json" id="frames">${JSON.stringify(frames).replaceAll('<','\\u003c')}</script>
</body>
</html>`);
}
