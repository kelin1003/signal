import { receipt } from '../operations/receipts.js';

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
