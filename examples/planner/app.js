import '@signal/ui/styles.css';
import '@signal/ui/folio.css';
import './planner.css';

const form = document.querySelector('form');
const dark = document.querySelector('#dark');
const summary = document.querySelector('#summary');
const next = document.querySelector('#next');
const status = document.querySelector('[role=status]');

dark.checked = new URLSearchParams(location.search).get('theme') === 'dark';
dark.onchange = () => { document.documentElement.dataset.theme = dark.checked ? 'dark' : 'light'; };
dark.onchange();

function update() {
  status.textContent = '';
  const { region, start, length, check } = Object.fromEntries(new FormData(form));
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
  next.textContent = 'Check service after maintenance.' + (check ? ' Confirm rollback readiness before starting.' : '');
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
