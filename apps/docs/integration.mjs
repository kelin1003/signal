import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { formatValue } from '@signal/ui';
import deprecations from '@signal/ui/deprecations.json' with { type: 'json' };
import { code, escape, table } from './html.mjs';
import { renderMarkdown } from './markdown.mjs';
import { example } from './start.mjs';

/** One section of a record in the repository, so that a page cannot disagree with it. */
function section(file, title) {
  const record = readFileSync(file, 'utf8');
  const start = record.indexOf(`## ${title}\n`);
  if (start < 0) throw Error(`${file} has no section "${title}".`);
  const end = record.indexOf('\n## ', start);
  return renderMarkdown(record.slice(start, end < 0 ? undefined : end), { directory: dirname(file) });
}

const kinds = { class: 'Class', variable: 'Variable' };
const change = ({ id, title, reason, before, after }) => `<h3 id="${id}">${title}</h3><p>${reason}</p>
  <div class="before-after"><div><strong>Before</strong>${code(before)}</div><div><strong>After</strong>${code(after)}</div></div>`;

export const migration = {
  slug: 'migration',
  title: 'Migrate from 0.1 to 0.2',
  summary: 'The incompatible changes since version 0.1, with the code before and after each change.',
  body: `<h2 id="names">Removed names</h2>
    <p>These names do not work in 0.2. A name usually stays for at least one minor release after its deprecation. No release contained these names, so they had no such period.</p>
    ${table('Removed names', ['Old name', 'New name', 'Kind', 'Removed in', 'Reason'], deprecations.map(item => [
      `<code>${escape(item.name)}</code>`, item.replacement ? `<code>${escape(item.replacement)}</code>` : 'None', kinds[item.kind] ?? escape(item.kind), item.removal, escape(item.note ?? '')]))}
    <h2 id="changes">Changed behavior</h2>
    ${[
      {
        id: 'accent', title: 'Buttons and links use accent',
        reason: 'The brand color of a product can look like an alarm. Primary buttons, links and selections now use <code>--sg-accent</code>. A product that changed <code>--sg-brand</code> to change its buttons must change the accent.',
        before: ':root {\n  --sg-brand: #0b4a63;\n  --sg-on-brand: #ffffff;\n}',
        after: ':root {\n  --sg-accent: #0b4a63;\n  --sg-on-accent: #ffffff;\n}',
      },
      {
        id: 'light-dark', title: 'A color variable holds two values',
        reason: 'Each color is one <code>light-dark()</code> value, so that a theme can be in a theme. The text of the variable is not a color that a canvas or a chart library can parse. Read a computed color, or use <code>@signal/ui/colors.json</code>.',
        before: "const text = getComputedStyle(panel)\n  .getPropertyValue('--sg-text');\nchart.setColor(text);",
        after: "panel.style.color = 'var(--sg-text)';\nconst text = getComputedStyle(panel).color;\nchart.setColor(text);",
      },
      {
        id: 'catalogue', title: 'The catalogue has attributes',
        reason: 'The fields <code>variants</code> and <code>tones</code> are not in <code>@signal/ui/catalogue.json</code> now. Each attribute has a name, its values and a description.',
        before: "const action = catalogue.find(entry => entry.name === 'Action');\nconst variants = action.variants;",
        after: "const action = catalogue.find(entry => entry.name === 'Action');\nconst variants = action.attributes\n  .find(item => item.name === 'data-variant').values;",
      },
      {
        id: 'select-arrow', title: 'A select has an arrow from Signal',
        reason: 'A select now has the height and the arrow of the other fields in each browser. The arrow is a background image, so a rule with <code>background</code> removes it.',
        before: '.filters select { background: var(--sg-subtle); }',
        after: '.filters select { background-color: var(--sg-subtle); }',
      },
      {
        id: 'trend-model', title: 'The model of a trend can have more than one series',
        reason: 'In the type <code>TrendModel</code>, <code>threshold</code> and <code>samples</code> are optional now. Code that supplies a model does not change. Code that reads one must check the value.',
        before: 'const last = model.samples.at(-1);',
        after: 'const samples = model.samples ?? model.series[0].samples;\nconst last = samples.at(-1);',
      },
      {
        id: 'trend-range', title: 'The plot of a trend is a control',
        reason: 'The plot contains a native range input. Tab moves to the plot first, and then to the two buttons. A test or a script that finds a button by its position must use its name.',
        before: "await page.keyboard.press('Tab'); // Previous reading\nawait page.keyboard.press('Enter');",
        after: "await page.getByRole('button', { name: 'Previous reading' })\n  .press('Enter');",
      },
      {
        id: 'trend-selection', title: 'A new model keeps the selected time',
        reason: 'Before, each new model selected the latest reading. Now the selected time and the focus stay. Set <code>selectedAt</code> to null to go to the latest reading.',
        before: 'trend.model = next; // Selects the latest reading.',
        after: 'trend.model = next;\ntrend.selectedAt = null; // Selects the latest reading.',
      },
      {
        id: 'tooltip', title: 'A tooltip waits before it opens',
        reason: 'With <code>bindTooltip</code>, a tooltip opens 200 ms after the pointer arrives. Focus from the keyboard opens it immediately. A press closes it, and a touch does not open it. Escape closes the tooltip, and a dialog around it stays open.',
        before: 'await button.hover();\nexpect(await tooltip.isVisible()).toBe(true);',
        after: 'await button.hover();\nawait expect(tooltip).toBeVisible();',
      },
      {
        id: 'dialog-focus', title: 'A dialog gives focus to its heading first',
        reason: 'Before, <code>openDialog</code> gave focus to the first control for a moment, and then to the heading. Now a heading with <code>tabindex="-1"</code> gets the focus directly. The first control gets no focus event.',
        before: "closeButton.addEventListener('focus', loadDetails);\nopenDialog(dialog, opener);",
        after: 'openDialog(dialog, opener);\nloadDetails();',
      },
      {
        id: 'control', title: 'Tabs and tooltips return a control',
        reason: 'Before, <code>bindTabs</code> and <code>bindTooltip</code> returned a function. Now each function that starts with <code>bind</code> returns an object with <code>dispose</code>. A second call for the same element gives an error until you call <code>dispose</code>.',
        before: 'const dispose = bindTabs(root);\ndispose();',
        after: 'const tabs = bindTabs(root);\ntabs.dispose();',
      },
      {
        id: 'toast', title: 'A toast stays in the page',
        reason: 'A screen reader can miss a message in an element that was hidden. Keep the toast in the page without <code>hidden</code>. It is not visible while its status region is empty. Code with <code>hidden</code> continues to work.',
        before: "message.textContent = 'Report saved.';\ntoast.hidden = false;",
        after: "message.textContent = 'Report saved.'; // Shows the toast.\nmessage.textContent = ''; // Hides the toast.",
      },
    ].map(change).join('')}
    <h3 id="small">Small changes</h3>
    <ul><li>The errors of the functions have new text. A test must not compare the old text.</li>
      <li>In Safari, a select is higher than before. The caption of a table starts at the edge of the table. Compare your screenshots.</li></ul>
    <h2 id="browsers">Browsers</h2>
    <p>The new styles need <code>light-dark()</code>. Without it, a browser shows no Signal colors. See the <a href="./platform.html#browsers">browser versions</a> before you update. The packages declare Node 22.18 or later.</p>
    <h2 id="steps">Steps</h2>
    <ol><li>Install the same version of all Signal packages, with <code>@signal/tools</code>.</li>
      <li>Run <code>signal migrate src</code>. It lists each old name of the first table. These names have no Signal prefix, so your product can use the same names. Check the list, and then run <code>signal migrate src --write --unprefixed</code>.</li>
      <li>Make each change above that applies.</li>
      <li>Replace a rule that set <code>data-tone</code> for a network state with <a href="./states.html"><code>data-state</code></a>. The old attribute still works.</li>
      <li>Compare light, dark and compact views with the earlier release.</li></ol>
    <p>To go back, restore the earlier lockfile and the earlier markup together.</p>`,
};

