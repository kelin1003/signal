import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('compare candidate foundations without changing the observation cutoff', async ({page}) => {
  await page.goto('/directions/precision.html#example');
  await page.getByRole('combobox').selectOption({index:1});
  for (const direction of ['Precision','Relay','Atlas']) {
    await page.getByRole('link',{name:new RegExp(direction)}).click();
    await expect(page.locator('figcaption')).toContainText('Stale. Last reading 88 ms at 10:05 UTC.');
    await expect(page.locator('[data-point]')).toHaveCount(5);
    await page.locator('#color').click();
    await expect(page.getByRole('dialog')).toContainText('--sg-brand');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Search documentation'}).click();
    await page.getByRole('searchbox').fill('Trend');
    await expect(page.getByRole('dialog').getByRole('link')).toHaveCount(2);
    await page.keyboard.press('Escape');
  }
});

test('direction layouts and contrast', async ({page,browserName},info) => {
  for (const name of ['precision','relay','atlas']) {
    await page.goto('/directions/'+name+'.html');
    await page.evaluate(()=>document.fonts.ready);
    if (browserName==='chromium') {
      await page.screenshot({path:info.outputPath(name+'.png')});
      const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
      expect.soft(violations.map(v=>[name,v.id,v.nodes.map(n=>n.target)])).toEqual([]);
    }
    for(const width of [320,700,980,1366]) {
      await page.setViewportSize({width,height:960});
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),name).toBeLessThanOrEqual(width);
    }
  }
});
