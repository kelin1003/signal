import { bindTabs, bindTooltip, formatValue, openDialog, sortRows } from '../ui/index.js';

const get = selector => document.querySelector(selector);
const frames = JSON.parse(get('#frames').textContent);
const trendDemo = get('#trend-demo');
const select = trendDemo?.querySelector('select');
function update() {
  const site = frames[select.selectedIndex];
  trendDemo.querySelector('sg-trend').model = site.model;
  trendDemo.querySelector('.sg-status').textContent = site.status;
  trendDemo.querySelector('.sg-status').dataset.tone = site.stale ? 'neutral' : site.warning ? 'warning' : 'success';
  const missing = site.samples.filter(s=>s.value===null).map(s=>new Date(s.atMs).toISOString().slice(11,16));
  trendDemo.querySelector('figcaption').textContent = site.summary + (missing.length ? ' Missing at ' + missing.join(', ') + ' UTC.' : '');
  trendDemo.querySelector('tbody').innerHTML = site.samples.map(s=>`<tr><th scope="row">${new Date(s.atMs).toISOString().slice(11,16)}</th><td>${s.value===null?'Missing':formatValue(s.value)+' ms'}</td></tr>`).join('');
}
if (select) {
  select.onchange = () => {
    update();
    const url = new URL(location.href);
    url.searchParams.set('time', frames[select.selectedIndex].time);
    history.replaceState(null, '', url);
    syncStudyLinks();
  };
  const query = new URLSearchParams(location.search);
  select.selectedIndex = Math.max(0,frames.findIndex(frame=>frame.time===query.get('time')));
  update();
}

const showcase = get('#home-showcase');
if (showcase) {
  bindTabs(showcase);
  const a11yLog = get('#a11y-log');
  const logA11y = message => { if (a11yLog) a11yLog.textContent = message; };

  function readTab() {
    const active = showcase.querySelector('[role="tab"][aria-selected="true"]');
    logA11y(`tab="${active.textContent}" · aria-selected="${active.ariaSelected}"`);
  }
  const tablist = showcase.querySelector('[role="tablist"]');
  new MutationObserver(readTab).observe(tablist, { subtree: true, attributeFilter: ['aria-selected'] });
  readTab();

  const trendNode = trendDemo.querySelector('sg-trend');
  new MutationObserver(() => {
    if (trendNode.closest('[hidden]')) return;
    const live = trendNode.querySelector('[aria-live]');
    if (live?.textContent) logA11y(`aria-live="${live.ariaLive}" → "${live.textContent}"`);
  }).observe(trendNode, { subtree: true, childList: true, characterData: true });

  const inventory = [
    { node: 'Edge 04', region: 'North', loss: 2.4, state: 'Warning', tone: 'warning' },
    { node: 'Core 01', region: 'West', loss: 0, state: 'Normal', tone: 'success' },
    { node: 'Relay 09', region: 'South', loss: 0.3, state: 'Normal', tone: 'success' },
    { node: 'Edge 12', region: 'East', loss: null, state: 'Stale', tone: 'neutral' },
    { node: 'Core 07', region: 'North', loss: 0.1, state: 'Normal', tone: 'success' },
  ];
  let sortKey = 'loss';
  let sortDir = 'descending';
  const demoSearch = get('#demo-search');
  const demoBody = get('#demo-table-body');
  const demoCount = get('#demo-count');
  const demoHeaders = Array.from(showcase.querySelectorAll('#demo-table th button[data-sort]'));

  function renderInventory() {
    const term = demoSearch.value.trim().toLowerCase();
    const filtered = inventory.filter(row =>
      `${row.node} ${row.region} ${row.state}`.toLowerCase().includes(term),
    );
    const ordered = sortRows(filtered, row => row[sortKey], sortDir);
    demoCount.textContent = `${ordered.length} of ${inventory.length} nodes`;
    demoBody.innerHTML = ordered.length
      ? ordered.map(row => `<tr><th scope="row">${row.node}</th><td>${row.region}</td><td>${row.loss === null ? 'Missing' : formatValue(row.loss) + '%'}</td><td><span class="sg-status" data-tone="${row.tone}">${row.state}</span></td></tr>`).join('')
      : '<tr><td colspan="4">No matching nodes. Clear the filter to restore all five synthetic records.</td></tr>';
    for (const button of demoHeaders) {
      const th = button.closest('th');
      if (button.dataset.sort === sortKey) th.setAttribute('aria-sort', sortDir);
      else th.removeAttribute('aria-sort');
    }
  }
  demoSearch.oninput = () => {
    renderInventory();
    logA11y(`role="${demoCount.role}" → "${demoCount.textContent}"`);
  };
  for (const button of demoHeaders) {
    button.onclick = () => {
      if (sortKey === button.dataset.sort) sortDir = sortDir === 'ascending' ? 'descending' : 'ascending';
      else { sortKey = button.dataset.sort; sortDir = sortKey === 'loss' ? 'descending' : 'ascending'; }
      renderInventory();
      const header = button.closest('th');
      const last = demoBody.rows[demoBody.rows.length - 1];
      const missingLast = last?.cells[header.cellIndex]?.textContent === 'Missing';
      logA11y(`aria-sort="${header.getAttribute('aria-sort')}" on "${button.textContent}"`
        + (missingLast ? ' · Missing last' : ''));
    };
  }
  renderInventory();

  const tipTrigger = get('#demo-tip-trigger');
  if (tipTrigger) {
    bindTooltip(tipTrigger);
    const tip = get('#demo-tip');
    new MutationObserver(() => {
      logA11y(`aria-describedby="${tipTrigger.getAttribute('aria-describedby')}" · ${tip.role} ${tip.hidden ? 'hidden' : 'visible'}`);
    }).observe(tip, { attributeFilter: ['hidden'] });
  }
  const rollback = get('#demo-rollback');
  const policyStatus = get('#demo-policy-status');
  const dialogCopy = get('#demo-dialog-copy');
  if (rollback) {
    rollback.onchange = () => {
      const msg = rollback.checked
        ? 'Rollback verification is enabled for the upcoming 10:30 UTC maintenance window.'
        : 'Rollback verification is off. Confirm manual recovery steps before starting.';
      policyStatus.textContent = msg;
      dialogCopy.textContent = msg;
      logA11y(`role="${rollback.role}" checked=${rollback.checked} · ${policyStatus.role} updated`);
    };
  }
  const demoOpen = get('#demo-open-dialog');
  const demoDialog = get('#demo-dialog');
  if (demoOpen && demoDialog) {
    demoOpen.onclick = () => {
      openDialog(demoDialog, demoOpen);
      logA11y(`Dialog open · focus on #${document.activeElement.id}`);
    };
    demoDialog.addEventListener('close', () => {
      requestAnimationFrame(() => logA11y(`Dialog closed · focus on #${document.activeElement.id}`));
    });
  }
}

export function syncStudyLinks() {
  const time = new URLSearchParams(location.search).get('time');
  for (const link of document.querySelectorAll('.switch a, .directions-grid a, a[href*="design-directions.html"]')) {
    const url = new URL(link.href);
    if (time) url.searchParams.set('time', time);
    if (link.closest('.switch') && !link.classList.contains('switch-back')) url.hash = location.hash;
    if (/\/(fusion|folio)\.html$/.test(url.pathname) || link.classList.contains('switch-back')) {
      url.searchParams.set('theme', document.documentElement.dataset.theme);
    }
    link.setAttribute('href', link.getAttribute('href').split(/[?#]/)[0] + url.search + url.hash);
  }
}
window.addEventListener('hashchange', syncStudyLinks);
syncStudyLinks();
