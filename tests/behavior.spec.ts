import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// Signal has some behavior two times: in the bind functions for HTML, and in the React components. Each test here does the
// same steps in the two versions. Add a test when you write behavior a second time.

const field = (id: string, label: string, control: string) =>
  `<div class="sg-field"><label for="${id}">${label}</label>${control}<small id="${id}-help">Help for this answer.</small></div>`;

const combobox = (id: string, label: string, more = '') => `<div class="sg-combobox sg-field">
  <label for="${id}">${label}</label>
  <input class="sg-input" id="${id}" role="combobox" aria-controls="${id}-list" aria-expanded="false" aria-autocomplete="list" autocomplete="off">
  <ul class="sg-listbox" id="${id}-list" role="listbox" aria-label="${label}" popover="manual"></ul>
  <span class="sg-visually-hidden" role="status"></span>${more}</div>`;

const timeRange = (label: string, [start, end]: [string, string], state = '') => `<fieldset class="sg-time-range"><legend>${label}</legend>
  <div class="sg-button-group" role="group" aria-label="Recent periods" data-layout="segmented">
    <button type="button" class="sg-button" data-minutes="15">15 min</button>
    <button type="button" class="sg-button" data-minutes="1440">24 h</button>
  </div>
  <label class="sg-field">Start (UTC) <input type="datetime-local" step="60" name="${start}" ${state}></label>
  <label class="sg-field">End (UTC) <input type="datetime-local" step="60" name="${end}" ${state}></label>
  <button type="button" class="sg-button" data-apply>Apply</button>
  <p class="sg-time-range-problem" role="alert"></p></fieldset>`;

const dataForm = (label: string, content: string) => `<form aria-label="${label}">${content}
  <button class="sg-button">Send</button> <button type="reset" class="sg-button">Reset</button></form><output></output>`;

const choice = (id: string, label: string, kind: string) => `<div class="sg-choice">
  <label class="sg-${kind}"><input type="checkbox" id="${id}" ${kind === 'switch' ? 'role="switch"' : ''}> ${label}</label>
  <small id="${id}-help">Help for this answer.</small></div>`;

const tab = (name: string, more = '') =>
  `<button type="button" role="tab" id="${name}" aria-controls="${name}-panel" ${more}>${name}</button>`;
const panel = (name: string) =>
  `<div role="tabpanel" id="${name}-panel" aria-labelledby="${name}" tabindex="0">Panel ${name.toLowerCase()}</div>`;

const table = (label: string, first = '') => `<div class="sg-table-scroll" role="region" aria-label="Sites, ${label}" tabindex="0">
  <table class="sg-table"><caption>Sites</caption>
    <thead><tr><th scope="col"><input type="checkbox" data-select-all aria-label="Select all"></th><th scope="col">Site</th></tr></thead>
    <tbody>${['North', 'South', 'West', 'East'].map(site => `<tr>
      <td><input type="checkbox" data-select value="${site.toLowerCase()}" aria-label="Select ${site}" ${site === first ? 'checked' : ''}></td>
      <th scope="row">${site}</th></tr>`).join('')}</tbody>
  </table></div>`;
const rows = (label: string, first = '') => `<section aria-label="${label}"><label class="sg-field">Filter <input class="sg-input"></label>
  <form>${table(label, first)}<button type="reset" class="sg-button">Reset</button></form><output>${first.toLowerCase()}</output></section>`;

const outside = (content: string) => `<section aria-label="Outside">${content.replaceAll('<input ', '<input form="outside" ')}
  <form id="outside"><button class="sg-button">Send</button> <button type="reset" class="sg-button">Reset</button></form><output></output></section>`;

const steps = ['One', 'Two', 'Three', 'Four'];
const html = `<h1>Behavior</h1>
${rows('Rows')}${rows('First selection', 'South')}
${dataForm('Choices', ['First', 'Second', 'Third']
    .map(name => combobox(name, `${name} site`, `<input type="hidden" name="${name.toLowerCase()}">`)).join('')
    + '<button type="button" class="sg-button" id="names">Change the names</button>')}
<section aria-label="Owners">${combobox('checked', 'Checked site', '<small id="checked-help">Type a part of the name.</small>')}
  <button type="button" class="sg-button">Change the error of the page</button></section>
${dataForm('Periods', timeRange('Period', ['from', 'to'], 'required') + timeRange('Comparison', ['baseFrom', 'baseTo'])
    + ['Change what the form needs', 'Change the presets', 'New reading'].map(name => `<button type="button" class="sg-button">${name}</button>`).join(''))}
<section aria-label="Record"><form>${combobox('recorded', 'Recorded site', '<input type="hidden" name="site">')}
  ${timeRange('Recorded period', ['from', 'to'])}${table('Record', 'West')}
  <button type="button" class="sg-button">Load a record</button> <button type="reset" class="sg-button">Reset</button></form><output></output></section>
${outside(`<label class="sg-field">Text <input class="sg-input" name="text" value="North"></label>
  <label class="sg-checkbox"><input type="checkbox" name="check" checked> Check</label>
  ${combobox('place', 'Place', '<input type="hidden" name="place" value="west">')}
  <fieldset class="sg-choice" role="radiogroup"><legend>Turn</legend>
    <label class="sg-radio"><input type="radio" name="turn" value="day" checked> Day</label>
    <label class="sg-radio"><input type="radio" name="turn" value="night"> Night</label></fieldset>
  ${timeRange('Span', ['start', 'end']).replace('data-minutes="15"', 'data-minutes="15" aria-pressed="true"')}`)}
<section aria-label="Questions">
  ${field('name', 'Name', '<input class="sg-input sg-text-input" id="name">')}
  ${field('note', 'Note', '<textarea class="sg-input sg-text-area" id="note"></textarea>')}
  ${field('region', 'Region', '<select class="sg-input sg-select" id="region"><option>North</option></select>')}
  ${combobox('site', 'Site', '<small id="site-help">Help for this answer.</small>')}
  <fieldset class="sg-choice" role="radiogroup" id="interval"><legend>Interval</legend>
    <label class="sg-radio"><input type="radio" name="interval"> Hour</label> <label class="sg-radio"><input type="radio" name="interval"> Shift</label>
    <small id="interval-help">Help for this answer.</small></fieldset>
  ${choice('history', 'History', 'checkbox')}${choice('compact', 'Compact', 'switch')}
  ${timeRange('Window', ['', '']).replace('<fieldset', '<fieldset id="window"').replace('</fieldset>', '<small id="window-help">Help for this answer.</small></fieldset>')}
  <button type="button" class="sg-button">Change all errors</button></section>
<div class="sg-tabs"><div role="tablist" aria-label="Steps">${tab('One', 'aria-selected="true"')}${tab('Two', 'disabled')}${tab('Three')}${tab('Four')}</div>
  ${steps.map(panel).join('')}</div>`;