const arabic = 'ar-EG';
const arabicMarkup = `<section lang="ar" dir="rtl" class="sg-card">
  <span class="sg-status" data-state="stale">بيانات قديمة</span>
  <dl class="sg-metric">
    <dt>آخر زمن استجابة معروف</dt>
    <dd>${formatValue(88, arabic)} مللي ثانية</dd>
    <dd>${new Intl.DateTimeFormat(arabic, { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(Date.UTC(2026, 0, 15, 10, 5))} <bdi>UTC</bdi></dd>
  </dl>
  <button class="sg-button" type="button">تحقق من المصدر</button>
</section>`;

export const localization = {
  slug: 'localization',
  title: 'Languages and direction',
  summary: 'Signal has English text by default. Supply the locale, the messages and the time zone of your page.',
  body: `<h2 id="page">Set the page</h2>
    ${code('<html lang="ar" dir="rtl">')}
    <p>The styles use logical properties, so the layout follows <code>dir</code>. Arrow keys follow it also. A time axis stays left to right.</p>
    <h2 id="values">Format the values</h2>
    ${code(`import { formatValue, sortRows } from '@signal/ui';

const locale = document.documentElement.lang;
formatValue(1234.5, locale);
formatValue(null, locale, 'غير متوفر');
sortRows(sites, site => site.name, 'ascending', locale);`)}
    <p><code>formatValue</code> writes Missing in English when you supply no word. <code>sortRows</code> uses the locale of the browser when you supply none, and that can differ from the language of the page.</p>
    <h2 id="messages">Replace the text of a component</h2>
    <p>Most text is in your markup. A component that writes text takes <code>messages</code>. Supply only the messages that you change. The type gives all names.</p>
    ${code(`trend.model = {
  label: 'Latenz',
  unit: 'ms',
  threshold: 80,
  locale: 'de-DE',
  timeZone: 'Europe/Berlin',
  messages: { missing: 'Fehlt', previous: 'Vorheriger Wert', next: 'Nächster Wert' },
  samples,
};`)}
    <h2 id="time">Time zones</h2>
    <ul><li>Teams in different regions compare the same times. Use UTC in lists, reports and handovers.</li>
      <li>Always write the zone next to the time. A local time without a zone is not evidence.</li>
      <li>The chart uses UTC when <code>timeZone</code> is not set.</li>
      <li>Send and store times as UTC. Format them only for display.</li></ul>
    <h2 id="arabic">Arabic example</h2>
    <p class="sg-notice" data-tone="warning"><strong>This text shows the layout only.</strong> Do not copy the words into a product.</p>
    <div class="specimen">${arabicMarkup}</div>
    ${code(arabicMarkup)}
    <p>The font file of Signal has only Latin characters. The system supplies the font for other scripts. Put an identifier such as <bdi>North 07</bdi> in <code>&lt;bdi&gt;</code>, so that its parts keep their order. Do the same for a time with its zone, such as <bdi>10:05 UTC</bdi>.</p>`,
};

