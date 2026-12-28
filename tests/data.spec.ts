import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import entries from '@signal/ui/catalogue.json' with { type: 'json' };

type Library = typeof import('@signal/ui');
declare global {
  interface Window {
    signal: Library;
    log: import('@signal/ui').EventLogControl;
    range: import('@signal/ui').TimeRangeControl;
    list: import('@signal/ui').VirtualRows<{ id: string }>;
    selection: import('@signal/ui').TableSelection;
    calls: unknown[];
  }
}

const markup = (name: string) => entries.find(entry => entry.name === name)!.markup;

/** An empty page with a strict policy, so a use of innerHTML, eval or inline script fails. */
async function mount(page: Page, html: string, attributes = '') {
  await page.route('**/blank', route => route.fulfill({
    contentType: 'text/html',
    headers: { 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; require-trusted-types-for 'script'" },
    body: `<!doctype html><html lang="en" ${attributes}><title>Data</title><link rel="stylesheet" href="/ui/styles.css"><link rel="stylesheet" href="/ui/folio.css"><main><h1>Data</h1>${html}</main></html>`,
  }));
  await page.goto('/blank');
  await page.evaluate(async () => {
    // A variable keeps the compiler from a search for this path.
    const path = '/ui/index.js';
    window.signal = await import(path);
    window.calls = [];
    document.body.style.cssText = 'margin: 8px; background: var(--sg-bg); color: var(--sg-text)';
  });
}

async function noViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(item => [item.id, item.nodes.map(node => node.target)])).toEqual([]);
}

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const plain = (count: number) => `<div class="sg-table-scroll" role="region" aria-label="Sites" tabindex="0"><table class="sg-table">
  <caption>Sites</caption>
  <thead><tr><th scope="col"><input type="checkbox" data-select-all aria-label="Select all"></th><th scope="col">Site</th></tr></thead>
  <tbody>${Array.from({ length: count }, (_, i) => `<tr><td><input type="checkbox" data-select value="s${i}" aria-label="Select site ${i}"></td><th scope="row">Site ${i}</th></tr>`).join('')}</tbody>
</table></div>`;

async function bindSelection(page: Page) {
  await page.evaluate(() => {
    window.selection = window.signal.bindTableSelection(document.querySelector('table')!, { onChange: ids => window.calls.push(ids.join(' ')) });
  });
}

test.describe('table selection', () => {
  test('selects one row, a range and all rows, with one call for each action', async ({ page }) => {
    await mount(page, plain(6));
    await bindSelection(page);
    const row = (index: number) => page.getByLabel('Select site ' + index);
    const all = page.getByLabel('Select all');

    await row(1).click();
    await expect(all).toBeChecked({ indeterminate: true });
    await row(4).click({ modifiers: ['Shift'] });
    await row(3).focus();
    await page.keyboard.press('Space');
    await row(5).focus();
    await page.keyboard.press('Shift+Space');
    await all.click();
    await expect(all).toBeChecked();
    await all.press('Space');
    expect(await page.evaluate(() => window.calls)).toEqual([
      's1', 's1 s2 s3 s4', 's1 s2 s4', 's1 s2 s3 s4 s5', 's0 s1 s2 s3 s4 s5', '',
    ]);
    expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
  });

  test('stays correct after a sort, a filter and a replacement of the rows', async ({ page }) => {
    await mount(page, plain(4));
    await bindSelection(page);
    await page.getByLabel('Select site 1').check();
    await page.getByLabel('Select site 2').check();
    const result = await page.evaluate(async () => {
      const body = document.querySelector('tbody')!;
      const rows = [...body.rows];
      const states = () => [...body.querySelectorAll<HTMLInputElement>('input')].map(box => box.checked);
      const seen: unknown[] = [];
      const copies = rows.map(row => row.cloneNode(true) as HTMLTableRowElement).reverse();
      for (const copy of copies) copy.querySelector('input')!.checked = false;
      body.replaceChildren(...copies);
      await Promise.resolve();
      seen.push(states(), window.selection.selected());
      body.replaceChildren(copies[1]);
      window.selection.refresh();
      seen.push(window.selection.selected());
      body.replaceChildren(...rows);
      window.selection.refresh();
      seen.push(window.selection.selected());
      rows[1].querySelector('input')!.disabled = true;
      window.selection.refresh();
      seen.push(window.selection.selected());
      window.selection.select(['s0', 's3']);
      seen.push(window.selection.selected(), window.calls.length);
      window.selection.dispose();
      return seen;
    });
    expect(result).toEqual([
      [false, true, true, false], ['s2', 's1'], ['s2'], ['s1', 's2'], ['s2'], ['s0', 's3'], 2,
    ]);
    await page.getByLabel('Select site 2').click();
    expect(await page.evaluate(() => window.calls.length)).toBe(2);
  });

  test('gives a new row its first value during a form reset', async ({ page }) => {
    await mount(page, `<form>${plain(3).replace('value="s1"', 'value="s1" checked')}</form>`);
    await bindSelection(page);
    await page.getByLabel('Select site 0').check();
    const seen = await page.evaluate(async () => {
      const body = document.querySelector('tbody')!;
      const copies = [...body.rows].map(row => row.cloneNode(true) as HTMLTableRowElement);
      // An application writes its new rows without the state.
      for (const copy of copies) copy.querySelector('input')!.removeAttribute('checked');
      body.replaceChildren(...copies);
      await Promise.resolve();
      const checked = () => copies.map(row => row.querySelector('input')!).filter(box => box.checked).map(box => box.value);
      const before = checked();
      document.querySelector('form')!.reset();
      return [before, checked()];
    });
    expect(seen).toEqual([['s0', 's1'], ['s1']]);
    await expect.poll(() => page.evaluate(() => window.calls)).toEqual(['s0 s1', 's1']);
  });

  test('hears a reset without rows, also when the form is not around the table', async ({ page }) => {
    await mount(page, `<form id="actions"></form>${plain(3).replaceAll('data-select', 'form="actions" data-select')}`);
    await bindSelection(page);
    await page.getByLabel('Select site 0').check();
    await page.evaluate(async () => {
      const body = document.querySelector('tbody')!;
      const rows = [...body.rows];
      body.replaceChildren();
      await Promise.resolve();
      document.querySelector('form')!.reset();
      await new Promise(resolve => setTimeout(resolve, 20));
      body.append(...rows);
    });
    await expect(page.getByLabel('Select site 0')).not.toBeChecked();
  });

  test('explains a checkbox without a value', async ({ page }) => {
    await mount(page, '<table><tbody><tr><td><input type="checkbox" data-select></td></tr></tbody></table>');
    await expect(bindSelection(page)).rejects.toThrow('bindTableSelection: a row checkbox has no value.');
  });
});

