import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { replayMinutes, snapshot } from '@signal/incident-model';

async function accessible(page: Page) {
  const result = await new AxeBuilder({ page }).withTags([
    'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa',
  ]).analyze();
  expect(result.violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
}

test('home and both hosts expose the same gap and navigable plot', async ({ page }) => {
  await page.goto('/');
  await accessible(page);
  await page.getByText('Open console').click();
  for (const host of ['console','report']) {
    if (host === 'report') await page.getByRole('link', { name: 'Shift report' }).click();
    await expect(page.locator('[data-point]')).toHaveCount(5);
    await expect(page.locator('[data-series]')).toHaveCount(2);
    await expect(page.locator('[data-threshold]')).toHaveCount(1);
    const previous = page.getByRole('button', {name:'Previous reading'});
    await previous.focus();
    for (let i=0; i<3; i++) await page.keyboard.press('Enter');
    await expect(page.locator('.sg-trend-controls')).toContainText(/10:02.*Missing/);
    await accessible(page);
  }
});

test('filter, sort, inspect, return focus and recover with the keyboard', async ({ page }) => {
  await page.goto('/console/');
  const latency = page.getByRole('button', {name:'Latency',exact:true});
  await latency.press('Enter');
  await expect(latency).toBeFocused();
  await expect(page.locator('[aria-sort]')).toHaveAttribute('aria-sort','ascending');
  await page.getByLabel('Filter by status').selectOption({label:'Warnings'});
  const opener = page.getByRole('button',{name:'North 07'});
  await opener.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  for (const minute of replayMinutes.slice(1)) {
    const { time, north } = snapshot(minute);
    await dialog.getByText('Advance to ' + time).press('Enter');
    await expect(dialog).toContainText(north.summary);
    await expect(dialog).toContainText(north.recommendation);
    if (minute === 8) {
      await expect(dialog).not.toContainText('Compare neighboring');
      await accessible(page);
    }
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#sites-title')).toBeFocused();
  await expect(page.getByText('No sites match these filters.')).toBeVisible();
  await page.getByRole('button', {name:'Reset replay'}).press('Enter');
  await expect(opener).toBeVisible();
});

test('snapshots keep the evidence with scripts disabled', async ({ browser }) => {
  const page = await browser.newPage({javaScriptEnabled:false});
  for (const minute of replayMinutes) {
    await page.goto('/report/' + minute + '.html');
    const {north} = snapshot(minute);
    await expect(page.locator('figcaption')).toHaveText(north.summary);
    await expect(page.locator('aside')).toContainText(north.recommendation);
    await expect(page.locator('tbody tr')).toHaveCount(north.samples.length);
    await expect(page.locator('tbody tr').nth(2)).toContainText('Missing');
    await expect(page.getByText('Warning opened')).toBeVisible();
  }
  await page.close();
});

test('narrow layouts contain overflow, including compact RTL', async ({ page }) => {
  await page.setViewportSize({width:320,height:720});
  for (const route of ['/', '/console/?minute=8&theme=dark&dir=rtl&density=compact','/report/8.html']) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth),route).toBeLessThanOrEqual(320);
    await accessible(page);
  }
});

test('a failed chart module leaves the report readable', async ({page}) => {
  await page.route('**/ui/trend.js', route => route.abort());
  await page.goto('/report/8.html');
  await expect(page.locator('sg-trend')).toContainText('Chart unavailable');
  await expect(page.locator('tbody tr')).toHaveCount(9);
  await expect(page.locator('figcaption')).toContainText('Stale. Last reading 88 ms at 10:05 UTC.');
});

test('maintenance example composes public patterns and native form controls', async ({page}) => {
  await page.goto('/maintenance/');
  await page.getByRole('checkbox').first().press('Space');
  await expect(page.getByRole('status')).toContainText('1 of');
  await accessible(page);
});

test('Escape followed by immediate reactivation keeps the inspection open', async ({ page }) => {
  await page.goto('/console/');
  const opener = page.getByRole('button', { name: 'North 07' });
  const dialog = page.getByRole('dialog');
  await opener.press('Enter');
  for (let index = 0; index < 6; index++) {
    await expect(dialog.getByRole('heading').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await expect(dialog).toBeVisible();
});