/** Connect the HTML version. A strict policy is on, so inline scripts and handlers do not work. */
async function connect() {
  const path = '/ui/index.js';
  const { bindCombobox, bindTableSelection, bindTabs, bindTimeRange } = await import(path) as typeof import('@signal/ui');
  const all = <T extends Element>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];
  const region = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
  const options = ['North', 'South', 'West', 'East'].map(label => ({ value: label.toLowerCase(), label }));
  const hour = 3_600_000;
  const nowMs = Date.UTC(2026, 0, 15, 10, 5);

  for (const form of document.forms) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      (form.nextElementSibling as HTMLOutputElement).value = [...new FormData(form)].map(entry => entry.join('=')).join('&');
    });
  }

  for (const section of [region('Rows'), region('First selection')]) {
    const table = section.querySelector('table')!;
    const rows = [...table.tBodies[0].rows];
    const show = () => { section.querySelector('output')!.value = selection.selected().join(' '); };
    const selection = bindTableSelection(table, { onChange: show });
    const filter = section.querySelector<HTMLInputElement>('.sg-input')!;
    filter.addEventListener('input', () => {
      table.tBodies[0].replaceChildren(...rows.filter(row => row.textContent!.includes(filter.value)));
      selection.refresh();
      show();
    });
  }

  const [first, second, third] = all<HTMLElement>('.sg-combobox', region('Choices'));
  const controls = [
    bindCombobox(first, { options }),
    bindCombobox(second, { options, value: 'north' }),
    bindCombobox(third, { options, keepOnReset: true, onChange: option => controls[2].update({ value: option?.value ?? null }) }),
  ];
  region('Choices').addEventListener('reset', event => { if (!event.defaultPrevented) controls[2].update({ value: 'south' }); });
  const names = [options, options.map(option => ({ ...option, label: option.label + ' 07' }))];
  document.querySelector('#names')!.addEventListener('click', () => {
    names.reverse();
    for (const control of controls) control.update({ options: names[0] });
  });

  /** What an application does with its own error: the text takes the place of the help. */
  function change(control: Element, text: Element, help: string, error: string) {
    const on = text.textContent === help;
    text.textContent = on ? error : help;
    if (!control.matches('.sg-time-range')) {
      if (on) control.setAttribute('aria-invalid', 'true');
      else control.removeAttribute('aria-invalid');
      return;
    }
    // A group cannot be invalid, so its two fields have the error.
    for (const field of all('input', control)) {
      for (const [name, value] of [['aria-invalid', 'true'], ['aria-describedby', text.id]]) {
        if (on) field.setAttribute(name, value);
        else field.removeAttribute(name);
      }
    }
  }
  for (const text of all('small')) {
    document.getElementById(text.id.replace('-help', ''))!.setAttribute('aria-describedby', text.id);
  }
  bindCombobox(region('Owners').querySelector('.sg-combobox')!, { options });
  region('Owners').querySelector(':scope > button')!.addEventListener('click', () =>
    change(document.querySelector('#checked')!, document.querySelector('#checked-help')!, 'Type a part of the name.', 'This site is closed.'));
  bindCombobox(region('Questions').querySelector('.sg-combobox')!, { options });
  region('Questions').querySelector(':scope > button')!.addEventListener('click', () => {
    for (const text of all('small', region('Questions'))) {
      change(document.getElementById(text.id.replace('-help', ''))!, text, 'Help for this answer.', 'Correct this answer.');
    }
  });

  bindCombobox(region('Outside').querySelector('.sg-combobox')!, { options });
  const [period, comparison, recorded, ...others] = all<HTMLElement>('.sg-time-range');
  for (const root of others) bindTimeRange(root, { nowMs });
  const ranges = [
    bindTimeRange(period, { nowMs }),
    bindTimeRange(comparison, { nowMs, value: { startMs: nowMs - 2 * hour, endMs: nowMs - hour } }),
  ];
  const [needs, presets, reading] = all('form > button[type="button"]', region('Periods'));
  needs.addEventListener('click', () => {
    for (const input of all<HTMLInputElement>('input', period)) input.required = !input.required;
  });
  const group = comparison.querySelector('.sg-button-group')!;
  const usual = [...group.children];
  const other = usual[0].cloneNode() as HTMLButtonElement;
  other.dataset.minutes = '60';
  other.textContent = '1 h';
  presets.addEventListener('click', () => {
    group.replaceChildren(...(other.isConnected ? usual : [other]));
    ranges[1].update({});
  });
  let newest = nowMs;
  reading.addEventListener('click', () => {
    newest += hour / 12;
    for (const range of ranges) range.update({ nowMs: newest });
  });

  // The page holds each value of the record, so it also decides about a reset.
  const record = region('Record').querySelector('form')!;
  const report = (name: string) => { (record.nextElementSibling as HTMLOutputElement).value += name + ' '; };
  const site = bindCombobox(record.querySelector('.sg-combobox')!, {
    options, value: 'north', keepOnReset: true,
    onChange(option) { report('site'); site.update({ value: option?.value ?? null }); },
  });
  const span = bindTimeRange(recorded, {
    nowMs, value: { startMs: nowMs - hour / 4, endMs: nowMs }, keepOnReset: true, onChange: () => report('period'),
  });
  const chosen = bindTableSelection(record.querySelector('table')!, { keepOnReset: true, onChange: () => report('rows') });
  function load(value: string | null, range: { startMs: number; endMs: number } | null, ids: readonly string[]) {
    site.update({ value });
    span.update({ value: range });
    chosen.select(ids);
  }
  record.addEventListener('reset', () => load(null, null, []));
  record.querySelector(':scope > button')!.addEventListener('click', () => {
    record.reset();
    load('south', { startMs: nowMs - 2 * hour, endMs: nowMs - hour }, ['east']);
  });
  bindTabs(document.querySelector('.sg-tabs')!);
}