export const platform = {
  slug: 'platform',
  title: 'Browsers, servers and security',
  summary: 'The browser versions, what is safe to import on a server, and a strict content security policy.',
  body: `${section('docs/support.md', 'Browsers')}
    <h2 id="server">Server rendering</h2>
    ${table('Imports on a server', ['Import', 'On a server'], [
      ['<code>@signal/ui</code>', 'Safe in Node. Functions that start with <code>bind</code> or <code>open</code> need elements, so call them in the browser.'],
      ['<code>@signal/ui/theme</code>, <code>/tokens</code> and the JSON files', 'Safe in Node.'],
      ['<code>@signal/ui/trend</code> and <code>/topology</code>', 'Safe in Node. They register their element only in a browser.'],
      ['<code>@signal/react</code>', 'Safe in a server renderer. The entries have the directive <code>use client</code>.'],
    ])}
    <p>Write the values, the times and a table into the HTML. The chart then improves the page, and the evidence stays when the script fails. The <a href="./report/8.html">shift report</a> does this. Load the chart only when the page has one:</p>
    ${code("if (document.querySelector('sg-trend')) await import('@signal/ui/trend');")}
    <h2 id="csp">Content security policy</h2>
    <p>Signal uses no inline script, no inline style in HTML and no <code>innerHTML</code>. The styles and the chart work with this policy:</p>
    ${code('Content-Security-Policy: ' + example('csp.txt'))}
    <p><code>img-src data:</code> is necessary only for the product mark in <code>folio.css</code>. The font comes from your own server. Signal sends no request to another host and stores no data.</p>`,
};
