// Use an installed @signal/ui in pages with a strict Content Security Policy and Trusted Types. Each component has a page with
// the markup and the script of its catalogue entry, so the examples of the documentation are tested code.
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const policy = "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; "
  + "base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types 'none'";
const types = { '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };

async function openAndClose({ page }) {
  const opener = page.getByRole('button');
  await opener.click();
  await expect(page.getByRole('heading')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
}

/** Use each example as an operator does. The result shows that the script and the markup agree. */
const operations = {
  async 'Button Group'({ page }) {
    const events = page.getByRole('button', { name: 'Events' });
    await events.click();
    await expect(events).toHaveAttribute('aria-pressed', 'true');
  },
  async Combobox({ page, logged }) {
    await page.getByRole('combobox').fill('malaga');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('combobox')).toHaveValue('West 12');
    expect(logged).toEqual(['west-12']);
  },
  async 'Time Range'({ page, logged }) {
    await page.getByRole('button', { name: '15 min' }).click();
    await expect(page.getByLabel('Start')).toHaveValue('2026-01-15T09:50');
    expect(logged).toEqual(['2026-01-15T09:50 to 2026-01-15T10:05']);
  },
  Severity: ({ logged }) => expect.poll(() => logged).toEqual(['North 07']),
  async Tabs({ page, logged }) {
    await page.getByRole('tab', { name: 'Summary' }).press('ArrowRight');
    await expect(page.getByRole('tabpanel')).toHaveText('Warning opened at 10:04 UTC.');
    expect(logged).toEqual(['events-panel']);
  },
  Dialog: openAndClose,
  Drawer: openAndClose,
  async Tooltip({ page }) {
    await page.getByRole('button').focus();
    await expect(page.getByRole('tooltip')).toBeVisible();
  },
  async Popover({ page }) {
    await page.getByRole('button', { name: 'Sampling details' }).press('Enter');
    await expect(page.locator('.sg-popover')).toBeVisible();
  },
  async Menu({ page, logged }) {
    await page.getByRole('button').press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Acknowledge' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect.poll(() => logged).toEqual(['Acknowledge']);
  },
  async Table({ page }) {
    const sort = page.getByRole('button', { name: 'Latency' });
    await sort.click();
    await expect(page.getByRole('rowheader')).toHaveText(['West 12', 'North 07', 'East 12']);
    await sort.click();
    await expect(page.getByRole('rowheader')).toHaveText(['North 07', 'West 12', 'East 12']);
    await page.getByRole('checkbox', { name: 'Select all sites' }).check();
    await expect(page.getByRole('status')).toHaveText('3 selected');
    await page.evaluate(async index => {
      const { bindVirtualRows } = await import(index);
      const render = row => {
        const line = document.createElement('tr');
        line.insertCell().textContent = row;
        return line;
      };
      const rows = Array.from({ length: 1000 }, (_, index) => `Row ${index}`);
      bindVirtualRows(document.querySelector('.sg-table'), { rows, render }).scrollTo(500);
    }, '/ui/dist/index.js');
    await expect(page.getByRole('cell', { name: 'Row 500' })).toBeInViewport();
  },
  'Event Log': ({ page }) => expect(page.getByRole('listitem')).toContainText('Latency above 80 ms.'),
  Metric: ({ page }) => expect(page.getByRole('definition').first()).toHaveText('Missing'),
  async Trend({ page, logged }) {
    await page.getByRole('slider').press('ArrowLeft');
    await expect.poll(() => logged).toEqual(['[91]']);
  },
  async Topology({ page }) {
    await page.locator('.sg-table').getByRole('button').click();
    await expect(page.locator('sg-topology')).toContainText('Last reading 09:58 UTC');
  },
  async 'Code Block'({ page }) {
    await page.getByRole('button').click();
    await expect(page.getByRole('status')).toHaveText(/^Copied|^The text is selected/);
  },
};

/** Runs in the page. The files that an entry names must give the same result as the complete style sheet. */
function compareStyles() {
  const [complete, ...single] = [...document.querySelectorAll('link[data-file]')].map(link => link.sheet);
  const use = (sheets, active) => sheets.forEach(sheet => { sheet.disabled = !active; });
  const read = () => [...document.querySelectorAll('main *')].map(node => {
    const style = getComputedStyle(node);
    return [node, new Map([...style].map(name => [name, style.getPropertyValue(name)]))];
  });
  use(single, false);
  const expected = read();
  use(single, true);
  use([complete], false);
  const problems = read().flatMap(([node, actual], index) => {
    const different = [...actual].filter(([name, value]) => value !== expected[index][1].get(name)).map(([name]) => name);
    return different.length ? [`${node.cloneNode().outerHTML} differs in ${different.join(', ')}.`] : [];
  });
  use([complete], true);
  use(single, false);
  return problems;
}

export async function checkPage(ui) {
  const catalogue = JSON.parse(await readFile(join(ui, 'catalogue.json'), 'utf8'));
  const { exports } = JSON.parse(await readFile(join(ui, 'package.json'), 'utf8'));
  const load = file => `<link rel="stylesheet" href="/ui/dist/${file}"${file === 'tokens.css' ? '' : ' data-file'}>`;
  const problems = [];

  async function check(context, { name, styles, needs = [], markup, script }) {
    const files = [styles, ...needs].map(file => `css/${file}.css`);
    const html = `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><title>${name}</title>
${['tokens.css', 'styles.css', ...files].map(load).join('\n')}</head><body><main>${markup}</main>
${script ? '<script type="module" src="/example.js"></script>' : ''}</body></html>`;
    const example = script?.replace(/'@signal\/ui((?:\/[\w-]+)?)'/g, (_, path) => `'/ui/${exports['.' + path].default}'`);

    const page = await context.newPage();
    const logged = [];
    page.on('pageerror', error => problems.push(`${name}: ${error.message}`));
    page.on('console', message => message.type() === 'error' ? problems.push(`${name}: ${message.text()}`) : logged.push(message.text()));
    // The browser gets each file from the installed package, so the check needs no port.
    await page.route('**/*', async route => {
      const { pathname } = new URL(route.request().url());
      const headers = { 'content-security-policy': policy };
      if (pathname === '/') return route.fulfill({ headers, contentType: 'text/html', body: html });
      if (pathname === '/example.js') return route.fulfill({ headers, contentType: types['.js'], body: example });
      const file = join(ui, pathname.replace('/ui/', ''));
      return route.fulfill({ headers, contentType: types[extname(file)], body: await readFile(file) });
    });
    await page.goto('https://consumer.invalid/');
    problems.push(...(await page.evaluate(compareStyles)).map(problem => `${name}: with only ${files.join(' and ')}, ${problem}`));
    if (script) {
      if (!operations[name]) throw Error(`Add an operation for ${name} to scripts/verify-page.mjs.`);
      await operations[name]({ page, logged }).catch(error => problems.push(`${name}: ${error.message}`));
    }
    await page.close();
  }

  const browser = await chromium.launch();
  try {
    // A color in a transition has a different value in each frame.
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const queue = [...catalogue];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let entry = queue.shift(); entry; entry = queue.shift()) await check(context, entry);
    }));
  } finally {
    await browser.close();
  }
  if (problems.length) throw Error('Correct packages/ui/catalogue.json or the library:\n  ' + problems.join('\n  '));
  return `Used ${catalogue.filter(entry => entry.script).length} examples with a strict policy. Compared ${catalogue.length} components with their separate style files.`;
}
