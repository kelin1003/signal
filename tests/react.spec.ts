import { readdirSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const names = readdirSync('packages/react/examples').map(file => file.replace('.tsx', ''));

/** Collect all that a developer would see in the console. */
function watch(page: Page) {
  const messages: string[] = [];
  page.on('console', message => { if (['error', 'warning'].includes(message.type())) messages.push(message.text()); });
  page.on('pageerror', error => messages.push(error.message));
  return messages;
}

async function open(page: Page, examples: string[], options = '') {
  await page.goto('/react/?' + examples.map(name => 'example=' + name).join('&') + options);
  await expect(page.locator('[data-example]')).toHaveCount(examples.length);
}

const example = (page: Page, name: string) => page.locator(`[data-example="${name}"]`);

for (const theme of ['light', 'dark']) {
  test(`the examples have no accessibility problem that axe finds, ${theme}`, async ({ page }) => {
    test.setTimeout(60000);
    const messages = watch(page);
    await open(page, names, '&theme=' + theme);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    for (const [name, button] of [['Dialog', 'Close incident…'], ['Drawer', 'Show history']]) {
      await example(page, name).getByRole('button', { name: button }).click();
      expect((await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations).toEqual([]);
      await page.keyboard.press('Escape');
    }
    expect(messages).toEqual([]);
  });
}

test('the client accepts the server markup of each example', async ({ page }) => {
  const messages = watch(page);
  await open(page, names, '&server');
  await expect(example(page, 'CodeBlock').getByRole('button', { name: 'Copy' })).toBeVisible();
  await expect(example(page, 'Trend').locator('sg-trend svg')).toBeVisible();
  expect(messages).toEqual([]);
});

test('refs reach the main native element', async ({ page }) => {
  await page.goto('/react/?checks');
  await expect(page.locator('[data-refs]')).toHaveText('Button=button IconButton=button LinkButton=a Status=span Card=div Field=div '
    + 'TextArea=textarea SelectField=select SearchField=input Table=table Tabs=div object=input');
  expect(await page.getByRole('checkbox', { name: 'Nine' }).evaluate((node: HTMLInputElement) => node.indeterminate)).toBe(true);
  const cleaned = page.locator('[data-cleaned]');
  const before = Number(await cleaned.textContent());
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(cleaned).toHaveText(String(before + 1));
});

test('forms send, keep and reset native values', async ({ page }) => {
  await page.goto('/react/?checks');
  const form = page.getByRole('form', { name: 'Report' });
  const data = form.locator('[data-form]');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(data).toHaveText('name=North&note=Check&region=west&history=yes&interval=hour');
  await form.getByLabel('Name').fill('West');
  await form.getByRole('switch', { name: 'Compact' }).check();
  await form.getByRole('radio', { name: 'Shift' }).check();
  await form.getByLabel('Name').press('Enter');
  await expect(data).toHaveText('name=West&note=Check&region=west&history=yes&compact=on&interval=shift');
  await form.getByRole('button', { name: 'Reset' }).click();
  await expect(form.getByLabel('Name')).toHaveValue('North');
  await expect(form.getByRole('radio', { name: 'Hour' })).toBeChecked();
});

test('a busy button keeps focus and ignores activation', async ({ page }) => {
  await page.goto('/react/?checks');
  const form = page.getByRole('form', { name: 'Report' });
  const send = form.getByRole('button', { name: 'Send' });
  await form.getByRole('button', { name: 'Toggle busy' }).click();
  await expect(send).toHaveAttribute('aria-busy', 'true');
  await send.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await send.click({ force: true });
  await form.getByLabel('Name').press('Enter');
  await send.focus();
  await expect(send).toBeFocused();
  await expect(form.locator('[data-presses]')).toHaveText('0');
  await expect(form.locator('[data-form]')).toBeEmpty();
  await form.getByRole('button', { name: 'Toggle busy' }).click();
  await send.press('Enter');
  await expect(form.locator('[data-presses]')).toHaveText('1');
  await expect(form.locator('[data-form]')).not.toBeEmpty();
});

test('the owner keeps control of controlled values', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Controlled' });
  const name = section.getByLabel('Upper case');
  await name.fill('northx');
  await expect(name).toHaveValue('NORTHX');
  const locked = section.getByRole('checkbox', { name: 'Locked' });
  await locked.click();
  await expect(locked).not.toBeChecked();
  await section.getByRole('radio', { name: 'One shift' }).check();
  await section.getByRole('button', { name: 'Page 2' }).click();
  await expect(section.locator('[data-controlled]')).toHaveText('NORTHX shift one 2');
});

test('pagination keeps focus when a direction becomes unavailable', async ({ page }) => {
  await page.goto('/react/?checks');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await next.focus();
  await next.press('Enter');
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(next).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Page 3' })).toBeFocused();
});

for (const direction of ['ltr', 'rtl']) {
  test(`tab keys follow the direction, ${direction}`, async ({ page }) => {
    await page.goto('/react/?checks&dir=' + direction);
    const tabs = page.getByRole('region', { name: 'Controlled' });
    const tab = (name: string) => tabs.getByRole('tab', { name });
    const [forward, back] = direction === 'rtl' ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    await tab('One').press(forward);
    await expect(tab('Three')).toBeFocused();
    await expect(tab('Three')).toHaveAttribute('aria-selected', 'true');
    await expect(tabs.getByRole('tabpanel')).toHaveText('Panel three');
    await page.keyboard.press(back);
    await expect(tab('One')).toBeFocused();
    await page.keyboard.press(back);
    await expect(tab('Four')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab('One')).toBeFocused();
    await page.keyboard.press('End');
    await expect(tab('Four')).toHaveAttribute('tabindex', '0');
    await expect(tab('One')).toHaveAttribute('tabindex', '-1');
  });
}

test('a dialog returns focus after each way to close it', async ({ page }) => {
  await page.goto('/react/?checks');
  const messages = watch(page);
  const section = page.getByRole('region', { name: 'Overlays' });
  const opener = section.getByRole('button', { name: 'Inspect' });
  const dialog = page.getByRole('dialog', { name: 'Site' });
  const closed = section.locator('[data-closed]');

  await opener.click();
  await expect(dialog.getByRole('heading', { name: 'Site' })).toBeFocused();
  // The browser focuses the first control before openDialog focuses the title, so its tooltip opens for a moment.
  await expect(dialog.getByRole('tooltip')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(closed).toHaveText('1');

  await opener.click();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await dialog.getByRole('button', { name: 'Remove row' }).click();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(section.getByRole('heading', { name: 'Results' })).toBeFocused();

  const mount = section.getByRole('button', { name: 'Mount' });
  await mount.click();
  await page.getByRole('button', { name: 'Unmount' }).click();
  await expect(mount).toBeFocused();
  expect(messages).toEqual([]);
});

test('a tooltip stays open when its text changes', async ({ page }) => {
  await page.goto('/react/?checks');
  const button = page.getByRole('button', { name: 'Count' });
  const tip = page.getByRole('tooltip', { name: '' }).filter({ hasText: 'Rendered' });
  await button.focus();
  await expect(tip).toHaveText('Rendered 0');
  await button.press('Enter');
  await expect(tip).toHaveText('Rendered 1');
  await expect(button).toHaveAccessibleDescription('Rendered 1');
  await page.keyboard.press('Escape');
  await expect(tip).toBeHidden();
  await expect(button).toBeFocused();
});

test('table selection has a mixed state, a range and no removed rows', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Selection' });
  const all = section.getByRole('checkbox', { name: 'All rows' });
  const row = (id: string) => section.getByRole('checkbox', { name: 'Row ' + id });
  const selected = section.locator('[data-selected]');
  const mixed = () => all.evaluate((node: HTMLInputElement) => node.indeterminate);
  await row('a').click();
  await expect(selected).toHaveText('a');
  expect(await mixed()).toBe(true);
  await row('c').click({ modifiers: ['Shift'] });
  await expect(selected).toHaveText('a,b,c');
  await section.getByRole('button', { name: 'Remove row a' }).click();
  await expect(selected).toHaveText('b,c');
  await all.click();
  await expect(selected).toHaveText('b,c,d');
  expect(await mixed()).toBe(false);
  await all.click();
  await expect(selected).toBeEmpty();
});

test('search submits, clears and returns focus', async ({ page }) => {
  await open(page, ['SearchField']);
  const query = page.getByRole('searchbox', { name: 'Site name' });
  await query.fill('west');
  await query.press('Enter');
  await expect(page.getByRole('status')).toHaveText('1 found: West 03');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(query).toHaveValue('');
  await expect(query).toBeFocused();
  await expect(page.getByRole('status')).toContainText('3 found');
});

test('sorting keeps a missing reading last and keeps focus', async ({ page }) => {
  await open(page, ['SortHeader']);
  const sort = page.getByRole('button', { name: 'Latency (ms)' });
  const rows = page.locator('tbody th');
  await expect(rows).toHaveText(['West 03', 'North 02', 'North 07']);
  await sort.press('Enter');
  await expect(rows).toHaveText(['North 02', 'West 03', 'North 07']);
  await expect(sort).toBeFocused();
  await expect(page.locator('[aria-sort]')).toHaveCount(1);
});

for (const denied of [false, true]) {
  test(`copy gives its result in words, clipboard ${denied ? 'denied' : 'available'}`, async ({ page }) => {
    await page.addInitScript(blocked => {
      Object.defineProperty(navigator, 'clipboard', { value: {
        async writeText() { if (blocked) throw new Error('Permission denied'); },
      } });
    }, denied);
    await open(page, ['CodeBlock']);
    await page.getByRole('button', { name: 'Copy' }).click();
    await expect(page.getByRole('status')).toHaveText(denied ? /text is selected/ : 'Copied to the clipboard.');
  });
}

test('the page works at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, names);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('Combobox gives the value to its owner and to the form', async ({ page }) => {
  await open(page, ['Combobox']);
  const input = page.getByRole('combobox', { name: 'Site' });
  await expect(input).toHaveValue('North 07');
  await expect(page.locator('input[name=site]')).toHaveValue('north-07');
  await input.fill('West');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('West 03');
  await expect(page.locator('input[name=site]')).toHaveValue('west-03');
  await input.fill('');
  await input.press('Tab');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Select a site from the list.');
});

