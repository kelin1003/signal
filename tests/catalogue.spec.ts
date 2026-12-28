import { test, expect } from '@playwright/test';

test('the docs open the interactive trend reference with embedded Storybook preview', async ({page}) => {
  await page.goto('/');
  await page.locator('#components').getByRole('link',{name:/^Trend/}).click();
  await expect(page).toHaveURL(/\/component-trend\.html$/);
  const story = page.frameLocator('.preview iframe');
  await expect(story.locator('[data-point]')).toHaveCount(5);
});

test('Folio is the public documentation home in both modes', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-look', 'folio');
  await page.getByRole('button', {name:'Dark mode'}).click();
  await page.reload();
  await expect(page.getByRole('button', {name:'Dark mode'})).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('combobox').selectOption({index:1});
  await expect(page.locator('#example figcaption')).toContainText('Stale. Last reading 88 ms');
  await page.keyboard.press('/');
  await page.getByRole('searchbox').fill('Maintenance');
  await page.getByRole('dialog').getByRole('link').click();
  await expect(page).toHaveURL(url => url.pathname.endsWith('/maintenance/') && url.searchParams.get('theme') === 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
});

test('the homepage keeps the reading in both modes and the snapshot after a reload', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Previous reading'}).click();
  for (const mode of ['Dark', 'Light']) {
    const button = page.getByRole('button', {name:mode+' mode'});
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', mode.toLowerCase());
    await expect(page.locator('sg-trend')).toContainText('10:04 UTC · 91 ms');
  }
  await page.getByRole('combobox').selectOption({index:1});
  await page.reload();
  await expect(page.locator('#example figcaption')).toContainText('Stale.');
});

test('Storybook is in the header on mobile, in Operations and on component pages', async ({page}) => {
  const storybook = page.getByRole('banner').getByRole('link', {name:/Storybook/});
  for (const path of ['/', '/console/', '/component-trend.html']) {
    await page.goto(path + '?theme=dark');
    for (const width of [320, 680, 769, 920, 1250, 1440]) {
      await page.setViewportSize({width,height:900});
      await expect(storybook).toBeInViewport();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    const href = new URL(await storybook.evaluate(link => (link as HTMLAnchorElement).href));
    expect(href.searchParams.get('globals')).toBe('theme:dark');
    expect(href.searchParams.get('path')).toBe(path.includes('trend') ? '/story/components-trend--overview' : '/story/introduction--start-here');
  }
  await storybook.click();
  await expect(page.frameLocator('#storybook-preview-iframe').locator('[data-point]')).toHaveCount(5);
});
