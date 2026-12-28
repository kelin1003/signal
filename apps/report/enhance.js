import { receipt } from '../operations/receipts.js';

// Links carry a window and site IDs only. All displayed values come from this report.
function showComparison() {
  const value = new URLSearchParams(location.search).get('evidence');
  if (!value || value.length > 200) return;
  const [minute, from, to, ...ids] = value.split(',');
  const template = document.querySelector('#comparison-template');
  const section = template.content.querySelector('section');
  const rows = [...section.querySelectorAll('[data-site]')];
  if (!/^\d{13}$/.test(from) || !/^\d{13}$/.test(to)) return;
  const start = Number(from);
  const end = Number(to);
  const interval = JSON.parse(document.querySelector('#series').textContent).interval;
  if (minute !== document.querySelector('.sg-app-shell').dataset.minute ||
      !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end ||
      end > interval.endMs || end < interval.startMs || start < 0 ||
      ids.length < 2 || !ids.includes('north-07') || new Set(ids).size !== ids.length ||
      !ids.every(id => rows.some(row => row.dataset.site === id))) return;
  for (const row of rows) {
    row.hidden = !ids.includes(row.dataset.site);
    for (const sample of row.querySelectorAll('[data-time]')) {
      const time = Number(sample.dataset.time);
      sample.hidden = time < start || time > end;
    }
  }
  const time = ms => new Date(ms).toISOString().slice(11, 16);
  section.querySelector('p').textContent = ids.length + ' sites · ' + time(Math.max(start, interval.startMs)) + '–' + time(end) + ' UTC. Site states are for the snapshot time.';
  template.replaceWith(section);
}
showComparison();

function showReceipt() {
  const time = receipt('A-104', document.querySelector('main nav [aria-current]').textContent);
  const note = document.querySelector('#receipt');
  note.hidden = !time;
  note.textContent = time ? 'Alarm A-104 acknowledged at ' + time + ' UTC in this simulation.' : '';
}
window.addEventListener('pageshow', showReceipt);
showReceipt();
const print = document.querySelector('#print');
print.hidden = false;
print.onclick = () => window.print();

const trend = document.querySelector('sg-trend');
try {
  await import('../ui/trend.js');
  trend.model = JSON.parse(document.querySelector('#series').textContent);
} catch {
  trend.textContent = 'Chart unavailable. See the minute readings.';
}