test('Combobox shows only the answer to the newest query', async ({ page }) => {
  await page.goto('/react/?checks');
  const input = page.getByRole('combobox', { name: 'Site on the server' });
  const state = page.locator('[data-search]');
  await input.pressSequentially('ab');
  await expect(page.getByRole('listbox', { name: 'Site on the server' }).getByRole('option')).toHaveText(['ab 07', 'ab 08']);
  await expect(state).toHaveText('null a:aborted ab:used');
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('ab 07');
  await expect(state).toHaveText(/^ab-07 /);
  // An edit clears the value of the owner. The owner then refuses this option, so the field stays empty.
  await input.fill('ab');
  await page.getByRole('option', { name: 'ab 08' }).click();
  await expect(input).toHaveValue('');
  await expect(state).toHaveText(/^null /);
  await input.fill('fail');
  await expect(page.getByRole('region', { name: 'Server search' })).toContainText('The options did not load.');
  await expect(input).toHaveValue('fail');
});

test('TimeRangeField reports a valid range', async ({ page }) => {
  await open(page, ['TimeRangeField']);
  await expect(page.getByLabel('Start (UTC)')).toHaveValue('2026-01-15T09:05');
  await page.getByRole('button', { name: '15 min' }).click();
  await expect(page.getByRole('status')).toHaveText('Readings for 15 minutes');
  await expect(page.getByLabel('Start (UTC)')).toHaveValue('2026-01-15T09:50');
});

