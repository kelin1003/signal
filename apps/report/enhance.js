const theme = document.querySelector('#theme');
theme.hidden = false;
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  theme.textContent = dark ? 'Dark mode' : 'Light mode';
};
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
