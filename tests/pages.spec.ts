import { test, expect } from '@playwright/test';
import { preview } from 'vite';
import { snapshot } from '@signal/incident-model';

test('North 07 investigation under a GitHub Pages project path', async ({ page }) => {
  const server = await preview({
    base: '/signal/', appType: 'mpa', preview: { host: '127.0.0.1', port: 0 },
  });
  try {
    const root = server.resolvedUrls!.local[0];
    const failures: string[] = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 || !response.url().startsWith(root)) failures.push(response.url());
    });
    await page.goto(root);
    await page.locator('#investigation').getByText(/Read case study/).click();
    await page.getByRole('link', { name: /^10:05 UTC/ }).click();
    await page.getByRole('button', { name: 'North 07' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByText('Advance to 10:08').click();
    await expect(dialog).toContainText(snapshot(8).north.recommendation);

    await page.goto(root + 'north-07.html');
    await page.getByText('Try the chart in Storybook').click();
    const story = page.frameLocator('#storybook-preview-iframe');
    const previous = story.getByRole('button', { name: 'Previous reading' });
    for (let i = 0; i < 3; i++) await previous.press('Enter');
    await expect(story.locator('.sg-trend-controls')).toContainText(/10:02.*Missing/);
    await page.goto(root + 'report/8.html');
    await expect(page.locator('body')).toContainText('North 07');
    expect(failures).toEqual([]);
  } finally {
    await server.close();
  }
});
