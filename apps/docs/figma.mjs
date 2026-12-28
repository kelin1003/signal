import captures from './figma/captures.json' with { type: 'json' };
import { table } from './html.mjs';

export function sheet(name, caption, alt, home = false) {
  const { width, height } = captures.assets[name];
  const path = './docs/figma/' + name + '.png';
  const image = `<img loading="lazy" width="${width}" height="${height}" src="${path}" alt="${alt}">`;
  const link = home ? `<a href="./figma.html#north-07">${image}</a>` :
    `<a class="sheet-link" href="${path}">${image}<span>View full sheet ↗</span></a>`;
  return `<figure class="${home ? 'handoff-shot' : 'figma-shot'}">${link}<figcaption>${caption}</figcaption></figure>`;
}

export const incidentSheet = home => sheet('north-07', 'North 07 · Warning at 10:05 UTC and stale data at 10:08 UTC',
  'Folio light shows 88 ms above the 80 ms threshold. Folio dark keeps 88 ms as the last known reading and leaves a gap after 10:05.', home);

export function gallery(count) {
  return `<h2 id="north-07">North 07 in Figma</h2>
    <p>North 07 is a simulated network site. At 10:05 UTC, three readings exceed the latency threshold. Three minutes later the feed has stopped. The chart leaves a gap and the operator can still see when the last reading arrived.</p>
    ${incidentSheet(false)}
    <p>These v0.2 sheets were exported from Figma Desktop. The plugin applies Folio colors and radii to temporary frames so both palettes are visible even when the file supports only one mode.</p>
    <h2 id="library">Browse the library</h2>
    <p>${count} catalogue components and three nested parts make up ${captures.sets} sets with ${captures.variants} variants. Each sheet shows one example per set. Open a sheet to enlarge it.</p>
    <div class="figma-grid">
      ${sheet('light', 'Folio light · All component sets', 'Light library from Action and Icon Button through Code Block and Visually Hidden')}
      ${sheet('dark', 'Folio dark · All component sets', 'The same component sets in dark colors, including controls, status indicators and charts')}
    </div>
    <h2 id="operations">Investigate a site</h2>
    <p>Choose a site with Combobox and narrow the interval with Time Range. Read the Event Log for the sequence of alarms, then use Topology to find sites that share a connection.</p>
    ${sheet('advanced', 'Operations · Site, time, events and connections', 'North 07 selected in an open combobox, a one-hour time range, three events and two sites connected to Core 01')}
    <h2 id="variants">Compare Action variants</h2>
    <p>Follow one row from rest to busy. The focus outline identifies the keyboard target. The spinner tells the operator when a request is in progress.</p>
    ${sheet('action', 'Action · Four variants across five states', 'Primary, default, danger and quiet actions at rest, hovered, focused, disabled and busy')}
    <h2 id="variables">Trace a variable into code</h2>
    <p>Choose a role in the Color collection. Changing the mode switches the reference behind that role. The CSS property stays the same.</p>
    ${table('Folio color aliases and CSS properties', ['Color role', 'Light reference', 'Dark reference', 'CSS property'], captures.aliases.map(([name, light, dark]) => [name, light, dark, '<code>--sg-' + name + '</code>']))}
    <dialog class="sg-dialog sheet-viewer" aria-labelledby="sheet-title">
      <div class="sheet-tools">
        <h2 id="sheet-title" tabindex="-1">Component library</h2>
        <button type="button" class="sg-button" data-zoom aria-pressed="false">Enlarge</button>
        <form method="dialog"><button class="sg-button">Close</button></form>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region" aria-label="Component sheet"><img alt=""></div>
    </dialog>`;
}
