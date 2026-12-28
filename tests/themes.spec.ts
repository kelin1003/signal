import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import palettes from '@signal/ui/colors.json' with { type: 'json' };
import { checkTheme, type ColorRole, type ThemeColors } from '@signal/ui/theme';

const roles = Object.keys(palettes.base.light) as ColorRole[];
const modes = ['light', 'dark'] as const;

/** Read the colors that the browser computes in a region with these settings. */
function colors(page: Page, settings: Record<string, string> = {}): Promise<ThemeColors> {
  return page.evaluate(({ roles, settings }) => {
    const region = document.createElement('div');
    Object.assign(region.dataset, settings);
    document.body.append(region);
    const values = roles.map(role => {
      region.style.color = `var(--sg-${role})`;
      const channels = getComputedStyle(region).color.match(/\d+/g)!.slice(0, 3);
      return [role, '#' + channels.map(channel => Number(channel).toString(16).padStart(2, '0')).join('')];
    });
    region.remove();
    return Object.fromEntries(values);
  }, { roles, settings });
}

for (const look of ['folio', 'base', 'precision', 'relay']) {
  test(`the ${look} theme obeys the color rules in the browser`, async ({ page }) => {
    const pages: Partial<Record<'light' | 'dark', ThemeColors>> = {};
    const regions: typeof pages = {};
    for (const mode of modes) {
      await page.goto(`/console/?look=${look}&theme=${mode}`);
      await expect(page.locator('html')).toHaveAttribute('data-look', look);
      pages[mode] = await colors(page);
      const other = mode === 'light' ? 'dark' : 'light';
      regions[other] = await colors(page, { theme: other });
      expect(checkTheme(pages[mode]), mode).toEqual([]);
      await page.locator('html').evaluate(root => { root.dataset.contrast = 'more'; });
      expect(checkTheme(await colors(page), 'more'), `${mode} with more contrast`).toEqual([]);
    }
    expect(regions).toEqual(pages);
  });
}

for (const look of ['precision', 'relay']) {
  test(`each Operations screen works in the ${look} theme`, async ({ page, browserName }) => {
    test.setTimeout(90_000);
    for (const path of ['console/', 'alarms/', 'report/8.html', 'maintenance/', 'planner/']) {
      for (const theme of modes) {
        await page.setViewportSize({ width: 1366, height: 960 });
        await page.goto(`/${path}?look=${look}&theme=${theme}`);
        await page.getByRole('button', { name: 'Built with Signal' }).click();
        await expect(page.getByRole('combobox', { name: 'Theme' })).toHaveValue(look);
        for (const open of [true, false]) {
          if (!open) await page.keyboard.press('Escape');
          if (browserName !== 'chromium') continue;
          const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
          expect.soft(violations.map(v => [path, theme, v.id, v.nodes.map(n => n.target)])).toEqual([]);
        }
        await page.setViewportSize({ width: 320, height: 800 });
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
      }
    }
  });
}

test('the theme setting changes a screen and stays on the next screen', async ({ page }) => {
  await page.goto('/console/?look=unknown');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-look', 'folio');
  await page.getByRole('button', { name: 'Built with Signal' }).click();
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('Relay');
  await expect(root).toHaveAttribute('data-look', 'relay');
  await expect(page).toHaveURL(/[?&]look=relay\b/);
  await page.keyboard.press('Escape');
  await page.locator('[data-screen=alarms]').click();
  await page.waitForURL('**/alarms/*');
  await expect(root).toHaveAttribute('data-look', 'relay');
});

test('the Theming page opens the console with the settings of its sample', async ({ page }) => {
  await page.goto('/theming.html?theme=dark');
  const sample = page.locator('.density-proof');
  await page.getByRole('combobox', { name: 'Theme' }).selectOption('Precision');
  await page.getByLabel('Density').selectOption('compact');
  await expect(sample).toHaveAttribute('data-look', 'precision');
  await expect(sample.getByRole('button', { name: 'Acknowledge' })).toHaveCSS('border-radius', '8px');
  await page.getByRole('link', { name: /Open the console with these settings/ }).click();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-look', 'precision');
  await expect(root).toHaveAttribute('data-density', 'compact');
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await page.goto('/theming.html');
  await page.locator('.theme-cards').getByRole('link', { name: /Relay/ }).click();
  await expect(root).toHaveAttribute('data-look', 'relay');
});

test('a page without a script does not show the theme setting', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/maintenance/');
  await page.getByRole('button', { name: 'Built with Signal' }).click();
  await expect(page.getByRole('link', { name: /Make a theme/ })).toBeVisible();
  await expect(page.locator('.about-panel select')).toBeHidden();
  await page.close();
});
