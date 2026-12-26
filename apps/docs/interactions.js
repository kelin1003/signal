import '../ui/trend.js';
import { copyText, openDialog } from '../ui/index.js';
import { syncStudyLinks } from './showcase.js';

const get = selector => document.querySelector(selector);
const finder = get('#finder');
const input = get('#finder input');
const search = get('.search');
search.onclick = () => openDialog(finder, search);
document.addEventListener('keydown', event => {
  if (event.key==='Escape' && finder.open) {
    event.preventDefault();
    finder.close();
    return;
  }
  if (event.key==='/' && !event.target.closest('input, select, textarea, [contenteditable]') && !get('dialog[open]') && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    const opener = document.activeElement === document.body ? search : document.activeElement;
    openDialog(finder, opener, search);
  }
});
input.oninput = () => {
  for(const a of finder.querySelectorAll('a')) a.hidden = !a.textContent.toLowerCase().includes(input.value.trim().toLowerCase());
  get('#finder p').hidden = !!finder.querySelector('a:not([hidden])');
};
const searchForm = finder.querySelector('.sg-search');
searchForm.onsubmit = event => {
  event.preventDefault();
  finder.querySelector('a:not([hidden])')?.focus();
};
searchForm.onreset = () => {
  input.value = '';
  input.oninput();
  input.focus();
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
function showSample(link, opener) {
  get('#spec-title').textContent = link.querySelector('strong').textContent;
  get('#spec-body').innerHTML = samples[+link.dataset.sample]();
  openDialog(spec, opener);
}
for(const a of document.querySelectorAll('[data-sample],aside a[href^="#"]')) {
  const target = document.getElementById(a.hash.slice(1));
  if(target?.hasAttribute('data-sample')) a.onclick = event => { event.preventDefault(); showSample(target, a); };
}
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
  for (const link of document.querySelectorAll('[data-open-story], [data-storybook]')) {
    link.href = './storybook/?path=/story/' + story + '&globals=' + globals;
  }
}
if (frame) {
  if (new URLSearchParams(location.search).get('state') === 'failure') stories.selectedIndex = 1;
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
  syncStudyLinks();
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

const copyExamples = {
  good: {
    tone: 'warning',
    html: '<strong>Stale. Last reading 88 ms at 10:05 UTC.</strong> The previous warning remains open. Check the monitoring feed before assessing site health.',
    why: 'Separates historical latency from current feed health, includes the UTC timestamp and recommends a verifiable check without inventing a cause.',
  },
  bad: {
    tone: 'danger',
    html: '<strong>Site down! Router overloaded.</strong> Current latency: 0 ms. Restart link immediately.',
    why: 'Coerces missing data to 0 ms, invents a root cause from a single silent feed and recommends a disruptive action without evidence.',
  },
};
const copyButtons = document.querySelectorAll('[data-copy-example]');
if (copyButtons.length) {
  const output = get('[data-copy-output]');
  const why = get('[data-copy-why]');
  for (const button of copyButtons) {
    button.onclick = () => {
      const sample = copyExamples[button.dataset.copyExample];
      output.dataset.tone = sample.tone;
      output.innerHTML = sample.html;
      why.textContent = sample.why;
      for (const peer of copyButtons) peer.setAttribute('aria-pressed', String(peer === button));
    };
  }
}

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
for (const button of document.querySelectorAll('[data-copy]')) {
  const block = button.closest('.sg-code-block');
  const feedback = block.querySelector('[role="status"]');
  let reset;
  button.hidden = false;
  button.onclick = async () => {
    clearTimeout(reset);
    const result = await copyText(block.querySelector('code'));
    const copied = result === 'copied';
    button.textContent = copied ? 'Copied' : result === 'selected' ? 'Selected' : 'Copy manually';
    feedback.textContent = copied ? 'Code copied to clipboard.' : 'Clipboard unavailable. Copy the code manually.';
    reset = setTimeout(() => {
      button.textContent = 'Copy';
      feedback.textContent = '';
    }, 1800);
  };
}

const sheet = get('.sheet-viewer');
if (sheet) {
  const scroll = sheet.querySelector('.sheet-scroll');
  const image = scroll.querySelector('img');
  const zoom = sheet.querySelector('[data-zoom]');
  function setZoom(enlarged) {
    zoom.setAttribute('aria-pressed', String(enlarged));
    scroll.classList.toggle('zoomed', enlarged);
    scroll.scrollTo(0, 0);
  }
  zoom.onclick = () => setZoom(!scroll.classList.contains('zoomed'));
  for (const link of document.querySelectorAll('.sheet-link')) {
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      get('#sheet-title').textContent = link.closest('figure').querySelector('figcaption').textContent;
      openDialog(sheet, link);
      setZoom(false);
    };
  }
}
