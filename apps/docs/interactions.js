import '../ui/trend.js';
import { openDialog } from '../ui/index.js';

const get = selector => document.querySelector(selector);
const frames = JSON.parse(get('#frames').textContent);
const select = get('#example select');
function update() {
  const site = frames[select.selectedIndex];
  get('sg-trend').model = site.model;
  get('.sg-status').textContent = site.status;
  get('.sg-status').dataset.tone = site.stale ? 'neutral' : site.warning ? 'warning' : 'success';
  get('figcaption').textContent = site.summary + ' Missing at ' + site.samples
    .filter(s=>s.value===null).map(s=>new Date(s.atMs).toISOString().slice(11,16)).join(', ') + ' UTC.';
  get('tbody').innerHTML = site.samples.map(s=>`<tr><th scope="row">${new Date(s.atMs).toISOString().slice(11,16)}</th><td>${s.value===null?'Missing':s.value+' ms'}</td></tr>`).join('');
}
if (select) {
  select.onchange = update;
  const query = new URLSearchParams(location.search);
  select.selectedIndex = Math.max(0,frames.findIndex(frame=>frame.time===query.get('time')));
  update();
}

const finder = get('#finder');
const input = get('#finder input');
get('.search').onclick = () => finder.showModal();
document.addEventListener('keydown', event => {
  if (event.key==='Escape' && finder.open) {
    event.preventDefault();
    finder.close();
    return;
  }
  if (event.key==='/' && !event.target.closest('input, select, textarea, [contenteditable]') && !get('dialog[open]') && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    finder.showModal();
  }
});
input.oninput = () => {
  for(const a of finder.querySelectorAll('a')) a.hidden = !a.textContent.toLowerCase().includes(input.value.trim().toLowerCase());
  get('#finder p').hidden = !!finder.querySelector('a:not([hidden])');
};
get('#finder nav').onclick = () => finder.close();
const spec = get('#spec');
const props = getComputedStyle(document.documentElement);
const color = key => props.getPropertyValue('--sg-'+key).trim();
const samples = [
  () => ['brand','text','muted','surface','chart','warning','success','danger'].map(key=>
    `<div class="spec-row"><i style="background:${color(key)}"></i><code>--sg-${key}</code><code>${color(key)}</code></div>`).join(''),
  () => `<p>Display · ${props.getPropertyValue('--display').split(',')[0]}</p><div class="display">Network health</div>
    <p>Body · Inter</p>Three readings above the threshold since 10:03 UTC.
    <p>Data · Tabular figures</p><strong style="font-variant-numeric:tabular-nums">88 ms &nbsp; 91 ms &nbsp; 47 ms</strong>`,
  () => Array.from({length:8},(_,i)=>`<div class="spec-row"><code>--sg-space-${i+1}</code><i style="width:var(--sg-space-${i+1})"></i><code>${4*(i+1)} px</code></div>`).join(''),
];
function showSample(link) {
  get('#spec-title').textContent = link.querySelector('strong').textContent;
  get('#spec-body').innerHTML = samples[+link.dataset.sample]();
  spec.showModal();
}
for(const a of document.querySelectorAll('[data-sample],aside a[href^="#"]')) {
  const target = document.getElementById(a.hash.slice(1));
  if(target?.hasAttribute('data-sample')) a.onclick = event => { event.preventDefault(); showSample(target); };
}
for(const a of document.querySelectorAll('.switch a')) a.onclick = event => {
  if(event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const url = new URL(a.href);
  if(select.selectedIndex) url.searchParams.set('time',frames[select.selectedIndex].time);
  if (modes.length && /\/(fusion|folio)\.html$/.test(url.pathname)) {
    url.searchParams.set('theme', document.documentElement.dataset.theme);
  }
  url.hash = location.hash;
  location.assign(url);
};

const frame = get('.preview iframe');
const stories = get('[data-story]');
function renderStory() {
  if (!frame) return;
  const story = stories.value;
  const globals = 'theme:' + document.documentElement.dataset.theme;
  const preview = frame.contentDocument;
  if (preview?.documentElement.dataset.embed === 'demo' && new URL(frame.src).searchParams.get('id') === story) {
    preview.documentElement.dataset.theme = document.documentElement.dataset.theme;
  } else {
    frame.src = './storybook/iframe.html?' + new URLSearchParams({id:story, viewMode:'story', embed:'demo', globals});
  }
  get('[data-open-story]').href = './storybook/?path=/story/' + story + '&globals=' + globals;
}
if (frame) {
  stories.onchange = renderStory;
  let observer;
  frame.onload = () => {
    observer?.disconnect();
    const body = frame.contentDocument?.body;
    if (!body) return;
    observer = new ResizeObserver(() => {
      frame.style.height = Math.max(210, body.offsetHeight + 8) + 'px';
    });
    observer.observe(body);
  };
}

const modes = document.querySelectorAll('[data-mode]');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const value of document.querySelectorAll('[data-value-light]')) {
    value.textContent = theme === 'dark' ? value.dataset.valueDark : value.dataset.valueLight;
  }
  if (document.body.classList.contains('docs')) {
    for (const link of document.querySelectorAll('a[href^="./"]:not([download])')) {
      const path = link.getAttribute('href').split(/[?#]/)[0];
      if (path.startsWith('./report/') || path === './maintenance/') continue;
      const url = new URL(link.href);
      if (url.pathname.endsWith('/storybook/')) {
        url.searchParams.set('globals', 'theme:'+theme);
      } else if (url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
        if (theme === 'dark') url.searchParams.set('theme',theme);
        else url.searchParams.delete('theme');
      }
      link.setAttribute('href', path + url.search + url.hash);
    }
  }
  renderStory();
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === theme));
}
if (modes.length) {
  applyTheme(document.documentElement.dataset.theme);
  for (const button of modes) button.onclick = () => {
    applyTheme(button.dataset.mode);
    const url = new URL(location.href);
    url.searchParams.set('theme', button.dataset.mode);
    history.replaceState(null, '', url);
  };
}

