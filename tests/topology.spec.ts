import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { SignalTopology } from '@signal/ui/topology';

async function story(page: Page, mode = 'overview', globals = '') {
  await page.goto(`/storybook/iframe.html?viewMode=story&embed=demo&id=components-topology--${mode}&globals=${globals}`);
  const map = page.locator('sg-topology').first();
  await expect(map.locator('.sg-topology-node')).toHaveCount(14);
  return map;
}
const node = (page: Page, name: string) => page.locator('sg-topology').first().getByRole('button', { name: new RegExp('^' + name) });

async function axe(page: Page, area = '#storybook-root') {
  const { violations } = await new AxeBuilder({ page }).include(area).analyze();
  expect(violations.map(issue => [issue.id, issue.nodes.map(item => item.target)])).toEqual([]);
}

test('a node has its state, detail and links in its name, and the failed link has a cross', async ({ page }) => {
  const map = await story(page);
  await expect(map.getByRole('group', { name: 'Regional network' })).toBeVisible();
  await expect(node(page, 'Quay 21')).toHaveAccessibleName('Quay 21, Stale, Last reading 09:58 UTC, 1 link');
  await expect(map.locator('.sg-topology-sign[data-state="critical"]')).toHaveText('1 Gbit/s');
  await expect(map.locator('.sg-topology-link[data-state="critical"]')).toHaveCSS('stroke-dasharray', /9(px)?, 6(px)?/);
  await axe(page);
});