test('Popover opens and returns focus', async ({ page }) => {
  await open(page, ['Popover']);
  const button = page.getByRole('button', { name: 'Sampling details' });
  await button.press('Enter');
  await expect(page.locator('[popover]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[popover]')).toBeHidden();
  await expect(button).toBeFocused();
});

test('Menu runs a command one time in StrictMode', async ({ page }) => {
  await open(page, ['Menu']);
  const button = page.getByRole('button', { name: 'Actions for North 07' });
  await button.press('Enter');
  const menu = page.getByRole('menu', { name: 'Actions for North 07' });
  await expect(menu.getByRole('menuitem', { name: 'Acknowledge alarm' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('status')).toHaveText('Alarm acknowledged.');
  await expect(button).toBeFocused();
});

test('EventLog shows each entry one time in StrictMode', async ({ page }) => {
  await open(page, ['EventLog']);
  const entries = page.getByRole('log').getByRole('listitem');
  await expect(entries).toHaveCount(2);
  await page.getByRole('button', { name: 'Simulate an event' }).click();
  await expect(entries).toHaveCount(3);
});

test('useRowWindow renders only the rows in view', async ({ page }) => {
  await open(page, ['RowWindow']);
  const scroll = page.getByRole('region', { name: 'Events of this week' });
  expect(await scroll.locator('tbody th').count()).toBeLessThan(60);
  await scroll.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(scroll.getByRole('rowheader', { name: '10000', exact: true })).toBeVisible();
  await expect(scroll.locator('[aria-rowindex="10001"]')).toHaveCount(1);
  expect(await scroll.locator('tbody th').count()).toBeLessThan(60);
});

test('Trend reports the selected reading', async ({ page }) => {
  await open(page, ['Trend']);
  await page.getByRole('button', { name: 'Previous reading' }).click();
  await expect(page.getByText('Selected: 10:04 UTC, 91')).toBeVisible();
});

test('the owner keeps control of the selected reading and hears about a bad model', async ({ page }) => {
  await page.goto('/react/?checks');
  const chart = page.getByRole('region', { name: 'Chart' });
  const state = chart.locator('[data-chart]');
  const plot = chart.getByRole('slider');
  await plot.press('ArrowLeft');
  await expect(state).toHaveText('1');
  await plot.press('Home');
  await expect(state).toHaveText('1');
  await expect(plot).toHaveAttribute('aria-valuetext', /10:01/);
  await chart.getByRole('button', { name: 'Follow the newest' }).click();
  await expect(plot).toHaveAttribute('aria-valuetext', /10:02/);
  await chart.getByRole('button', { name: 'Reverse the samples' }).click();
  await expect(state).toContainText('sg-trend');
});

test('Topology selects a node for its owner', async ({ page }) => {
  await open(page, ['Topology']);
  await expect(page.locator('li[aria-current]')).toContainText('North 07');
  await page.locator('sg-topology').getByRole('button', { name: /North 02/ }).click();
  await expect(page.locator('li[aria-current]')).toContainText('North 02');
});

test('a form reset also counts when the page renders at the same time', async ({ page }) => {
  const messages = watch(page);
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Resets' });
  const row = (name: string) => section.getByRole('checkbox', { name });
  const press = (name: string) => section.getByRole('button', { name }).click();
  const form = section.locator('form');
  const calls = section.locator('[data-resets]');
  const selected = async (name: string, ids: string) => {
    for (const id of 'abcd') await expect(row(`${name} ${id}`)).toBeChecked({ checked: ids.includes(id) });
  };

  // The page removes the rows at the reset.
  await row('Free a').check();
  await row('Held c').check();
  await press('Reset all');
  await expect(row('Free a')).toHaveCount(0);
  await expect(calls).toHaveText('ab b');
  await press('Change the rows');
  await selected('Free', 'b');
  await selected('Held', 'ac');

  // The page removed the rows before the reset.
  await row('Free d').check();
  await press('Change the rows');
  await press('Reset all');
  await expect(calls).toHaveText('ab b bd b');
  await press('Change the rows');
  await selected('Free', 'b');

  // The rows come back before a timer runs. React renders in a microtask.
  await row('Free a').check();
  await press('Change the rows');
  const names = await form.evaluate(async (form: HTMLFormElement) => {
    form.reset();
    (form.nextElementSibling as HTMLElement).click();
    for (let turn = 0; turn < 20; turn++) await null;
    return Array.from(form.querySelectorAll<HTMLInputElement>(':checked'), input => input.labels![0].textContent!.trim());
  });
  expect(names).toEqual(['Free b', 'Held a', 'Held c']);
  await expect(calls).toHaveText('ab b bd b ab b');

  // Three resets are one change.
  await row('Free c').check();
  await form.evaluate((form: HTMLFormElement) => { for (let count = 0; count < 3; count++) form.reset(); });
  await expect(calls).toHaveText('ab b bd b ab b bc b');
  await press('Change the rows');

  await press('Give a name');
  const site = section.getByRole('combobox', { name: 'Late site' });
  await site.fill('West');
  await site.press('ArrowDown');
  await site.press('Enter');
  const data = () => form.evaluate((form: HTMLFormElement) => new FormData(form).get('site'));
  expect(await data()).toBe('west');
  const later = await form.evaluate(async (form: HTMLFormElement) => {
    form.reset();
    const next = new FormData(form).get('site');
    for (let turn = 0; turn < 20; turn++) await null;
    return [next, new FormData(form).get('site')];
  });
  expect(later).toEqual(['', '']);
  await expect(site).toHaveValue('');

  // The page sends the form in the same task as its change of required. React resets the form after the action.
  await press('Change the rows');
  await row('Free a').check();
  await press('Send without a range');
  await expect(calls).toHaveText('ab b bd b ab b bc b ab sent b');
  await selected('Held', 'ac');
  expect(messages).toEqual([]);
});

test('a moved preset reaches the owner, and the owner decides', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Clock' });
  const end = (name: string) => section.getByRole('group', { name, exact: true }).getByLabel('End (UTC)');
  const calls = section.locator('[data-calls]');
  await section.getByRole('button', { name: 'Render' }).click();
  await expect(calls).toBeEmpty();
  await section.getByRole('button', { name: 'New reading', exact: true }).click();
  await expect(calls).toHaveText('accepts:09:05-10:05 refuses:09:05-10:05 free:09:05-10:05');
  await expect(section.locator('[data-owner]')).toHaveText('09:05-10:05');
  await expect(end('Accepts')).toHaveValue('2026-01-15T10:05');
  await expect(end('Refuses')).toHaveValue('2026-01-15T10:00');
  await expect(end('Free')).toHaveValue('2026-01-15T10:05');
  await section.getByRole('button', { name: 'Render' }).click();
  // The new value of the owner wins over the preset, and the refused preset does not follow any more.
  await section.getByRole('button', { name: 'New reading and range' }).click();
  await expect(calls).toHaveText('accepts:09:05-10:05 refuses:09:05-10:05 free:09:05-10:05 free:09:10-10:10');
  await expect(end('Accepts')).toHaveValue('2026-01-15T10:00');
});

test('search clears a default value and a controlled value', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Searches' });
  for (const name of ['Default', 'Owned']) {
    const search = section.getByRole('search', { name });
    await search.getByRole('button', { name: 'Clear' }).click();
    await expect(search.getByRole('searchbox')).toHaveValue('');
    await expect(search.getByRole('searchbox')).toBeFocused();
  }
  await expect(section.locator('[data-text]')).toBeEmpty();
  await expect(section.locator('[data-found]')).toHaveText('default: owned:');
});

