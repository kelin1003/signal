import colors from '@signal/ui/colors.json' with { type: 'json' };

export function code(source) {
  const escaped = source.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return `<div class="snippet"><button type="button" class="sg-button" data-copy>Copy</button><pre><code>${escaped}</code></pre></div>`;
}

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
  {
    slug:'color', title:'Color', summary:'Use color to show what a reading means. Pair every state with a label and a distinct shape.',
    body:`<div class="specimen"><div class="status-row">${['neutral','success','warning','danger','info'].map((tone,i)=>`<span class="sg-status" data-tone="${tone}">${['Unknown','Normal','Warning','Critical','Scheduled'][i]}</span>`).join('')}</div></div>
    <h2>Folio palette</h2><p>Switch the page theme to see resolved values. Use brand for actions, chart for observations and warning for a threshold. A stale observation uses a neutral label even when the last known value exceeded the threshold.</p>
    <div class="palette">${palette}</div>
    <h2>Check the pair</h2><p>Check normal text at 4.5 to 1 against its actual background. Check focus indicators and meaningful chart strokes at 3 to 1. The build checks these pairs across base and Folio themes.</p>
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
    ${code('<button type="button" class="sg-button" aria-label="Close details">\n  <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">\n    <path d="M5 5l14 14M5 19 19 5" stroke="currentColor"/>\n  </svg>\n</button>')}
    <p>Hide decorative glyphs from assistive technology. Mirror directional navigation in right-to-left layouts. Keep clocks and time-series axes in chronological order.</p>`,
  },
  {
    slug:'accessibility', title:'Accessibility', summary:'Verify that an operator can find a site, inspect a gap and return to work using the keyboard alone.',
    body:`<div class="specimen"><button type="button" class="sg-button" data-inspect>Inspect North 07</button>
    <dialog class="sg-dialog" aria-labelledby="details"><h2 tabindex="-1" id="details">North 07</h2><p>Last known latency was 88 ms at 10:05 UTC. Current health is unknown.</p><form method="dialog"><button class="sg-button">Close details</button></form></dialog></div>
    <h2>Try the focus path</h2><p>Tab to Inspect and press Enter. Focus moves to the heading. Tab to Close, then press Escape. Focus should return to Inspect. If a filter removed the opener, pass a stable results heading as a fallback.</p>
    ${code("import { openDialog } from '@signal/ui'\nopenDialog(dialog, opener, resultsHeading)")}
    <h2>Test a complete task</h2><p>In the <a href="./console/">console</a>, open North 07 and move back three readings to 10:02. Confirm that missing data is spoken as missing. Advance to 10:08 and verify that the last known value is announced as historical. Repeat at 200% zoom and with forced colors.</p>
    <p>WCAG 2.2 AA is a target. Automated browser checks cover only part of the task. <a href="./accessibility.md">Manual test protocol</a></p>`,
  },
  {
    slug:'theming', title:'Theming and density', summary:'Choose a palette for the product, a mode for the environment and a density for the task.',
    body:`<div class="specimen"><div class="status-row"><label class="sg-field">Density<select data-setting="density"><option>comfortable</option><option>compact</option></select></label>
    <label class="sg-field">Direction<select data-setting="dir"><option>ltr</option><option>rtl</option></select></label></div>
    <div class="density-proof" data-density="comfortable"><label class="sg-field">Site<input value="North 07"></label>
    <table class="sg-table"><caption>Last reading</caption><thead><tr><th scope="col">Site</th><th scope="col">Latency</th></tr></thead><tbody><tr><th scope="row">North 07</th><td><bdi>88 ms</bdi></td></tr></tbody></table></div></div>
    <h2>Set independent preferences</h2><p>Use the page theme switch with both density options. Comfortable controls start at 40 px. Compact controls start at 32 px. Reduce padding for frequent scanning while keeping the text size stable.</p>
    ${code('<html lang="en" data-look="folio" data-theme="dark" data-density="compact" dir="rtl">')}
    <p>Load the <a href="./installation.html">Folio stylesheet</a> once. Use logical padding and isolate units and timestamps with bdi. Never reverse the order of measurements.</p>`,
  },
];
