import { resetReceipts, receipt } from './receipts.js';

const root = document.documentElement;
const header = document.querySelector('.sg-app-shell');
const screen = header.dataset.app;
const url = new URL(location.href);
const query = url.searchParams;
const frames = JSON.parse(header.querySelector('#tour-frames').textContent);
const minutes = frames.map(frame => frame.minute);
let minute = screen === 'report' ? Number(header.dataset.minute) : Number(query.get('minute'));
if (!minutes.includes(minute)) minute = minutes[0];

const toggle = header.querySelector('.sg-app-toggle');
toggle.hidden = false;
toggle.onclick = event => {
  const open = toggle.ariaExpanded !== 'true';
  toggle.ariaExpanded = String(open);
  if (open && !event.detail) header.querySelector('.sg-app-nav a').focus();
};
header.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.ariaExpanded === 'true' && toggle.offsetWidth) {
    toggle.ariaExpanded = 'false';
    toggle.focus();
  }
});

const settings = {
  look: ['folio','base','precision','relay'],
  theme: ['light','dark'], density: ['comfortable','compact'], dir: ['ltr','rtl'],
};
function preference(key) {
  const value = query.get(key);
  return settings[key].includes(value) ? value : settings[key][0];
}
for (const button of header.querySelectorAll('[data-setting]')) {
  const key = button.dataset.setting;
  const [off, on] = settings[key];
  function apply() {
    const value = preference(key);
    if (key === 'dir') root.dir = value;
    else root.dataset[key] = value;
    button.ariaPressed = String(value === on);
  }
  button.hidden = false;
  button.onclick = () => {
    query.set(key, preference(key) === on ? off : on);
    apply();
    sync();
  };
  apply();
}
const look = header.querySelector('.about-panel select');
look.labels[0].hidden = false;
root.dataset.look = look.value = preference('look');
look.onchange = () => {
  query.set('look', look.value);
  root.dataset.look = look.value;
  sync();
};

const guide = header.querySelector('#journey');
const next = guide.querySelector('a');
const navigation = [...header.querySelectorAll('.sg-app-nav a')];

function guidance(frame) {
  switch (screen) {
    case 'console':
      if (minute === minutes[0]) {
        return ['Spot the warning', 'North 07 is one of eight simulated sites. Its latency exceeds the limit. Open Inspect, then Compare sites to check its neighbors. Advance to 10:08 to follow the gap.'];
      }
      return [frame.cleared ? 'Confirm recovery' : 'Check the evidence', frame.summary + ' Open Inspect → Compare sites to prepare a handover.'];
    case 'alarms': {
      if (frame.cleared) return ['Review the cleared alarm', 'North 07 recovered after two readings within the limit. Compare the clearance time with the shift report.'];
      const acknowledged = receipt('A-104', frame.time);
      return acknowledged
        ? ['Acknowledged at ' + acknowledged + ' UTC', 'The alarm remains open. Pass the last known reading and its timestamp to the next operator.']
        : ['Review the North 07 alarm', 'Select North 07 in the queue. Acknowledge records that you saw the alarm. Only fresh measurements can confirm recovery.'];
    }
    case 'report':
      return ['Hand over the evidence', 'Compare the ' + frame.time + ' UTC snapshot with the minute readings. Check what the incoming shift could conclude at that time.'];
    case 'maintenance':
      return ['Review the maintenance hold', 'This schedule was prepared at 10:05 UTC. Find the North 07 switch upgrade and check why it needs approval before rescheduling.'];
    case 'planner':
      return ['Prepare a shift note', 'Choose a duration and review the proposed window. Download the draft for the next shift. The original schedule stays unchanged.'];
  }
}

function renderGuide() {
  guide.hidden = query.get('tour') !== '1';
  if (guide.hidden) return;
  const frame = frames.find(item => item.minute === minute);
  const [title, copy] = guidance(frame);
  guide.querySelector('strong').textContent = title;
  guide.querySelector('p').textContent = copy;
  next.href = navigation.find(link => link.dataset.screen === next.dataset.next).href;
}

guide.querySelector('button').onclick = () => {
  query.delete('tour');
  sync();
  document.querySelector('main').focus();
};

function sync() {
  if (screen !== 'report') query.set('minute', minute);
  history.replaceState(null, '', url.pathname + url.search + location.hash);
  for (const link of document.querySelectorAll('a[href]:not([href^="#"])')) {
    const target = new URL(link.href);
    if (target.origin !== location.origin) continue;
    if (target.pathname.endsWith('/storybook/')) {
      target.searchParams.set('globals', 'theme:' + preference('theme'));
      link.href = target.href;
      continue;
    }
    const app = link.dataset.screen || target.pathname.match(/\/(console|alarms|report|maintenance|planner)\//)?.[1];
    if (link.dataset.screen === 'report') target.pathname = target.pathname.replace(/\d+\.html$/, minute + '.html');
    if (link === next) continue;
    // An investigation belongs to one replay frame. Never attach it to a later report.
    if (screen === 'alarms' && link.dataset.screen === 'report') {
      const evidence = query.get('evidence');
      if (evidence?.startsWith(minute + ',')) target.searchParams.set('evidence', evidence);
      else target.searchParams.delete('evidence');
    }
    if (app && app !== 'report') target.searchParams.set('minute', minute);
    for (const key of Object.keys(settings)) {
      if (app || key === 'theme') target.searchParams.set(key, preference(key));
    }
    if (app && query.get('tour') === '1') {
      target.searchParams.set('tour','1');
      if (link.dataset.screen === 'planner') target.searchParams.set('window','north');
    } else {
      target.searchParams.delete('tour');
      if (link.dataset.screen === 'planner') target.searchParams.delete('window');
    }
    link.href = target.href;
  }
  renderGuide();
}
window.addEventListener('signal:minute', event => {
  minute = event.detail;
  if (minute === minutes[0] && screen === 'console') resetReceipts();
  sync();
});
window.addEventListener('signal:links', sync);
window.addEventListener('pageshow', sync);
sync();
