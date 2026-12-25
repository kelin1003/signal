import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('browse the component reference and switch the live example', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Dark mode'}).click();
  await page.getByRole('link',{name:/All \d+ components/}).click();
  await page.getByLabel('Find a component').fill('Tabs');
  await page.locator('main').getByRole('link',{name:/Tabs/}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  const frame = page.frameLocator('.preview iframe');
  await expect(frame.getByRole('tab').first()).toBeVisible();
  await expect(frame.locator('html')).toHaveAttribute('data-theme','dark');
  await frame.getByRole('tab',{name:'Events'}).click();
  await page.getByRole('button',{name:'Light mode'}).click();
  await expect(frame.getByRole('tab',{name:'Events'})).toHaveAttribute('aria-selected','true');
  await page.getByRole('combobox',{name:'State'}).selectOption({label:'Failure case'});
  await expect(frame.getByRole('tab', {name:'Events'})).toBeDisabled();
  await expect(page.locator('iframe')).toHaveAttribute('src', /tabs--failure/);
  await expect(frame.locator('.guide .demo')).toBeVisible();
});

test('documentation navigation and accessibility', async ({page,browserName},info) => {
  const scan = browserName === 'chromium';
  test.setTimeout(90000);
  for (const slug of ['','components','color','north-07','theming','accessibility','icons','typography','motion','installation','layout','spacing','patterns','figma','governance','component-trend','component-switch','alarm-management']) {
    await page.goto(slug ? '/'+slug+'.html' : '/');
    if (slug.startsWith('component-')) await expect(page.frameLocator('iframe').locator('.demo')).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    if (scan) {
      await page.screenshot({path:info.outputPath((slug || 'home')+'.png')});
      const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      expect.soft(violations.map(v=>[slug,v.id,v.nodes.map(n=>n.target)])).toEqual([]);
    }
    for (const width of [320, 920, 1366]) {
      await page.setViewportSize({width,height:960});
      expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth),slug).toBeLessThanOrEqual(width);
    }
  }
});

test('standalone planner handles midnight, reset and local export', async ({page}, info) => {
  await page.goto('/planner/?theme=dark');
  const time = page.getByLabel('Start time');
  await time.fill('23:45');
  await expect(page.locator('#summary')).toContainText('00:15 UTC (next day)');
  await page.getByLabel('Include a rollback check').uncheck();
  const download = page.waitForEvent('download');
  await page.getByRole('button',{name:'Download note'}).click();
  const {readFile} = await import('node:fs/promises');
  const contents = await readFile(await (await download).path(), 'utf8');
  expect(contents).toContain('23:45–00:15');
  expect(contents).not.toContain('rollback');
  await page.getByRole('button',{name:'Reset'}).click();
  await expect(page.locator('#summary')).toContainText('01:00–01:30');
  await expect(page.locator('#next')).toContainText('rollback');
  if (info.project.name === 'chromium') {
    await page.screenshot({path:info.outputPath('planner.png')});
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(violations.map(v=>v.id)).toEqual([]);
  }
});

test('Folio tokens, density and focus follow the documented controls', async ({page}) => {
  await page.goto('/color.html');
  const brand = page.locator('.ink').filter({hasText:'--sg-brand'});
  const light = await brand.textContent();
  await page.getByRole('button',{name:'Dark mode'}).click();
  await expect(brand).not.toHaveText(light!);
  await page.locator('aside').getByText('Theming and density').click();
  await page.getByLabel('Density').selectOption('compact');
  await expect(page.locator('.density-proof input')).toHaveCSS('min-height','32px');
  await page.locator('aside').getByText('Accessibility').click();
  const inspect = page.getByRole('button',{name:'Inspect North 07'});
  await inspect.press('Enter');
  await expect(page.getByRole('dialog').getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(inspect).toBeFocused();
});
