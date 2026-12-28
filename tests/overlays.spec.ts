import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

type Library = typeof import('@signal/ui');
declare global {
  interface Window {
    ui: Library;
    calls: unknown[];
    combobox: ReturnType<Library['bindCombobox']>;
  }
}

const tooltip = (id = 'tip') => `<span class="sg-tooltip-anchor">
  <button type="button" class="sg-button" aria-describedby="${id}">Export ${id}</button>
  <span class="sg-tooltip" role="tooltip" id="${id}" hidden>Includes all visible sites, their last readings and the time of the export in UTC.</span>
</span>`;
const popover = `<button class="sg-button" type="button" popovertarget="sampling">Sampling</button>
<div class="sg-popover" id="sampling" popover><p>One reading per minute. Times are shown in UTC. A missing reading stays missing.</p>
  <button class="sg-button" type="button" popovertarget="sampling" popovertargetaction="hide">Close</button></div>`;
const menu = `<button class="sg-button" type="button" popovertarget="actions">Actions</button>
<div class="sg-menu" id="actions" role="menu" popover>
  <button type="button" role="menuitem">Acknowledge</button>
  <button type="button" role="menuitem" aria-disabled="true">Assign <small>No shift</small></button>
  <a role="menuitem" href="#runbook">Open runbook</a>
  <hr>
  <button type="button" role="menuitem" data-variant="danger">Remove from watch list</button>
</div>`;
const combobox = `<div class="sg-combobox sg-field">
  <label for="site">Site</label>
  <input class="sg-input" id="site" role="combobox" aria-controls="sites" aria-expanded="false" aria-autocomplete="list" autocomplete="off">
  <ul class="sg-listbox" id="sites" role="listbox" aria-label="Sites" popover="manual"></ul>
  <input type="hidden" name="site">
  <span class="sg-visually-hidden" role="status"></span>
</div>`;

/** A page with a strict policy: no inline style, no eval and no string that becomes HTML. */
async function mount(page: Page, body: string, dir = 'ltr') {
  await page.route('**/overlay-fixture.html', route => route.fulfill({
    contentType: 'text/html',
    headers: {
      'content-security-policy':
        "default-src 'none'; script-src 'self' 'nonce-fixture'; style-src 'self'; font-src 'self'; form-action 'self'; require-trusted-types-for 'script'",
    },
    body: `<!doctype html><html lang="en" dir="${dir}"><title>Overlays</title>
      <meta name="viewport" content="width=device-width">
      <link rel="stylesheet" href="/ui/styles.css">
      <script type="module" nonce="fixture">import * as ui from '/ui/index.js'; window.ui = ui; window.calls = []</script>
      <body><main><h1>Overlays</h1>${body}</main></body></html>`,
  }));
  await page.goto('/overlay-fixture.html');
  await page.waitForFunction(() => window.ui);
}
const bind = (page: Page, name: 'bindTooltip' | 'bindPopover' | 'bindMenu', selector = 'main button') =>
  page.evaluate(([name, selector]) => { window.ui[name](document.querySelector<HTMLElement>(selector)!); }, [name, selector] as const);

async function mountCombobox(page: Page, { dir = 'ltr', before = '', after = '' } = {}) {
  await mount(page, before + combobox + after, dir);
  await page.evaluate(() => {
    const options = ['Málaga 01', 'North 07', 'North 08', 'South 02'].map((label, index) => ({
      value: `site-${index}`, label, detail: `192.0.2.${index + 1}`, disabled: label === 'North 08',
    }));
    window.combobox = window.ui.bindCombobox(document.querySelector('.sg-combobox')!, {
      options, onChange: option => window.calls.push(option?.label ?? 'none'),
    });
  });
  return { field: page.getByRole('combobox'), list: page.getByRole('listbox'), options: optionsOf(page) };
}
const optionsOf = (page: Page) => page.locator('[role="option"]:not([data-message])');
const calls = (page: Page) => page.evaluate(() => window.calls);
const active = (page: Page) => page.evaluate(() => {
  const id = document.querySelector('[role="combobox"]')!.getAttribute('aria-activedescendant');
  return id && document.getElementById(id)!.querySelector('span')!.textContent;
});
const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(issue => [issue.id, issue.nodes.map(node => node.target)])).toEqual([]);
};
async function completelyVisible(overlay: Locator, name = '') {
  await expect(overlay).toBeVisible();
  await expect.poll(() => overlay.evaluate(element => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return left >= 0 && top >= 0 && right <= document.documentElement.clientWidth && bottom <= innerHeight;
  }), { message: name }).toBe(true);
}

