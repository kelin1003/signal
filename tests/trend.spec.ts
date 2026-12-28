import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type {} from '@signal/ui/trend';
import type { TrendModel, TrendSelection } from '@signal/ui';

const minute = 60_000;
const start = Date.UTC(2026, 0, 15, 10);
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; require-trusted-types-for 'script'";

const readings = (values: (number | null)[], step = minute, from = start) =>
  values.map((value, index) => ({ atMs: from + index * step, value }));
const latency = { label: 'Latency', unit: 'ms' };
const live: TrendModel = { ...latency, threshold: 80, samples: readings([32, 36, null, 84, 91, 88]) };
const longer: TrendModel = { ...live, samples: readings([32, 36, null, 84, 91, 88, 70]) };

declare global {
  interface Window { selections: TrendSelection[]; errors: string[]; logged: string[] }
}

/** A page with a strict policy, one element and the package styles. */
async function open(page: Page, model?: TrendModel, attributes = '') {
  await page.route('**/trend-fixture', route => route.fulfill({
    contentType: 'text/html',
    headers: { 'content-security-policy': policy },
    body: `<!doctype html><html lang="en" ${attributes}><title>Trend</title>
      <link rel="stylesheet" href="/ui/styles.css"><main class="sg-card"><h1>Trend</h1><sg-trend></sg-trend></main>
      <script type="module" src="/ui/trend.js"></script></html>`,
  }));
  await page.goto('/trend-fixture');
  await page.evaluate(() => customElements.whenDefined('sg-trend'));
  await page.evaluate(() => {
    const trend = document.querySelector('sg-trend')!;
    Object.assign(window, { selections: [], errors: [] });
    trend.addEventListener('sg-trend-select', event => window.selections.push(event.detail));
    trend.addEventListener('sg-trend-error', event => window.errors.push(event.detail.message));
  });
  if (model) await assign(page, model);
}

const assign = (page: Page, model: TrendModel) =>
  page.evaluate(value => { document.querySelector('sg-trend')!.model = value; }, model);
const selectedAt = (page: Page) => page.evaluate(() => document.querySelector('sg-trend')!.selectedAt);
const plot = (page: Page) => page.getByRole('slider', { name: 'Inspect Latency' });
const reading = (page: Page) => page.locator('.sg-trend-controls');

test('an update keeps the selected time, and follows the latest only from the latest', async ({ page }) => {
  await open(page, live);
  await expect(reading(page)).toContainText('10:05 UTC · 88 ms');
  await assign(page, longer);
  await expect(reading(page)).toContainText('10:06 UTC · 70 ms');

  const previous = page.getByRole('button', { name: 'Previous reading' });
  for (let i = 0; i < 3; i++) await previous.click();
  await expect(reading(page)).toContainText('10:03 UTC · 84 ms');
  await assign(page, { ...live, samples: readings([32, 36, null, 84, 91, 88, 70, 72]) });
  await expect(reading(page)).toContainText('10:03 UTC · 84 ms');

  await assign(page, { ...live, samples: readings([88, 70], minute, start + 5 * minute) });
  await expect(reading(page)).toContainText('10:05 UTC · 88 ms');
  await page.getByRole('button', { name: 'Next reading' }).click();
  await assign(page, { ...live, samples: readings([88, 70, 71], minute, start + 5 * minute) });
  await expect(reading(page)).toContainText('10:07 UTC · 71 ms');
});

test('an update keeps the keyboard focus and the same controls', async ({ page }) => {
  await open(page, live);
  const previous = page.getByRole('button', { name: 'Previous reading' });
  await previous.focus();
  const handle = await previous.elementHandle();
  await assign(page, longer);
  await expect(previous).toBeFocused();
  expect(await handle!.evaluate(element => element.isConnected && element === document.activeElement)).toBe(true);

  await plot(page).focus();
  await assign(page, live);
  await expect(plot(page)).toBeFocused();
  await assign(page, { ...live, unit: '' });
  await expect(page.getByText('Chart unavailable')).toBeFocused();
  await assign(page, live);
  await expect(plot(page)).toBeFocused();
});

test('the live region speaks only for the operator', async ({ page }) => {
  await open(page, live);
  const region = page.locator('sg-trend [aria-live]');
  await expect(region).toHaveText('');
  await assign(page, longer);
  await expect(region).toHaveText('');
  await page.getByRole('button', { name: 'Previous reading' }).click();
  await expect(region).toHaveText('10:05 UTC · 88 ms');
  // The slider announces its own value.
  await plot(page).press('ArrowLeft');
  await expect(region).toHaveText('10:05 UTC · 88 ms');
});