type Version = 'HTML' | 'React';

async function open(page: Page, version: Version, dir = 'ltr') {
  if (version === 'React') {
    await page.goto('/react/?behavior&dir=' + dir);
    await expect(page.getByRole('heading', { name: 'Behavior' })).toBeVisible();
    return;
  }
  await page.route('**/behavior', route => route.fulfill({
    contentType: 'text/html',
    headers: { 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'" },
    body: `<!doctype html><html lang="en" dir="${dir}"><title>Behavior</title><link rel="stylesheet" href="/ui/styles.css"><main>${html}</main></html>`,
  }));
  await page.goto('/behavior');
  await page.evaluate(connect);
}

async function select(input: Locator, text: string) {
  await input.fill(text);
  await input.press('ArrowDown');
  await input.press('Enter');
}

/** The parts of a time range. */
function timeRangeIn(area: Page | Locator, name: string) {
  const group = area.getByRole('group', { name, exact: true });
  return { group, start: group.getByLabel('Start (UTC)'), end: group.getByLabel('End (UTC)'), problem: group.getByRole('alert') };
}

/** The data of a form now. With a reset, this is the data that a script reads in the next line. */
const read = (form: Locator, reset = false) => form.evaluate((form: HTMLFormElement, reset) => {
  if (reset) form.reset();
  return [...new FormData(form)].map(entry => entry.join('=')).join('&');
}, reset);

/** The color of a token in this page, as the browser writes it. */
const color = (page: Page, token: string) => page.evaluate(token => {
  const probe = document.body.appendChild(document.createElement('i'));
  probe.style.color = `var(--sg-${token})`;
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}, token);

for (const version of ['HTML', 'React'] as const) {
  test.describe(version, () => {
    test('a filter keeps the selection, and an action gets only the rows in the table', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Rows', exact: true });
      const row = (name: string) => section.getByRole('checkbox', { name: 'Select ' + name });
      const all = row('all');
      const filter = section.getByLabel('Filter');
      const selected = section.locator('output');

      await row('North').check();
      await row('South').check();
      await expect(selected).toHaveText('north south');
      await filter.fill('West');
      await expect(row('North')).toHaveCount(0);
      await expect(selected).toBeEmpty();
      await expect(all).toBeChecked({ indeterminate: false, checked: false });
      await row('West').check();
      await expect(selected).toHaveText('west');
      await expect(all).toBeChecked();
      await filter.fill('');
      await expect(selected).toHaveText('north south west');
      await expect(all).toBeChecked({ indeterminate: true });

      // The header changes only the rows that the table shows.
      await filter.fill('th');
      await all.uncheck();
      await expect(selected).toBeEmpty();
      await filter.fill('');
      await expect(selected).toHaveText('west');
    });

    test('Shift selects a range with the pointer and with the Space key', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Rows', exact: true });
      const row = (name: string) => section.getByRole('checkbox', { name: 'Select ' + name });
      const selected = section.locator('output');

      await row('North').click();
      await row('West').click({ modifiers: ['Shift'] });
      await expect(selected).toHaveText('north south west');
      expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
      await expect(row('West')).toBeFocused();
      await row('South').press('Space');
      await expect(selected).toHaveText('north west');
      await row('East').press('Shift+Space');
      await expect(selected).toHaveText('north south west east');
      await row('all').press('Space');
      await expect(selected).toBeEmpty();
      // The header starts a new range.
      await row('West').press('Shift+Space');
      await expect(selected).toHaveText('west');
    });

    test('a form reset returns a table to its first selection', async ({ page }) => {
      await open(page, version);
      for (const [name, first] of [['Rows', ''], ['First selection', 'south']] as const) {
        const section = page.getByRole('region', { name, exact: true });
        const row = (name: string) => section.getByRole('checkbox', { name: 'Select ' + name });
        const selected = section.locator('output');
        const filter = section.getByLabel('Filter');
        const reset = section.getByRole('button', { name: 'Reset' });
        const agrees = async () => {
          await expect(selected).toHaveText(first);
          for (const site of ['North', 'South', 'West', 'East']) await expect(row(site)).toBeChecked({ checked: site.toLowerCase() === first });
          await expect(row('all')).toBeChecked(first ? { indeterminate: true } : { checked: false });
        };

        await agrees();
        await row('West').check();
        // The row is new in the page when it returns.
        await filter.fill('North');
        await filter.fill('');
        await expect(row('West')).toBeChecked();
        await row('West').uncheck();
        await reset.press('Enter');
        await agrees();
        // A range does not start at a row from before the reset.
        await row('East').press('Shift+Space');
        await expect(selected).toHaveText(first ? 'south east' : 'east');
        await row('East').press('Space');

        await row('West').check();
        await row('South').setChecked(!first);
        await expect(selected).toHaveText(first ? 'west' : 'south west');
        await reset.press('Enter');
        await agrees();
        await filter.fill('North');
        await filter.fill('');
        await agrees();
        await reset.press('Enter');
        await agrees();

        // The table has no row at the reset.
        await row('West').check();
        await filter.fill('Nowhere');
        await expect(row('West')).toHaveCount(0);
        await reset.press('Enter');
        await filter.fill('');
        await agrees();
      }
    });

    test('a form gets the option that each combobox shows', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Choices' });
      const second = form.getByRole('combobox', { name: 'Second site' });
      const change = form.getByRole('button', { name: 'Change the names' });
      const sent = async () => {
        await form.getByRole('button', { name: 'Send' }).press('Enter');
        return form.locator('+ output');
      };
      await expect(await sent()).toHaveText('first=&second=north&third=');
      for (const name of ['First', 'Second', 'Third']) await select(form.getByRole('combobox', { name: name + ' site' }), 'West');
      await expect(await sent()).toHaveText('first=west&second=west&third=west');
      await change.press('Enter');
      await expect(second).toHaveValue('West 07');
      await expect(await sent()).toHaveText('first=west&second=west&third=west');

      await form.getByRole('button', { name: 'Reset' }).press('Enter');
      // The page holds the value of the third site, and it has its own answer to a reset.
      await expect(second).toHaveValue('North 07');
      await expect(await sent()).toHaveText('first=&second=north&third=south');
      await change.press('Enter');
      await expect(second).toHaveValue('North');
      await expect(await sent()).toHaveText('first=&second=north&third=south');
    });

    test('a page that holds the values decides about a reset', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Record', exact: true });
      const site = section.getByRole('combobox', { name: 'Recorded site' });
      const { group } = timeRangeIn(section, 'Recorded period');
      const row = (name: string) => section.getByRole('checkbox', { name: 'Select ' + name });
      const reports = section.locator('output');
      const agrees = async ([name, data, selected]: readonly string[]) => {
        // A reset ends in a later task.
        await page.waitForTimeout(50);
        await expect(site).toHaveValue(name);
        expect(await read(section.locator('form'))).toBe(data);
        for (const site of ['North', 'South', 'West', 'East']) await expect(row(site)).toBeChecked({ checked: site === selected });
      };

      await agrees(['North', 'site=north&from=2026-01-15T09:50&to=2026-01-15T10:05', 'West']);
      // An empty record is not the first one.
      const empty = ['', 'site=&from=&to=', ''];
      const record = ['South', 'site=south&from=2026-01-15T08:05&to=2026-01-15T09:05', 'East'];
      for (const [button, values] of [
        ['Reset', empty], ['Load a record', record], ['Load a record', record], ['Reset', empty],
      ] as const) {
        await select(site, 'West');
        await group.getByRole('button', { name: '24 h' }).press('Enter');
        await row('North').check();
        await expect(reports).toHaveText(/site period rows $/);
        const before = await reports.textContent();
        await section.getByRole('button', { name: button, exact: true }).press('Enter');
        await agrees(values);
        // The page knows its own decision.
        expect(await reports.textContent()).toBe(before);
      }
    });

    test('a script gets the first values in the next line after a reset', async ({ page }) => {
      await open(page, version);
      const choices = page.getByRole('form', { name: 'Choices' });
      for (const name of ['First', 'Second', 'Third']) await select(choices.getByRole('combobox', { name: name + ' site' }), 'West');
      expect(await read(choices)).toBe('first=west&second=west&third=west');
      expect(await read(choices, true)).toMatch(/^first=&second=north&/);
      await expect(choices.getByRole('combobox', { name: 'Third site' })).toHaveValue('South');
      expect(await read(choices)).toBe('first=&second=north&third=south');

      const periods = page.getByRole('form', { name: 'Periods' });
      const [period, comparison] = [timeRangeIn(periods, 'Period'), timeRangeIn(periods, 'Comparison')];
      await period.group.getByRole('button', { name: '15 min' }).press('Enter');
      await comparison.group.getByRole('button', { name: '15 min' }).press('Enter');
      await comparison.start.fill('2026-01-15T11:00');
      const first = 'from=&to=&baseFrom=2026-01-15T08:05&baseTo=2026-01-15T09:05';
      expect(await read(periods, true)).toBe(first);
      await expect(period.group.getByRole('button', { name: '15 min' })).toHaveAttribute('aria-pressed', 'false');
      expect(await read(periods)).toBe(first);
    });

    test('a change of the page after a reset does not bring the old values back', async ({ page }) => {
      await open(page, version);
      /** The data before a timer runs. React renders in a microtask. */
      const after = (form: Locator, change: string) => form.evaluate(async (form: HTMLFormElement, change) => {
        form.reset();
        [...form.querySelectorAll('button')].find(button => button.textContent === change)!.click();
        for (let turn = 0; turn < 20; turn++) await null;
        return [...new FormData(form)].map(entry => entry.join('=')).join('&');
      }, change);

      const choices = page.getByRole('form', { name: 'Choices' });
      for (const name of ['First', 'Second']) await select(choices.getByRole('combobox', { name: name + ' site' }), 'West');
      expect(await after(choices, 'Change the names')).toBe('first=&second=north&third=south');

      const periods = page.getByRole('form', { name: 'Periods' });
      for (const name of ['Period', 'Comparison']) {
        await timeRangeIn(periods, name).group.getByRole('button', { name: '15 min' }).press('Enter');
      }
      expect(await after(periods, 'New reading')).toBe('from=&to=&baseFrom=2026-01-15T08:05&baseTo=2026-01-15T09:05');
    });

    test('a page can prevent a reset', async ({ page }) => {
      await open(page, version);
      const choices = page.getByRole('form', { name: 'Choices' });
      const second = choices.getByRole('combobox', { name: 'Second site' });
      await select(second, 'West');
      // This listener is before the listeners of Signal, so nothing changes during the event.
      await page.evaluate(() => addEventListener('reset', event => event.preventDefault(), { capture: true, once: true }));
      expect(await read(choices, true)).toBe('first=&second=west&third=');
      // This listener is after them.
      await page.evaluate(() => document.addEventListener('reset', event => event.preventDefault()));
      await choices.getByRole('button', { name: 'Reset' }).press('Enter');
      await expect(choices.locator('input[name="second"]')).toHaveValue('west');
      await expect(second).toHaveValue('West');

      const periods = page.getByRole('form', { name: 'Periods' });
      const { group, end } = timeRangeIn(periods, 'Comparison');
      await group.getByRole('button', { name: '15 min' }).press('Enter');
      await end.fill('2026-01-15T11:00');
      await periods.getByRole('button', { name: 'Reset', exact: true }).press('Enter');
      await expect(end).toHaveValue('2026-01-15T11:00');
      await expect.poll(() => end.evaluate((input: HTMLInputElement) => input.validity.customError)).toBe(true);

      const rows = page.getByRole('region', { name: 'Rows', exact: true });
      await rows.getByRole('checkbox', { name: 'Select North' }).check();
      await rows.getByRole('button', { name: 'Reset' }).press('Enter');
      await rows.getByLabel('Filter').fill('th');
      await expect(rows.locator('output')).toHaveText('north');
      await expect(rows.getByRole('checkbox', { name: 'Select North' })).toBeChecked();
    });

    test('a control outside its form belongs to it', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Outside' });
      const sent = async () => {
        await section.getByRole('button', { name: 'Send' }).press('Enter');
        return section.locator('output');
      };
      const first = 'text=North&check=on&place=west&turn=day&start=2026-01-15T09:50&end=2026-01-15T10:05';
      await expect(await sent()).toHaveText(first);
      await section.getByRole('textbox', { name: 'Text' }).fill('South');
      await section.getByRole('checkbox', { name: 'Check' }).uncheck();
      await select(section.getByRole('combobox', { name: 'Place' }), 'North');
      await section.getByRole('radio', { name: 'Night' }).check();
      await section.getByRole('button', { name: '24 h' }).press('Enter');
      await expect(await sent()).toHaveText('text=South&place=north&turn=night&start=2026-01-14T10:05&end=2026-01-15T10:05');
      await section.getByRole('button', { name: 'Reset' }).press('Enter');
      await expect(await sent()).toHaveText(first);
      await expect(section.getByRole('button', { name: '15 min' })).toHaveAttribute('aria-pressed', 'true');
    });

    test('locking an open combobox prevents selection', async ({ page }) => {
      await open(page, version);
      const input = page.getByRole('combobox', { name: 'Checked site' });
      await input.click();
      await input.press('ArrowDown');
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await input.evaluate(node => { (node as HTMLInputElement).readOnly = true; });
      await input.press('Enter');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(input).toHaveValue('');
    });

    test('a combobox keeps the error of the page and its own error apart', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Owners' });
      const input = section.getByRole('combobox', { name: 'Checked site' });
      const change = section.getByRole('button', { name: 'Change the error of the page' });
      const help = section.locator('small');
      const valid = () => expect(input).not.toHaveAttribute('aria-invalid');
      const invalid = () => expect(input).toHaveAttribute('aria-invalid', 'true');
      const [danger, muted] = [await color(page, 'danger'), await color(page, 'muted')];

      // The error of the page comes first, and it stays after the field finds an option.
      await change.press('Enter');
      await invalid();
      await expect(input).toHaveAccessibleDescription('This site is closed.');
      await expect(help).toHaveCSS('color', danger);
      await input.fill('Nowhere');
      await input.press('Tab');
      await expect(input).toHaveAccessibleDescription(/^This site is closed\. .*Nowhere/);
      await input.pressSequentially('x');
      await invalid();
      await select(input, 'West');
      await invalid();
      await expect(input).toHaveAccessibleDescription('This site is closed.');
      await change.press('Enter');
      await valid();
      await expect(input).toHaveAccessibleDescription('Type a part of the name.');

      // The error of the field comes first, and it stays after the page ends its own error.
      await input.fill('Nowhere');
      await input.press('Tab');
      await invalid();
      await expect(help).toHaveCSS('color', muted);
      await change.press('Enter');
      await expect(help).toHaveCSS('color', danger);
      await change.press('Enter');
      await invalid();
      await expect(help).toHaveCSS('color', muted);
      await expect(input).toHaveAccessibleDescription(/^Type a part of the name\. .*Nowhere/);
      await select(input, 'North');
      await valid();
      await expect(input).toHaveAccessibleDescription('Type a part of the name.');

      // The error of the page starts during the error of the field, and it stays.
      await input.fill('Nowhere');
      await input.press('Tab');
      await change.press('Enter');
      await expect(input).toHaveAccessibleDescription(/^This site is closed\. .*Nowhere/);
      await expect(help).toHaveCSS('color', danger);
      await select(input, 'West');
      await invalid();
      await expect(input).toHaveAccessibleDescription('This site is closed.');
      await expect(help).toHaveCSS('color', danger);
    });

    test('two time ranges in one form send their own names and stop a wrong range', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Periods' });
      const send = form.getByRole('button', { name: 'Send' });
      const sent = form.locator('+ output');
      const [period, comparison] = [timeRangeIn(form, 'Period'), timeRangeIn(form, 'Comparison')];

      // The browser stops the form, and the control says why.
      await send.click();
      await expect(period.problem).not.toBeEmpty();
      await expect(period.start).toHaveAttribute('aria-invalid', 'true');
      await expect(period.start).toBeFocused();
      await expect(comparison.problem).toBeEmpty();
      await expect(sent).toBeEmpty();

      await period.group.getByRole('button', { name: '15 min' }).click();
      await expect(period.problem).toBeEmpty();
      await send.click();
      await expect(sent).toHaveText('from=2026-01-15T09:50&to=2026-01-15T10:05&baseFrom=2026-01-15T08:05&baseTo=2026-01-15T09:05');

      // Nobody pressed Apply, and the form still does not send an end before the start.
      await comparison.end.fill('2026-01-15T08:00');
      await expect(comparison.problem).toBeEmpty();
      await send.click();
      await expect(comparison.end).toHaveAttribute('aria-invalid', 'true');
      await expect(comparison.end).toHaveAccessibleDescription((await comparison.problem.textContent())!);
      await expect(comparison.start).not.toHaveAttribute('aria-invalid');
      await expect(period.problem).toBeEmpty();
      await expect(sent).toHaveText(/baseTo=2026-01-15T09:05$/);

      await comparison.end.fill('2026-01-15T08:30');
      await expect(comparison.problem).toBeEmpty();
      await expect(comparison.end).not.toHaveAttribute('aria-invalid');
      await send.click();
      await expect(sent).toHaveText(/baseTo=2026-01-15T08:30$/);

      // This range is optional, so two empty fields are correct. One empty field is a problem.
      await comparison.start.fill('');
      await send.click();
      await expect(comparison.start).toHaveAttribute('aria-invalid', 'true');
      await comparison.end.fill('');
      await expect(comparison.problem).toBeEmpty();
      await expect(comparison.start).not.toHaveAttribute('aria-invalid');
      await send.click();
      await expect(sent).toHaveText(/&baseFrom=&baseTo=$/);
    });

    test('a form can need a range only for some answers', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Periods' });
      const send = form.getByRole('button', { name: 'Send' });
      const change = form.getByRole('button', { name: 'Change what the form needs' });
      const sent = form.locator('+ output');
      const { start, problem } = timeRangeIn(form, 'Period');

      await send.press('Enter');
      await expect(problem).not.toBeEmpty();
      await change.press('Enter');
      await expect(problem).toBeEmpty();
      await expect(start).not.toHaveAttribute('aria-invalid');
      await send.press('Enter');
      await expect(sent).toHaveText(/^from=&to=&/);
      await change.press('Enter');
      await expect(problem).toBeEmpty();
      await send.press('Enter');
      await expect(problem).not.toBeEmpty();
      await expect(start).toHaveAttribute('aria-invalid', 'true');
      await expect(start).toBeFocused();
    });

    test('a form does not accept a part of a date', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Periods' });
      const send = form.getByRole('button', { name: 'Send' });
      const { start, problem } = timeRangeIn(form, 'Period');
      await form.getByRole('button', { name: 'Change what the form needs' }).press('Enter');
      // The value of the field is still empty, and the browser makes no input event.
      await start.focus();
      await page.keyboard.type('01');
      await send.press('Enter');
      await expect(problem).toHaveText('A date or time is missing. Enter the complete start and end in UTC.');
      await expect(start).toHaveAttribute('aria-invalid', 'true');
      await expect(form.locator('+ output')).toBeEmpty();
      await start.focus();
      for (let i = 0; i < 3; i++) await page.keyboard.press('Backspace');
      await expect(problem).toBeEmpty();
      await send.press('Enter');
      await expect(form.locator('+ output')).toHaveText(/^from=&to=&/);
    });

    test('new presets keep the range, the text of the operator and the first value', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Periods' });
      const change = form.getByRole('button', { name: 'Change the presets' });
      const reading = form.getByRole('button', { name: 'New reading' });
      const { group, start, end } = timeRangeIn(form, 'Comparison');
      const active = group.locator('[aria-pressed="true"]');

      await group.getByRole('button', { name: '15 min' }).press('Enter');
      await expect(active).toHaveText('15 min');
      await start.fill('2026-01-15T07:00');
      await change.press('Enter');
      await expect(group.locator('[data-minutes]')).toHaveText(['1 h']);
      await expect(group.locator('[aria-pressed="false"]')).toHaveText('1 h');
      await expect(start).toHaveValue('2026-01-15T07:00');

      await group.getByRole('button', { name: '1 h' }).press('Enter');
      await expect(active).toHaveText('1 h');
      await expect(start).toHaveValue('2026-01-15T09:05');
      await reading.press('Enter');
      await expect(start).toHaveValue('2026-01-15T09:10');
      // Without its button, a preset does not move the range any more.
      await change.press('Enter');
      await expect(active).toHaveCount(0);
      await reading.press('Enter');
      await expect(end).toHaveValue('2026-01-15T10:10');

      await form.getByRole('button', { name: 'Reset', exact: true }).press('Enter');
      await expect(start).toHaveValue('2026-01-15T08:05');
      await expect(end).toHaveValue('2026-01-15T09:05');
    });

    test('new evidence can end the problem of a typed range', async ({ page }) => {
      await open(page, version);
      const form = page.getByRole('form', { name: 'Periods' });
      const reading = form.getByRole('button', { name: 'New reading' });
      const { group, start, end, problem } = timeRangeIn(form, 'Period');
      await start.fill('2026-01-15T09:00');
      await end.fill('2026-01-15T10:12');
      await group.getByRole('button', { name: 'Apply' }).press('Enter');
      await expect(end).toHaveAttribute('aria-invalid', 'true');
      const text = (await problem.textContent())!;
      expect(text).toContain('10:05');
      // A screen reader would read a new text at each reading, and the first time is still correct.
      await reading.press('Enter');
      await expect(end).toHaveAttribute('aria-invalid', 'true');
      await expect(problem).toHaveText(text);
      await reading.press('Enter');
      await expect(problem).toBeEmpty();
      await expect(end).not.toHaveAttribute('aria-invalid');
      await expect(end).toHaveValue('2026-01-15T10:12');
      await form.getByRole('button', { name: 'Send' }).press('Enter');
      await expect(form.locator('+ output')).toHaveText(/^from=2026-01-15T09:00&to=2026-01-15T10:12&/);
    });

    test('each question has one name, and its error takes the place of the help', async ({ page }) => {
      await open(page, version);
      const section = page.getByRole('region', { name: 'Questions' });
      const change = section.getByRole('button', { name: 'Change all errors' });
      const questions = [
        ['textbox', 'Name'], ['textbox', 'Note'], ['combobox', 'Region'], ['combobox', 'Site'], ['radiogroup', 'Interval'],
        ['checkbox', 'History'], ['switch', 'Compact'],
      ] as const;
      const texts = section.locator('small');
      await expect(texts).toHaveCount(questions.length + 1);
      const [danger, muted] = [await color(page, 'danger'), await color(page, 'muted')];
      const window = timeRangeIn(section, 'Window');
      await expect(window.group).toHaveAccessibleDescription('Help for this answer.');

      for (const [text, shade, wrong] of [
        ['Help for this answer.', muted, false], ['Correct this answer.', danger, true], ['Help for this answer.', muted, false],
      ] as const) {
        for (const [role, name] of questions) {
          const control = section.getByRole(role, { name, exact: true });
          await expect(control).toHaveAccessibleDescription(text);
          if (wrong) await expect(control).toHaveAttribute('aria-invalid', 'true');
          else await expect(control).not.toHaveAttribute('aria-invalid');
        }
        // A group cannot be invalid, so the two fields of a time range have the error.
        for (const input of [window.start, window.end]) {
          await expect(input).toHaveAccessibleDescription(wrong ? text : '');
          if (wrong) await expect(input).toHaveAttribute('aria-invalid', 'true');
          else await expect(input).not.toHaveAttribute('aria-invalid');
        }
        for (const small of await texts.all()) await expect(small).toHaveCSS('color', shade);
        await change.press('Enter');
      }
      expect((await new AxeBuilder({ page }).include('[aria-label="Questions"]').analyze()).violations).toEqual([]);

      // The page has an error now. The range finds its own problem, and its end does not remove the error of the page.
      await window.start.fill('2026-01-15T09:00');
      await window.end.fill('2026-01-15T11:00');
      await window.group.getByRole('button', { name: 'Apply' }).press('Enter');
      await expect(window.end).toHaveAccessibleDescription(/^Correct this answer\. .*10:05/);
      await window.group.getByRole('button', { name: '15 min' }).press('Enter');
      await expect(window.problem).toBeEmpty();
      await expect(window.end).toHaveAttribute('aria-invalid', 'true');
      await expect(window.end).toHaveAccessibleDescription('Correct this answer.');
      await expect(window.group.locator('small')).toHaveCSS('color', danger);
    });

    for (const dir of ['ltr', 'rtl']) {
      test(`the arrow keys of tabs follow the direction, ${dir}`, async ({ page }) => {
        await open(page, version, dir);
        const tab = (name: string) => page.getByRole('tab', { name });
        const [forward, back] = dir === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
        for (const [from, key, to] of [
          ['One', forward, 'Three'], ['Three', back, 'One'], ['One', back, 'Four'], ['Four', forward, 'One'], ['One', 'End', 'Four'], ['Four', 'Home', 'One'],
        ]) {
          await tab(from).press(key);
          await expect(tab(to)).toBeFocused();
          await expect(tab(to)).toHaveAttribute('aria-selected', 'true');
          await expect(page.getByRole('tab', { selected: true })).toHaveCount(1);
          await expect(page.getByRole('tabpanel')).toHaveText('Panel ' + to.toLowerCase());
        }
        await expect(tab('Two')).toBeDisabled();
      });
    }

    test('a complete form names each problem and keeps the answers', async ({ page }) => {
      await page.goto(version === 'HTML' ? '/forms.html' : '/react/?example=Form&look=folio');
      const form = page.locator('.report-form');
      const send = form.getByRole('button', { name: 'Send report' });
      const summary = form.getByRole('group', { name: 'The report was not sent.' });
      const report = form.getByRole('textbox', { name: 'Report name' });
      const site = form.getByRole('combobox', { name: 'Site' });
      const receiver = form.getByRole('radiogroup', { name: 'Receiver' });
      const feed = form.getByRole('checkbox', { name: 'I checked the monitoring feed' });
      const end = form.locator('input[name="end"]');
      const link = (text: string) => summary.getByRole('link', { name: text });
      const answers = () => form.evaluate(node => decodeURIComponent(String(new URLSearchParams(new FormData(node as HTMLFormElement) as never))));
      const questions = [
        [report, 'Enter a report name.', 'Use up to 40 characters.'],
        [site, 'Select a site from the list.', 'Type a part of the name, for example North.'],
        [receiver, 'Select who receives the report.', 'Only the receiver can read the report.'],
        [feed, 'Confirm that you checked the monitoring feed.', 'A silent feed looks like a quiet network.'],
      ] as const;

      await expect(summary).toHaveCount(0);
      for (const [question, , help] of questions) await expect(question).toHaveAccessibleDescription(help);
      await send.click();
      await expect(summary).toBeFocused();
      await expect(summary.getByRole('link')).toHaveText(questions.map(([, error]) => error));
      for (const [question, error] of questions) {
        await expect(question).toHaveAttribute('aria-invalid', 'true');
        await expect(question).toHaveAccessibleDescription(error);
      }
      expect((await new AxeBuilder({ page }).include('.report-form').analyze()).violations).toEqual([]);

      // Each link goes to its question. A correct answer removes the error, and the page does not move.
      await link('Select who receives the report.').click();
      await expect(form.getByRole('radio', { name: 'Next shift' })).toBeFocused();
      await page.keyboard.press('Space');
      await link('Confirm that you checked the monitoring feed.').click();
      await expect(feed).toBeFocused();
      await page.keyboard.press('Space');
      await link('Select a site from the list.').click();
      await expect(site).toBeFocused();
      await select(site, 'West');
      await link('Enter a report name.').click();
      await expect(report).toBeFocused();
      await page.keyboard.type('North 07');
      for (const [question, , help] of questions) {
        await expect(question).not.toHaveAttribute('aria-invalid');
        await expect(question).toHaveAccessibleDescription(help);
      }
      await expect(summary.getByRole('link')).toHaveCount(4);

      // The time range finds its own problem, and the summary has the same text.
      await end.fill('2026-01-15T11:00');
      await report.press('Enter');
      await expect(summary).toBeFocused();
      const problem = (await form.getByRole('alert').textContent())!;
      expect(problem).toContain('2026-01-15 10:05');
      await expect(summary.getByRole('link')).toHaveText([problem]);
      await link(problem).click();
      await expect(end).toBeFocused();
      await end.fill('2026-01-15T10:00');
      await expect(form.getByRole('alert')).toBeEmpty();

      // The server refuses the name.
      const complete = 'site=west-12&start=2026-01-15T09:05&end=2026-01-15T10:00&receiver=shift&note=&feed=checked';
      expect(await answers()).toBe('report=North+07&' + complete);
      await send.press('Enter');
      await expect(send).toHaveAttribute('aria-busy', 'true');
      await expect(send).toBeFocused();
      const refused = 'A report with this name exists. Enter a different name.';
      await expect(summary.getByRole('link')).toHaveText([refused]);
      await expect(summary).toBeFocused();
      await expect(send).not.toHaveAttribute('aria-busy');
      await expect(report).toHaveAccessibleDescription(refused);

      // The server does not reply.
      await report.fill('No reply');
      await expect(report).not.toHaveAttribute('aria-invalid');
      await report.press('Enter');
      await expect(summary.getByRole('listitem')).toHaveText(['The server did not reply. Your answers are still here. Send the report again.']);
      await expect(summary).toBeFocused();
      await expect(form.locator('[aria-invalid="true"]')).toHaveCount(0);
      expect(await answers()).toBe('report=No+reply&' + complete);

      await report.fill('First draft');
      await send.click();
      await expect(send).toHaveAttribute('aria-busy', 'true');
      await report.fill('Second draft');
      await expect(form.locator(':scope > [role="status"]')).toContainText('have not been sent');
      await expect(report).toHaveValue('Second draft');

      // The server accepts the report, and the form is ready for the next one.
      await report.fill('North 07 night');
      await report.press('Enter');
      await expect(form.locator(':scope > [role="status"]')).toHaveText('The report was sent.');
      await expect(summary).toHaveCount(0);
      expect(await answers()).toBe('report=&site=&start=2026-01-15T09:05&end=2026-01-15T10:05&note=');
      await expect(site).toHaveValue('');
    });
  });
}