for (const [name, body, binder, role] of [
  ['tooltip', tooltip(), 'bindTooltip', '[role="tooltip"]'],
  ['popover', popover, 'bindPopover', '#sampling'],
  ['menu', menu, 'bindMenu', '#actions'],
  ['combobox', combobox, null, '#sites'],
] as const) {
  test(`${name} is completely visible at each corner at 320 px, in both directions`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 480 });
    for (const dir of ['ltr', 'rtl']) {
      if (binder) {
        await mount(page, body, dir);
        await bind(page, binder);
      } else {
        await mountCombobox(page, { dir });
      }
      const trigger = page.locator('main :is(button, [role="combobox"])').first();
      const overlay = page.locator(role);
      for (const x of ['left', 'right'] as const) {
        for (const y of ['top', 'bottom'] as const) {
          await trigger.evaluate((element, [x, y]) => {
            const box = element.closest<HTMLElement>('.sg-tooltip-anchor, .sg-combobox') ?? element as HTMLElement;
            Object.assign(box.style, { position: 'fixed', inset: 'auto', [x]: '0', [y]: '0' });
          }, [x, y] as const);
          await trigger.focus();
          if (name !== 'tooltip') await trigger.press(name === 'popover' ? 'Enter' : 'ArrowDown');
          await completelyVisible(overlay, `${dir} ${x} ${y}`);
          const covered = await overlay.evaluate((element, selector) => {
            const a = element.getBoundingClientRect();
            const b = document.querySelector(selector)!.getBoundingClientRect();
            return a.top < b.bottom && a.bottom > b.top;
          }, name === 'combobox' ? '[role="combobox"]' : 'main button');
          expect(covered).toBe(false);
          await page.keyboard.press('Escape');
          await expect(overlay).toBeHidden();
          await trigger.blur();
        }
      }
    }
  });
}

test('an overlay follows its anchor in nested scroll containers and hides with it', async ({ page }) => {
  await mount(page, `<div id="outer"><div id="inner">${popover}<p id="end">End</p></div></div>`);
  await page.evaluate(() => {
    for (const id of ['outer', 'inner']) Object.assign(document.getElementById(id)!.style, { overflow: 'auto', height: id === 'outer' ? '300px' : '260px' });
    document.getElementById('end')!.style.marginTop = '900px';
  });
  await bind(page, 'bindPopover');
  const trigger = page.getByRole('button', { name: 'Sampling' });
  const overlay = page.locator('#sampling');
  await trigger.press('Enter');
  await expect(overlay).toBeVisible();
  const distance = () => overlay.evaluate(element =>
    Math.round(element.getBoundingClientRect().top - document.querySelector('main button')!.getBoundingClientRect().bottom));
  await expect.poll(distance).toBe(6);
  await page.locator('#inner').evaluate(element => { element.scrollTop = 20; });
  await expect.poll(distance).toBe(6);
  // A new row above the anchor moves it, and no event reports that.
  await page.evaluate(() => { document.querySelector('h1')!.append(document.createElement('br'), 'New alarm'); });
  await expect.poll(distance).toBe(6);
  await page.locator('#inner').evaluate(element => { element.scrollTop = 600; });
  await expect(overlay).toHaveCSS('visibility', 'hidden');
  await page.locator('#inner').evaluate(element => { element.scrollTop = 0; });
  await expect(overlay).toBeVisible();
});

test('a long overlay scrolls when neither side has room, and keeps its scroll position', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await mount(page, popover);
  await page.evaluate(() => {
    const text = document.querySelector('#sampling p')!;
    text.textContent = 'A missing reading stays missing. '.repeat(40);
  });
  await bind(page, 'bindPopover');
  await page.locator('main button').first().press('Enter');
  const overlay = page.locator('#sampling');
  await completelyVisible(overlay);
  await overlay.evaluate(element => { element.scrollTop = 100; });
  await page.setViewportSize({ width: 320, height: 300 });
  await completelyVisible(overlay);
  expect(await overlay.evaluate(element => element.scrollTop)).toBe(100);
});

