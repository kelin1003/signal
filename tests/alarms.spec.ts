import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { snapshot } from '@signal/incident-model';

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({page}).withTags([
    'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa',
  ]).analyze();
  expect(violations.map(issue => [issue.id, issue.nodes.map(node => node.target)])).toEqual([]);
}

test('acknowledgement preserves alarm evidence until confirmed recovery', async ({page}) => {
  await page.goto('/alarms/');
  const ack = page.getByRole('button', {name: 'Acknowledge', exact: true});
  await expect(page.locator('[data-series]')).toHaveCount(2);
  await checkAccessibility(page);
  await ack.press('Enter');
  await expect(ack).toBeDisabled();
  await expect(page.locator('#subject')).toBeFocused();
  await expect(page.locator('#receipt')).toContainText('10:05 UTC');
  for (const minute of [8, 9, 10]) {
    const { time, north } = snapshot(minute);
    await page.getByRole('button', {name: 'Advance to ' + time}).press('Enter');
    await expect(page.locator('#summary')).toHaveText(north.summary);
    await expect(page.locator('#next')).toContainText(north.recommendation);
    await expect(page.locator('#state')).toHaveText(north.warning ? 'Acknowledged' : 'Cleared');
  }
  await page.getByRole('button', {name: 'Reset replay'}).press('Enter');
  await expect(ack).toBeEnabled();
  await expect(page.locator('#state')).toHaveText('Unacknowledged');
});

test('a filtered acknowledgement restores focus and stays in the handover', async ({page}) => {
  await page.goto('/alarms/?minute=8&theme=dark');
  await page.getByLabel('Workflow').selectOption('Unacknowledged');
  const search = page.getByLabel('Search alarms');
  await search.fill('North');
  await expect(search).toBeFocused();
  await page.getByRole('button', {name: 'Acknowledge', exact: true}).press('Space');
  await expect(page.locator('#queue')).toBeFocused();
  await expect(page.getByText(/No matching alarms/)).toBeVisible();
  const opener = page.getByRole('button', {name: 'Shift handover'});
  await opener.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading')).toBeFocused();
  await expect(dialog).toContainText('Acknowledged at 10:08 UTC by you');
  await expect(dialog).toContainText(snapshot(8).north.recommendation);
  await expect(dialog).toContainText('South 04');
  await checkAccessibility(page);
  const download = page.waitForEvent('download');
  await dialog.getByRole('link', {name:'Download text'}).press('Enter');
  expect((await download).suggestedFilename()).toBe('signal-handover-1008.txt');
  await page.keyboard.press('Escape');
  await expect(page.locator('#brief')).toBeEmpty();
  await expect(opener).toBeFocused();
  await page.getByRole('button', {name: 'Clear', exact: true}).press('Enter');
  await expect(search).toBeFocused();
  await page.getByRole('button', {name:/South 04/}).press('Enter');
  await expect(page.locator('#subject')).toContainText('South 04');
  await expect(page.locator('sg-trend')).toBeHidden();
});

test('read-only access, loading and failed requests have distinct recovery paths', async ({page}) => {
  await page.setViewportSize({width:320, height:720});
  await page.goto('/alarms/?state=readonly&theme=dark&minute=8');
  await expect(page.locator('#ack')).toBeDisabled();
  await expect(page.getByText(/Read-only access/)).toBeVisible();
  await page.locator('#readings summary').press('Enter');
  await expect(page.locator('#readings tbody tr')).toHaveCount(9);
  await expect(page.locator('#readings tbody tr').nth(2)).toContainText('Missing');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await checkAccessibility(page);
  await page.getByLabel('Search alarms').fill('East');
  const simulation = page.getByRole('combobox', { name:'Simulation' });
  await simulation.selectOption('loading');
  await expect(page.locator('#workspace')).toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('#handover')).toBeDisabled();
  await page.getByRole('button', {name: 'Finish loading'}).press('Enter');
  await simulation.selectOption('error');
  await expect(page.locator('#workspace')).toBeHidden();
  await checkAccessibility(page);
  await page.getByRole('button', {name: 'Retry'}).press('Enter');
  await expect(page.locator('#queue')).toBeFocused();
  await expect(page.locator('#count')).toHaveText('1 of 4 alarms');
  await expect(page.locator('#subject')).toContainText('East 12');
});
