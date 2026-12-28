import { receipt as receiptAt, acknowledge, resetReceipts } from '../operations/receipts.js';
import { compareSeverity, formatValue, openDialog } from '../ui/index.js';
import '../ui/trend.js';

const byId = id => document.getElementById(id);
const frames = JSON.parse(byId('frames').textContent);
const params = new URLSearchParams(location.search);
const simulation = byId('simulation');
const filter = byId('filter');
const search = byId('search');
const ack = byId('ack');
const dialog = document.querySelector('dialog');
window.addEventListener('pageshow', event => { if (event.persisted) render(); });

let step = Math.max(0, frames.findIndex(frame => frame.minute === Number(params.get('minute'))));
let selected = 'A-104';

const otherAlarms = [
  {
    id: 'A-103', site: 'South 04', title: 'Backup link down', severity: 'minor', opened: '09:57',
    summary: 'The backup link stopped reporting at 09:57 UTC. The last test of the primary path passed at 09:55 UTC.',
    suggestion: 'Check the primary path before testing the standby connection.',
  },
  {
    id: 'A-102', site: 'East 12', title: 'Cooling advisory', severity: 'warning', opened: '09:42',
    summary: 'The inlet temperature reached 31 °C at 09:42 UTC. The site advisory limit is 30 °C.',
    suggestion: 'Ask the field team to inspect airflow at the next site visit.',
    acknowledged: '09:45',
  },
  {
    id: 'A-101', site: 'West 03', title: 'Clock drift', severity: 'warning', opened: '09:31',
    summary: 'The timing offset returned to tolerance at 09:36 UTC after the clock synchronized.',
    suggestion: 'Keep the synchronization event in the shift record.',
    acknowledged: '09:32', cleared: '09:36',
  },
];

const title = word => word[0].toUpperCase() + word.slice(1);

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function alarms() {
  const latency = { ...frames[step], id: 'A-104', title: 'High latency', severity: 'major' };
  const queue = [latency, ...otherAlarms].sort((a, b) => compareSeverity(a.severity, b.severity));
  return queue.map(alarm => {
    const acknowledged = receiptAt(alarm.id, frames[step].time) ?? alarm.acknowledged;
    const status = alarm.cleared ? 'Cleared' : acknowledged ? 'Acknowledged' : 'Unacknowledged';
    const receipt = acknowledged
      ? `Acknowledged at ${acknowledged} UTC by ${alarm.acknowledged ? 'the previous shift' : 'you'}.`
      : 'No acknowledgement recorded.';
    return { ...alarm, acknowledged, status, receipt };
  });
}

function announce(message) {
  byId('announcement').textContent = message;
}

function showDetail(alarm) {
  byId('detail').hidden = !alarm;
  if (!alarm) return;
  byId('meta').textContent = `${alarm.id} / Opened ${alarm.opened} UTC`;
  byId('subject').textContent = `${alarm.site} · ${alarm.title}`;
  const state = byId('state');
  state.textContent = alarm.status;
  state.dataset.state = alarm.cleared ? 'cleared' : alarm.acknowledged ? 'acknowledged' : 'warning';
  ack.disabled = Boolean(alarm.cleared || alarm.acknowledged || simulation.value !== 'normal');
  byId('receipt').textContent = alarm.receipt;
  byId('summary').textContent = alarm.summary;
  byId('next').dataset.tone = alarm.stale ? 'warning' : 'neutral';
  byId('next').querySelector('p').textContent = alarm.suggestion;

  byId('readings').hidden = !alarm.model;
  document.querySelector('figure').hidden = !alarm.model;
  byId('report').hidden = !alarm.model;
  if (alarm.model) {
    document.querySelector('sg-trend').model = alarm.model;
    const gaps = alarm.readings.filter(([, value]) => value === null).map(([time]) => time);
    byId('readings').querySelector('tbody').replaceChildren(...alarm.readings.map(([time, value]) => element('tr', {},
      element('th', { scope: 'row' }, time),
      element('td', { 'data-numeric': '' }, value === null ? 'Missing' : formatValue(value) + ' ms'),
    )));
    document.querySelector('figcaption').textContent = `Missing at ${gaps.join(', ')} UTC.`;
  }
}