for (const name of ['Live options', 'Live messages']) {
  test(`Combobox accepts a press while the page renders, ${name}`, async ({ page }) => {
    await page.goto('/react/?checks');
    const section = page.getByRole('region', { name: 'Live', exact: true });
    const ticks = section.locator('[data-ticks]');
    await section.getByRole('button', { name: 'Toggle live' }).click();
    await section.getByRole('combobox', { name }).click();
    const option = section.getByRole('option', { name: 'West' });
    await option.hover();
    await page.mouse.down();
    const before = Number(await ticks.textContent());
    await expect.poll(async () => Number(await ticks.textContent())).toBeGreaterThan(before + 2);
    await page.mouse.up();
    await expect(section.locator('[data-site]')).toHaveText('west');
  });
}

test('a menu button can have a tooltip', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Triggers' });
  const button = section.getByRole('button', { name: 'Actions' });
  const menu = page.getByRole('menu', { name: 'Actions' });
  await expect(button).toHaveAccessibleDescription('Commands for this site');
  await expect(button).toHaveAttribute('aria-haspopup', 'menu');
  await button.focus();
  await expect(section.getByRole('tooltip')).toBeVisible();
  await button.press('Enter');
  await expect(menu.getByRole('menuitem')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(section.locator('[data-result]')).toHaveText('Acknowledged');
  await expect(button).toBeFocused();
});

