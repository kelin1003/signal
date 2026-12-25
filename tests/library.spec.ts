import { test, expect, type Page } from '@playwright/test';

async function demo(page: Page, name: string, mode = 'overview') {
  await page.goto('/storybook/iframe.html?viewMode=story&embed=demo&id=components-' + name + '--' + mode);
  const example = page.locator('#storybook-root .demo');
  await expect(example).toBeVisible();
  await expect(page.locator('#storybook-root h1')).toBeHidden();
  return example;
}

test('tab navigation follows direction and skips unavailable panels', async ({ page }) => {
  const tabs = await demo(page, 'tabs');
  const summary = tabs.getByRole('tab', { name: 'Summary' });
  const events = tabs.getByRole('tab', { name: 'Events' });
  await summary.press('ArrowRight');
  await expect(events).toBeFocused();
  await expect(events).toHaveAttribute('aria-selected', 'true');
  await expect(tabs.getByRole('tabpanel')).toHaveText(/Warning opened/);
  await events.press('Home');
  await expect(summary).toBeFocused();
  await summary.press('End');
  await expect(events).toBeFocused();
  await events.press('Tab');
  await expect(tabs.getByRole('tabpanel')).toBeFocused();
  await demo(page, 'tabs', 'failure');
  await expect(events).toBeDisabled();
  await summary.press('ArrowLeft');
  await expect(summary).toBeFocused();
});

test('focus and Escape work for hover help, popover and modal drawer', async ({ page }) => {
  const tip = await demo(page, 'tooltip');
  const button = tip.getByRole('button');
  await button.focus();
  await expect(tip.getByRole('tooltip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip.getByRole('tooltip')).toBeHidden();
  await expect(button).toBeFocused();

  const popover = await demo(page, 'popover');
  await popover.getByRole('button', { name: 'Sampling details' }).press('Enter');
  await expect(popover.locator('[popover]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popover.locator('[popover]')).toBeHidden();

  const drawer = await demo(page, 'drawer');
  const opener = drawer.getByRole('button', { name: 'Show history' });
  await opener.press('Enter');
  await expect(drawer.getByRole('dialog')).toBeVisible();
  await expect(drawer.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('native controls preserve names, selection and recovery focus', async ({ page }) => {
  const form = await demo(page, 'search', 'failure');
  await expect(form.getByRole('status')).toContainText('No matches');
  await form.getByRole('button', { name: 'Clear' }).press('Enter');
  const query = form.getByRole('searchbox');
  await expect(query).toBeFocused();
  await query.fill('North');
  await query.press('Enter');
  await expect(form.getByRole('status')).toContainText('2 found');

  const text = await demo(page, 'text-input', 'failure');
  const field = text.getByRole('textbox', { name: 'Report name' });
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await field.fill('North handover');
  await expect(field).toHaveAttribute('aria-invalid', 'false');

  const toggle = (await demo(page, 'switch')).getByRole('switch');
  await toggle.press('Space');
  await expect(toggle).toBeChecked();
  await expect(toggle).toHaveAccessibleName('Compact readings');

  const radios = await demo(page, 'radio');
  await radios.getByRole('radio', { name: 'Last hour' }).press('ArrowDown');
  await expect(radios.getByRole('radio', { name: 'Full shift' })).toBeChecked();
});

test('pagination, notification dismissal and retry retain a useful focus target', async ({ page }) => {
  const pages = await demo(page, 'pagination');
  await pages.getByRole('button', { name: 'Next' }).press('Enter');
  await expect(pages.getByRole('button', { name: 'Page 2' })).toBeFocused();
  await expect(pages.getByRole('status')).toContainText('11–18');

  const toast = await demo(page, 'toast');
  await toast.getByRole('button', { name: 'Dismiss' }).press('Enter');
  await expect(toast.getByRole('button', { name: 'Save report' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(toast.getByRole('status')).toHaveText('Latest report saved.');

  const empty = await demo(page, 'empty-state', 'failure');
  await empty.getByRole('button', { name: 'Retry' }).press('Enter');
  await expect(empty.getByText(/2 sites found/)).toBeFocused();
});

test('command and form patterns respond to native activation', async ({ page }) => {
  const icon = await demo(page, 'icon-button');
  await icon.getByRole('button', { name: 'Refresh readings' }).press('Space');
  await expect(icon.getByRole('status')).toHaveText(/Checked again/);

  const group = await demo(page, 'button-group');
  await group.getByRole('button', { name: 'Events' }).press('Enter');
  await expect(group.getByRole('button', { pressed: true })).toHaveCount(2);

  const select = await demo(page, 'select');
  await select.getByRole('combobox').selectOption({ label: 'West' });
  await expect(select.getByRole('status')).toHaveText('West');

  const checkbox = (await demo(page, 'checkbox')).getByRole('checkbox');
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();
});

test('loading and count patterns handle absent data without inventing zero', async ({ page }) => {
  const badge = await demo(page, 'badge', 'failure');
  await expect(badge.locator('.sg-badge')).toHaveText('Unavailable');
  const progress = await demo(page, 'progress', 'failure');
  await expect(progress.getByRole('progressbar')).not.toHaveAttribute('value');
  const loading = await demo(page, 'skeleton');
  await loading.getByRole('button', { name: 'Complete loading' }).press('Enter');
  await expect(loading.getByRole('status')).toHaveText('Summary loaded.');
  await expect(loading.locator('[aria-busy]')).toHaveAttribute('aria-busy', 'false');
});

test('navigation links preserve an identifiable current page', async ({ page }) => {
  const menu = await demo(page, 'side-navigation');
  await menu.getByRole('link', { name: 'Reports' }).press('Enter');
  await expect(menu.locator('[aria-current="page"]')).toHaveText('Reports');
  const trail = await demo(page, 'breadcrumbs');
  await trail.getByRole('link', { name: 'Sites' }).press('Enter');
  await expect(trail.locator('[aria-current="page"]')).toHaveText('Sites');
  await expect(trail.getByText('All sites')).toBeFocused();
});