for (const slider of document.querySelectorAll('[data-range]')) {
  slider.oninput = () => {
    slider.closest('.specimen').style.setProperty('--'+slider.dataset.range, slider.value+'px');
    slider.nextElementSibling.value = slider.value+' px';
  };
}
for (const setting of document.querySelectorAll('[data-setting]')) {
  setting.onchange = () => {
    const proof = get('.density-proof');
    if (setting.dataset.setting === 'dir') proof.dir = setting.value;
    else proof.dataset.density = setting.value;
  };
}
const lift = get('[data-lift]');
if (lift) lift.onclick = () => lift.setAttribute('aria-pressed', String(lift.getAttribute('aria-pressed') !== 'true'));
const inspect = get('[data-inspect]');
if (inspect) inspect.onclick = () => openDialog(get('.specimen dialog'), inspect);

const filter = get('[data-filter]');
if (filter) filter.oninput = () => {
  const term = filter.value.trim().toLowerCase();
  let count = 0;
  for (const group of document.querySelectorAll('.category')) {
    const groupMatch = group.querySelector('h2').textContent.toLowerCase().includes(term);
    for (const item of group.querySelectorAll('a')) {
      item.hidden = !groupMatch && !item.textContent.toLowerCase().includes(term);
      if (!item.hidden) count++;
    }
    group.hidden = !group.querySelector('a:not([hidden])');
  }
  get('[data-count]').textContent = count ? count + (count === 1 ? ' match' : ' matches') : 'No matches. Try another name or clear the search.';
};
for (const button of document.querySelectorAll('[data-copy]')) button.onclick = async () => {
  const source = button.nextElementSibling;
  try {
    await navigator.clipboard.writeText(source.textContent);
    button.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(source);
    button.textContent = 'Selected';
  }
  setTimeout(() => { button.textContent = 'Copy'; }, 1800);
};