test('a menu button with a tooltip works with a pointer', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Triggers' });
  const button = section.getByRole('button', { name: 'Actions' });
  await button.hover();
  await expect(section.getByRole('tooltip')).toBeVisible();
  await button.click();
  await expect(section.getByRole('tooltip')).toBeHidden();
  await page.getByRole('menuitem', { name: 'Acknowledge' }).click();
  await expect(section.locator('[data-result]')).toHaveText('Acknowledged');
});

test('Combobox follows the disabled and form attributes', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Parts' });
  await section.getByRole('button', { name: 'Send parts' }).press('Enter');
  await expect(section.locator('[data-parts]')).toHaveText('outside=west');
});

test('a dialog agrees with its owner after each close', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Owners' });
  const kept = page.getByRole('dialog', { name: 'Kept' });
  await section.getByRole('button', { name: 'Keep open' }).press('Enter');
  await kept.getByRole('button', { name: 'Close' }).press('Enter');
  await expect(section.locator('[data-closes]')).toHaveText('1');
  await expect(kept.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(section.locator('[data-closes]')).toHaveText('2');
  await expect(kept).toBeHidden();
  await expect(section.getByRole('button', { name: 'Keep open' })).toBeFocused();

  const again = page.getByRole('dialog', { name: 'Again' });
  await section.getByRole('button', { name: 'Open again' }).press('Enter');
  for (let count = 0; count < 3; count++) {
    await again.getByRole('button', { name: 'Continue' }).press('Enter');
    await expect(again.getByRole('heading')).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(again).toBeHidden();
  await expect(section.getByRole('button', { name: 'Open again' })).toBeFocused();
});

for (const name of ['dialog', 'drawer']) {
  test(`a hidden view does not block the page, ${name}`, async ({ page }) => {
    await page.goto('/react/?checks');
    const section = page.getByRole('region', { name: 'Views' });
    const surface = page.getByRole('dialog', { name: `View ${name}` });
    await section.getByRole('button', { name: `Open ${name}` }).press('Enter');
    await surface.getByRole('button', { name: 'Leave' }).press('Enter');
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    const change = section.getByRole('button', { name: 'Change view' });
    await change.focus();
    await expect(change).toBeFocused();
    await expect(section.locator('[data-view-closes]')).toHaveText('0');
    // The state still says open, so the view returns as the operator left it.
    await page.keyboard.press('Enter');
    await expect(surface.getByRole('heading')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(section.locator('[data-view-closes]')).toHaveText('1');
    await expect(section.getByRole('button', { name: `Open ${name}` })).toBeFocused();
  });
}

test('fields keep their values in a hidden view', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Views' });
  const view = section.getByRole('form', { name: 'View' });
  const site = view.getByRole('combobox');
  const change = section.getByRole('button', { name: 'Change view' });
  await site.fill('West');
  await site.press('ArrowDown');
  await site.press('Enter');
  await view.getByRole('button', { name: '15 min' }).press('Enter');
  await change.press('Enter');
  await expect(site).toBeHidden();
  await change.press('Enter');
  await expect(site).toHaveValue('West');
  await expect(view.locator('input[name=view]')).toHaveValue('west');
  // The evidence moved by 10 minutes, and the preset still follows it.
  await expect(view.getByLabel('End (UTC)')).toHaveValue('2026-01-15T10:10');
  await expect(view.getByRole('button', { name: '15 min' })).toHaveAttribute('aria-pressed', 'true');
  await view.getByRole('button', { name: 'Reset view' }).press('Enter');
  await expect(site).toHaveValue('North');
});

test('pagination does not take the focus from a different control', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Slow pages' });
  const note = section.getByLabel('Note for later');
  await section.getByRole('button', { name: 'Next slow page' }).press('Enter');
  await note.focus();
  await expect(section.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
  await expect(note).toBeFocused();
});

test('the live region of an empty toast stays in the page', async ({ page }) => {
  await page.goto('/react/?checks');
  const section = page.getByRole('region', { name: 'Overlays' });
  const status = section.locator('.sg-toast').getByRole('status');
  const dismiss = section.getByRole('button', { name: 'Dismiss' });
  await expect(status).toHaveCount(1);
  await expect(dismiss).toHaveCount(0);
  await section.getByRole('button', { name: 'Notify' }).press('Enter');
  await expect(status).toHaveText('Saved.');
  await dismiss.press('Enter');
  await expect(status).toBeEmpty();
  await expect(dismiss).toHaveCount(0);
});
