import '@signal/ui/styles.css';
import '@signal/ui/folio.css';
import './page.css';
import { formatValue, openDialog } from '@signal/ui';

const latency = null;
const unit = latency === null ? '' : ' ms';
document.querySelector('#latency').textContent = formatValue(latency) + unit;

const button = document.querySelector('#open');
button.addEventListener('click', () => openDialog(document.querySelector('#reason'), button));
