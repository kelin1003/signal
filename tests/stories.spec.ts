import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import entries from '@signal/ui/catalogue.json' with { type: 'json' };

test('every public recipe has a working example and a failure case', async ({page}) => {
  test.setTimeout(90000);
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