test('an invalid model shows its cause to the developer and recovers', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.logged = [];
    console.error = (error: Error) => window.logged.push(error.message);
  });
  const { samples } = live;
  await assign(page, { ...live, samples: [samples![0], samples![2], samples![1]] });
  await expect(page.locator('sg-trend')).toHaveText('Chart unavailable. Check the readings and time range.');
  const errors = await page.evaluate(() => window.errors);
  expect(errors).toEqual([expect.stringMatching(/^sg-trend: samples\[2\]\.atMs is \d+, which is not after .*Sort the samples/)]);
  expect(await page.evaluate(() => window.logged)).toEqual(errors);
  await assign(page, live);
  await expect(reading(page)).toContainText('88 ms');
  await page.evaluate(() => { document.querySelector('sg-trend')!.selectedAt = NaN; });
  expect(await page.evaluate(() => window.errors.at(-1))).toContain('selectedAt is NaN');
  await expect(reading(page)).toContainText('88 ms');
});

test('few samples have markers, many samples have one line for each series', async ({ page }) => {
  await open(page, live);
  await expect(page.locator('[data-point]')).toHaveCount(5);
  await expect(page.locator('[data-series]')).toHaveCount(2);
  const values: (number | null)[] = Array.from({ length: 1440 }, (_, i) => i % 9);
  values[700] = values[702] = null;
  values[900] = 400;
  await assign(page, { ...live, samples: readings(values) });
  await expect(page.locator('[data-point]')).toHaveCount(0);
  await expect(page.locator('[data-series]')).toHaveCount(1);
  const box = await page.locator('[data-isolated]').evaluate(element => (element as SVGPathElement).getAttribute('d'));
  expect(box?.match(/M/g)).toHaveLength(1);
  const line = await page.locator('[data-series]').getAttribute('d');
  expect(line?.match(/M/g)).toHaveLength(2);
  const heights = line!.match(/ [\d.]+(?= |$)/g)!.map(Number);
  // The spike of 400 is the highest point and the axis ends at 400.
  expect(Math.min(...heights)).toBeCloseTo(14, 0);
});

test('10,000 samples for four series stay usable', async ({ page }) => {
  await open(page);
  const { render, select } = await page.evaluate(() => {
    const trend = document.querySelector('sg-trend')!;
    const series = ['a', 'b', 'c', 'd'].map((label, k) => ({
      label, samples: Array.from({ length: 10_000 }, (_, i) => ({
        atMs: i * 1000, value: i % 500 === 0 ? null : 100 * k + (i * 7919 % 83),
      })),
    }));
    const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
    const measure = (action: () => void) => {
      const from = performance.now();
      action();
      return performance.now() - from;
    };
    const model = { label: 'Latency', unit: 'ms', series };
    const render = median(Array.from({ length: 9 }, () => measure(() => { trend.model = { ...model }; })));
    const next = trend.querySelector<HTMLButtonElement>('button')!;
    const select = median(Array.from({ length: 41 }, () => measure(() => next.click())));
    return { render, select };
  });
  test.info().annotations.push({ type: 'trend', description: `render ${render} ms, selection ${select} ms` });
  // The goals are 50 ms and 4 ms. The limits leave room for a busy test machine.
  expect(render).toBeLessThan(150);
  expect(select).toBeLessThan(12);
  await expect(page.locator('[data-series]')).toHaveCount(4);
});

test('the value axis has round ticks, and zero only when it has a meaning', async ({ page }) => {
  const ticks = () => page.locator('sg-trend svg text[text-anchor="end"]').allTextContents();
  await open(page, { ...latency, samples: readings([10, 110]) });
  expect(await ticks()).toEqual(['0', '50', '100', '150']);
  await expect(page.locator('[data-threshold]')).toHaveCount(0);
  await expect(page.locator('.sg-trend-legend')).toHaveText('Latency (ms)');
  await assign(page, { ...latency, domain: 'data', samples: readings([99.82, 99.99]) });
  expect(await ticks()).toEqual(['99.80', '99.85', '99.90', '99.95', '100.00']);
  await assign(page, { ...latency, domain: [50, 100], threshold: 80, samples: readings([60, 200]) });
  expect(await ticks()).toEqual(['60', '80', '100']);
  await expect(page.locator('.sg-trend-legend')).toContainText('Threshold 80 ms');
});

