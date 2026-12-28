import { test, expect, type Page } from '@playwright/test';
import entries from '@signal/ui/catalogue.json' with { type: 'json' };

type Library = typeof import('@signal/ui');
declare global {
  interface Window { signal: Library; calls: unknown[]; host: Document | ShadowRoot }
}

const markup = (name: string) => entries.find(entry => entry.name === name)!.markup;
const now = Date.UTC(2026, 0, 15, 10, 5);

/** The markup in the page, or in a shadow root as in a web component of a product. */
async function mount(page: Page, html: string, shadow = false) {
  await page.route('**/contract', route => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><html lang="en"><title>Contract</title><link rel="stylesheet" href="/ui/styles.css">
      <main><h1>Contract</h1>${shadow
        ? `<div id="host"><template shadowrootmode="open"><link rel="stylesheet" href="/ui/styles.css">${html}</template></div>`
        : html}</main></html>`,
  }));
  await page.goto('/contract');
  await page.evaluate(async () => {
    const path = '/ui/index.js';
    window.signal = await import(path);
    window.calls = [];
    window.host = document.querySelector('#host')?.shadowRoot ?? document;
  });
}

const calls = (page: Page) => page.evaluate(() => window.calls);
/** The element with the focus, also in a shadow root. */
const focused = (page: Page) => page.evaluate(() => {
  const active = window.host.activeElement as HTMLElement | null;
  return active?.id || active?.textContent?.trim() || active?.tagName;
});

const helpers: Record<string, [component: string, selector: string, settings?: object]> = {
  bindCombobox: ['Combobox', '.sg-combobox', { options: [] }],
  bindEventLog: ['Event Log', '.sg-log'],
  bindMenu: ['Menu', '#site-actions-button'],
  bindPopover: ['Popover', '[popovertarget="sampling"]'],
  bindTableSelection: ['Table', 'table'],
  bindTabs: ['Tabs', '.sg-tabs'],
  bindTimeRange: ['Time Range', '.sg-time-range', { nowMs: now }],
  bindTooltip: ['Tooltip', '[aria-describedby="export-help"]'],
  bindVirtualRows: ['Table', 'table', { rows: [] }],
};

test('each bind function has the same contract', async ({ page }) => {
  await mount(page, [...new Set(Object.values(helpers).map(([component]) => markup(component)))].join(''));
  const names = await page.evaluate(() => Object.keys(window.signal).filter(name => name.startsWith('bind')).sort());
  expect(names, 'Add each new function to this test.').toEqual(Object.keys(helpers).sort());

  for (const [name, [, selector, settings]] of Object.entries(helpers)) {
    const result = await page.evaluate(([name, selector, settings]) => {
      const bind = window.signal[name as 'bindMenu'] as unknown as (element: Element | null, settings?: object) => { dispose(): void };
      const attempt = (element: Element | null) => {
        try {
          const control = bind(element, settings);
          return { control, message: '' };
        } catch (error) {
          return { control: undefined, message: (error as Error).message };
        }
      };
      const element = document.querySelector(selector)!;
      const missing = attempt(document.querySelector('#nothing')).message;
      const first = attempt(element);
      const second = attempt(element).message;
      first.control?.dispose();
      first.control?.dispose();
      const again = attempt(element);
      again.control?.dispose();
      return { missing, first: first.message, second, again: again.message, keys: Object.keys(first.control ?? {}) };
    }, [name, selector, settings] as const);
    expect(result, name).toEqual({
      missing: expect.stringMatching(new RegExp(`^${name}: the \\w+ is null\\. Pass an element of the page\\. Look at the selector, and run the script after the markup\\.$`)),
      first: '',
      second: `${name}: this element has a control already. Call dispose() on that control before you bind the element again.`,
      again: '',
      keys: expect.arrayContaining(['dispose']),
    });
  }
});

test('tabs give their state to the application, and take it', async ({ page }) => {
  await mount(page, markup('Tabs'));
  await page.evaluate(() => {
    const tabs = window.signal.bindTabs(document.querySelector('.sg-tabs')!, { onChange: id => window.calls.push(id) });
    Object.assign(window, { tabs });
  });
  const run = <T>(code: string) => page.evaluate<T>(`window.tabs.${code}`);
  const events = page.getByRole('tab', { name: 'Events' });
  await events.click();
  await events.click();
  await page.keyboard.press('Home');
  expect(await calls(page)).toEqual(['events-panel', 'overview-panel']);

  await run('select("events-panel")');
  await expect(events).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toHaveText('Warning opened at 10:04 UTC.');
  await expect(page.getByRole('tab', { name: 'Summary' })).toBeFocused();
  expect(await run('selected()')).toBe('events-panel');
  expect(await calls(page)).toHaveLength(2);
  await expect(run('select("alarms-panel")')).rejects.toThrow(
    'bindTabs: no enabled tab opens the panel "alarms-panel". Use one of these: overview-panel, events-panel.',
  );
});

test.describe('in a shadow root', () => {
  test('a menu moves the focus and gives it back', async ({ page }) => {
    await mount(page, markup('Menu'), true);
    await page.evaluate(() => { window.signal.bindMenu(window.host.querySelector<HTMLElement>('#site-actions-button')!); });
    await page.getByRole('button', { name: 'Actions for North 07' }).press('ArrowDown');
    await expect.poll(() => focused(page)).toBe('Acknowledge');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => focused(page)).toBe('Open runbook');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    expect(await focused(page)).toBe('site-actions-button');
  });

  test('a dialog gives the focus back to its opener', async ({ page }) => {
    await mount(page, '<button id="open">Edit</button><button id="other">Other</button><dialog class="sg-dialog" aria-labelledby="title"><h2 id="title">Edit</h2><button id="close">Close</button></dialog>', true);
    await page.evaluate(() => {
      const get = <T extends HTMLElement>(id: string) => window.host.querySelector<T>(id)!;
      window.signal.openDialog(get<HTMLDialogElement>('dialog'), get('#open'), get('#other'));
    });
    await page.keyboard.press('Escape');
    await expect.poll(() => focused(page)).toBe('open');
  });

  test('a combobox selects, refuses other text and resets with its form', async ({ page }) => {
    await mount(page, `<form>${markup('Combobox')}<button type="reset">Reset</button></form>`, true);
    await page.evaluate(() => {
      window.signal.bindCombobox(window.host.querySelector<HTMLElement>('.sg-combobox')!, {
        options: [{ value: 'north-07', label: 'North 07' }, { value: 'west-12', label: 'West 12' }],
        value: 'north-07',
        onChange: option => window.calls.push(option?.value ?? 'none'),
      });
    });
    const field = page.getByRole('combobox');
    await field.fill('west');
    await field.press('ArrowDown');
    await field.press('Enter');
    await expect(field).toHaveValue('West 12');
    await field.fill('nor');
    await expect(field).not.toHaveAttribute('aria-invalid');
    await page.getByRole('button', { name: 'Reset' }).focus();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue('North 07');
    await expect(field).not.toHaveAttribute('aria-invalid');
    expect(await calls(page)).toEqual(['none', 'west-12', 'none', 'north-07']);
  });

  test('a map keeps the focus after an update', async ({ page }) => {
    await mount(page, '<sg-topology></sg-topology>', true);
    await page.evaluate(async () => {
      const path = '/ui/topology.js';
      await import(path);
      const map = window.host.querySelector('sg-topology')!;
      const nodes = ['a', 'b', 'c'].map(id => ({ id, label: 'Site ' + id, state: 'normal' as const }));
      map.model = { label: 'Sites', nodes, links: [{ source: 'a', target: 'b', state: 'normal' }] };
    });
    await page.getByRole('button', { name: /^Site b/ }).focus();
    await page.evaluate(() => {
      const map = window.host.querySelector('sg-topology')!;
      map.model = { ...map.model!, nodes: map.model!.nodes.filter(node => node.id !== 'c') };
    });
    await expect(page.getByRole('button', { name: /^Site b/ })).toBeFocused();
    // The node with the focus leaves the model.
    await page.evaluate(() => {
      const map = window.host.querySelector('sg-topology')!;
      map.model = { ...map.model!, nodes: map.model!.nodes.filter(node => node.id === 'a'), links: [] };
    });
    await expect(page.getByRole('button', { name: /^Site a/ })).toBeFocused();
  });
});

test('a form reset restores the first value and tells the application', async ({ page }) => {
  const rows = markup('Table').replace('data-select value', 'data-select checked value');
  await mount(page, `<form>${rows}${markup('Time Range')}${markup('Time Range').replace(' aria-pressed="true"', '')}<sg-trend></sg-trend><button type="reset">Reset</button></form>`);
  await page.evaluate(async now => {
    const path = '/ui/trend.js';
    await import(path);
    const { bindTableSelection, bindTimeRange } = window.signal;
    const selection = bindTableSelection(document.querySelector('table')!, { onChange: ids => window.calls.push(['rows', ...ids]) });
    document.querySelectorAll<HTMLElement>('.sg-time-range').forEach((root, index) => {
      bindTimeRange(root, {
        nowMs: now,
        onChange: range => window.calls.push(['range ' + index, range && (range.endMs - range.startMs) / 60_000]),
      });
    });
    const trend = document.querySelector('sg-trend')!;
    trend.model = { label: 'Latency', unit: 'ms', samples: [30, 40, 50].map((value, index) => ({ atMs: now + index * 60_000, value })) };
    trend.selectedAt = now;
    Object.assign(window, { selection });
  }, now);

  const boxes = page.locator('[data-select]');
  const first = await boxes.first().getAttribute('value');
  await boxes.first().uncheck();
  await page.getByRole('button', { name: '24 hours' }).first().click();
  await page.getByRole('button', { name: '15 min' }).last().click();
  await page.evaluate(() => { window.calls = []; });
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(boxes.first()).toBeChecked();
  await expect.poll(() => calls(page)).toEqual([['rows', first], ['range 0', 60], ['range 1', null]]);
  await expect(page.getByRole('button', { name: '1 hour' }).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel(/^Start/).last()).toHaveValue('');
  // The chart is not a field of the form.
  expect(await page.evaluate(() => document.querySelector('sg-trend')!.selectedAt)).toBe(now);
  await expect(page.getByRole('slider')).toHaveValue('0');

  await page.evaluate(() => {
    window.calls = [];
    document.querySelector('form')!.addEventListener('reset', event => event.preventDefault());
  });
  await boxes.first().uncheck();
  await page.getByRole('button', { name: 'Reset' }).click();
  await page.waitForTimeout(50);
  await expect(boxes.first()).not.toBeChecked();
  expect(await calls(page)).toEqual([['rows']]);
});

test('a call after a form reset finds the first values, and its own value stays', async ({ page }) => {
  await mount(page, `<form>${markup('Combobox')}${markup('Time Range').replace(' aria-pressed="true"', '')
    .replace('step="60"', 'step="60" name="start"')}${markup('Table')}</form>`);
  const seen = await page.evaluate(async now => {
    const { bindCombobox, bindTableSelection, bindTimeRange } = window.signal;
    const form = document.querySelector('form')!;
    const options = ['North', 'South', 'West'].map(label => ({ value: label.toLowerCase(), label }));
    const [row] = [...form.querySelectorAll<HTMLInputElement>('[data-select]')].map(box => box.value);
    const range = { startMs: now - 3_600_000, endMs: now - 60_000 };
    const report = (name: string) => () => { window.calls.push(name); };
    const bind = (keepOnReset?: boolean) => ({
      site: bindCombobox(form.querySelector<HTMLElement>('.sg-combobox')!, { options, value: 'north', keepOnReset, onChange: report('site') }),
      period: bindTimeRange(form.querySelector<HTMLElement>('.sg-time-range')!, { nowMs: now, keepOnReset, onChange: report('period') }),
      rows: bindTableSelection(form.querySelector('table')!, { keepOnReset, onChange: report('rows') }),
    });
    let { site, period, rows } = bind();
    const values = () => [site.value(), period.value() && 'range', rows.selected().length];
    const change = () => {
      site.update({ value: 'west' });
      period.update({ value: range });
      rows.select([row]);
      window.calls = [];
    };
    /** The form data and the values now, the values after the reset, and the reports. */
    const after = async (act: () => void) => {
      change();
      form.reset();
      act();
      const data = [...new FormData(form)].map(entry => entry.join('=')).join('&');
      const count = form.querySelectorAll('[data-select]:checked').length;
      const now = values();
      await new Promise(resolve => setTimeout(resolve, 20));
      return [data, count, ...now, ...values(), window.calls.join(' ')];
    };
    const seen = {
      read: await after(() => {}),
      again: await after(() => form.reset()),
      set: await after(() => { site.update({ value: 'south' }); period.update({ value: range }); rows.select([row]); }),
      same: await after(change),
      settings: await after(() => { site.update({ options: [...options] }); period.update({ nowMs: now + 60_000 }); rows.refresh(); }),
      removed: await after(() => { site.dispose(); period.dispose(); rows.dispose(); }),
    };
    ({ site, period, rows } = bind(true));
    return { ...seen, kept: await after(() => {}) };
  }, now);
  const first = ['site=north&start=', 0, 'north', null, 0, 'north', null, 0];
  expect(seen.read).toEqual([...first, 'site period rows']);
  expect(seen.again).toEqual([...first, 'site period rows']);
  expect(seen.set).toEqual(['site=south&start=2026-01-15T09:05', 1, 'south', 'range', 1, 'south', 'range', 1, '']);
  const west = ['site=west&start=2026-01-15T09:05', 1, 'west', 'range', 1, 'west', 'range', 1, ''];
  expect(seen.same).toEqual(west);
  expect(seen.settings).toEqual([...first, 'site period rows']);
  expect(seen.removed.at(-1)).toBe('');
  expect(seen.kept).toEqual(west);
});

test('a form reset counts for a control that the page removes in its own listener', async ({ page }) => {
  await mount(page, `<form>${markup('Combobox')}${markup('Time Range').replace(' aria-pressed="true"', '')}${markup('Table')}</form>`);
  const seen = await page.evaluate(async now => {
    const { bindCombobox, bindTableSelection, bindTimeRange } = window.signal;
    const form = document.querySelector('form')!;
    const parts = [...form.children];
    const [row] = [...form.querySelectorAll<HTMLInputElement>('[data-select]')].map(box => box.value);
    const site = bindCombobox(form.querySelector<HTMLElement>('.sg-combobox')!, { options: [{ value: 'west', label: 'West' }] });
    const period = bindTimeRange(form.querySelector<HTMLElement>('.sg-time-range')!, { nowMs: now });
    const rows = bindTableSelection(form.querySelector('table')!);
    site.update({ value: 'west' });
    period.update({ value: { startMs: now - 60_000, endMs: now } });
    rows.select([row]);
    // The page shows a different content while it loads the new data.
    form.addEventListener('reset', event => {
      event.stopPropagation();
      form.replaceChildren();
    });
    form.reset();
    await new Promise(resolve => setTimeout(resolve, 20));
    form.append(...parts);
    const [text, ...times] = [...form.querySelectorAll<HTMLInputElement>('[role="combobox"], [type="datetime-local"]')].map(input => input.value);
    return [site.value(), period.value(), rows.selected(), text, times, form.querySelectorAll(':checked').length];
  }, now);
  expect(seen).toEqual([null, null, [], '', ['', ''], 0]);
});

test('a state from a feed has its tone in any letter case', async ({ page }) => {
  const pairs = [
    ['sg-status', 'data-state', ['critical', 'warning', 'normal', 'maintenance']],
    ['sg-severity', 'data-severity', ['critical', 'major', 'minor', 'warning', 'cleared']],
    ['sg-notice', 'data-state', ['critical', 'warning', 'stale']],
  ] as const;
  await mount(page, pairs.flatMap(([name, attribute, states]) => states.flatMap(state =>
    [state, state.toUpperCase()].map(value => `<div class="${name}" ${attribute}="${value}">State</div>`))).join(''));
  const colors = await page.evaluate(() => Array.from(document.querySelectorAll('main > div'), element => {
    const { color, backgroundColor, borderInlineStartColor } = getComputedStyle(element);
    return [element.getAttribute('data-state') ?? element.getAttribute('data-severity'), color, backgroundColor, borderInlineStartColor].slice(1).join(' ');
  }));
  for (let index = 0; index < colors.length; index += 2) expect(colors[index + 1]).toBe(colors[index]);
  // Without the styles, all colors would be equal.
  expect(new Set(colors).size).toBeGreaterThan(4);
});
