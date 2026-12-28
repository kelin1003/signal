import '../ui/trend.js';
import { copyText, openDialog } from '../ui/index.js';
import './showcase.js';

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
const frame = get('.preview iframe');
const stories = get('[data-story]');
function renderStory() {
  if (!frame) return;
  const story = stories.value;
  const display = { theme: document.documentElement.dataset.theme };
  for (const { dataset, value, selectedIndex } of document.querySelectorAll('[data-global]')) if (selectedIndex) display[dataset.global] = value;
  const globals = Object.entries(display).map(pair => pair.join(':')).join(';');
  const preview = frame.contentWindow;
  if (preview?.signalDisplay && new URL(frame.src).searchParams.get('id') === story) {
    // A new document would lose the state of the example.
    preview.signalDisplay(display);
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
  for (const select of document.querySelectorAll('[data-global]')) select.onchange = renderStory;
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
const system = matchMedia('(prefers-color-scheme: dark)');
const themeOf = ({ search }) => new URLSearchParams(search).get('theme');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const value of document.querySelectorAll('[data-value-light]')) {
    value.textContent = theme === 'dark' ? value.dataset.valueDark : value.dataset.valueLight;
  }
  for (const link of document.querySelectorAll('a[href^="./"]:not([download])')) {
    const path = link.getAttribute('href').split(/[?#]/)[0];
    const url = new URL(link.href);
    if (url.pathname.endsWith('/storybook/')) {
      url.searchParams.set('globals', 'theme:'+theme);
    } else if (url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
      // An application starts in light. A page of this site follows the system until the reader selects a theme.
      const application = path.includes('/', 2);
      if (application ? theme === 'dark' : themeOf(location)) url.searchParams.set('theme',theme);
      else url.searchParams.delete('theme');
    }
    link.setAttribute('href', path + url.search + url.hash);
  }
  renderStory();
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === theme));
}
applyTheme(document.documentElement.dataset.theme);
for (const button of modes) button.onclick = () => {
  const url = new URL(location.href);
  url.searchParams.set('theme', button.dataset.mode);
  history.replaceState(null, '', url);
  applyTheme(button.dataset.mode);
};
system.onchange = () => {
  if (!themeOf(location)) applyTheme(system.matches ? 'dark' : 'light');
};

for (const slider of document.querySelectorAll('[data-range]')) {
  slider.oninput = () => {
    slider.closest('.specimen').style.setProperty('--'+slider.dataset.range, slider.value+'px');
    slider.nextElementSibling.value = slider.value+' px';
  };
}
for (const setting of document.querySelectorAll('[data-setting]')) {
  setting.onchange = () => {
    const key = setting.dataset.setting;
    const proof = get('.density-proof');
    if (key === 'dir') proof.dir = setting.value;
    else proof.dataset[key] = setting.value;
    const link = get('[data-console]');
    const url = new URL(link.href);
    url.searchParams.set(key, setting.value);
    link.setAttribute('href', './console/' + url.search);
  };
  // A browser can keep the selected value after a reload.
  setting.onchange();
}
const lift = get('[data-lift]');
if (lift) lift.onclick = () => lift.setAttribute('aria-pressed', String(lift.getAttribute('aria-pressed') !== 'true'));
const inspect = get('[data-inspect]');
if (inspect) inspect.onclick = () => openDialog(get('.specimen dialog'), inspect);

const copyExamples = {
  good: {
    data: { state: 'stale' },
    html: '<strong>Stale. Last reading 88 ms at 10:05 UTC.</strong> The previous warning remains open. Check the monitoring feed before assessing site health.',
    why: 'Separates historical latency from current feed health, includes the UTC timestamp and recommends a verifiable check without inventing a cause.',
  },
  bad: {
    data: { tone: 'danger' },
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
      delete output.dataset.state;
      delete output.dataset.tone;
      Object.assign(output.dataset, sample.data);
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
      item.hidden = !groupMatch && !(item.textContent + ' ' + (item.dataset.terms ?? '')).toLowerCase().includes(term);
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

const copied = get('[data-copy-status]');
for (const button of document.querySelectorAll('[data-copy-name]')) {
  button.hidden = false;
  button.onclick = async () => {
    const name = button.previousElementSibling;
    const result = await copyText(name);
    copied.textContent = result === 'copied' ? name.textContent + ' copied.' : 'Clipboard unavailable. Copy the name manually.';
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