function showQueue() {
  const all = alarms();
  const query = search.value.trim().toLowerCase();
  const matches = all.filter(alarm =>
    (filter.value === 'All' || alarm.status === filter.value) &&
    `${alarm.site} ${alarm.title} ${alarm.id}`.toLowerCase().includes(query)
  );
  const current = matches.find(alarm => alarm.id === selected) ?? matches[0];
  if (current) selected = current.id;
  byId('count').textContent = `${matches.length} of ${all.length} alarms`;
  byId('empty').hidden = matches.length > 0;
  byId('rows').replaceChildren(...matches.map(alarm => {
    const open = element('button', { type: 'button', 'aria-controls': 'detail', 'aria-current': selected === alarm.id },
      element('strong', {}, alarm.site), ` ${alarm.title}${alarm.stale ? ' · Stale' : ''}`);
    open.onclick = () => {
      selected = alarm.id;
      showQueue();
      byId('subject').focus();
    };
    return element('tr', {},
      element('th', { scope: 'row' }, open),
      element('td', {}, element('span', { class: 'sg-severity', 'data-severity': alarm.severity }, title(alarm.severity))),
      element('td', {}, `${alarm.opened} UTC`),
      element('td', {}, alarm.status),
    );
  }));
  showDetail(current);
}

function render() {
  const { minute, time } = frames[step];
  const mode = simulation.value;
  const unavailable = mode === 'error' || mode === 'loading';
  byId('time').textContent = time + ' UTC';
  window.dispatchEvent(new CustomEvent('signal:minute', { detail: minute }));
  byId('advance').textContent = frames[step + 1] ? 'Advance to ' + frames[step + 1].time : 'Reset replay';
  byId('advance').disabled = unavailable;
  byId('handover').disabled = unavailable;
  byId('workspace').hidden = mode === 'error';
  byId('pending').hidden = mode !== 'loading';
  byId('list').hidden = unavailable;
  if (unavailable) byId('detail').hidden = true;
  byId('workspace').setAttribute('aria-busy', String(mode === 'loading'));
  const notice = byId('notice');
  notice.hidden = mode === 'normal';
  notice.dataset.tone = mode === 'error' ? 'danger' : 'info';
  notice.querySelector('span').textContent = {
    normal: '', loading: 'Loading the alarm queue. Results are pending.',
    error: 'Unable to load alarms. Retry before assessing the queue.',
    readonly: 'Read-only access. Ask an operator to acknowledge open alarms.',
  }[mode];
  byId('retry').hidden = !unavailable;
  byId('retry').textContent = mode === 'loading' ? 'Finish loading' : 'Retry';
  if (!unavailable) showQueue();
}

ack.onclick = () => {
  const alarm = alarms().find(item => item.id === selected);
  if (!alarm || alarm.acknowledged || alarm.cleared || simulation.value !== 'normal') return;
  acknowledge(selected, frames[step].time);
  window.dispatchEvent(new Event('signal:links'));
  showQueue();
  byId(filter.value === 'Unacknowledged' ? 'queue' : 'subject').focus();
  announce(`${alarm.site} acknowledged. The alarm remains open. ${byId('count').textContent}.`);
};

byId('advance').onclick = () => {
  step = (step + 1) % frames.length;
  if (!step) {
    resetReceipts();
    simulation.value = 'normal';
    filter.value = 'All';
    search.value = '';
    selected = 'A-104';
  }
  render();
  announce(`${frames[step].time} UTC. North 07. ${frames[step].summary}`);
};

simulation.onchange = () => {
  render();
  announce(byId('notice').querySelector('span').textContent || 'Operator access restored.');
};
byId('retry').onclick = () => {
  simulation.value = 'normal';
  render();
  byId('queue').focus();
  announce('Alarm queue loaded. ' + byId('count').textContent);
};

function applyFilters() {
  showQueue();
  announce(byId('count').textContent);
}
search.oninput = filter.onchange = applyFilters;
document.querySelector('.filters').onsubmit = event => event.preventDefault();
byId('clear').onclick = event => {
  event.preventDefault();
  search.value = '';
  filter.value = 'All';
  applyFilters();
  search.focus();
};

byId('handover').onclick = () => {
  const frame = frames[step];
  const entries = alarms().map(alarm => [
    `${alarm.id} · ${alarm.site} · ${alarm.title}`,
    `${title(alarm.severity)} · ${alarm.status} · Opened ${alarm.opened} UTC`,
    alarm.receipt, alarm.summary, 'Next check: ' + alarm.suggestion,
  ].join('\n'));
  const brief = ['Synthetic shift handover · 15 January 2026 · ' + frame.time + ' UTC', ...entries].join('\n\n');
  byId('brief').textContent = brief;
  byId('download').download = 'signal-handover-' + frame.time.replace(':', '') + '.txt';
  byId('download').href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(brief);
  openDialog(dialog, byId('handover'));
};

dialog.onclose = () => {
  byId('brief').textContent = '';
  byId('download').removeAttribute('href');
};

simulation.value = params.get('state') || 'normal';
if (!simulation.value) simulation.value = 'normal';
render();
byId('fallback').hidden = true;
for (const id of ['app', 'handover']) byId(id).hidden = false;
