import { code } from './html.mjs';

// The page shows the same markup that it renders, so an example cannot differ from its code.
const cases = [
  ['no-matches', 'No matches', 'A successful query found nothing. Say what the query was, and offer to clear it.',
    `<div class="sg-empty-state">
  <strong>No sites match “North 99”</strong>
  <p>Check the name, or clear the filter to see all 8 sites.</p>
  <button class="sg-button" type="button">Clear the filter</button>
</div>`],
  ['empty', 'Correctly empty', 'The request succeeded and there is nothing to do. Give the time of the check, because an empty list can also come from a silent feed.',
    `<div class="sg-empty-state">
  <strong>No open alarms</strong>
  <p>Checked 8 of 8 sites at 10:05 UTC.</p>
</div>`],
  ['loading', 'First load', 'Announce the wait one time. Mark the region as busy. Do not show 0 alarms before the answer arrives.',
    `<p role="status">Loading alarms…</p>
<div aria-busy="true">
  <span class="sg-skeleton" aria-hidden="true"></span>
  <span class="sg-skeleton" aria-hidden="true"></span>
</div>`],
  ['refresh', 'Refresh', 'Keep the data that the page already has, with its time. A skeleton would hide useful evidence.',
    `<dl class="sg-metric">
  <dt>Latency at North 07</dt>
  <dd>88 ms</dd>
  <dd>10:05 UTC</dd>
</dl>
<span class="sg-spinner" role="status">Refreshing</span>`],
  ['error', 'Error', 'Say what failed and what is still correct. Offer a retry. Do not use an empty state, because it looks like good health.',
    `<div class="sg-notice" data-tone="danger">
  <strong>The alarm list did not load.</strong>
  <p>The server did not reply. The number of open alarms is not known.</p>
  <button class="sg-button" type="button">Try again</button>
</div>`],
  ['permission', 'No permission', 'Show the data that the operator can read. Say who can do the action. The server must also refuse the request.',
    `<button class="sg-button" type="button" disabled aria-describedby="who">Acknowledge</button>
<p id="who">You have read access. The shift lead can acknowledge alarms.</p>`],
  ['long', 'Long text', 'Let the text continue on the next line. Do not cut an identifier, because two sites can start with the same characters.',
    `<table class="sg-table">
  <caption>Open alarms</caption>
  <thead><tr><th scope="col">Site</th><th scope="col">State</th></tr></thead>
  <tbody><tr>
    <th scope="row">North-07-core-router-secondary-power-supply-unit-B</th>
    <td><span class="sg-status" data-state="warning">Warning</span></td>
  </tr></tbody>
</table>`],
  ['missing', 'Missing value', 'Write Missing without a unit. A zero is a measurement, and a dash is not clear to a screen reader.',
    `<dl class="sg-metric">
  <dt>Packet loss at East 12</dt>
  <dd>Missing</dd>
  <dd>No sample at 10:02 UTC</dd>
</dl>`],
  ['stale', 'Stale data', 'Keep the last value and its time. Say that the health is not known now, and give the next check.',
    `<div class="sg-notice" data-state="stale">
  <span class="sg-status" data-state="stale">Stale</span>
  <p>Last reading 88 ms at 10:05 UTC. The health of the site is not known now. Check the monitoring feed first.</p>
</div>`],
];

export const viewStates = {
  slug: 'loading-error-permission-states',
  title: 'Empty, loading, error and stale',
  summary: 'The states that each view needs, with markup to copy. The most dangerous error is a failed request that looks like a quiet network.',
  body: `<nav aria-label="States on this page"><ul class="page-links">${cases.map(([id, title]) => `<li><a href="#${id}">${title}</a></li>`).join('')}</ul></nav>
    ${cases.map(([id, title, text, markup]) => `<section class="view-state"><h2 id="${id}">${title}</h2><p>${text}</p>
      <div class="specimen">${markup}</div>${code(markup)}</section>`).join('')}
    <h2 id="try">Try them in an application</h2>
    <p>The alarm workspace shows <a href="./alarms/?state=loading">loading</a>, <a href="./alarms/?state=error">a failed request</a> and <a href="./alarms/?state=readonly">read access</a>. When a retry succeeds and its button goes away, focus moves to the heading of the list.</p>`,
};
