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
  for (const slug of ['','components','color','north-07','theming','data-visualization','engineering','figma-guide','accessibility-protocol','contributing','content','accessibility','icons','typography','motion','installation','layout','spacing','patterns','forms','figma','governance','component-trend','component-switch','alarm-management','application-shell','documentation-interfaces','tokens','states','styling','loading-error-permission-states','accessibility-status','migration','localization','platform','adoption','component-text-input','component-severity']) {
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
  await page.getByRole('button',{name:'Light mode'}).click();
  const light = await brand.textContent();
  await page.getByRole('button',{name:'Dark mode'}).click();
  await expect(brand).not.toHaveText(light!);
  await page.locator('aside').getByRole('link',{name:'Theming and density'}).click();
  await page.waitForURL('**/theming.html*');
  await page.getByLabel('Density').selectOption('compact');
  await expect(page.locator('.density-proof input')).toHaveCSS('min-height','32px');
  await page.locator('aside').getByRole('link',{name:'Accessibility',exact:true}).click();
  await page.waitForURL('**/accessibility.html*');
  const inspect = page.getByRole('button',{name:'Inspect North 07'});
  await inspect.press('Enter');
  await expect(page.getByRole('dialog').getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(inspect).toBeFocused();
});

test('homepage 3-tab interactive showcase exercises table sorting and overlays', async ({page}) => {
  await page.goto('/');
  const tableTab = page.getByRole('tab', {name:/Sortable table/});
  await tableTab.click();
  await expect(page.locator('#demo-table-body tr').last()).toContainText('Missing');
  await page.getByRole('button', {name:'Packet loss'}).click();
  await expect(page.locator('#demo-table-body tr').first()).toContainText('0%');
  await expect(page.locator('#demo-table-body tr').last()).toContainText('Missing');
  await page.getByLabel('Filter nodes').fill('North');
  await expect(page.locator('#demo-count')).toContainText('2 of 5 nodes');

  await page.getByRole('tab', {name:/Overlays/}).click();
  const opener = page.getByRole('button', {name:'Open confirmation dialog'});
  await opener.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('inspector follows the active headers, tooltip and focus', async ({page}) => {
  await page.goto('/');
  const output = page.locator('#a11y-log');
  await page.locator('#tab-trend').press('ArrowRight');
  await expect(output).toContainText('Sortable table');
  await page.getByRole('button', {name:'Packet loss'}).click();
  await expect(output).toContainText('Missing last');
  await page.getByRole('button', {name:'Region'}).click();
  await expect(page.locator('#demo-table-body tr').first()).toContainText('Missing');
  await expect(output).toContainText('ascending');
  await expect(output).not.toContainText('Missing last');
  await page.locator('#tab-overlays').click();
  const tip = page.getByRole('tooltip');
  for (const width of [320, 768, 1024, 1366]) {
    await page.setViewportSize({width, height:900});
    await page.locator('#demo-tip-trigger').focus();
    await expect(tip).toBeVisible();
    await expect(output).toContainText('tooltip visible');
    await expect(tip).toBeInViewport({ratio:0.99});
    await page.keyboard.press('Escape');
    await expect(output).toContainText('tooltip hidden');
    await page.locator('#demo-open-dialog').focus();
  }
  await page.keyboard.press('Enter');
  await expect(output).toContainText('#demo-dialog-title');
  await page.keyboard.press('Escape');
  await expect(output).toContainText('#demo-open-dialog');
});

test('Figma sheets open full height with keyboard zoom and focus return', async ({page}) => {
  await page.goto('/figma.html');
  const links = page.locator('.sheet-link');
  await expect(links).toHaveCount(5);
  for (const link of await links.all()) {
    await link.press('Enter');
    const dialog = page.getByRole('dialog');
    const image = dialog.locator('img');
    await expect(image).toBeVisible();
    await expect(image).toHaveJSProperty('src', await link.evaluate(a => (a as HTMLAnchorElement).href));
    await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(600);
    await expect(dialog.locator('[data-zoom]')).toHaveAttribute('aria-pressed', 'false');
    await dialog.getByRole('button', {name:'Enlarge'}).click();
    await expect(dialog.locator('.sheet-scroll')).toHaveClass(/zoomed/);
    await page.keyboard.press('Escape');
    await expect(link).toBeFocused();
  }
});

test('example context is available on demand', async ({page}) => {
  for (const path of ['/console/', '/alarms/', '/report/8.html', '/maintenance/', '/planner/']) {
    await page.goto(path);
    const button = page.getByRole('button',{name:'Built with Signal'});
    await button.press('Enter');
    await expect(page.locator('.about-panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.about-panel')).toBeHidden();
  }
});
