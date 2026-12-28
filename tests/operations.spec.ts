import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('follow the incident, retain the receipt, then reset the replay', async ({page}) => {
  await page.goto('/?theme=dark');
  await page.locator('.hero').getByText('Explore live demo').click();
  const guide = page.locator('#journey');
  await expect(guide).toContainText('Spot the warning');
  await page.getByRole('button',{name:'Compact density'}).click();
  await page.getByRole('button',{name:'Advance to 10:08'}).click();
  await expect(guide).toContainText('Check the evidence');
  await expect(guide).toContainText('1 of 5');
  await guide.getByRole('link').click();
  await expect(page.locator('#time')).toHaveText('10:08 UTC');
  await page.locator('#ack').click();
  await expect(guide).toContainText('Acknowledged at 10:08');
  await guide.getByRole('link').click();
  await expect(page.locator('#receipt')).toContainText('10:08 UTC');
  await expect(page.locator('figcaption')).toContainText('Stale.');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('html')).toHaveAttribute('data-density','compact');
  await page.getByRole('button', {name:'End tour'}).click();
  await expect(page.locator('main')).toBeFocused();
  await page.locator('[data-screen=alarms]').click();
  await expect(guide).toBeHidden();
  await expect(page.locator('#receipt')).toContainText('10:08 UTC');
  await page.locator('[data-screen=console]').click();
  await page.getByRole('button',{name:'Reset replay'}).click();
  await page.getByText('View alarm').click();
  await expect(page.locator('#time')).toHaveText('10:05 UTC');
  await expect(page.locator('#ack')).toBeEnabled();
});

test('maintenance remains a fixed record when drafting or inspecting', async ({page}) => {
  await page.goto('/maintenance/?minute=8');
  await page.getByText('Draft a North window').click();
  await expect(page.locator('#summary')).toContainText('North · 10:30–11:30');
  await page.getByLabel('Start time').fill('12:00');
  const download = page.waitForEvent('download');
  await page.getByRole('button', {name:'Download note'}).click();
  const { readFile } = await import('node:fs/promises');
  const note = await readFile(await (await download).path(), 'utf8');
  expect(note).toContain('North · 12:00–13:00 UTC');
  expect(note).toContain('Draft only. North 07 remains on hold');
  await page.getByText('Return to maintenance').click();
  await expect(page.locator('main')).toContainText('10:30–11:30');
  await page.getByText('Investigate North').click();
  await expect(page.locator('.clock')).toContainText('10:08 UTC');
});

test('keyboard navigation and compact RTL across all hosts', async ({page,browserName}) => {
  await page.setViewportSize({width:320,height:800});
  for (const path of ['console/', 'alarms/', 'report/8.html', 'maintenance/', 'planner/']) {
    await page.goto('/'+path+'?theme=dark&density=compact&dir=rtl');
    const menu = page.locator('.sg-app-toggle');
    await menu.press('Enter');
    await expect(page.locator('.sg-app-nav [aria-current]')).toBeVisible();
    await expect(page.locator('.sg-app-nav a').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
    await expect(page.locator('.sg-app-nav')).toBeHidden();
    // The arrow of a link points in the direction of the text.
    if (path === 'console/' || path === 'maintenance/') {
      await expect.soft(page.locator('.ops-links .ops-arrow').first(), path).toHaveCSS('transform', 'matrix(-1, 0, 0, 1, 0, 0)');
    }
    await page.evaluate(() => document.fonts.ready);
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),path).toBeLessThanOrEqual(320);
    if (browserName === 'chromium') {
      const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      expect.soft(violations.map(v => [path,v.id,v.nodes.map(n=>n.target)])).toEqual([]);
    }
  }
});

test('reports print without demo navigation and work without scripts', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled:false});
  for (const route of ['/report/8.html','/maintenance/']) {
    await page.goto(route);
    const nav = page.getByRole('navigation',{name:'Operations'});
    await expect(nav).toBeVisible();
    await page.emulateMedia({media:'print'});
    await expect(nav).toBeHidden();
    await expect(page.locator('main nav')).toBeHidden();
    await expect(page.locator('table')).toBeVisible();
    await page.emulateMedia({media:'screen'});
  }
  await page.close();
});

test('a dark page prints dark ink on light paper and keeps the state signs', async ({page}) => {
  await page.goto('/console/');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  const ink = () => page.evaluate(() => {
    const [red, green, blue] = getComputedStyle(document.querySelector('.site-table td:last-child')!).color.match(/[\d.]+/g)!.map(Number);
    return (red + green + blue) / 3;
  });
  expect(await ink()).toBeGreaterThan(128);
  await page.emulateMedia({media:'print'});
  expect(await ink()).toBeLessThan(90);
  await expect(page.locator('.site-table .sg-status').first()).toHaveCSS('print-color-adjust', 'exact');
});

test('the five tour positions follow the navigation even without advancing time', async ({page}) => {
  await page.goto('/');
  await page.getByRole('link', {name:/Start investigation/}).click();
  const guide = page.locator('#journey');
  const screens = ['console', 'alarms', 'report', 'maintenance', 'planner'];
  async function check(index: number) {
    await expect(page.locator('.sg-app-nav [aria-current]')).toHaveAttribute('data-screen', screens[index]);
    await expect(guide).toBeVisible();
    await expect(guide).toContainText('Tour · ' + (index + 1) + ' of 5');
  }
  await check(0);
  for (const index of [1,2,3,0,4,0]) {
    await page.locator('.sg-app-nav [data-screen=' + screens[index] + ']').click();
    await check(index);
  }
  for (const index of [1,2,3,4,0]) {
    await guide.getByRole('link').click();
    await check(index);
    if (index === 4) await expect(page.locator('#summary')).toContainText('North · 10:30–11:30');
  }
  await expect(page.locator('.clock')).toContainText('10:05 UTC');
});

test('recovery and contextual links keep the guide until explicitly ended', async ({page}) => {
  await page.goto('/console/?tour=1&minute=8');
  const guide = page.locator('#journey');
  await page.getByRole('button',{name:'Advance to 10:09'}).click();
  await expect(guide).toContainText('warning remains open');
  await page.getByRole('button',{name:'Advance to 10:10'}).click();
  await expect(guide).toContainText('Confirm recovery');
  await page.getByText('View alarm').click();
  await expect(guide).toContainText('cleared alarm');
  await page.locator('#report').click();
  await expect(guide).toContainText('10:10 UTC');
  await page.locator('main nav').getByText('10:08').click();
  await expect(guide).toContainText('10:08 UTC');
  await guide.getByRole('link').click();
  await page.getByText('Draft a North window').click();
  await page.reload();
  await expect(guide).toContainText('5 of 5');
  await page.getByText('Return to maintenance').click();
  await expect(guide).toContainText('4 of 5');
  await page.getByText('Investigate North').click();
  await expect(guide).toContainText('1 of 5');
  await expect(page.locator('.clock')).toContainText('10:08 UTC');
});
