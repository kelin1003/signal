import { test, expect } from '@playwright/test';

// Checked-in references use Playwright's macOS Chromium build and the bundled Inter font.
const cases = [
  ['current', '/console/'],
  ['stale', '/console/?minute=8&theme=dark'],
  ['rtl', '/console/?minute=9&dir=rtl&density=compact'],
  ['report', '/report/10.html'],
  ['forced-colors', '/console/'],
] as const;

for (const [name, path] of cases) {
  test('appearance of ' + name, async ({ page }) => {
    if (name === 'rtl') await page.setViewportSize({width:390,height:844});
    if (name === 'forced-colors') await page.emulateMedia({forcedColors:'active'});
    await page.goto(path);
    await expect(page.locator('sg-trend svg')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(name+'.png', {fullPage:true, maxDiffPixelRatio:0.003});
  });
}
