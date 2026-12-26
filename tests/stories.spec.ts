import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import entries from '@signal/ui/catalogue.json' with { type: 'json' };

test('every public recipe has a working example and a failure case', async ({page}) => {
  test.setTimeout(180000);
  const problems = [];
  for (const entry of entries) {
    for (const id of [entry.story, entry.failure]) {
      await page.goto('/storybook/iframe.html?viewMode=story&id=' + id);
      await expect(page.locator('#storybook-root h1')).toHaveText(entry.name);
      const result = await new AxeBuilder({ page }).include('#storybook-root').withTags([
        'wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa',
      ]).analyze();
      for (const issue of result.violations) problems.push([id, issue.id, issue.nodes.map(n => n.target)]);
    }
  }
  expect(problems).toEqual([]);
});

test('Folio follows the Storybook theme in the manager and preview', async ({page}, info) => {
  await page.goto('/storybook/?path=/story/components-trend--overview&globals=theme:dark');
  const story = page.frameLocator('#storybook-preview-iframe');
  await expect(story.locator('[data-point]')).toHaveCount(5);
  await expect(story.locator('html')).toHaveAttribute('data-theme', 'dark');
  const selected = page.locator('.sidebar-item[data-selected="true"]');
  const selection = () => selected.evaluate(el => getComputedStyle(el, '::before').backgroundColor);
  const sidebar = page.locator('.sidebar-container');
  const background = () => sidebar.evaluate(el => getComputedStyle(el).backgroundColor);
  const darkBackground = await background();
  const selectedBackground = await selection();
  await page.screenshot({path:info.outputPath('dark.png')});
  await page.getByText('dark', {exact:true}).first().click();
  await page.getByText('light', {exact:true}).first().click();
  await expect(story.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect.poll(background).not.toBe(darkBackground);
  await expect.poll(selection).toBe(selectedBackground);
  await page.screenshot({path:info.outputPath('light.png')});
});

test('documentation patterns keep code readable without enhancement', async ({ page }) => {
  for (const state of ['overview', 'without-script']) {
    await page.goto('/storybook/iframe.html?viewMode=story&id=patterns-documentation--' + state);
    const card = page.locator('#storybook-root .sg-card');
    const code = card.locator('code');
    await expect(code).toBeVisible();
    await expect(card.locator('button')).toBeVisible({ visible: state === 'overview' });
    await card.locator('summary').press('Space');
    await expect(code).toBeHidden();
    await card.locator('summary').press('Enter');
    await expect(code).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).include('#storybook-root').analyze();
    expect(violations.map(issue => issue.id)).toEqual([]);
  }
});