for (const direction of ['ltr', 'rtl']) {
  test(`the arrow keys follow the picture on a ${direction} page`, async ({ page }) => {
    const map = await story(page, 'overview', 'direction:' + direction);
    await expect(page.locator('html')).toHaveAttribute('dir', direction);
    await expect(map.locator('[tabindex="0"]')).toHaveCount(1);
    await node(page, 'Core North').focus();
    await page.keyboard.press('ArrowRight');
    await expect(node(page, 'Core South')).toBeFocused();
    // The last node stays when the picture ends.
    await page.keyboard.press('ArrowUp');
    await expect(node(page, 'Core South')).toBeFocused();
    const [north, south] = await Promise.all(['Core North', 'Core South'].map(name => node(page, name).boundingBox()));
    expect(south!.x).toBeGreaterThan(north!.x);
    await page.keyboard.press('ArrowDown');
    await expect(node(page, 'Agg East')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(node(page, 'Agg Central')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Home');
    await expect(node(page, 'Core North')).toBeFocused();
    await page.keyboard.press('End');
    await expect(node(page, 'Quay 21')).toBeFocused();
    await expect(map.locator('[tabindex="0"]')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(node(page, 'Quay 21')).toHaveAttribute('aria-current', 'true');
    await expect(map.locator('.sg-topology-text')).toHaveText('Quay 21. Stale. Last reading 09:58 UTC. Links: Agg East (Critical, 1 Gbit/s).');
  });
}

test('the map and the table share one selection', async ({ page }) => {
  const map = await story(page);
  const row = page.getByRole('table').getByRole('button', { name: 'Agg East' });
  await node(page, 'Agg East').click();
  await expect(row).toHaveAttribute('aria-current', 'true');
  await expect(node(page, 'Quay 21')).toHaveAttribute('data-relation', 'near');
  await expect(node(page, 'Hill 02')).toHaveAttribute('data-relation', 'far');
  await expect(map.locator('.sg-topology-link[data-relation="near"]')).toHaveCount(6);
  await axe(page);
  await page.getByRole('table').getByRole('button', { name: 'North 07' }).click();
  await expect(node(page, 'North 07')).toHaveAttribute('aria-current', 'true');
  await expect(map.locator('[aria-current]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Show all links' }).click();
  await expect(map.locator('[aria-current], [data-relation]')).toHaveCount(0);
});

test('an update keeps the controls, the focus, the selection and the positions', async ({ page }) => {
  const map = await story(page);
  await node(page, 'Tower 16').press('Space');
  const result = await map.evaluate((element: SignalTopology) => {
    const events: string[] = [];
    element.addEventListener('sg-topology-select', event => events.push(event.detail.id));
    const model = element.model!;
    const before = [...element.querySelectorAll('button')];
    const places = before.map(button => button.style.cssText);
    element.model = {
      ...model,
      nodes: model.nodes.map(item => ({ ...item, state: 'unknown' as const })),
      links: model.links.map(item => ({ ...item, state: 'critical' as const })),
    };
    const after = [...element.querySelectorAll('button')];
    const same = after.every((button, index) => button === before[index] && button.style.cssText === places[index]);
    // A new first node changes the order in the document.
    element.model = { ...model, nodes: [{ id: 'core-0', label: 'Core Zero', state: 'normal', tier: 0 }, ...model.nodes] };
    const kept = document.activeElement === before.find(button => button.dataset.id === 'tower-16');
    element.selected = 'quay-21';
    const quiet = events.length;
    // The focused node leaves. The focus stays in the map, and the selection waits for the node.
    element.model = { ...model, nodes: model.nodes.filter(item => item.id !== 'tower-16'),
      links: model.links.filter(item => item.target !== 'tower-16') };
    return { same, kept, quiet, inside: element.contains(document.activeElement), selected: element.selected };
  });
  expect(result).toEqual({ same: true, kept: true, quiet: 0, inside: true, selected: 'quay-21' });
  await expect(node(page, 'Quay 21')).toBeFocused();
});

test('an incorrect model gives the cause, and the element recovers', async ({ page }) => {
  await story(page);
  const result = await page.evaluate(() => {
    const element = document.createElement('sg-topology');
    const problems: string[] = [];
    element.addEventListener('sg-topology-error', event => problems.push(event.detail.message));
    document.body.append(element);
    const text = () => element.querySelector('.sg-topology-text')!.textContent;
    const nodes = [{ id: 'a', label: 'A', state: 'normal' as const }];
    element.model = { label: 'Test', nodes: [], links: [], messages: { empty: 'Nothing here.' } };
    const empty = text();
    element.model = { label: 'Test', nodes, links: [] };
    element.querySelector('button')!.focus();
    element.model = { label: 'Test', nodes: [...nodes, ...nodes], links: [] };
    const invalid = [text(), element.contains(document.activeElement), element.querySelector<HTMLElement>('.sg-topology-map')!.hidden];
    element.model = { label: 'Test', nodes: [{ ...nodes[0], state: 'down' as never }], links: [] };
    const button = element.querySelector('button')!;
    return { empty, invalid, problems, state: button.dataset.state, focused: document.activeElement === button, name: button.ariaLabel };
  });
  expect(result).toEqual({
    empty: 'Nothing here.',
    invalid: ['Map unavailable. Check the nodes and links.', true, true],
    problems: ['sg-topology: two nodes have the id "a". Give each node its own id.'],
    state: 'unknown', focused: true, name: 'A, Unknown, 0 links',
  });
});

test('nothing looks healthy when the feed is lost', async ({ page }) => {
  const map = await story(page, 'failure');
  await expect(map.locator('[data-state="normal"], [data-state="cleared"]')).toHaveCount(0);
  await expect(page.locator('#storybook-root figure pre')).toContainText('unknown node "quay-99". Add the node');
  await axe(page);
});

test('the map scrolls in its own region on a small page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const map = await story(page);
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(await wide()).toBeLessThanOrEqual(0);
  await page.getByRole('table').getByRole('button', { name: 'Quay 21' }).click();
  // The page does not scroll to the map, so compare the node with the region only.
  const inside = await node(page, 'Quay 21').evaluate(element => {
    const [box, region] = [element, element.closest('.sg-topology-map')!].map(item => item.getBoundingClientRect());
    return box.left >= region.left && box.right <= region.right;
  });
  expect(inside).toBe(true);
  for (const box of await map.getByRole('button').evaluateAll(list => list.map(item => item.getBoundingClientRect().toJSON()))) {
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  }
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  expect(await wide()).toBeLessThanOrEqual(0);
});

test('nodes do not cover each other, and lines follow a new width', async ({ page }) => {
  const map = await story(page);
  const covered = () => map.getByRole('button').evaluateAll(list => {
    const boxes = list.map(item => item.getBoundingClientRect());
    return boxes.some((a, index) => boxes.slice(index + 1).some(b =>
      a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
  });
  const view = () => map.locator('svg').getAttribute('viewBox');
  const before = await view();
  expect(await covered()).toBe(false);
  await page.setViewportSize({ width: 700, height: 900 });
  await expect.poll(view).not.toBe(before);
  expect(await covered()).toBe(false);
});

test('forced colors keep the signs, the line styles and the selection', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium emulates forced colors with system colors.');
  await page.emulateMedia({ forcedColors: 'active' });
  const map = await story(page);
  await node(page, 'Agg East').click();
  const color = (selector: string, name: string) => map.locator(selector).first()
    .evaluate((element, property) => getComputedStyle(element).getPropertyValue(property), name);
  expect(await color('.sg-topology-link[data-state="critical"]', 'stroke')).toBe(await color('.sg-topology-link[data-state="normal"]', 'stroke'));
  expect(await color('.sg-topology-link[data-state="critical"]', 'stroke-dasharray')).not.toBe('none');
  expect(await color('[aria-current]', 'background-color')).not.toBe(await color('[data-relation="far"]', 'background-color'));
  await axe(page, 'sg-topology');
});

test('strict CSP and Trusted Types permit the element, and a second copy gives one warning', async ({ page }) => {
  const messages: string[] = [];
  page.on('console', message => messages.push(message.text()));
  page.on('pageerror', error => messages.push(error.message));
  await page.route('**/topology-csp.html', route => route.fulfill({
    contentType: 'text/html',
    headers: { 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; require-trusted-types-for 'script'; trusted-types 'none'" },
    body: '<!doctype html><html lang="en"><title>CSP</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/ui/tokens.css"><link rel="stylesheet" href="/ui/css/topology.css"><sg-topology></sg-topology><script type="module" src="/topology-csp.js"></script></html>',
  }));
  await page.route('**/topology-csp.js', route => route.fulfill({
    contentType: 'text/javascript',
    body: `const map = document.querySelector('sg-topology');
      // These values are set before the registration.
      map.selected = 'b';
      map.model = { label: 'Two nodes', nodes: [{ id: 'a', label: 'A', state: 'normal' }, { id: 'b', label: 'B', state: 'stale' }],
        links: [{ source: 'a', target: 'b', state: 'critical', label: 'Uplink' }] };
      await import('/ui/topology.js');
      if (location.hash) await import('/ui/topology.js?copy');`,
  }));
  await page.goto('/topology-csp.html');
  const selected = page.getByRole('button', { name: 'B, Stale, 1 link' });
  await expect(selected).toHaveAttribute('aria-current', 'true');
  await expect(selected).toHaveCSS('position', 'absolute');
  await expect(page.locator('.sg-topology-sign')).toHaveText('Uplink');
  // The icon is not part of the test.
  expect(messages.filter(text => !text.includes('data:,'))).toEqual([]);
  await page.goto('about:blank');
  await page.goto('/topology-csp.html#two');
  await expect.poll(() => messages.filter(text => text.includes('second copy'))).toHaveLength(1);
});
