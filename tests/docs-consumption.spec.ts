import { execFile } from 'node:child_process';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { expect, test, type Page } from '@playwright/test';
import { ESLint } from 'eslint';
import { build, preview } from 'vite';

/** Builds an example of the documentation as a consumer does, and serves the result. */
async function bundle(name: string, outDir: string, policy?: string) {
  const root = 'apps/docs/examples/' + name;
  const react = 'packages/react/node_modules/';
  await build({
    root, base: './', configFile: false, logLevel: 'error',
    build: { outDir, emptyOutDir: true },
    resolve: { alias: name === 'react' ? { react: resolve(react, 'react'), 'react-dom': resolve(react, 'react-dom') } : {} },
  });
  return preview({
    root, configFile: false, build: { outDir },
    preview: { host: '127.0.0.1', port: 0, headers: policy ? { 'content-security-policy': policy } : {} },
  });
}

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  return errors;
}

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
        '.modes.sg-button-group[data-layout="segmented"] [aria-pressed="true"]',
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
  await expect(page.locator('.mobile-menu [aria-current=page]')).toHaveText('Start in five minutes');
  await expect(page.locator('.sg-code-block code').first()).toBeVisible();
  await expect(page.locator('[data-copy]').first()).toBeHidden();
  await page.close();
});

const examples = 'apps/docs/examples/';
const source = (name: string) => readFile(examples + name, 'utf8');

/** Serves a changed copy of the static example, so that its relative addresses stay correct. */
async function serve(page: Page, change: (html: string) => string, files: Record<string, string> = {}, headers = {}) {
  const html = change(await source('static.html'));
  await page.route('**/start/*', route => {
    const name = route.request().url().split('/').at(-1)!;
    const type = name.endsWith('.css') ? 'text/css' : name.endsWith('.js') ? 'text/javascript' : 'text/html';
    return route.fulfill({ contentType: type, headers, body: name === 'test.html' ? html : files[name] });
  });
  await page.goto('/start/test.html');
}

test('the static start page works without a script', async ({ page }) => {
  await page.goto('/start/static.html');
  await expect(page.getByRole('heading')).toContainText('North 07');
  await expect(page.locator('.sg-status')).toHaveCSS('display', 'inline-flex');
  await expect(page.getByRole('link', { name: 'Check the feed' })).toHaveCSS('min-height', '40px');
  expect(await page.evaluate(() => document.fonts.load('16px Inter').then(fonts => fonts.length))).toBeGreaterThan(0);
});

