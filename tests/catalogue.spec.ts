import { test, expect } from '@playwright/test';

test('the docs open the interactive trend in Storybook', async ({page}) => {
  await page.goto('/');
  await page.locator('#components').getByRole('link',{name:/^Trend/}).click();
  const story = page.frameLocator('#storybook-preview-iframe');
  await expect(story.locator('[data-point]')).toHaveCount(5);
});
