import { existsSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type ElementHandle, type Locator, type Page } from '@playwright/test';
import entries from '@signal/ui/catalogue.json' with { type: 'json' };

declare global {
  interface Window { signalDisplay?: (display: Partial<Display>) => void }
}

type Display = { look: string; theme: string; density: string; direction: string; contrast: string };

// Six rows contain each pair of values of the five settings. All combinations would be 32 rows.
const displays: Display[] = [
  ['folio', 'light', 'comfortable', 'ltr', 'standard'],
  ['folio', 'dark', 'compact', 'rtl', 'standard'],
  ['folio', 'light', 'compact', 'rtl', 'more'],
  ['base', 'light', 'comfortable', 'rtl', 'more'],
  ['base', 'dark', 'comfortable', 'ltr', 'more'],
  ['base', 'dark', 'compact', 'ltr', 'standard'],
].map(([look, theme, density, direction, contrast]) => ({ look, theme, density, direction, contrast }));

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.skip(({ browserName }) => browserName !== 'chromium', 'The engines share this markup. Complete tasks run in all three.');

const show = (page: Page, display: Partial<Display>) => page.evaluate(display => window.signalDisplay!(display), display);

async function open(page: Page, story: string) {
  await page.goto(`/storybook/iframe.html?id=${story}&viewMode=story&embed=demo`);
  const demo = page.locator('.demo');
  await expect(demo).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // An overlay has nothing to check while it is closed.
  const opener = demo.locator('[aria-haspopup], [popovertarget]:not([popovertargetaction=hide]), [aria-expanded=false]').filter({ visible: true }).first();
  if (await opener.count()) await opener.click();
  const described = demo.locator('.sg-tooltip-anchor > :first-child');
  if (await described.count()) await described.focus();
  return demo;
}

/** WCAG 2.2, 2.5.8: 24 by 24 px, or space around the target, or a link in a sentence. */
const smallTargets = (demo: Locator) => demo.evaluate(root => {
  const selector = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role^=menuitem], [role=option], [tabindex="0"]:not([role=tabpanel], [role=region])';
  const targets = [...root.querySelectorAll<HTMLElement>(selector)].filter(node => node.checkVisibility({ visibilityProperty: true })).map(node => {
    const boxes = [node, ...(node instanceof HTMLInputElement ? node.labels ?? [] : [])].map(item => item.getBoundingClientRect());
    const left = Math.min(...boxes.map(box => box.left)), right = Math.max(...boxes.map(box => box.right));
    const top = Math.min(...boxes.map(box => box.top)), bottom = Math.max(...boxes.map(box => box.bottom));
    return { node, left, right, top, bottom, x: (left + right) / 2, y: (top + bottom) / 2, small: right - left < 23.9 || bottom - top < 23.9 };
  });
  return targets.filter(target => target.small && !target.node.matches('p a') && targets.some(other => {
    if (other === target) return false;
    if (other.small) return Math.hypot(other.x - target.x, other.y - target.y) < 24;
    const dx = Math.max(other.left - target.x, 0, target.x - other.right);
    const dy = Math.max(other.top - target.y, 0, target.y - other.bottom);
    return Math.hypot(dx, dy) < 12;
  })).map(({ node }) => node.outerHTML.slice(0, 120));
});

/** Text that is outside its control, or cut by an ancestor that hides its overflow. */
const cutLabels = (demo: Locator) => demo.evaluate(root => {
  const controls = 'button, a.sg-button, label, legend, summary, h2, [role=tab], [role=option], [role^=menuitem], .sg-status, .sg-badge, .sg-severity, .sg-notice';
  return [...root.querySelectorAll<HTMLElement>(controls)].filter(node => {
    if (!node.checkVisibility({ visibilityProperty: true }) || node.closest('.sg-visually-hidden')) return false;
    const range = document.createRange();
    range.selectNodeContents(node);
    const text = range.getBoundingClientRect(), box = node.getBoundingClientRect();
    const hidden = getComputedStyle(node).overflow !== 'visible' && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1);
    return hidden || text.left < box.left - 1 || text.right > box.right + 1;
  }).map(node => node.outerHTML.slice(0, 120));
});