test('the bundler start page works with the documented security policy', async ({ page }, info) => {
  const server = await bundle('bundler', info.outputPath('site'), (await source('csp.txt')).trim());
  try {
    const errors = watch(page);
    await page.goto(server.resolvedUrls!.local[0]);
    await expect(page.locator('#latency')).toHaveText('Missing');
    await expect(page.getByRole('heading', { name: 'North 07' })).toHaveCSS('font-family', /Georgia/);
    await expect(page.locator('body')).toHaveCSS('font-family', /Inter/);
    const opener = page.getByRole('button', { name: 'Show the reason' });
    await opener.press('Enter');
    await expect(page.getByRole('dialog', { name: 'No reading at 10:06 UTC' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
});

test('the React start page works', async ({ page }, info) => {
  test.skip(!Object.keys(await import('@signal/react')).length, '@signal/react has no components yet.');
  const server = await bundle('react', info.outputPath('site'));
  try {
    const errors = watch(page);
    await page.goto(server.resolvedUrls!.local[0]);
    await expect(page.locator('.sg-status')).toHaveAttribute('data-state', 'stale');
    await expect(page.locator('.sg-notice')).toHaveAttribute('data-state', 'stale');
    await page.getByRole('button', { name: 'Check the feed' }).click();
    await expect(page.getByRole('status')).toHaveText('The feed sent no new reading.');
    expect(errors).toEqual([]);
  } finally {
    await server.close();
  }
});

test('the React start page has correct types', async ({ browserName }, info) => {
  test.skip(browserName !== 'chromium', 'The compiler does not use a browser');
  const file = info.outputPath('tsconfig.json');
  const types = (name: string) => [resolve('packages/react/node_modules/@types', name)];
  await writeFile(file, JSON.stringify({
    extends: resolve(examples, 'react/tsconfig.json'),
    compilerOptions: { typeRoots: [resolve('node_modules')], paths: { react: types('react'), 'react/*': [types('react') + '/*'], 'react-dom/*': [types('react-dom') + '/*'] } },
    files: [resolve(examples, 'react/main.tsx')],
  }));
  await promisify(execFile)('node_modules/.bin/tsc', ['-p', file]);
});

test('the documented ESLint configuration checks TypeScript with JSX', async ({ browserName }) => {
  test.skip(browserName !== 'chromium', 'ESLint does not use a browser');
  const eslint = new ESLint({ cwd: resolve(examples), overrideConfigFile: resolve(examples, 'eslint.config.mjs') });
  const code = `const color: string = 'var(--sg-foo)';
    export const wrong = <button className="sg-button sg-icon-button" style={{ color }}><i className="sg-statuz" /></button>;`;
  for (const filePath of ['wrong.tsx', 'wrong.jsx']) {
    const [{ messages }] = await eslint.lintText(filePath.endsWith('jsx') ? code.replace(': string', '') : code, { filePath });
    expect(messages.map(message => message.ruleId).sort(), filePath).toEqual(['@signal/icon-button-name', '@signal/known-class', '@signal/known-token']);
  }
});

test('the site follows the system until the reader selects a theme', async ({ page }) => {
  const root = page.locator('html');
  const next = page.locator('main').getByRole('link', { name: 'Put your reset in a layer' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/installation.html');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute('aria-pressed', 'true');
  await expect(next).toHaveAttribute('href', './styling.html');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('button', { name: 'Light mode' }).click();
  await next.click();
  await expect(page).toHaveURL(/styling\.html\?theme=light/);
  await expect(root).toHaveAttribute('data-theme', 'light');
});

test('the chart draws with the documented security policy', async ({ page }) => {
  const errors = watch(page);
  await serve(page, html => html.replace(/<style>.*<\/style>/s, '').replace('</main>', '<sg-trend></sg-trend></main><script type="module" src="./chart.js"></script>'), {
    'chart.js': `import '../ui/trend.js';
      document.querySelector('sg-trend').model = { label: 'Latency', unit: 'ms', threshold: 80,
        samples: [80, null, 88].map((value, i) => ({ atMs: Date.UTC(2026, 0, 1, 10, i), value })) };`,
  }, { 'content-security-policy': (await source('csp.txt')).trim() });
  await expect(page.locator('sg-trend [data-point]')).toHaveCount(2);
  await expect(page.locator('.sg-status')).toHaveCSS('display', 'inline-flex');
  expect(errors).toEqual([]);
});

test('a reset in a layer and one override keep the styles of the library', async ({ page }) => {
  const files = { 'layers.css': await source('layers.css'), 'reset.css': await source('reset.css'), 'override.css': await source('override.css') };
  const body = '<button class="sg-button">Usual</button><p class="shift-actions"><button class="sg-button">Round</button></p>';
  const link = (name: string) => `<link rel="stylesheet" href="./${name}">`;
  const withStyles = (styles: string) => (html: string) => html.replace(/<link[\s\S]*(?=<\/head>)/, styles).replace('</main>', body + '</main>');
  const usual = page.getByRole('button', { name: 'Usual' });

  await serve(page, withStyles(link('layers.css') + link('override.css')), files);
  await expect(usual).toHaveCSS('min-height', '40px');
  await expect(page.getByRole('button', { name: 'Round' })).toHaveCSS('border-radius', '999px');
  await expect(usual).not.toHaveCSS('border-radius', '999px');

  // The page says why the layer is necessary: without it, the reset wins.
  await page.unrouteAll();
  await serve(page, withStyles('<link rel="stylesheet" href="../ui/styles.css">' + link('reset.css')), files);
  await expect(usual).not.toHaveCSS('min-height', '40px');
});

test('the example theme keeps its colors in a nested mode', async ({ page }) => {
  const theme = await source('theme.css');
  await serve(page, html => html.replace('data-look="folio" data-theme="auto"', 'data-look="harbor" data-theme="light"')
    .replace('</head>', '<link rel="stylesheet" href="./theme.css"></head>')
    .replace('</main>', '<section data-theme="dark"><button class="sg-button" data-variant="primary">Dark</button></section></main>'), { 'theme.css': theme });
  await expect(page.getByRole('link', { name: 'Check the feed' })).toHaveCSS('background-color', 'rgb(11, 74, 99)');
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveCSS('background-color', 'rgb(166, 220, 242)');
});

test('search finds a component by the name from another system', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('/');
  await page.locator('#finder input').fill('alert');
  await page.locator('#finder a:visible').filter({ hasText: 'Notice' }).click();
  await expect(page).toHaveURL(/component-notice\.html/);
});

test('a token name can be copied', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: {
    async writeText(text: string) { document.body.dataset.copied = text; },
  } }));
  await page.goto('/tokens.html');
  await page.locator('tr', { hasText: '--sg-danger-bg' }).getByRole('button').click();
  await expect(page.locator('[data-copy-status]')).toHaveText('--sg-danger-bg copied.');
  await expect(page.locator('body')).toHaveAttribute('data-copied', '--sg-danger-bg');
});

test('the display selects change the example and keep its state', async ({ page }) => {
  await page.goto('/component-tabs.html');
  const frame = page.frameLocator('.preview iframe');
  await frame.getByRole('tab', { name: 'Events' }).click();
  await page.getByText('Change the display', { exact: true }).click();
  for (const [name, value] of [['Look', 'base'], ['Density', 'compact'], ['Direction', 'rtl'], ['Contrast', 'more']]) {
    await page.locator('.preview-display').getByLabel(name).selectOption(value);
  }
  const root = frame.locator('html');
  await expect(root).not.toHaveAttribute('data-look');
  await expect(root).toHaveAttribute('data-density', 'compact');
  await expect(root).toHaveAttribute('dir', 'rtl');
  await expect(root).toHaveAttribute('data-contrast', 'more');
  await expect(frame.getByRole('tab', { name: 'Events' })).toHaveAttribute('aria-selected', 'true');
});
