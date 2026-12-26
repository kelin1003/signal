import { replayMinutes, snapshot } from '@signal/incident-model';

export function showcase({ study, root, title }) {
  const trendDemo = `<div class="sg-card demo" id="trend-demo"><div class="row"><h3>North 07</h3><span class="sg-status"></span>
<label class="sg-field">Snapshot <select class="sg-select">${replayMinutes.map(m=>`<option>${snapshot(m).time} UTC</option>`).join('')}</select></label></div>
<figure><sg-trend></sg-trend><figcaption aria-live="polite"></figcaption></figure>
<details class="sg-disclosure"><summary>Minute readings</summary><table class="sg-table"><thead><tr><th scope="col">UTC</th><th scope="col">p95 latency</th></tr></thead><tbody></tbody></table></details></div>`;
  const tableDemo = `<div class="sg-card demo showcase-table">
<div class="showcase-toolbar">
  <label class="sg-field">Filter nodes<input class="sg-input" type="search" id="demo-search" placeholder="Search region or node"></label>
  <p class="showcase-count" role="status" id="demo-count">5 of 5 nodes</p>
</div>
<div class="showcase-scroll" role="region" aria-label="Synthetic node inventory" tabindex="0">
  <table class="sg-table" id="demo-table">
    <caption class="sg-visually-hidden">Synthetic edge nodes demonstrating numeric sorting and missing-last ordering</caption>
    <thead><tr>
      <th scope="col"><button type="button" data-sort="node">Node</button></th>
      <th scope="col"><button type="button" data-sort="region">Region</button></th>
      <th scope="col" aria-sort="descending"><button type="button" data-sort="loss">Packet loss</button></th>
      <th scope="col"><button type="button" data-sort="state">Feed</button></th>
    </tr></thead>
    <tbody id="demo-table-body"></tbody>
  </table>
</div>
<p class="showcase-note">Uses <code>sortRows</code> and <code>formatValue</code> from <code>@signal/ui</code>: measured <code>0%</code> sorts numerically and missing values stay last when sorting by packet loss.</p>
</div>`;
  const overlaysDemo = `<div class="sg-card demo showcase-overlays">
<div class="overlay-row">
  <label class="sg-switch"><input type="checkbox" role="switch" id="demo-rollback" checked>Require rollback verification before window opens</label>
  <span class="sg-tooltip-anchor">
    <button type="button" class="sg-button" data-variant="quiet" id="demo-tip-trigger" aria-describedby="demo-tip">Why UTC?</button>
    <span role="tooltip" class="sg-tooltip" id="demo-tip" hidden>Shift teams span regions. All maintenance windows are scheduled and exported in UTC.</span>
  </span>
</div>
<p class="showcase-note" id="demo-policy-status" role="status">Rollback verification is enabled for the upcoming 10:30 UTC maintenance window.</p>
<div class="actions">
  <button type="button" class="sg-button" data-variant="primary" id="demo-open-dialog" aria-haspopup="dialog">Open confirmation dialog</button>
</div>
<dialog class="sg-dialog" id="demo-dialog" aria-labelledby="demo-dialog-title">
  <h3 id="demo-dialog-title" tabindex="-1">Maintenance policy preview</h3>
  <p id="demo-dialog-copy">Rollback verification is required before the 10:30 UTC window opens.</p>
  <p>Press Escape or click Close — <code>openDialog</code> returns keyboard focus directly to the trigger button.</p>
  <form method="dialog"><button class="sg-button">Close</button></form>
</dialog>
</div>`;
  return study
    ? `<section id="example">${title(3,'Trend playground')}${trendDemo}<a class="more" href="${root}/storybook/?path=/story/components-trend--overview">Trend API and examples ↗</a></section>`
    : `<section id="example"><div class="row">${title(2,'Interactive showcase')}<a class="more" href="./storybook/">Open Storybook ↗</a></div>
<p class="section-lead">Inspect a missing reading, sort measured values or test keyboard focus. The readout below follows the active control.</p>
<div class="sg-tabs" id="home-showcase">
  <div role="tablist" aria-label="Interactive component examples">
    <button type="button" role="tab" id="tab-trend" aria-controls="panel-trend" aria-selected="true">Time series · Trend</button>
    <button type="button" role="tab" id="tab-table" aria-controls="panel-table" aria-selected="false">Sortable table · Filter</button>
    <button type="button" role="tab" id="tab-overlays" aria-controls="panel-overlays" aria-selected="false">Overlays · Keyboard</button>
  </div>
  <div role="tabpanel" id="panel-trend" aria-labelledby="tab-trend">
    ${trendDemo}
    <a class="more" href="./component-trend.html">Trend documentation and failure cases →</a>
  </div>
  <div role="tabpanel" id="panel-table" aria-labelledby="tab-table" hidden>
    ${tableDemo}
    <a class="more" href="./component-table.html">Table documentation and failure cases →</a>
  </div>
  <div role="tabpanel" id="panel-overlays" aria-labelledby="tab-overlays" hidden>
    ${overlaysDemo}
    <a class="more" href="./component-dialog.html">Dialog documentation →</a>
  </div>
</div>
<div class="a11y-readout" role="group" aria-label="Live accessibility inspector">
  <div class="a11y-keys"><strong>Keyboard:</strong> <kbd>←</kbd> <kbd>→</kbd> switch tabs · <kbd>Enter</kbd> step reading or sort · <kbd>Esc</kbd> close dialog &amp; return focus</div>
  <div class="a11y-live"><strong>Live ARIA readout:</strong> <code id="a11y-log"></code></div>
</div></section>`;
}
