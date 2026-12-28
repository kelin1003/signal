import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function compare(page: Page, extra = '') {
  await page.goto('/console/?tour=1&minute=8' + extra);
  await page.getByRole('button', {name: 'Inspect', exact: true}).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', {name: 'Compare sites'}).click();
  await expect(dialog.locator('.sg-topology-node')).toHaveCount(8);
  return dialog;
}

test('a window of evidence follows North 07 through acknowledgement and handover', async ({page}) => {
  const dialog = await compare(page, '&theme=dark');
  await expect(dialog.getByRole('log')).toContainText('Warning opened');
  await dialog.getByRole('button', {name: '3 min'}).click();
  await expect(dialog.getByRole('log')).not.toContainText('Warning opened');
  await expect(dialog).toContainText('8 observations, including 3 missing');
  const picker = dialog.getByRole('combobox');
  await picker.fill('West 03');
  await picker.press('ArrowDown');
  await picker.press('Enter');
  await dialog.getByRole('button', {name: 'Select site and neighbors'}).click();
  await expect(dialog.getByLabel('Include West 03')).toBeChecked();
  await expect(dialog.getByLabel('Include North 07')).toBeChecked();
  await expect(dialog.getByLabel('Include North 02')).not.toBeChecked();
  await dialog.getByRole('link', {name: /Review alarm with evidence/}).click();
  await page.locator('#ack').click();
  await page.locator('#journey a').click();
  await expect(page.locator('#receipt')).toContainText('10:08 UTC');
  const panel = page.locator('#comparison');
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('3 sites · 10:05–10:08 UTC');
  await expect(panel.locator('tr:visible')).toHaveCount(4);
  await expect(panel.locator('[data-site=north-07] [data-time]:visible')).toHaveText(['10:05 · 88','10:06 · Missing','10:07 · Missing','10:08 · Missing']);
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.getByRole('link', {name: '10:09', exact: true}).click();
  await expect(panel).toBeHidden();
});

test('compare all sites with a keyboard, scroll the readings and switch to a complete table', async ({page}) => {
  const dialog = await compare(page);
  const select = dialog.getByLabel('Select all sites');
  await select.press('Space');
  await expect(dialog).toContainText('72 observations');
  const table = dialog.getByRole('table', {name: /72 observations/});
  await expect(table).toHaveAttribute('aria-rowcount', '73');
  await expect(table.locator('tbody [aria-rowindex="73"]')).toHaveCount(0);
  await dialog.getByRole('region', {name: 'Selected readings'}).press('End');
  await expect(table.locator('[aria-rowindex="73"]')).toBeVisible();
  await dialog.getByRole('button', {name: 'Show all readings'}).click();
  await expect(table.getByRole('row')).toHaveCount(73);
  await dialog.getByRole('button', {name: 'Advance to 10:09'}).click();
  await expect(dialog).toContainText('80 observations');
  await expect(dialog.getByRole('log')).not.toContainText('Warning cleared');
  await dialog.getByRole('button', {name: 'Advance to 10:10'}).click();
  await expect(dialog.getByRole('log')).toContainText('Warning cleared');
});

test('comparison fits a narrow RTL dialog and exposes its controls', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const dialog = await compare(page, '&dir=rtl&density=compact');
  expect(await dialog.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({path: test.info().outputPath('mobile.png')});
  await page.setViewportSize({width:1440,height:960});
  await page.screenshot({path: test.info().outputPath('desktop.png')});
  const scan = await new AxeBuilder({page}).include('dialog').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
  expect(scan.violations.map(v => [v.id,v.nodes.map(node => node.target)])).toEqual([]);
});

test('handover rejects evidence for a different replay or an unknown site', async ({page}) => {
  for (const evidence of [
    '9,1768471500000,1768471740000,north-07,west-03',
    '8,1768471500000,1768471680000,north-07,unknown-site',
    '8,1768471500000,1768471740000,north-07,west-03',
  ]) {
    await page.goto('/report/8.html?evidence=' + evidence);
    await expect(page.locator('#comparison')).toHaveCount(0);
    await expect(page.getByRole('table', { name: 'Minute readings' })).toBeVisible();
  }
});