test.describe('table styles', () => {
  for (const attributes of ['', 'data-look="folio" data-theme="dark" data-density="compact" dir="rtl"']) {
    test(`fit in 320 px and pass axe ${attributes}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await mount(page, markup('Table') + markup('Time Range') + markup('Event Log'), attributes);
      await page.evaluate(() => {
        window.signal.bindTimeRange(document.querySelector('.sg-time-range')!, { nowMs: Date.UTC(2026, 0, 15, 10, 5) });
        window.signal.bindEventLog(document.querySelector('.sg-log')!).append([
          { id: 'a', atMs: 0, severity: 'indeterminate', source: 'x'.repeat(80), message: 'y'.repeat(300) },
        ]);
      });
      await expect(page.locator('.sg-log li')).toHaveCount(1);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      const log = page.locator('[role="log"]');
      expect(await log.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      await noViolations(page);
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
      for (const target of await page.locator('input[type="checkbox"], button:visible').all()) {
        const box = (await target.boundingBox())!;
        expect(Math.round(Math.min(box.width, box.height))).toBeGreaterThanOrEqual(24);
      }
    });
  }

  test('keep the heading in view and mark a selected row at its start edge', async ({ page }) => {
    await mount(page, plain(60));
    await page.locator('.sg-table-scroll').evaluate(el => {
      el.style.maxBlockSize = '300px';
      el.scrollTop = 900;
    });
    const top = (selector: string) => page.locator(selector).evaluate(el => el.getBoundingClientRect().top);
    expect(Math.abs(await top('thead') - await top('.sg-table-scroll'))).toBeLessThan(1);
    const bar = () => page.locator('tbody tr').first().evaluate(row => {
      const style = getComputedStyle((row as HTMLTableRowElement).cells[0], '::before');
      return [style.borderLeftWidth, style.borderRightWidth];
    });
    await page.getByLabel('Select site 0').check();
    expect(await bar()).toEqual(['3px', '0px']);
    // The bar gives the first cell a position. The cell must still go behind the heading.
    expect(await page.locator('.sg-table-scroll').evaluate(el => {
      el.scrollTop = el.querySelector('caption')!.offsetHeight + 20;
      const heading = el.querySelector('thead')!.getBoundingClientRect();
      return document.elementFromPoint(heading.left + 12, heading.bottom - 4)!.closest('thead, tbody')!.localName;
    })).toBe('thead');
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    expect(await bar()).toEqual(['0px', '3px']);
  });
});

async function virtual(page: Page, count = 10_000, attributes = '') {
  await mount(page, plain(0), attributes);
  await page.evaluate(count => {
    const make = (offset = 0) => Array.from({ length: count }, (_, index) => ({ id: 'r' + (index + offset) }));
    window.list = window.signal.bindVirtualRows(document.querySelector('table')!, {
      rows: make(),
      key: row => row.id,
      render(item) {
        const row = document.createElement('tr');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.dataset.select = '';
        box.value = item.id;
        box.setAttribute('aria-label', 'Select ' + item.id);
        row.insertCell().append(box);
        const name = document.createElement('th');
        name.scope = 'row';
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Open ' + item.id;
        name.append(button);
        row.append(name);
        return row;
      },
    });
  }, count);
}
const scroller = '.sg-table-scroll';
const scrollBy = (page: Page, top: number) => page.locator(scroller).evaluate((el, top) => new Promise<void>(resolve => {
  el.scrollTop += top;
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
}), top);

test.describe('virtual rows', () => {
  test('give the position of each row and hide the spacers', async ({ page }) => {
    await virtual(page);
    await expect(page.locator('table')).toHaveAttribute('aria-rowcount', '10001');
    await expect(page.locator('thead tr')).toHaveAttribute('aria-rowindex', '1');
    await expect(page.getByRole('row')).not.toHaveCount(0);
    await page.evaluate(() => window.list.scrollTo(5000));
    const button = page.getByRole('button', { name: 'Open r5000' });
    await expect(button).toBeInViewport();
    await expect(page.locator('tr', { has: button })).toHaveAttribute('aria-rowindex', '5002');
    const gap = await page.evaluate(() => {
      const row = document.querySelector('[aria-rowindex="5002"]')!;
      return row.getBoundingClientRect().top - document.querySelector('thead')!.getBoundingClientRect().bottom;
    });
    expect(Math.abs(gap)).toBeLessThan(2);
    await page.evaluate(() => window.list.scrollTo(1e9));
    await expect(page.getByRole('button', { name: 'Open r9999' })).toBeInViewport();
    await noViolations(page);
  });

  test('do not print the empty space of the other rows', async ({ page }) => {
    await virtual(page);
    await page.evaluate(() => window.list.scrollTo(5000));
    await page.emulateMedia({ media: 'print' });
    expect(await page.locator('table').evaluate(el => el.getBoundingClientRect().height)).toBeLessThan(4000);
  });

  test('keep focus during a scroll and an update', async ({ page }) => {
    await virtual(page);
    const button = page.getByRole('button', { name: 'Open r3', exact: true });
    await button.focus();
    await scrollBy(page, 50_000);
    await expect(button).toBeFocused();
    expect(await page.locator('tbody tr:not([aria-hidden])').count()).toBeLessThan(80);
    await page.evaluate(() => window.list.update(Array.from({ length: 9000 }, (_, i) => ({ id: 'r' + (8999 - i) }))));
    await expect(button).toBeFocused();
    await expect(page.locator('tr', { has: button })).toHaveAttribute('aria-rowindex', String(8999 - 3 + 2));
    const before = await page.locator(scroller).evaluate(el => el.scrollTop);
    await page.evaluate(() => window.list.update(Array.from({ length: 5000 }, (_, i) => ({ id: 'n' + i }))));
    await expect(page.locator(scroller)).toBeFocused();
    expect(await page.locator(scroller).evaluate(el => el.scrollTop)).toBe(before);
    await page.evaluate(() => window.list.update([]));
    await expect(page.locator('tbody tr')).toHaveCount(0);
  });

  test('an update keeps a click that is active, for the pointer and for the Space key', async ({ page }) => {
    await mount(page, '<div class="sg-table-scroll" tabindex="0" role="region" aria-label="Alarms"><table class="sg-table"><tbody></tbody></table></div>');
    await page.evaluate(() => {
      const rows = (round: number) => Array.from({ length: 50 }, (_, index) => ({ id: 'a' + index, round }));
      window.list = window.signal.bindVirtualRows(document.querySelector('table')!, {
        rows: rows(0),
        key: row => row.id,
        render(row) {
          const tr = document.createElement('tr');
          const button = tr.insertCell().appendChild(document.createElement('button'));
          button.textContent = `Acknowledge ${row.id}, reading ${row.round}`;
          button.onclick = () => window.calls.push(row.id);
          return tr;
        },
      });
      Object.assign(window, { refresh: (round: number) => window.list.update(rows(round)) });
    });
    const refresh = (round: number) => page.evaluate(`window.refresh(${round})`);
    const button = (round: number) => page.getByRole('button', { name: `Acknowledge a2, reading ${round}` });

    await button(0).hover();
    await page.mouse.down();
    await refresh(1);
    await refresh(2);
    await page.mouse.up();
    await expect(button(2)).toBeVisible();
    expect(await page.evaluate(() => window.calls)).toEqual(['a2']);

    await button(2).focus();
    await page.keyboard.down('Space');
    await refresh(3);
    await page.keyboard.up('Space');
    await expect(button(3)).toBeFocused();
    expect(await page.evaluate(() => window.calls)).toEqual(['a2', 'a2']);

    // A press that never ends does not stop the feed.
    await button(3).hover();
    await page.mouse.down();
    await refresh(4);
    await expect(button(4)).toBeVisible({ timeout: 3000 });
    await page.mouse.up();
  });

  test('a row can keep its element, so an open field survives an update', async ({ page }) => {
    await mount(page, '<div class="sg-table-scroll" tabindex="0" role="region" aria-label="Alarms"><table class="sg-table"><tbody></tbody></table></div>');
    await page.evaluate(() => {
      type Row = { id: string; round: number };
      const rows = (round: number, first = 0): Row[] => Array.from({ length: 50 }, (_, index) => ({ id: 'a' + (first + index), round }));
      window.list = window.signal.bindVirtualRows<Row>(document.querySelector('table')!, {
        rows: rows(0),
        key: row => row.id,
        render(row, index, current) {
          const tr = current ?? document.createElement('tr');
          if (!current) {
            tr.insertCell();
            tr.insertCell().appendChild(document.createElement('input')).setAttribute('aria-label', 'Note for ' + row.id);
          }
          tr.cells[0].textContent = `${row.id}, reading ${row.round}, place ${index}`;
          return tr;
        },
      });
      Object.assign(window, { refresh: (round: number, first: number) => window.list.update(rows(round, first)) });
    });
    const note = page.getByLabel('Note for a5', { exact: true });
    await note.fill('Fiber cut');
    await note.evaluate(element => (element as HTMLInputElement).setSelectionRange(2, 4));
    await page.evaluate('window.refresh(1, 0)');
    await expect(page.getByText('a5, reading 1, place 5')).toBeVisible();
    // The row moves up, and the element moves with it.
    await page.evaluate('window.refresh(2, 3)');
    await expect(page.getByText('a5, reading 2, place 2')).toBeVisible();
    await expect(note).toHaveValue('Fiber cut');
    await expect(note).toBeFocused();
    expect(await note.evaluate(element => (element as HTMLInputElement).selectionStart)).toBe(2);
    await page.evaluate('window.refresh(3, 20)');
    await expect(note).toHaveCount(0);
    await expect(page.locator('.sg-table-scroll')).toBeFocused();
  });

  test('warn when a table is too high for a browser', async ({ page }) => {
    const warnings: string[] = [];
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    await mount(page, '<div class="sg-table-scroll" tabindex="0" role="region" aria-label="Alarms"><table class="sg-table"><tbody></tbody></table></div>');
    await page.evaluate(() => {
      const rows = Array.from({ length: 600_000 }, (_, index) => index);
      const list = window.signal.bindVirtualRows(document.querySelector('table')!, {
        rows,
        render: row => {
          const tr = document.createElement('tr');
          tr.insertCell().textContent = String(row);
          return tr;
        },
      });
      list.update([...rows]);
    });
    expect(warnings).toEqual([
      'bindVirtualRows: 600000 rows are higher than a browser can show, so nobody can reach the last ones. Give the operator a filter or pages.',
    ]);
  });

  test('Tab reaches the next rows', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit', 'Safari moves Tab to buttons only with a system setting.');
    await virtual(page);
    await page.getByRole('button', { name: 'Open r0', exact: true }).focus();
    for (let i = 0; i < 80; i++) await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Open r40' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Open r40' })).toBeInViewport();
  });

  test('measure again when the density changes', async ({ page }) => {
    await virtual(page);
    await page.evaluate(() => window.list.scrollTo(4000));
    await page.evaluate(() => { document.documentElement.dataset.density = 'compact'; });
    await expect.poll(() => page.evaluate(() => {
      const row = document.querySelector('[aria-rowindex="4002"]');
      return row && Math.abs(row.getBoundingClientRect().top - document.querySelector('thead')!.getBoundingClientRect().bottom);
    })).toBeLessThan(2);
  });

  test('keep the selection of rows that are not in the page', async ({ page }) => {
    await virtual(page);
    await bindSelection(page);
    await page.evaluate(() => window.selection.refresh(Array.from({ length: 10_000 }, (_, i) => 'r' + i)));
    await page.getByLabel('Select r2', { exact: true }).click();
    await page.evaluate(() => window.list.scrollTo(6000));
    await page.getByLabel('Select r6001').click({ modifiers: ['Shift'] });
    expect(await page.evaluate(() => window.selection.selected().length)).toBe(6000);
    await page.evaluate(() => window.list.scrollTo(3000));
    await expect(page.getByLabel('Select r3000')).toBeChecked();
    await page.getByLabel('Select all').click();
    expect(await page.evaluate(() => [window.selection.selected().length, window.calls.length])).toEqual([10_000, 3]);
  });

  test('stay fast with 10,000 rows', async ({ page }) => {
    await virtual(page, 1);
    const result = await page.evaluate(async () => {
      const table = document.querySelector('table')!;
      const scroll = document.querySelector<HTMLElement>('.sg-table-scroll')!;
      window.list.dispose();
      const rows = Array.from({ length: 10_000 }, (_, index) => index);
      const start = performance.now();
      const list = window.signal.bindVirtualRows(table, {
        rows,
        render(value) {
          const row = document.createElement('tr');
          for (let i = 0; i < 6; i++) row.insertCell().textContent = `Value ${value} ${i}`;
          return row;
        },
      });
      void scroll.offsetHeight;
      const first = performance.now() - start;
      const steps: number[] = [];
      let most = 0;
      for (let i = 0; i < 60; i++) {
        await new Promise(requestAnimationFrame);
        const begin = performance.now();
        scroll.scrollTop += 700;
        scroll.dispatchEvent(new Event('scroll'));
        void scroll.offsetHeight;
        steps.push(performance.now() - begin);
        most = Math.max(most, table.tBodies[0].rows.length);
      }
      list.dispose();
      steps.sort((a, b) => a - b);
      return { first, median: steps[30], p95: steps[56], most };
    });
    test.info().annotations.push({ type: 'measurement', description: JSON.stringify(result) });
    expect(result.most).toBeLessThan(80);
    expect(result.first).toBeLessThan(100);
    // The median is stable on a busy machine. One slow step is not a failure of the table.
    expect(result.median).toBeLessThan(16);
  });
});

for (const timezoneId of ['America/New_York', 'Asia/Riyadh']) {
  test.describe('time range in ' + timezoneId, () => {
    test.use({ timezoneId });
    // The clocks in New York change at 07:00 UTC on this day. 02:30 does not exist there.
    const now = Date.UTC(2026, 2, 8, 8, 0, 20);
    const bind = async (page: Page) => {
      await mount(page, markup('Time Range'));
      await page.evaluate(nowMs => {
        window.range = window.signal.bindTimeRange(document.querySelector('.sg-time-range')!, {
          nowMs, maxMs: 24 * 3_600_000, onChange: range => window.calls.push(range),
        });
      }, now);
    };
    const value = (page: Page) => page.evaluate(() => window.range.value());

    test('applies presets and typed values in UTC', async ({ page }) => {
      await bind(page);
      const start = page.getByLabel('Start');
      const end = page.getByLabel('End');
      expect(await value(page)).toEqual({ startMs: now - 3_600_000, endMs: now });
      await expect(start).toHaveValue('2026-03-08T07:00:20');
      await page.getByRole('button', { name: '24 hours' }).click();
      await expect(page.getByRole('button', { name: '24 hours' })).toHaveAttribute('aria-pressed', 'true');
      await expect(start).toHaveValue('2026-03-07T08:00:20');
      await start.fill('2026-03-08T02:30');
      await start.press('Enter');
      expect(await value(page)).toEqual({ startMs: Date.UTC(2026, 2, 8, 2, 30), endMs: now });
      await expect(page.locator('[aria-pressed="true"]')).toHaveCount(0);
      await end.fill('2026-03-08T07:30');
      await page.getByRole('button', { name: 'Apply' }).click();
      expect(await value(page)).toEqual({ startMs: Date.UTC(2026, 2, 8, 2, 30), endMs: Date.UTC(2026, 2, 8, 7, 30) });
      expect(await page.evaluate(() => window.calls.length)).toBe(3);
    });

    test('names a problem and keeps the last valid range', async ({ page }) => {
      await bind(page);
      const start = page.getByLabel('Start');
      const end = page.getByLabel('End');
      const apply = page.getByRole('button', { name: 'Apply' });
      const valid = await value(page);
      await end.fill('2026-03-08T09:00');
      await expect(page.getByRole('alert')).toBeEmpty();
      await apply.click();
      await expect(page.getByRole('alert')).toHaveText('The end is after the newest evidence. Enter 2026-03-08 08:00 UTC or earlier.');
      await expect(end).toHaveAttribute('aria-invalid', 'true');
      await expect(end).toHaveAccessibleDescription(/newest evidence/);
      await expect(start).not.toHaveAttribute('aria-invalid');
      await noViolations(page);
      await end.fill('2026-03-08T08:00');
      await expect(page.getByRole('alert')).toBeEmpty();
      await expect(end).not.toHaveAttribute('aria-describedby');
      await start.fill('');
      await apply.click();
      await expect(start).toHaveAccessibleDescription(/is missing/);
      await start.fill('2026-03-01T08:00');
      await apply.click();
      await expect(start).toHaveAccessibleDescription('The range is too long. Enter a range of 1 day or less.');
      await start.fill('2026-03-08T08:00');
      await end.fill('2026-03-08T07:00');
      await apply.click();
      await expect(end).toHaveAccessibleDescription(/not after the start/);
      expect(await value(page)).toEqual(valid);
      expect(await page.evaluate(() => window.calls)).toEqual([]);
    });

    test('moves a preset with the evidence, but not a typed range or a draft', async ({ page }) => {
      await bind(page);
      const start = page.getByLabel('Start');
      const later = (minutes: number) => page.evaluate(nowMs => window.range.update({ nowMs }), now + minutes * 60_000);
      await later(5);
      expect(await value(page)).toEqual({ startMs: now - 55 * 60_000, endMs: now + 5 * 60_000 });
      await expect(start).toHaveValue('2026-03-08T07:05:20');
      await start.fill('2026-03-08T06:00');
      await later(6);
      await expect(start).toHaveValue('2026-03-08T06:00');
      await start.press('Enter');
      const typed = await value(page);
      expect(typed).toEqual({ startMs: Date.UTC(2026, 2, 8, 6), endMs: Date.UTC(2026, 2, 8, 8, 5, 20) });
      await later(30);
      expect(await value(page)).toEqual(typed);
      await page.evaluate(() => window.range.update({ value: null }));
      expect(await value(page)).toBeNull();
      await expect(start).toHaveValue('');
      expect(await page.evaluate(() => window.calls.length)).toBe(1);
    });
  });
}

test.describe('time range', () => {
  const now = Date.UTC(2026, 0, 15, 10, 5);
  /** A form of a server that wrote two times and pressed no preset. */
  async function bind(page: Page, start: string, end: string) {
    const times = [start, end];
    const range = markup('Time Range').replace(' aria-pressed="true"', '').replaceAll('step="60"', () => `step="60" value="${times.shift()}"`);
    await mount(page, `<form>${range}<button type="reset">Reset</button></form>`);
    await page.evaluate(nowMs => {
      window.range = window.signal.bindTimeRange(document.querySelector('.sg-time-range')!, {
        nowMs, maxMs: 24 * 3_600_000, onChange: range => window.calls.push(range),
      });
    }, now);
  }
  test('form data retains sub-minute ranges', async ({ page }) => {
    await bind(page, '', '');
    const times = { startMs: now - 50125, endMs: now - 5000 };
    const submitted = await page.evaluate(range => {
      window.range.update({ value: range });
      const form = document.querySelector('form')!;
      const inputs = form.querySelectorAll('input');
      inputs.forEach((input, index) => { input.name = String(index); });
      return { valid: form.checkValidity(), times: [...new FormData(form).values()].map(v => Date.parse(v + 'Z')) };
    }, times);
    expect(submitted).toEqual({ valid: true, times: [times.startMs, times.endMs] });
  });

  const value = (page: Page) => page.evaluate(() => window.range.value());

  test('starts with the times that the server wrote', async ({ page }) => {
    await bind(page, '2026-01-15T07:00', '2026-01-15T08:30');
    const written = { startMs: Date.UTC(2026, 0, 15, 7), endMs: Date.UTC(2026, 0, 15, 8, 30) };
    const start = page.getByLabel('Start');
    expect(await value(page)).toEqual(written);
    await expect(start).toHaveValue('2026-01-15T07:00');
    await page.getByRole('button', { name: '15 min' }).click();
    await expect(start).toHaveValue('2026-01-15T09:50');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(start).toHaveValue('2026-01-15T07:00');
    await expect.poll(() => page.evaluate(() => window.calls.length)).toBe(2);
    expect(await value(page)).toEqual(written);

    // These times are the same as the preset of one hour, so they move with the evidence.
    await bind(page, '2026-01-15T09:05', '2026-01-15T10:05');
    await expect(page.getByRole('button', { name: '1 hour' })).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(nowMs => window.range.update({ nowMs }), now + 60_000);
    await expect(start).toHaveValue('2026-01-15T09:06');
  });

  test('keeps a text of the server that is not a range', async ({ page }) => {
    await bind(page, '2026-01-15T09:00', '2026-01-15T08:30');
    const end = page.getByLabel('End');
    const valid = () => page.evaluate(() => document.querySelector('form')!.checkValidity());
    await expect(end).toHaveValue('2026-01-15T08:30');
    await expect(page.getByRole('alert')).toBeEmpty();
    expect(await value(page)).toBeNull();
    expect(await valid()).toBe(false);
    await expect(page.getByRole('alert')).toContainText('not after the start');
    await end.fill('2026-01-15T09:30');
    await end.press('Enter');
    expect(await value(page)).toEqual({ startMs: Date.UTC(2026, 0, 15, 9), endMs: Date.UTC(2026, 0, 15, 9, 30) });
    // The next line of a script sees the wrong text again, and a problem with it.
    expect(await page.evaluate(() => {
      const form = document.querySelector('form')!;
      form.reset();
      return form.checkValidity();
    })).toBe(false);
    await expect(end).toHaveValue('2026-01-15T08:30');
    await expect.poll(() => value(page)).toBeNull();
    expect(await valid()).toBe(false);
  });

  test('does not move a typed range that is equal to a preset', async ({ page }) => {
    await bind(page, '', '');
    const start = page.getByLabel('Start');
    await start.fill('2026-01-15T09:05');
    await page.getByLabel('End').fill('2026-01-15T10:05');
    await start.press('Enter');
    await expect(page.locator('[aria-pressed="true"]')).toHaveCount(0);
    await page.evaluate(nowMs => window.range.update({ nowMs }), now + 60_000);
    await expect(start).toHaveValue('2026-01-15T09:05');
  });

  test('explains a preset that is too long until the limit changes', async ({ page }) => {
    await bind(page, '', '');
    const update = (change: object) => page.evaluate(change => window.range.update(change), change);
    const long = page.getByRole('button', { name: '24 hours' });
    await long.evaluate(button => { button.dataset.minutes = '2880'; });
    await long.click();
    await expect(page.getByRole('alert')).toHaveText('The range is too long. Enter a range of 1 day or less.');
    await update({ nowMs: now + 60_000 });
    await expect(page.getByRole('alert')).toHaveText('The range is too long. Enter a range of 1 day or less.');
    await update({ maxMs: 36 * 3_600_000 });
    await expect(page.getByRole('alert')).toHaveText('The range is too long. Enter a range of 36 hours or less.');
    await update({ messages: { 'too-long': 'Der Zeitraum ist zu lang.' } });
    await expect(page.getByRole('alert')).toHaveText('Der Zeitraum ist zu lang.');
    await update({ maxMs: 48 * 3_600_000 });
    await expect(page.getByRole('alert')).toBeEmpty();
    expect(await page.evaluate(() => window.calls)).toEqual([]);
  });

  test('explains the problem that a range has now', async ({ page }) => {
    await bind(page, '', '');
    const problem = page.getByRole('alert');
    const [start, end] = [page.getByLabel('Start'), page.getByLabel('End')];
    const reading = (minutes: number) => page.evaluate(nowMs => window.range.update({ nowMs }), now + minutes * 60_000);
    // This range is too long, and its end is after the newest evidence.
    await start.fill('2026-01-12T10:00');
    await end.fill('2026-01-15T10:07');
    await end.press('Enter');
    await expect(problem).toHaveText('The end is after the newest evidence. Enter 2026-01-15 10:05 UTC or earlier.');
    await reading(1);
    await expect(problem).toHaveText('The end is after the newest evidence. Enter 2026-01-15 10:05 UTC or earlier.');
    // A replay goes back, so the first time is not correct any more.
    await reading(-3);
    await expect(problem).toHaveText('The end is after the newest evidence. Enter 2026-01-15 10:02 UTC or earlier.');
    await reading(2);
    await expect(problem).toHaveText('The range is too long. Enter a range of 1 day or less.');
    await expect(start).toHaveAttribute('aria-invalid', 'true');
    await expect(end).not.toHaveAttribute('aria-invalid');

    // The operator is in the middle of a date. A different problem waits until they apply it.
    await start.fill('');
    await reading(3);
    await expect(problem).toHaveText('The range is too long. Enter a range of 1 day or less.');
    await end.press('Enter');
    await expect(problem).toHaveText('A date or time is missing. Enter the complete start and end in UTC.');
  });
});

test.describe('event log', () => {
  async function bind(page: Page, limit = 100) {
    await mount(page, markup('Event Log'));
    await page.evaluate(limit => {
      window.log = window.signal.bindEventLog(document.querySelector('.sg-log')!, { limit });
    }, limit);
  }
  const append = (page: Page, from: number, count: number) => page.evaluate(([from, count]) => new Promise<void>(resolve => {
    window.log.append(Array.from({ length: count }, (_, i) => ({
      id: 'e' + (from + i), atMs: Date.UTC(2026, 0, 15, 10, 0, from + i), source: 'north-07', severity: 'major' as const,
      message: 'Event ' + (from + i) + ' text'.repeat((from + i) % 40),
    })));
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  }), [from, count]);
  const log = (page: Page) => page.locator('[role="log"]');
  const fromEnd = (page: Page) => log(page).evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight);
  const wait = (page: Page) => page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));

  test('writes text and ignores a known entry', async ({ page }) => {
    await bind(page);
    await page.evaluate(() => {
      const entry = { id: '1', atMs: Date.UTC(2026, 0, 15, 23, 59, 58), severity: 'critical', message: '<img src=x>' } as const;
      window.log.append([entry, entry]);
      window.log.append([entry]);
    });
    await expect(page.locator('li')).toHaveCount(1);
    await expect(page.locator('li')).toHaveText(/^Jan 15.* 23:59:58 Critical <img src=x>$/);
    await expect(page.locator('time')).toHaveAttribute('datetime', '2026-01-15T23:59:58.000Z');
    await expect(page.evaluate(() => window.log.append([{ id: '2', atMs: NaN, message: '' }]))).rejects.toThrow('has no valid atMs');
  });

  test('keeps its columns when an entry has no severity or no source', async ({ page }) => {
    await bind(page);
    await page.evaluate(() => {
      const entry = { atMs: Date.UTC(2026, 0, 5, 9), message: 'Link down.' };
      window.log.append([
        { ...entry, id: '1', severity: 'indeterminate', source: 'north-07' }, { ...entry, id: '2', source: 'north-07' }, { ...entry, id: '3' },
      ]);
    });
    await expect(page.locator('li')).toHaveCount(3);
    const starts = (part: string) => page.locator(part).evaluateAll(nodes => [...new Set(nodes.map(node => node.getBoundingClientRect().x))]);
    expect(await starts('.sg-log-message')).toHaveLength(1);
    expect(await starts('.sg-log-source')).toHaveLength(1);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });

  for (const anchoring of ['none', 'auto']) {
    test(`keeps the entry in view with overflow-anchor ${anchoring}`, async ({ page }) => {
      await bind(page);
      await log(page).evaluate((el, value) => el.style.setProperty('overflow-anchor', value), anchoring);
      await append(page, 0, 100);
      // A font that loads later would change the height of the entries during the measurement.
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await wait(page);
      expect(await fromEnd(page)).toBeLessThan(2);
      const entry = page.locator('li', { hasText: 'Event 70' });
      await log(page).evaluate(el => {
        const item = el.querySelectorAll('li')[70] as HTMLElement;
        el.scrollTop += item.getBoundingClientRect().top - el.getBoundingClientRect().top;
      });
      await wait(page);
      const top = () => entry.evaluate(el => el.getBoundingClientRect().top);
      const before = await top();
      for (const [from, count] of [[100, 1], [101, 20], [121, 30]]) {
        await append(page, from, count);
        expect(Math.abs(await top() - before)).toBeLessThan(2);
      }
      await expect(page.locator('li')).toHaveCount(100);
      await expect(log(page)).toHaveAttribute('aria-live', 'off');
      const button = page.getByRole('button', { name: '51 new events' });
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toBeHidden();
      await expect(log(page)).toBeFocused();
      expect(await fromEnd(page)).toBeLessThan(2);
      await append(page, 151, 1);
      expect(await fromEnd(page)).toBeLessThan(2);
      await expect(page.locator('[data-follow]')).toBeHidden();
    });
  }

  test('writes a burst in one frame and gives a screen reader only the number', async ({ page }) => {
    await bind(page, 500);
    await append(page, 0, 1);
    await expect(log(page)).toHaveAttribute('aria-live', 'polite');
    await append(page, 1, 1000);
    await expect(page.locator('li')).toHaveCount(500);
    await expect(page.locator('li').last()).toContainText('Event 1000');
    await expect(log(page)).toHaveAttribute('aria-live', 'off');
    await expect(page.locator('.sg-log-summary')).toHaveText('1,001 new events');
    await append(page, 1001, 1);
    await expect(log(page)).toHaveAttribute('aria-live', 'polite');
    await append(page, 1, 5);
    await expect(page.locator('li').last()).toContainText('Event 1001');
    await page.evaluate(() => window.log.clear());
    await expect(page.locator('li')).toHaveCount(0);
    await page.evaluate(() => window.log.dispose());
    await expect(page.locator('.sg-log-summary')).toHaveCount(0);
  });

  test('shows the newest entry when a closed panel opens', async ({ page }) => {
    await bind(page);
    await page.evaluate(() => { document.querySelector<HTMLElement>('.sg-log')!.hidden = true; });
    await append(page, 0, 60);
    await page.evaluate(() => { document.querySelector<HTMLElement>('.sg-log')!.hidden = false; });
    await expect.poll(() => fromEnd(page)).toBeLessThan(2);
  });
});
