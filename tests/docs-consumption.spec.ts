import { readdir, readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('every generated documentation page uses Signal controls', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Static HTML contract');
  for (const path of (await readdir('dist')).filter(name => name.endsWith('.html'))) {
    const violations = await page.evaluate(html => {
      // A template keeps examples, scripts and embedded stories inert.
      const template = document.createElement('template');
      template.innerHTML = html;
      const doc = template.content;
      const checks = [
        '.sg-app-shell .sg-app-bar .sg-app-nav[data-layout="inline"]',
        '.sg-button-group[data-layout="segmented"] [aria-pressed="true"]',
        'aside .sg-side-navigation li a[aria-current="page"]',
        '.mobile-menu .sg-side-navigation li a[aria-current="page"]',
        '#finder.sg-dialog form.sg-search input.sg-input',
      ];
      const failures = checks.filter(selector => doc.querySelectorAll(selector).length !== 1);
      for (const node of doc.querySelectorAll([
        'details:not(.sg-disclosure)', 'dialog:not(.sg-dialog[aria-labelledby])',
        'select:not(.sg-select)', 'input[type=search]:not(.sg-input)',
        'button:not(.sg-button, [role=tab], [data-sort])',
        '[data-copy]:not(.sg-code-block [data-copy])',
      ].join(','))) failures.push(node.outerHTML.slice(0, 100));
      return failures;
    }, await readFile('dist/' + path, 'utf8'));
    expect(violations, path).toEqual([]);
  }
});

test('documentation search clears, focuses a result and returns to its opener', async ({ page }) => {
  await page.goto('/');
  const opener = page.locator('[data-mode=light]');
  await opener.focus();
  await page.keyboard.press('/');
  const query = page.locator('#finder input');
  await expect(query).toBeFocused();
  await query.fill('no-such-page');
  await expect(page.getByText('No matching pages')).toBeVisible();
  await page.locator('#finder [type=reset]').click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await query.fill('Documentation interfaces');
  await query.press('Enter');
  await expect(page.locator('#finder a:visible')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

for (const denied of [false, true]) {
  test('copy example with clipboard ' + (denied ? 'denied' : 'available'), async ({ page }) => {
    await page.addInitScript(blocked => {
      Object.defineProperty(navigator, 'clipboard', { value: {
        async writeText(text: string) {
          if (blocked) throw new Error('Permission denied');
          document.body.dataset.copied = text;
        },
      } });
    }, denied);
    await page.goto('/installation.html');
    const block = page.locator('.sg-code-block').first();
    const source = await block.locator('code').innerText();
    await block.locator('button').click();
    await expect(block.getByRole('status')).toContainText(denied ? 'manually' : 'copied');
    expect(await page.evaluate(blocked => blocked ? getSelection()?.toString() : document.body.dataset.copied, denied)).toBe(source);
  });
}

test('mobile navigation and code work without scripts', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  await page.goto('/installation.html');
  await page.locator('.mobile-menu summary').press('Enter');
  await expect(page.locator('.mobile-menu [aria-current=page]')).toHaveText('Installation');
  await expect(page.locator('.sg-code-block code').first()).toBeVisible();
  await expect(page.locator('[data-copy]').first()).toBeHidden();
  await page.close();
});
