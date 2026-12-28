import { test, expect, type Page } from '@playwright/test';

async function demo(page: Page, name: string, mode = 'overview') {
  await page.goto('/storybook/iframe.html?viewMode=story&embed=demo&id=components-' + name + '--' + mode);
  const example = page.locator('#storybook-root .demo');
  await expect(example).toBeVisible();
  return example;
}

test('severity keeps its rank without color', async ({ page, browserName }) => {
  const example = await demo(page, 'severity');
  await expect(example.locator('.sg-severity')).toHaveText(['Critical', 'Major', 'Minor', 'Warning', 'Indeterminate', 'Cleared']);
  const signs = () => example.locator('.sg-severity').evaluateAll(labels =>
    labels.map(label => getComputedStyle(label, '::before').backgroundImage));
  expect(new Set((await signs()).slice(0, 5)).size).toBe(5);
  if (browserName === 'chromium') {
    await page.emulateMedia({ forcedColors: 'active' });
    expect(new Set((await signs()).slice(0, 5)).size).toBe(5);
  }
  const failure = await demo(page, 'severity', 'failure');
  await expect(failure.locator('.sg-severity')).toHaveText('Severity unknown');
});

test('each field has the height of its density in each engine', async ({ page }) => {
  for (const name of ['text-input', 'select', 'combobox', 'search', 'filter', 'time-range']) {
    const example = await demo(page, name);
    for (const [density, height] of [['comfortable', 40], ['compact', 32]] as const) {
      await page.evaluate(density => { document.documentElement.dataset.density = density; }, density);
      const heights = await example.locator('input:not([type=hidden]), select').evaluateAll(fields => fields.map(field => field.getBoundingClientRect().height));
      expect(new Set(heights), `${name}, ${density}`).toEqual(new Set([height]));
    }
  }
});

test('a failed note keeps the text and can be sent again', async ({ page }) => {
  const example = await demo(page, 'text-area', 'failure');
  const note = example.getByRole('textbox', { name: 'Handover note' });
  await expect(note).toHaveAttribute('aria-invalid', 'true');
  await expect(note).toHaveValue(/North 07/);
  await expect(note).toHaveAccessibleDescription(/was not sent/);
  await example.getByRole('button', { name: 'Send again' }).press('Enter');
  await expect(example.getByRole('status')).toHaveText('Note sent in this example.');
  await expect(note).not.toHaveAttribute('aria-invalid', /./);
  await note.fill('');
  await example.getByRole('button').press('Enter');
  await expect(note).toBeFocused();
});

test('a spinner stands still with reduced motion and gives way to an explanation', async ({ page }) => {
  const example = await demo(page, 'spinner');
  const animation = () => example.locator('.sg-spinner').evaluate(node => getComputedStyle(node, '::before').animationName);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  expect(await animation()).toBe('sg-spin');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await animation()).toBe('none');
  const failure = await demo(page, 'spinner', 'failure');
  await expect(failure.getByRole('status')).toContainText('did not answer');
});

test('content patterns work with the keyboard and without a clipboard', async ({ page }) => {
  const disclosure = await demo(page, 'disclosure');
  const summary = disclosure.locator('summary');
  await summary.press('Enter');
  await expect(disclosure.getByText('10:04 UTC 91 ms')).toBeVisible();
  await summary.press('Space');
  await expect(disclosure.getByText('10:04 UTC 91 ms')).toBeHidden();

  const code = await demo(page, 'code-block', 'failure');
  await code.getByRole('button', { name: 'Copy' }).press('Enter');
  await expect(code.getByRole('status')).toHaveText('The text is selected. Copy it with the keyboard.');
  expect(await page.evaluate(() => String(getSelection()))).toBe('show interface north-07 | include latency');
  await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
  await expect(code.locator('pre')).toHaveCSS('direction', 'ltr');
});

test('the shell opens with the keyboard on a narrow screen and stays open without a script', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const shell = await demo(page, 'application-shell');
  const toggle = shell.getByRole('button', { name: 'Navigation' });
  const alarms = shell.getByRole('link', { name: 'Alarms' });
  await expect(alarms).toBeHidden();
  await toggle.press('Enter');
  await expect(alarms).toBeVisible();
  await alarms.press('Escape');
  await expect(alarms).toBeHidden();
  await expect(toggle).toBeFocused();
  const plain = await demo(page, 'application-shell', 'failure');
  await expect(plain.getByRole('link', { name: 'Alarms' })).toBeVisible();
  await expect(plain.getByRole('button')).toBeHidden();
});

test('an old value looks old and says when it was read', async ({ page }) => {
  const metrics = (await demo(page, 'metric', 'failure')).locator('.sg-metric');
  const color = (index: number) => metrics.nth(index).locator('dt + dd').evaluate(node => getComputedStyle(node).color);
  expect(await color(2)).not.toBe(await color(1));
  await expect(metrics.nth(0)).toContainText('Missing');
  await expect(metrics.nth(0)).not.toContainText('ms');
  await expect(metrics.nth(1)).toContainText('0 ms');
  await expect(metrics.nth(2)).toContainText('Last reading 10:05 UTC');
});
