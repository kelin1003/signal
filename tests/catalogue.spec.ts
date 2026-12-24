import { test, expect } from '@playwright/test';

test('the docs open the interactive trend in Storybook', async ({page}) => {
  await page.goto('/');
  await page.locator('#components').getByRole('link',{name:/^Trend/}).click();
  const story = page.frameLocator('#storybook-preview-iframe');
  await expect(story.locator('[data-point]')).toHaveCount(5);
});

test('Folio is the public documentation home in both modes', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-look', 'folio');
  await expect(page.getByRole('navigation', {name:'Visual directions'})).toHaveCount(0);
  await page.getByRole('button', {name:'Dark mode'}).click();
  await page.reload();
  await expect(page.getByRole('button', {name:'Dark mode'})).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('combobox').selectOption({index:1});
  await expect(page.locator('figcaption')).toContainText('Stale. Last reading 88 ms');
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('Maintenance');
  await page.getByRole('dialog').getByRole('link').click();
  await expect(page).toHaveURL(/\/maintenance\/$/);
});