test('tooltip opens after a delay for the pointer, one at a time, and the pointer can move onto it', async ({ page }) => {
  await mount(page, tooltip('one') + tooltip('two'));
  await page.evaluate(() => document.querySelectorAll<HTMLElement>('main button').forEach(button => window.ui.bindTooltip(button)));
  const [first, second] = [page.locator('#one'), page.locator('#two')];
  await page.getByRole('button', { name: 'one' }).focus();
  await expect(first).toBeVisible();
  await page.getByRole('button', { name: 'two' }).hover();
  await expect(second).toBeVisible();
  await expect(first).toBeHidden();
  await second.hover();
  await page.waitForTimeout(300);
  await expect(second).toBeVisible();
  await accessible(page);
  await page.mouse.move(0, 0);
  await expect(second).toBeHidden();
});

test('tooltip ignores a touch press that runs the action', async ({ browser, browserName, baseURL }) => {
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: browserName !== 'firefox', viewport: { width: 375, height: 700 } });
  const page = await context.newPage();
  await mount(page, tooltip());
  await bind(page, 'bindTooltip');
  await page.evaluate(() => { document.querySelector('button')!.onclick = () => { window.calls.push('export'); }; });
  await page.getByRole('button').tap();
  await page.waitForTimeout(400);
  expect(await calls(page)).toEqual(['export']);
  await expect(page.getByRole('tooltip')).toBeHidden();
  await context.close();
});