test('several series differ in color and pattern, and the reading lists each one', async ({ page }) => {
  await open(page, {
    ...latency,
    series: ['North', 'East', 'South', 'West'].map((label, index) => ({
      label, samples: readings([1, 2, 3].map(value => value + index), minute, start + (index === 1 ? minute / 2 : 0)),
    })),
  });
  const styles = await page.locator('[data-series]').evaluateAll(lines =>
    lines.map(line => [getComputedStyle(line).stroke, getComputedStyle(line).strokeDasharray]));
  expect(styles).toHaveLength(4);
  for (const kind of [0, 1]) expect(new Set(styles.map(style => style[kind])).size).toBe(4);
  const swatches = await page.locator('.sg-trend-legend [data-line]').evaluateAll(items =>
    items.map(item => getComputedStyle(item, '::before').background));
  expect(new Set(swatches).size).toBe(4);
  // The East series has other times. It has no value at the time of the other series.
  await plot(page).press('ArrowLeft');
  const text = '10:02:00 UTC · North 3 ms · East Missing · South 5 ms · West 6 ms';
  await expect(plot(page)).toHaveAttribute('aria-valuetext', text);
  expect(await page.evaluate(() => window.selections)).toEqual([{ atMs: start + 2 * minute, values: [3, null, 5, 6] }]);
});

for (const direction of ['ltr', 'rtl']) {
  test(`the keyboard moves in the visual direction on a page with ${direction}`, async ({ page }) => {
    await open(page, { ...live, samples: readings(Array.from({ length: 480 }, (_, i) => i)) }, `dir="${direction}"`);
    const slider = plot(page);
    const cursor = () => page.locator('.sg-trend-cursor').boundingBox().then(box => box!.x);
    const index = () => slider.inputValue().then(Number);
    await slider.focus();
    const right = await cursor();
    await page.keyboard.press('Home');
    expect(await index()).toBe(0);
    const left = await cursor();
    expect(left).toBeLessThan(right);
    await page.keyboard.press('ArrowRight');
    expect(await index()).toBe(1);
    expect(await cursor()).toBeGreaterThan(left);
    await page.keyboard.press('ArrowLeft');
    expect(await index()).toBe(0);
    await page.keyboard.press('PageUp');
    expect(await index()).toBeGreaterThan(10);
    await page.keyboard.press('PageDown');
    expect(await index()).toBe(0);
    expect(await selectedAt(page)).toBe(start);
    await page.keyboard.press('End');
    expect(await index()).toBe(479);
    expect(await selectedAt(page)).toBeNull();
    // The value labels stay at the left of the plot.
    const label = await page.locator('sg-trend svg text[text-anchor="end"]').last().boundingBox();
    expect(label!.x + label!.width).toBeLessThan(left);
    await expect(page.locator('.sg-trend-range + svg')).not.toHaveCSS('outline-style', 'none');
  });
}

test('a click and a drag select the nearest reading and send events', async ({ page }) => {
  await open(page, live);
  const box = (await page.locator('.sg-trend-graph').boundingBox())!;
  await page.locator('.sg-trend-graph').scrollIntoViewIfNeeded();
  const y = box.y + 60;
  await page.mouse.click(box.x + 45, y);
  await expect(reading(page)).toContainText('10:00 UTC · 32 ms');
  await expect(plot(page)).toBeFocused();
  await page.mouse.move(box.x + 45, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, y, { steps: 4 });
  // The pointer can leave the plot during a drag.
  await page.mouse.move(box.x + box.width - 2, y + 400, { steps: 6 });
  await page.mouse.up();
  await expect(reading(page)).toContainText('10:05 UTC · 88 ms');
  const selections = await page.evaluate(() => window.selections);
  expect(selections.map(item => item.atMs)).toEqual([0, 1, 2, 3, 4, 5].map(count => start + count * minute));
  expect(selections[2].values).toEqual([null]);
  await expect(page.locator('.sg-trend-graph')).toHaveCSS('touch-action', /pan-y/);
});

test('a vertical touch does not change the selection', async ({ page }) => {
  await open(page, live);
  const selections = await page.evaluate(() => {
    const graph = document.querySelector<HTMLElement>('.sg-trend-graph')!;
    graph.setPointerCapture = () => {};
    const { left, top } = graph.getBoundingClientRect();
    const send = (type: string, x: number, y: number) => graph.dispatchEvent(new PointerEvent(type, {
      pointerType: 'touch', isPrimary: true, clientX: left + x, clientY: top + y,
    }));
    send('pointerdown', 50, 20);
    send('pointermove', 58, 60);
    send('pointercancel', 58, 60);
    const vertical = window.selections.length;
    send('pointerdown', 50, 20);
    send('pointermove', 80, 24);
    send('pointerup', 80, 24);
    return [vertical, window.selections.length];
  });
  expect(selections).toEqual([0, 1]);
});

test('the application selects a time without an event', async ({ page }) => {
  await open(page);
  await page.evaluate(at => { document.querySelector('sg-trend')!.selectedAt = at; }, start + 61_000);
  await assign(page, live);
  await expect(reading(page)).toContainText('10:01 UTC · 36 ms');
  expect(await selectedAt(page)).toBe(start + minute);
  await page.evaluate(() => { document.querySelector('sg-trend')!.selectedAt = null; });
  await expect(reading(page)).toContainText('10:05 UTC · 88 ms');
  expect(await page.evaluate(() => window.selections)).toEqual([]);
});