/** Each sign of a state must stay when the browser replaces the colors. */
async function lostSigns(demo: Locator) {
  const lost: string[] = [];
  const compare = async (target: ElementHandle<HTMLElement | SVGElement>, name: string, on: string | null, off: string | null) => {
    const set = (value: string | null) => target.evaluate((node, [name, value]) => {
      if (name === 'checked') (node as HTMLInputElement).checked = value !== null;
      else if (value === null) node.removeAttribute(name!);
      else node.setAttribute(name!, value);
    }, [name, value] as const);
    await set(on);
    const before = await target.screenshot();
    await set(off);
    const after = await target.screenshot();
    await set(on);
    if (before.equals(after)) lost.push(`${name}="${on}" looks like ${off === null ? 'no attribute' : `"${off}"`}`);
  };
  for (const [selector, name, on, off] of [
    ['[aria-pressed]', 'aria-pressed', 'true', 'false'],
    ['[role=tab]', 'aria-selected', 'true', 'false'],
    ['a[aria-current]', 'aria-current', 'page', null],
    ['.sg-input', 'aria-invalid', 'true', null],
    ['input[type=checkbox], input[type=radio]', 'checked', '', null],
    ['.sg-status', 'data-state', 'normal', 'stale'],
    ['.sg-status', 'data-state', 'normal', 'critical'],
    ['.sg-severity', 'data-severity', 'critical', 'minor'],
  ] as const) {
    const target = demo.locator(selector).filter({ visible: true }).first();
    // A handle stays on the element when the selector depends on the attribute.
    if (await target.count()) await compare((await target.elementHandle())!, name, on, off);
  }
  return lost;
}

for (const entry of entries) {
  test(`${entry.name} meets the automated accessibility checks`, async ({ page }) => {
    const demo = await open(page, entry.story);
    const width = () => page.evaluate(() => document.documentElement.scrollWidth);

    for (const display of displays) {
      await show(page, display);
      const { violations } = await new AxeBuilder({ page }).include('.demo').withTags(wcag).analyze();
      expect.soft(violations.map(issue => [issue.id, issue.nodes.map(node => node.target)]), JSON.stringify(display)).toEqual([]);
    }

    await show(page, { density: 'compact' });
    expect.soft(await smallTargets(demo), 'targets in compact density').toEqual([]);

    const moving = await demo.evaluate(root => [root, ...root.querySelectorAll('*')].flatMap(node => ['', '::before', '::after'].filter(part => {
      const style = getComputedStyle(node, part);
      return style.animationName !== 'none' || style.transitionDuration.split(', ').some(time => parseFloat(time) > 0.001);
    }).map(part => node.className + part)));
    expect.soft(moving, 'motion with prefers-reduced-motion').toEqual([]);

    await page.setViewportSize({ width: 320, height: 800 });
    for (const direction of ['ltr', 'rtl']) {
      await show(page, { direction });
      expect.soft(await width(), '320 px, ' + direction).toBeLessThanOrEqual(320);
    }

    await page.setViewportSize({ width: 640, height: 960 });
    await show(page, {});
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect.soft(await width(), '200% text').toBeLessThanOrEqual(640);
    expect.soft(await cutLabels(demo), '200% text').toEqual([]);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

    await page.emulateMedia({ forcedColors: 'active' });
    expect.soft(await lostSigns(demo), 'forced colors').toEqual([]);
  });
}

// The maintainer creates and approves the references:
// pnpm exec playwright test tests/components.spec.ts --project chromium --grep appearance --update-snapshots
for (const entry of entries) {
  for (const { look, theme } of [{ look: 'folio', theme: 'light' }, { look: 'base', theme: 'dark' }]) {
    test(`appearance of ${entry.name} in ${look} ${theme}`, async ({ page }, info) => {
      const name = `${entry.story.split('--')[0]}-${look}-${theme}.png`;
      const update = ['all', 'changed'].includes(info.config.updateSnapshots);
      test.skip(process.platform !== 'darwin', 'The references use the macOS build of Chromium.');
      test.skip(!update && !existsSync(info.snapshotPath(name)), 'No approved reference.');
      await open(page, entry.story);
      await show(page, { look, theme });
      // The note is documentation. The order of the date parts follows the region of the computer.
      await page.addStyleTag({ content: '.demo-note { display: none } ::-webkit-datetime-edit { visibility: hidden }' });
      // An open dialog is in the top layer, outside the box of the example.
      await page.setViewportSize({ width: 800, height: 600 });
      // State colors are pale, and a small icon has 10 to 30 pixels. The usual limits do not see their loss.
      // The Mac of CI has a different processor. Here, a different renderer changed at most 89 pixels.
      await expect(page).toHaveScreenshot(name, { threshold: 0.05, maxDiffPixels: process.env.CI ? 100 : 8 });
    });
  }
}
