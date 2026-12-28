import { tourScreens } from '../operations/shell.mjs';
import { snapshot, threshold } from '@signal/incident-model';

// Non-interactive excerpts. Leave interactive controls to the real applications.
function preview() {
  const { north, time } = snapshot(5);
  const x = i => 12 + i * 64;
  const y = value => 112 - value;
  const points = north.samples.map(({value}, i) => {
    if (value === null) return '';
    const previous = north.samples[i - 1]?.value;
    const line = previous == null ? '' : `<line x1="${x(i-1)}" y1="${y(previous)}" x2="${x(i)}" y2="${y(value)}"/>`;
    return line + `<circle cx="${x(i)}" cy="${y(value)}" r="4"/>`;
  }).join('');
  return `<div class="site-preview" aria-hidden="true">
    <div><strong>${north.name}</strong><span class="sg-status" data-state="${north.status.toLowerCase()}">${north.status}</span></div>
    <p>p95 latency</p><b>${north.latency} ms</b> · ${time} UTC
    <svg viewBox="0 0 344 112" fill="var(--sg-chart)" stroke="var(--sg-chart)" stroke-width="2">
      <path d="M0 ${y(threshold)}h344" stroke="var(--sg-warning)" stroke-dasharray="5 5" stroke-width="1.5"/>
      ${points}
    </svg>
    <div>10:00<span>10:02 · Missing</span>10:05</div>
  </div>`;
}

const destinations = [
  ['alarms/', 'Alarm workspace', 'Review active alarms and acknowledge a warning without clearing it.',
    '<b>North 07 · High latency</b><span class="sg-severity" data-severity="major">Major</span>'],
  ['report/8.html', 'Shift report', 'Compare the last reading with the data available to the next operator.',
    '<b>10:08 UTC · North 07</b><span class="sg-status" data-state="stale">Stale</span>'],
  ['maintenance/', 'Maintenance handover', 'Check the schedule and see why work on North 07 is on hold.',
    '<b>Switch upgrade</b><span class="sg-status" data-tone="warning">On hold</span>'],
  ['planner/', 'Window planner', 'Draft a maintenance window and download a local shift note.',
    '<b>North · 01:00 UTC</b><span>30 minutes</span>'],
];

export function operations(title) {
  return `<section id="investigation">
    <div class="row">${title(1,'Signal in action')}<a class="more" href="./console/">Open console ↗</a></div>
    <p class="section-lead">Explore Signal Operations, a simulated network with eight sites. Five connected screens share the same design system across React, vanilla JavaScript and static HTML.</p>
    <div class="incident-feature">
      <div>
        <div class="eyebrow">Guided investigation · ${tourScreens.length} screens</div>
        <h3>Has the network recovered?</h3>
        <p>North 07 reports high latency, then its readings stop. Compare neighboring sites, review the alarm and share the evidence with the next shift before planning maintenance.</p>
        <div class="actions"><a class="sg-button" data-variant="primary" href="./console/?tour=1">Start investigation →</a>
        <a class="secondary" href="./north-07.html">Read case study →</a></div>
      </div>
      ${preview()}
    </div>
    <div class="ops-cards">${destinations.map(([href, name, task, sample]) =>
      `<a class="sg-card" href="./${href}"><div aria-hidden="true">${sample}</div><h3>${name} <span aria-hidden="true">↗</span></h3><p>${task}</p></a>`).join('')}</div>
  </section>`;
}