test('all text follows the model, and an empty period has no axis', async ({ page }) => {
  await open(page);
  await page.evaluate(({ samples }) => {
    const messages = {
      missing: 'Fehlt', threshold: 'Grenze', previous: 'Zurück', next: 'Weiter',
      inspect: (label: string) => `${label} prüfen`, empty: (period: string) => `Leer: ${period}`,
    };
    document.querySelector('sg-trend')!.model = {
      label: 'Verlust', unit: '%', threshold: 1.5, locale: 'de', timeZone: 'Europe/Berlin', samples, messages,
    };
  }, { samples: readings([1.25, null]) });
  await expect(page.locator('.sg-trend-legend')).toContainText('Grenze 1,5 %');
  await expect(page.getByRole('slider', { name: 'Verlust prüfen' })).toHaveAttribute('aria-valuetext', '11:01 Europe/Berlin · Fehlt');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(reading(page)).toContainText('11:00 Europe/Berlin · 1,25 %');
  await assign(page, { ...latency, samples: readings([null, null]) });
  await expect(page.locator('sg-trend')).toHaveText('No readings for this period (10:00–10:01 UTC)');
  await expect(page.locator('sg-trend svg')).toHaveCount(0);
});

test('a second copy of the module warns and changes nothing', async ({ page }) => {
  const warnings: string[] = [];
  const failures: string[] = [];
  page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
  page.on('pageerror', error => failures.push(error.message));
  await open(page, live);
  const same = await page.evaluate(async () => {
    const first = customElements.get('sg-trend');
    const copy = '/ui/trend.js?copy';
    await import(copy);
    await import(copy);
    return first === customElements.get('sg-trend');
  });
  expect(same).toBe(true);
  await expect.poll(() => warnings.filter(text => text.includes('second copy'))).toHaveLength(1);
  expect(failures).toEqual([]);
});

test('time labels show the date after midnight and never overlap', async ({ page }) => {
  await open(page);
  const from = Date.UTC(2026, 3, 29, 19, 13);
  for (const width of [320, 700, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [count, step] of [[6, minute], [30, minute], [1440, minute], [900, 60 * minute], [3000, 1000], [40, 7 * minute]]) {
      for (const locale of ['en-GB', 'de', 'ar-EG']) {
        await assign(page, { ...latency, locale, timeZone: 'Asia/Kolkata', samples: readings(Array(count).fill(5), step, from) });
        const boxes = await page.locator('sg-trend svg text[text-anchor="middle"]').evaluateAll(items =>
          items.map(item => item.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
        expect(boxes.length).toBeGreaterThan(0);
        for (let i = 1; i < boxes.length; i++) expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right);
        expect(boxes.at(-1)!.right).toBeLessThanOrEqual(width);
        expect(boxes[0].left).toBeGreaterThanOrEqual(0);
      }
    }
  }
  await assign(page, { ...latency, timeZone: 'Asia/Kolkata', samples: readings(Array(1440).fill(5), minute, from) });
  await expect(page.locator('sg-trend svg text[text-anchor="middle"]').first()).toContainText('30 Apr');
});

test('the chart is accessible and fits in each mode', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', message => { if (/Content.Security|TrustedHTML|Refused/i.test(message.text())) problems.push(message.text()); });
  const series = ['Primary link', 'Backup link'].map((label, index) => ({ label, samples: readings([1, 2, 3].map(value => value + index)) }));
  for (const attributes of ['', 'dir="rtl"', 'data-theme="dark"', 'data-contrast="more"', 'data-density="compact"']) {
    await open(page, { ...latency, threshold: 2, series }, attributes);
    await page.setViewportSize({ width: 320, height: 800 });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(issue => issue.id)).toEqual([]);
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await expect(page.locator('sg-trend svg text').first()).toHaveCSS('font-size', '22px');
    // The larger text needs a new plot, although the width is the same.
    await expect.poll(() => page.locator('sg-trend svg').evaluate(svg => svg.getAttribute('viewBox'))).toMatch(/ 203$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  expect(problems).toEqual([]);
});

test('forced colors keep each line and its pattern', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright emulates forced colors with a system palette in Chromium.');
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page, { ...latency, series: ['a', 'b'].map(label => ({ label, samples: readings([1, 2, 3]) })) });
  const strokes = await page.locator('[data-series]').evaluateAll(lines => lines.map(line => getComputedStyle(line).stroke));
  const text = await page.locator('sg-trend svg text').first().evaluate(item => getComputedStyle(item).fill);
  expect(strokes).toEqual([text, text]);
});
