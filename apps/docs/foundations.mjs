import { code, list, table } from './html.mjs';
import { choices, cards, relay } from './themes.mjs';
import { example } from './start.mjs';
import { problems, rejected } from './examples/check-theme.mjs';
import { states, tokenGuide } from './system.mjs';
import colors from '@signal/ui/colors.json' with { type: 'json' };

function slider(label, key, min, max, value, step = 1) {
  return `<label class="range">${label}<input type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value} px</output></label>`;
}

const palette = Object.keys(colors.folio.light).map(key => `
  <div class="ink"><i style="background:var(--sg-${key})"></i><code>--sg-${key}</code>
  <code data-value-light="${colors.folio.light[key]}" data-value-dark="${colors.folio.dark[key]}">${colors.folio.light[key]}</code></div>`).join('');

const paths = {
  Inspect: 'M10 3a7 7 0 1 0 .1 0M15 15l6 6',
  Warning: 'M12 3 2 21h20ZM12 9v5m0 3v.2',
  Time: 'M12 2a10 10 0 1 0 .1 0M12 7v5l4 2',
  Close: 'M5 5l14 14M5 19 19 5',
};
const icons = Object.entries(paths).map(([label, path]) => `
  <span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${label}</span>`).join('');

export const foundations = [
  tokenGuide,
  states,
  {
    slug:'color', title:'Color', summary:'Use color to show what a reading means. Pair every state with a label and a distinct shape.',
    body:`<div class="specimen"><div class="status-row">${['neutral','success','warning','danger','info'].map((tone,i)=>`<span class="sg-status" data-tone="${tone}">${['Unknown','Normal','Warning','Critical','Scheduled'][i]}</span>`).join('')}</div></div>
    <h2>Color is for state. Interaction is ink.</h2><p>An operator must see an alarm color first. For this reason, buttons, links and selections use <code>accent</code>, which is the text color of the theme. Focus and data series use blue. Use <code>brand</code> and <code>art</code> only for identity, and never for a control or a state. This site uses them for its own links and artwork.</p>
    <p>Color alone does not separate two states for each operator. With protanopia, the severities major and minor have almost the same color in the light mode. Always write the word, and keep the sign of the component.</p>
    <h2>Folio palette</h2><p>Switch the page theme to see the values of each mode. The <a href="./tokens.html">token table</a> gives the purpose of each name.</p>
    <div class="palette">${palette}</div>
    <h2>Check the pair</h2><p>Check normal text at 4.5 to 1 against its actual background. Check focus indicators and meaningful chart strokes at 3 to 1. The token build checks these pairs in each theme and mode, and stops when one fails.</p>
    ${code('.reading { color: var(--sg-text); background: var(--sg-surface); }')}`,
  },
  {
    slug:'typography', title:'Typography', summary:'Use Georgia for hierarchy, Inter for controls and tabular figures for readings that change in place.',
    body:`<div class="specimen">${slider('Heading size','size',24,76,48,2)}
      <div class="type-proof"><span class="eyebrow">Operations / North 07</span><div>Network overview</div>
      <p>Latency exceeded 80 ms for three minutes.</p><code>10:03 &nbsp; 84 ms<br>10:04 &nbsp; 91 ms<br>10:05 &nbsp; 88 ms</code></div></div>
      <h2>Choose a role</h2><p>Use a single page heading. Keep section headings smaller, around 28–36 px. Set body copy at 16 px and limit paragraphs to 65 characters per line. Reserve 12–14 px for labels and short secondary values.</p>
      ${code('h1 { font: 400 clamp(2rem, 5vw, 4rem)/1.1 var(--sg-display); }\ntd { font-variant-numeric: tabular-nums; }\ncode { font-family: var(--sg-mono); }')}
      <p>Inter Latin ships with the package. Georgia and the monospace stack use system fonts. Test long translations and the system fallback at 200% zoom.</p>`,
  },
  {
    slug:'spacing', title:'Spacing and sizing', summary:'Use a four-pixel step to distinguish items within a group from the space between groups.',
    body:`<div class="specimen">${slider('Group gap','gap',4,32,12,4)}<div class="gap-proof">${['North 07','West 03','East 12'].map(name=>`<span>${name}</span>`).join('')}</div></div>
      <h2>Spacing scale</h2><p>Use 4–8 px between an icon and its label, 12–16 px within a toolbar and 24–32 px between sections.</p>
      ${Array.from({length:8},(_,i)=>`<div class="ink"><i style="width:var(--sg-space-${i+1});background:var(--sg-brand)"></i><code>--sg-space-${i+1}</code><code>${4*(i+1)} px</code></div>`).join('')}
      ${code('.toolbar { display: flex; flex-wrap: wrap; gap: var(--sg-space-3); }')}`,
  },
  {
    slug:'layout', title:'Layout and grids', summary:'Keep the site list and its evidence together on wide screens. Stack them in reading order when space runs out.',
    body:`<div class="specimen">${slider('Available width','width',240,960,640,20)}<div class="layout-proof"><div><span>Site list</span><span>Evidence</span></div></div></div>
    <h2>Respond to available space</h2><p>Drag the slider below 512 px to see the two regions stack. The preview stops at the page width. A container query also works inside a drawer where a viewport breakpoint would leave two cramped columns.</p>
    ${code('.workspace { container-type: inline-size; }\n.panels { display: grid; gap: var(--sg-space-4); }\n@container (min-width: 32rem) {\n  .panels { grid-template-columns: 3fr 2fr; }\n}')}
    <p>Give wide tables their own labelled scroll region. Keep the page itself free of horizontal scrolling. See <a href="./data-dense-tables.html">data-dense tables</a>.</p>`,
  },
  {
    slug:'motion', title:'Borders, elevation and motion', summary:'Separate persistent regions with rules. Give temporary surfaces a clear edge and reserve motion for feedback.',
    body:`<div class="specimen"><button type="button" class="sg-button" data-lift aria-pressed="false">Toggle elevation</button>
    <div class="lift-proof"><strong>North 07</strong><p>Last reading at 10:05 UTC</p></div></div>
    <h2>Define boundaries</h2><p>Use the subtle border for sections and the higher contrast control border for interactive edges. Folio uses square corners. Modals use the elevation token and a backdrop, with keyboard focus contained until dismissal.</p>
    ${code('.panel { border: 1px solid var(--sg-border); }\n.floating { box-shadow: var(--sg-elevation); }\nbutton { transition: background-color var(--sg-motion-fast); }')}
    <p>The fast transition lasts 120 ms and resolves to zero with reduced motion. Keep alarms static and announce a meaningful change once.</p>`,
  },
  {
    slug:'icons', title:'Iconography', summary:'Choose simple strokes that read at control size. Keep the meaning of an action available without the icon.',
    body:`<div class="specimen">${slider('Icon size','icon',16,32,24,2)}<div class="icon-proof">${icons}</div></div>
    <h2>Pair shape and meaning</h2><p>The console uses Lucide icons. These inline examples demonstrate a 24-unit grid and rounded strokes. Align icons to text and keep the hit area at the control height even when the drawing is small.</p>
    ${code('<button type="button" class="sg-button sg-icon-button" aria-label="Close details">\n  <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">\n    <path d="M5 5l14 14M5 19 19 5"/>\n  </svg>\n</button>')}
    <p>Hide decorative glyphs from assistive technology. Mirror directional navigation in right-to-left layouts. Keep clocks and time-series axes in chronological order.</p>`,
  },
  {
    slug:'accessibility', title:'Accessibility', summary:'Verify that an operator can find a site, inspect a gap and return to work using the keyboard alone.',
    body:`<div class="specimen"><button type="button" class="sg-button" data-inspect>Inspect North 07</button>
    <dialog class="sg-dialog" aria-labelledby="details"><h2 tabindex="-1" id="details">North 07</h2><p>Last known latency was 88 ms at 10:05 UTC. Current health is unknown.</p><form method="dialog" class="sg-dialog-actions"><button class="sg-button">Close details</button></form></dialog></div>
    <h2>Try the focus path</h2><p>Tab to Inspect and press Enter. Focus moves to the heading. Tab to Close, then press Escape. Focus should return to Inspect. If a filter removed the opener, pass a stable results heading as a fallback.</p>
    ${code("import { openDialog } from '@signal/ui'\nopenDialog(dialog, opener, resultsHeading)")}
    <h2>Test a complete task</h2><p>In the <a href="./console/">console</a>, open North 07 and move back three readings to 10:02. Confirm that missing data is spoken as missing. Advance to 10:08 and verify that the last known value is announced as historical. Repeat at 200% zoom and with forced colors.</p>
    <p>The target is WCAG 2.2 AA for complete tasks. <a href="./accessibility-protocol.html">Steps for the keyboard and a screen reader →</a></p>`,
  },
  {
    slug:'theming', title:'Theming and density', summary:'Select a palette for the product, a mode for the room and a density for the task. Then make your own theme.',
    body:`<link rel="stylesheet" href="./themes/precision.css"><link rel="stylesheet" href="./themes/relay.css">
    <div class="specimen"><div class="status-row"><label class="sg-field">Theme<select class="sg-select" data-setting="look">${choices}</select></label>
    <label class="sg-field">Density<select class="sg-select" data-setting="density"><option>comfortable</option><option>compact</option></select></label>
    <label class="sg-field">Direction<select class="sg-select" data-setting="dir"><option>ltr</option><option>rtl</option></select></label></div>
    <div class="density-proof" data-look="folio" data-density="comfortable"><p class="theme-heading">Network overview</p>
    <label class="sg-field">Site<input class="sg-input" value="North 07"></label>
    <div class="sg-table-scroll" role="region" aria-label="Last reading" tabindex="0"><table class="sg-table"><caption>Last reading</caption><thead><tr><th scope="col">Site</th><th scope="col">Status</th><th scope="col" data-numeric>Latency</th></tr></thead><tbody>
      <tr><th scope="row">North 07</th><td><span class="sg-status" data-state="warning">Warning</span></td><td data-numeric><bdi>88 ms</bdi></td></tr>
      <tr><th scope="row">South 04</th><td><span class="sg-status" data-state="normal">Normal</span></td><td data-numeric><bdi>54 ms</bdi></td></tr></tbody></table></div>
    <div class="status-row"><button type="button" class="sg-button" data-variant="primary">Acknowledge</button><button type="button" class="sg-button">Inspect</button></div></div>
    <p><a data-console href="./console/?look=folio">Open the console with these settings →</a></p></div>
    <h2 id="themes">One product, four themes</h2>
    <p>Each link opens the same console. The markup, the components and the layout are the same, and only the values of the theme change.</p>
    <div class="theme-cards">${cards}</div>
    <p>Base and Folio are in the package. Precision and Relay are examples that a product team could write. They are not in the package. The file of <a href="./themes/precision.css">Precision</a> has the same form as this complete file of Relay:</p>
    ${code(relay)}
    <h2 id="attributes">Four independent attributes</h2>
    ${table('Attributes for the display', ['Attribute', 'Values', 'Result'], [
      ['<code>data-look</code>', '<code>folio</code>, the name of your theme, or omit it for base', 'The palette, the heading font and the corners. Folio also needs <code>@signal/ui/folio.css</code>.'],
      ['<code>data-theme</code>', '<code>light</code> <code>dark</code> <code>auto</code>', 'The mode. Auto follows the system.'],
      ['<code>data-density</code>', '<code>comfortable</code> <code>compact</code>', 'The height of controls and the space in tables. The text size does not change.'],
      ['<code>data-contrast</code>', '<code>more</code>, or omit it', 'Text of at least 7:1. Without the attribute, Signal follows the contrast setting of the system.'],
    ])}
    ${code('<html lang="en" data-look="folio" data-theme="auto" data-density="compact">')}
    <h2 id="nested">Put a theme in a theme</h2>
    <p>Each attribute works on each element. A dark map panel in a light page gets the dark colors for all its components. Give the region its own background.</p>
    <div class="nested-proof"><div data-theme="light"><strong>Light region</strong><span class="sg-status" data-state="critical">Critical</span><button type="button" class="sg-button" data-variant="primary">Open</button>
      <div data-theme="dark"><strong>Dark region</strong><span class="sg-status" data-state="critical">Critical</span><button type="button" class="sg-button" data-variant="primary">Open</button></div></div></div>
    ${code('<section data-theme="dark" class="wall-panel">…</section>\n\n.wall-panel {\n  color: var(--sg-text);\n  background: var(--sg-surface);\n}')}
    <h2 id="make">Make a theme</h2>
    <p>In the Signal repository, a theme is three data files. No code changes.</p>
    <ol><li>Copy <code>tokens/themes/folio.json</code>, <code>folio.light.json</code> and <code>folio.dark.json</code>. Change the name, for example to <code>harbor</code>.</li>
      <li>Change the roles that differ. The first file has the font and the corners. The other two have the colors of each mode.</li>
      <li>Run <code>pnpm tokens</code>. It writes <code>harbor.css</code>, and <code>data-look="harbor"</code> selects the theme.</li></ol>
    <p>The build stops when a color breaks a rule, and names the two roles.</p>
    <p>In a product without the repository, write one CSS file. The file of Relay is complete. A theme can also be small:</p>
    ${code(example('theme.css'))}
    <h2 id="check">Check a theme in your tests</h2>
    <p><code>checkTheme</code> runs the same rules as the build: contrast, the distance between interaction and alarm colors, the distance between two states, and data series for people with a color vision deficiency. It compares the states for normal color vision only, because each state also has a word and a sign.</p>
    ${code(example('check-theme.mjs'))}
    <p>The first list has ${problems.length} problems. The second list has ${rejected.length}:</p>
    ${list(rejected)}`,
  },
  {
    slug:'data-visualization', title:'Data visualization', summary:'Plot only what was observed. Leave gaps for missing samples, pair every line with a non-color cue and back every chart with HTML.',
    body:`<div class="specimen">
      <div class="viz-proof">
        <dl class="sg-metric"><dt>Measured zero</dt><dd>0 ms</dd><dd>10:05 UTC · Plotted on baseline</dd></dl>
        <dl class="sg-metric"><dt>Missing sample</dt><dd>Missing</dd><dd>10:02 UTC · No unit, breaks line</dd></dl>
        <dl class="sg-metric"><dt>Stale reading</dt><dd>88 ms</dd><dd>10:05 UTC · Historical only</dd></dl>
      </div>
      <div class="sg-trend-legend viz-legend"><span>Observed series (solid line)</span><span>Threshold (dashed, labelled)</span></div>
    </div>
    <h2>Never invent continuity</h2>
    <p>A line drawn across a missing minute implies a smooth transition that never occurred. Keep every expected interval on the axis as <code>null</code>, split the SVG path at every gap and render isolated readings as single markers.</p>
    <h2>Distinguish zero from absent</h2>
    <p>A measured <code>0</code> keeps its unit and plots on the baseline. A missing observation omits the unit, renders as <code>Missing</code> and sorts to the bottom of tables in both ascending and descending order.</p>
    <h2>Keep evidence independent of pointer and color</h2>
    <ul>
      <li>Use a solid observation stroke and a dashed, labelled threshold so the distinction survives monochrome printing and forced colors.</li>
      <li>Provide keyboard stepping controls, a plain-text caption and an equivalent semantic HTML table alongside every <code>&lt;sg-trend&gt;</code>.</li>
      <li>Keep chronological time axes left to right even when the surrounding document uses <code>dir="rtl"</code>.</li>
    </ul>
    ${code('<figure>\n  <sg-trend dir="ltr"></sg-trend>\n  <figcaption>88 ms at 10:05 UTC. Missing at 10:02 UTC.</figcaption>\n</figure>\n<table class="sg-table">...</table>')}`,
  },
  {
    slug:'content', title:'Content and operational writing', summary:'Separate what was observed from what to check next. State time boundaries explicitly and avoid guessing a root cause.',
    body:`<div class="specimen">
      <div class="sg-button-group" role="group" aria-label="Copy example comparison">
        <button type="button" class="sg-button" data-copy-example="good" aria-pressed="true">Signal · Evidence-based</button>
        <button type="button" class="sg-button" data-copy-example="bad" aria-pressed="false">Avoid · Ambiguous</button>
      </div>
      <div class="copy-proof">
        <p class="sg-notice" data-state="stale" data-copy-output><strong>Stale. Last reading 88 ms at 10:05 UTC.</strong> The previous warning remains open. Check the monitoring feed before assessing site health.</p>
        <p class="copy-why" data-copy-why>Separates historical latency from current feed health, includes the UTC timestamp and recommends a verifiable check without inventing a cause.</p>
      </div>
    </div>
    <h2>Write from evidence</h2>
    <ul>
      <li><strong>Lead with the reading and timestamp:</strong> Pair numbers with their unit and <code>UTC</code> time (<code>88 ms at 10:05 UTC</code>). Omit the unit when a reading is missing.</li>
      <li><strong>State what changed, not a guessed cause:</strong> Say <em>“Three readings above 80 ms since 10:03”</em> instead of <em>“Router overloaded”</em> when only latency is known.</li>
      <li><strong>Match the action to the uncertainty:</strong> Fresh breaches suggest comparing neighboring sites; silent feeds suggest checking the feed; read-only states explain who can act.</li>
      <li><strong>Distinguish zero results from failures:</strong> A filtered search with zero matches offers <em>Clear filters</em>, while a failed request offers <em>Retry</em>.</li>
    </ul>
    ${code('<aside class="sg-notice" data-state="stale">\n  <strong>Suggested check · Simulation</strong>\n  <div>Check the monitoring feed. Current site health is unknown.</div>\n</aside>')}`,
  },
];
