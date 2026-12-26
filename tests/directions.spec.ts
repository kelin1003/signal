import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('compare candidate foundations without changing the observation cutoff', async ({page}) => {
  await page.goto('/directions/precision.html#example');
  await page.getByRole('combobox').selectOption({index:1});
  for (const direction of ['Precision','Relay','Atlas','Fusion','Folio']) {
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
  for (const name of ['precision','relay','atlas','fusion','fusion-dark','folio','folio-dark']) {
    await page.goto('/directions/'+name.replace('-dark','')+'.html'+(name.endsWith('-dark')?'?theme=dark':''));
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

for (const name of ['fusion','folio']) {
  test(`${name} switches mode in place and preserves the chosen reading`, async ({page}) => {
    await page.goto(`/directions/${name}.html`);
    await page.getByRole('button',{name:'Previous reading'}).click();
    for(const mode of ['Dark','Light']) {
      const button = page.getByRole('button',{name:mode+' mode'});
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('html')).toHaveAttribute('data-theme',mode.toLowerCase());
      await expect(page.locator('sg-trend')).toContainText('10:04 UTC · 91 ms');
    }
  });
}

test('carry a stale snapshot from the homepage through direction comparisons', async ({page}) => {
  await page.goto('/');
  await page.getByRole('combobox').selectOption({index:1});
  await page.locator('#architecture').getByText(/Design directions/).click();
  await page.locator('.directions-grid').getByText('Precision').click();
  await expect(page.locator('figcaption')).toContainText('Stale.');
  await page.getByRole('link', {name:/Folio/}).click();
  await expect(page.locator('figcaption')).toContainText('Stale.');
  await page.locator('.switch-back').click();
  await expect(page.locator('#example figcaption')).toContainText('Stale.');
});
