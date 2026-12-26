import '@signal/ui/styles.css';
import '@signal/ui/folio.css';
import './planner.css';

const form = document.querySelector('form');
const dark = document.querySelector('#dark');
const summary = document.querySelector('#summary');
const next = document.querySelector('#next');
const status = document.querySelector('[role=status]');

const params = new URLSearchParams(location.search);
if (dark) {
  dark.checked = params.get('theme') === 'dark';
  dark.onchange = () => { document.documentElement.dataset.theme = dark.checked ? 'dark' : 'light'; };
  dark.onchange();
}
const northDraft = params.get('window') === 'north';
if (northDraft) {
  form.querySelector('[name=region]').disabled = true;
  form.querySelector('[name=start]').defaultValue = '10:30';
  form.querySelector('[value="30"]').defaultChecked = false;
  form.querySelector('[value="60"]').defaultChecked = true;
  document.querySelector('main > p:not(.eyebrow)').textContent =
    'North 07 is on hold. Draft a proposal for the 10:30–11:30 UTC window for review with the duty lead. Nothing is scheduled or sent.';
}

function update() {
  status.textContent = '';
  const { start, length, check } = Object.fromEntries(new FormData(form));
  const region = form.querySelector('[name=region]').value;
  if (!start) {
    summary.textContent = 'Choose a start time';
    next.textContent = 'A start time is required to calculate the end of the window.';
    return;
  }
  const [hours, minutes] = start.split(':').map(Number);
  const end = 60 * hours + minutes + Number(length);
  const pad = n => String(n).padStart(2, '0');
  const finish = pad(Math.floor(end / 60) % 24) + ':' + pad(end % 60);
  summary.textContent = region + ' · ' + start + '–' + finish + ' UTC' + (end >= 1440 ? ' (next day)' : '');
  const context = northDraft ? 'Draft only. North 07 remains on hold pending review by the duty lead. ' : '';
  next.textContent = context + 'Check service after maintenance.' + (check ? ' Confirm rollback readiness before starting.' : '');
}
form.oninput = update;
form.onreset = () => setTimeout(update, 0);
form.onsubmit = event => {
  event.preventDefault();
  update();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([summary.textContent, '\n', next.textContent], {type:'text/plain'}));
  link.download = 'maintenance-window.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  status.textContent = 'Shift note prepared for download.';
};
update();