test('a press closes the tooltip, so that it does not cover the menu of the same control', async ({ page }) => {
  await mount(page, menu.replace('popovertarget="actions"', 'popovertarget="actions" aria-describedby="tip"')
    .replace('</button>', '</button><span class="sg-tooltip" role="tooltip" id="tip" hidden>Commands for this site</span>'));
  await bind(page, 'bindTooltip');
  await bind(page, 'bindMenu');
  const trigger = page.getByRole('button', { name: 'Actions' });
  const tip = page.locator('#tip');
  await trigger.hover();
  await expect(tip).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(tip).toBeHidden();
  // The pointer leaves and returns while the menu is open.
  await page.mouse.move(0, 0);
  await trigger.hover();
  await page.waitForTimeout(400);
  await expect(tip).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('Escape goes to a dialog that opened while the pointer showed a tooltip', async ({ page }) => {
  await mount(page, tooltip() + `<button type="button" id="open">Open</button>
    <dialog class="sg-dialog" aria-labelledby="title"><h2 id="title" tabindex="-1">Site</h2></dialog>`);
  await bind(page, 'bindTooltip');
  await page.evaluate(() => {
    const opener = document.querySelector<HTMLElement>('#open')!;
    opener.onclick = () => window.ui.openDialog(document.querySelector('dialog')!, opener);
  });
  const dialog = page.getByRole('dialog');
  await page.locator('[aria-describedby="tip"]').hover();
  await expect(page.locator('#tip')).toBeVisible();
  // One call, because the browser can also hide the tooltip after a moment.
  await page.evaluate(() => document.querySelector<HTMLElement>('#open')!.click());
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#open')).toBeFocused();
});

test('a dismissed tooltip does not emit a delayed hidden mutation after focus moves to a dialog', async ({ page }) => {
  await mount(page, tooltip() + `<button type="button" id="open">Open</button>
    <dialog class="sg-dialog" aria-labelledby="title"><h2 id="title" tabindex="-1">Site</h2></dialog>
    <output id="log"></output>`);
  await bind(page, 'bindTooltip');
  await page.evaluate(() => {
    const tip = document.querySelector<HTMLElement>('#tip')!;
    const opener = document.querySelector<HTMLElement>('#open')!;
    const dialog = document.querySelector('dialog')!;
    const log = document.querySelector<HTMLElement>('#log')!;
    opener.onclick = () => window.ui.openDialog(dialog, opener);
    new MutationObserver(() => {
      log.textContent = tip.hidden ? 'tooltip hidden' : 'tooltip visible';
    }).observe(tip, { attributes: true, attributeFilter: ['hidden'] });
    document.addEventListener('focusin', event => {
      const target = event.target as HTMLElement;
      if (target.id === 'title' || target.id === 'open') log.textContent = `focus #${target.id}`;
    });
  });
  const trigger = page.locator('[aria-describedby="tip"]');
  const opener = page.locator('#open');
  const log = page.locator('#log');

  await trigger.focus();
  await expect(log).toHaveText('tooltip visible');
  await page.keyboard.press('Escape');
  await expect(log).toHaveText('tooltip hidden');
  // Blurring the trigger after Escape must not schedule a late hide() callback.
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(log).toHaveText('focus #title');
  await page.keyboard.press('Escape');
  await expect(log).toHaveText('focus #open');
  await page.waitForTimeout(250);
  await expect(log).toHaveText('focus #open');
});

test('a dialog returns the focus one time, and only when nothing else received it', async ({ page }) => {
  await mount(page, `<button type="button" id="first">Edit North 07</button><button type="button" id="second">Edit West 12</button>
    <input id="next" aria-label="Note"><dialog class="sg-dialog" aria-labelledby="title"><h2 id="title" tabindex="-1">Site</h2></dialog>`);
  // The browser sends the close event some time after the dialog closes.
  await page.evaluate(() => {
    const get = (id: string) => document.querySelector<HTMLElement>(id)!;
    const dialog = document.querySelector('dialog')!;
    get('#first').focus();
    window.ui.openDialog(dialog, get('#first'));
    dialog.close();
    get('#next').focus();
    return new Promise(resolve => { dialog.addEventListener('close', () => setTimeout(resolve), { once: true }); });
  });
  await expect(page.locator('#next')).toBeFocused();

  // The dialog opens for a different site before the event comes. A pointer does not always focus a button.
  await page.evaluate(() => {
    const get = (id: string) => document.querySelector<HTMLElement>(id)!;
    const dialog = document.querySelector('dialog')!;
    get('#next').blur();
    window.ui.openDialog(dialog, get('#first'));
    dialog.close();
    window.ui.openDialog(dialog, get('#second'));
    return new Promise(resolve => { dialog.addEventListener('close', () => setTimeout(resolve), { once: true }); });
  });
  await expect(page.locator('#title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#second')).toBeFocused();
});

test('Escape closes one layer at a time in a dialog and returns the focus', async ({ page }) => {
  await mount(page, `<dialog class="sg-dialog" aria-label="Site"><p>${tooltip()}</p><p>${popover}</p><p>${menu}</p>${combobox}</dialog>`
    .replaceAll('<p>', '<div>').replaceAll('</p>', '</div>'));
  await page.evaluate(() => {
    const { bindTooltip, bindPopover, bindMenu, bindCombobox } = window.ui;
    const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;
    bindTooltip(get('[aria-describedby]'));
    bindPopover(get('[popovertarget="sampling"]'));
    bindMenu(get('[popovertarget="actions"]'));
    bindCombobox(get('.sg-combobox'), { options: [{ value: 'a', label: 'North 07' }] });
    document.querySelector('dialog')!.showModal();
  });
  const dialog = page.getByRole('dialog');
  for (const [trigger, overlay, key] of [
    [page.locator('[aria-describedby="tip"]'), '#tip', 'Shift'],
    [page.locator('[popovertarget="sampling"]').first(), '#sampling', 'Enter'],
    [page.locator('[popovertarget="actions"]'), '#actions', 'Enter'],
    [page.getByRole('combobox'), '#sites', 'ArrowDown'],
  ] as const) {
    await trigger.focus();
    await trigger.press(key);
    await completelyVisible(page.locator(overlay), overlay);
    await page.keyboard.press('Escape');
    await expect(page.locator(overlay)).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(trigger).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

for (const dir of ['ltr', 'rtl']) {
  test(`menu keyboard in ${dir}`, async ({ page }) => {
    await mount(page, menu + '<input aria-label="Next">', dir);
    await bind(page, 'bindMenu');
    await page.evaluate(() => document.querySelectorAll('[role="menuitem"]').forEach(item => item.addEventListener('click', event => {
      event.preventDefault();
      window.calls.push(item.textContent!);
    })));
    const trigger = page.getByRole('button', { name: 'Actions' });
    const surface = page.getByRole('menu', { name: 'Actions' });
    const item = (name: string) => page.getByRole('menuitem', { name });
    await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    for (const key of ['Enter', 'Space', 'ArrowDown']) {
      await trigger.press(key);
      await expect(item('Acknowledge')).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(surface).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }
    await trigger.press('ArrowUp');
    await expect(item('Remove')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(item('Acknowledge')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(item('Remove')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(item('Acknowledge')).toBeFocused();
    await page.keyboard.press('End');
    await expect(item('Remove')).toBeFocused();
    await page.keyboard.press('a');
    await expect(item('Acknowledge')).toBeFocused();
    await page.keyboard.press('a');
    await expect(item('Assign')).toBeFocused();
    await accessible(page);

    // An unavailable command stays reachable, keeps the menu open and does nothing.
    await page.keyboard.press('Enter');
    await expect(surface).toBeVisible();
    expect(await calls(page)).toEqual([]);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    expect(await calls(page)).toEqual(['Open runbook']);
    await expect(surface).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.press('ArrowDown');
    await expect(item('Acknowledge')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(surface).toBeHidden();
    await expect(page.getByLabel('Next')).toBeFocused();

    await trigger.click();
    await expect(item('Acknowledge')).toBeFocused();
    await page.mouse.click(300, 600);
    await expect(surface).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`combobox keyboard in ${dir}`, async ({ page }) => {
    const { field, list, options } = await mountCombobox(page, { dir, after: '<button>Next</button>' });
    await field.focus();
    await expect(list).toBeHidden();
    await page.keyboard.press('Alt+ArrowDown');
    await expect(options).toHaveCount(4);
    expect(await active(page)).toBeNull();
    await accessible(page);
    await page.keyboard.press('Alt+ArrowUp');
    await expect(list).toBeHidden();
    await page.keyboard.press('ArrowDown');
    expect(await active(page)).toBe('Málaga 01');
    await page.keyboard.press('ArrowUp');
    expect(await active(page)).toBe('South 02');
    await page.keyboard.press('ArrowDown');
    expect(await active(page)).toBe('Málaga 01');
    await expect(field).toBeFocused();

    await field.pressSequentially('nor');
    await expect(options).toHaveCount(2);
    await expect(page.getByRole('status')).toHaveText('2 options');
    expect(await active(page)).toBeNull();
    await page.keyboard.press('ArrowDown');
    await accessible(page);
    await page.keyboard.press('Home');
    expect(await active(page)).toBeNull();
    expect(await field.evaluate(input => (input as HTMLInputElement).selectionStart)).toBe(0);
    await page.keyboard.press('End');
    expect(await field.evaluate(input => (input as HTMLInputElement).selectionStart)).toBe(3);

    // The disabled option is reachable but cannot be selected.
    await page.keyboard.press('ArrowUp');
    expect(await active(page)).toBe('North 08');
    await page.keyboard.press('Enter');
    await expect(list).toBeVisible();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await expect(list).toBeHidden();
    await expect(field).toHaveValue('North 07');
    expect(await calls(page)).toEqual(['North 07']);
    await expect(page.locator('input[type="hidden"]')).toHaveValue('site-1');

    await page.keyboard.press('ArrowDown');
    expect(await active(page)).toBe('North 07');
    await expect(options).toHaveCount(4);
    await expect(page.getByRole('option', { selected: true })).toHaveText(/North 07/);
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue('North 07');
    await page.keyboard.press('Escape');
    await expect(field).toHaveValue('');
    expect(await calls(page)).toEqual(['North 07', 'none']);
  });
}

test('menu item can open a dialog, and the focus returns to the menu button', async ({ page }) => {
  await mount(page, menu + '<dialog class="sg-dialog" aria-label="Assign"><button>Close</button></dialog>');
  await bind(page, 'bindMenu');
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('[role="menuitem"]')!.onclick = () => document.querySelector('dialog')!.showModal();
  });
  await page.getByRole('button', { name: 'Actions' }).press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByRole('button')).toBeFocused();
  await expect(page.locator('#actions')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Actions' })).toBeFocused();
});

test('combobox searches label and detail without accents and marks the match', async ({ page }) => {
  const { field, options } = await mountCombobox(page);
  await field.fill('malaga');
  await expect(options).toHaveCount(1);
  await expect(options.locator('mark')).toHaveText('Málaga');
  await field.fill('nor 0.2.2');
  await expect(options).toHaveText([/North 07/]);
  await expect(options.locator('mark')).toHaveText(['Nor', '0.2.2']);
  await options.first().click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('North 07');
});

test('combobox does not accept text silently', async ({ page }) => {
  const { field, list } = await mountCombobox(page, { before: '<form action="/submitted">', after: '<button>Save</button></form>' });
  const status = page.getByRole('status');
  await field.fill('nor');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(list).toBeHidden();
  await expect(field).toHaveValue('nor');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('No option is selected for "nor". Select an option from the list.');
  await expect(status).toBeInViewport({ ratio: 1 });
  expect((await status.boundingBox())!.height).toBeGreaterThan(10);
  await accessible(page);
  expect(await page.evaluate(() => window.combobox.value())).toBeNull();

  // Enter with an open list closes it and does not submit. The form then rejects the text.
  await field.fill('nort');
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/overlay-fixture/);

  // A complete label is an explicit choice.
  await field.fill('NORTH 07');
  await page.keyboard.press('Tab');
  await expect(field).toHaveValue('North 07');
  await expect(field).not.toHaveAttribute('aria-invalid');
  expect(await calls(page)).toEqual(['North 07']);
  await field.press('Enter');
  await expect(page).toHaveURL(/submitted\?site=site-1$/);
});

test('the error of a combobox does not take the click from a button below it', async ({ page }) => {
  const { field } = await mountCombobox(page, { after: '<button type="button">Save</button>' });
  await page.evaluate(() => { document.querySelector('main > button')!.addEventListener('click', () => window.calls.push('save')); });
  await field.fill('nor');
  await field.press('Escape');
  await page.getByRole('button', { name: 'Save' }).click();
  expect(await calls(page)).toEqual(['save']);
  await expect(field).toHaveAttribute('aria-invalid', 'true');
});

test('combobox removes its error when the application disposes it', async ({ page }) => {
  const { field } = await mountCombobox(page, { after: '<button>Next</button>' });
  await field.fill('nor');
  await page.getByRole('button', { name: 'Next' }).focus();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await page.evaluate(() => window.combobox.dispose());
  await expect(field).not.toHaveAttribute('aria-invalid');
  await expect(field).not.toHaveAttribute('aria-describedby');
});

test('combobox keeps the text on update and resets with its form', async ({ page }) => {
  const { field, options } = await mountCombobox(page, { before: '<form>', after: '<button type="reset">Reset</button></form>' });
  await field.fill('nor');
  await page.keyboard.press('ArrowDown');
  await page.evaluate(() => window.combobox.update({
    value: null, options: [{ value: 'new', label: 'North 01' }, { value: 'site-1', label: 'North 07' }],
  }));
  await expect(field).toHaveValue('nor');
  await expect(options).toHaveCount(2);
  expect(await active(page)).toBe('North 07');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('North 07');
  await page.evaluate(() => window.combobox.update({ options: [{ value: 'site-1', label: 'North 07 B' }] }));
  await expect(field).toHaveValue('North 07 B');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(field).toHaveValue('');
  await expect(page.locator('input[type="hidden"]')).toHaveValue('');
  // The report follows the reset.
  await expect.poll(() => calls(page)).toEqual(['North 07', 'none']);
});

test('combobox rows stay in the page when an update brings equal options', async ({ page }) => {
  const { field, options } = await mountCombobox(page);
  await field.press('ArrowDown');
  await expect(options).toHaveCount(4);
  const kept = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('[role="option"]'));
    const copy = ['Málaga 01', 'North 07', 'North 08', 'South 02'].map((label, index) => ({
      value: `site-${index}`, label, detail: `192.0.2.${index + 1}`, disabled: label === 'North 08',
    }));
    window.combobox.update({ options: copy });
    return Array.from(document.querySelectorAll('[role="option"]'), (row, index) => row === rows[index]);
  });
  expect(kept).toEqual([true, true, true, true]);

  // An update with new options waits until the press ends, so the operator gets the row that they pressed.
  await options.nth(1).hover();
  await page.mouse.down();
  await page.evaluate(() => window.combobox.update({ options: [{ value: 'site-9', label: 'East 09' }] }));
  await page.mouse.up();
  expect(await calls(page)).toEqual(['North 07']);
});

test('an overlay that leaves the page closes, and opens again', async ({ page }) => {
  await mount(page, combobox + tooltip() + popover);
  await page.evaluate(() => {
    const { bindCombobox, bindPopover, bindTooltip } = window.ui;
    bindCombobox(document.querySelector('.sg-combobox')!, { options: [{ value: 'a', label: 'North 07' }] });
    bindTooltip(document.querySelector('[aria-describedby]')!);
    bindPopover(document.querySelector('[popovertarget]')!, { side: 'block-start' });
  });
  const field = page.getByRole('combobox');
  const move = (selector: string) => page.evaluate(selector => {
    const element = document.querySelector(selector)!;
    element.parentElement!.append(element);
  }, selector);

  await field.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await move('.sg-combobox');
  await expect(page.getByRole('listbox')).toBeHidden();
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await field.press('ArrowDown');
  await completelyVisible(page.getByRole('listbox'));
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  await field.press('Escape');

  await page.getByRole('button', { name: 'Export tip' }).focus();
  await expect(page.getByRole('tooltip')).toBeVisible();
  await move('.sg-tooltip-anchor');
  await expect(page.getByRole('tooltip')).toBeHidden();
  await page.getByRole('button', { name: 'Export tip' }).focus();
  await completelyVisible(page.getByRole('tooltip'));
  await page.keyboard.press('Escape');

  const button = page.getByRole('button', { name: 'Sampling' });
  await button.press('Enter');
  await expect(page.locator('#sampling')).toBeVisible();
  await move('#sampling');
  await expect(page.locator('#sampling')).toBeHidden();
  await button.press('Enter');
  await completelyVisible(page.locator('#sampling'));
});

test('combobox ignores Enter and arrows during a composition', async ({ page }) => {
  const { field, list } = await mountCombobox(page);
  await field.press('ArrowDown');
  await field.evaluate(input => {
    for (const init of [{ key: 'Enter', isComposing: true }, { key: 'Enter', keyCode: 229 }, { key: 'ArrowDown', isComposing: true }]) {
      input.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
    }
  });
  await expect(list).toBeVisible();
  expect(await active(page)).toBe('Málaga 01');
  expect(await calls(page)).toEqual([]);
});

test('combobox server search announces each state and an old answer cannot replace a new one', async ({ page }) => {
  await mount(page, combobox);
  await page.evaluate(() => {
    const answer = (query: string, signal: AbortSignal) => {
      window.calls.push(query);
      // The first request takes longer than the second one.
      setTimeout(() => {
        if (signal.aborted) return;
        window.combobox.update({ status: 'ready', options: [{ value: `${query}-1`, label: `Site ${query}` }, { value: 'b', label: 'Site B' }] });
      }, query === 'n' ? 400 : 50);
    };
    window.combobox = window.ui.bindCombobox(document.querySelector('.sg-combobox')!, {
      options: [], locale: 'en', messages: { loading: 'Searching sites' },
      onQuery: (query, signal) => {
        window.combobox?.update({ status: 'loading' });
        answer(query, signal);
      },
    });
  });
  const field = page.getByRole('combobox');
  const options = optionsOf(page);
  await field.press('n');
  await expect(page.getByRole('status')).toHaveText('Searching sites');
  await accessible(page);
  await field.press('o');
  await expect(options).toHaveText(['Site no', 'Site B']);
  await field.press('ArrowDown');
  await page.waitForTimeout(500);
  expect(await active(page)).toBe('Site no');
  expect(await calls(page)).toEqual(['n', 'no']);

  for (const [change, text] of [
    [{ status: 'error' }, 'The options did not load.'], [{ status: 'ready', options: [] }, 'No option matches.'],
  ] as const) {
    await page.evaluate(change => window.combobox.update(change), change);
    await expect(options).toHaveCount(0);
    await expect(page.getByRole('status')).toHaveText(text);
    await expect(page.locator('#sites li')).toHaveText(text);
    await field.press('ArrowDown');
    expect(await active(page)).toBeNull();
    await accessible(page);
  }
});

test('combobox stays responsive with 5,000 options', async ({ page }, info) => {
  await mount(page, combobox);
  const times = await page.evaluate(() => {
    const options = Array.from({ length: 5000 }, (_, index) => ({ value: String(index), label: `North ${index}`, detail: `Málaga · 192.0.2.${index % 256}` }));
    const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
    const measure = (work: () => void) => {
      const start = performance.now();
      work();
      document.body.getBoundingClientRect();
      return performance.now() - start;
    };
    const setup = measure(() => { window.combobox = window.ui.bindCombobox(document.querySelector('.sg-combobox')!, { options }); });
    input.focus();
    const typing = ['n', 'no', 'nor', 'nort', 'north', 'north 4', 'north 49'].map(text => measure(() => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
    }));
    return { setup, slowest: Math.max(...typing) };
  });
  console.log(`${info.project.name}: setup ${times.setup.toFixed(1)} ms, slowest key ${times.slowest.toFixed(1)} ms`);
  expect(times.slowest).toBeLessThan(200);
  const field = page.getByRole('combobox');
  await field.fill('north');
  await expect(optionsOf(page)).toHaveCount(100);
  await expect(page.locator('#sites li').last()).toHaveText('First 100 of 5,000 options. Type to find more.');
  await expect(page.getByRole('status')).toHaveText('First 100 of 5,000 options. Type to find more.');
  await field.press('ArrowUp');
  await expect(page.locator('[data-active]')).toBeInViewport({ ratio: 0.99 });
});

test('forced colors keep the borders and the active option visible', async ({ page, browserName }, info) => {
  test.skip(browserName === 'webkit', 'Playwright does not emulate forced colors in WebKit.');
  await page.emulateMedia({ forcedColors: 'active' });
  const { field, list } = await mountCombobox(page, { before: menu + tooltip() });
  await bind(page, 'bindMenu');
  await bind(page, 'bindTooltip', '[aria-describedby]');
  await field.press('ArrowDown');
  await expect(list).toHaveCSS('border-top-style', 'solid');
  await expect(page.locator('[data-active]')).toHaveCSS('outline-style', 'solid');
  await page.screenshot({ path: info.outputPath('combobox.png') });
  await page.locator('[aria-describedby="tip"]').focus();
  await expect(page.getByRole('tooltip')).toHaveCSS('border-top-width', '1px');
  await page.getByRole('button', { name: 'Actions' }).press('ArrowDown');
  await expect(page.getByRole('menu')).toHaveCSS('border-top-style', 'solid');
  const colors = await page.locator('[role="menuitem"]').evaluateAll(items => items.slice(0, 3).map(item => getComputedStyle(item).backgroundColor));
  expect(colors[0]).not.toBe(colors[2]);
  await page.screenshot({ path: info.outputPath('menu.png') });
});

test('open states keep their contrast in each look, mode and contrast level', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The colors do not depend on the browser.');
  const { field } = await mountCombobox(page, { before: menu + tooltip() });
  await bind(page, 'bindMenu');
  await bind(page, 'bindTooltip', '[aria-describedby]');
  await page.evaluate(async () => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/ui/folio.css' });
    document.head.append(link);
    await new Promise(resolve => { link.onload = resolve; });
  });
  for (const look of ['', 'folio']) {
    for (const theme of ['light', 'dark']) {
      for (const contrast of ['', 'more']) {
        await page.evaluate(data => { Object.assign(document.documentElement.dataset, data); }, { look, theme, contrast });
        await page.evaluate(() => { document.body.style.background = 'var(--sg-bg)'; document.body.style.color = 'var(--sg-text)'; });
        await page.getByRole('button', { name: 'Actions' }).press('ArrowUp');
        await expect(page.getByRole('menuitem', { name: 'Remove' })).toBeFocused();
        await accessible(page);
        await page.keyboard.press('Escape');
        await page.locator('[aria-describedby="tip"]').focus();
        await accessible(page);
        await field.fill('nor');
        await page.keyboard.press('ArrowDown');
        await accessible(page);
        await field.blur();
        await accessible(page);
      }
    }
  }
});

test('an overlay stays in the visible area with pinch zoom', async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can set the page scale in a test.');
  const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true, viewport: { width: 375, height: 700 } });
  const page = await context.newPage();
  await mount(page, menu + '<p>End</p>');
  await bind(page, 'bindMenu');
  await page.evaluate(() => { document.querySelector('main')!.style.paddingTop = '200px'; });
  const client = await context.newCDPSession(page);
  await client.send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await page.getByRole('button', { name: 'Actions' }).press('ArrowDown');
  await expect.poll(() => page.locator('#actions').evaluate(element => {
    const { top, bottom } = element.getBoundingClientRect();
    const view = window.visualViewport!;
    return { scale: view.scale, inside: top >= view.offsetTop && bottom <= view.offsetTop + view.height };
  })).toEqual({ scale: 2, inside: true });
  await context.close();
});

test('combobox story reports a failed search and recovers with Retry', async ({ page }) => {
  await page.goto('/storybook/iframe.html?viewMode=story&embed=demo&id=components-combobox--failure');
  const field = page.getByRole('combobox');
  await field.fill('north 0');
  await expect(page.locator('.sg-combobox [role="status"]')).toHaveText('The site search failed. Select Retry to search again.');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(field).toBeFocused();
  await expect(optionsOf(page)).toHaveCount(9);
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(page.locator('output')).toHaveText('Selected site: North 01');
});
