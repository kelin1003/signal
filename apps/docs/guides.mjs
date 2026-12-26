import { code } from './foundations.mjs';
import { renderMarkdownFile } from './markdown.mjs';
import { snapshot, replayMinutes } from '@signal/incident-model';
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };

const observations = replayMinutes.map(minute => {
  const {time,north} = snapshot(minute);
  return `<a class="observation" href="./console/?minute=${minute}"><code>${time} UTC</code>
    <strong>${north.status} ↗</strong><span>${north.summary}</span></a>`;
}).join('');

export const start = [
  {
    slug:'north-07', title:'One reading, two decisions',
    eyebrow:'Reference scenario / North 07',
    summary:'At 10:05, North 07 reports 88 ms. At 10:08, the same number is still on screen. How should a design system help an operator tell a slow site from a silent feed?',
    body:`<p>North 07 is Signal’s shared reference scenario — a synthetic incident that shows how the same measurement can call for two different actions. Open 10:05, select North 07, then advance the clock to 10:08 and watch how the chart, status and next check change together.</p>
      <div class="observations">${observations}</div>
      <h2>How the evidence changes</h2><p>Each link opens the same synthetic incident at a different cutoff. In the first view, inspect the 10:02 gap. No sample arrived. A line across that gap would suggest continuity that the evidence cannot support.</p>
      <p>At 10:08, three more readings are absent. The warning remains open. The console keeps the last known value, changes its label and recommends checking the feed. At 10:09 a fresh reading arrives. Recovery needs a second low reading at 10:10.</p>
      <h2>One rule across three products</h2><p>The <a href="./console/">React console</a>, <a href="./alarms/">alarm workspace</a> and <a href="./report/8.html">static handover</a> consume the same incident model. Open the report with scripting disabled to check the evidence a shift can still use.</p>
      <h2>Where the design system stops</h2><p>The private incident model decides if an observation is stale. <a href="./component-trend.html">Trend</a> plots explicit gaps, <a href="./component-status.html">Status</a> pairs shape with text, and <a href="./component-notice.html">Notice</a> carries the next action. None of those UI components knows a network threshold.</p>
      <p>To verify that <code>@signal/ui</code> is not coupled to North 07 or latency monitoring, inspect two unrelated consumers built from the same package: the standalone <a href="./planner/">window planner</a> (a form and schedule workflow) and the printable <a href="./maintenance/">maintenance handover</a> checklist.</p>
      <p><a href="./storybook/?path=/story/components-trend--overview">Try the chart in Storybook</a> with a keyboard. Focus “Previous reading” and press Enter three times to reach the gap and compare its label with the readings table.</p>
      <h2>Keeping design and code aligned</h2><p>The <a href="./figma.html">Figma plugin</a> applies the same semantic colors to editable components. The <a href="./adoption.html">standalone planner</a> tests a different boundary. Can a consumer build a new workflow using only the packaged UI?</p>`,
  },
  {
    slug:'installation', title:'Installation', summary:'Start with a native control. Add browser behavior only where the interaction needs it.',
    body:`<h2>Install the local package</h2>
      <p>Signal is an experimental preview. <a href="./signal-ui.tgz" download>Download the UI archive</a> and place it in an ESM application with a CSS-aware bundler. The archive includes the font, token palettes, stories metadata and custom element manifest.</p>
      ${code('pnpm add ./signal-ui.tgz')}
      <h2>Choose a look</h2><p>Import the base styles once. Add Folio for the appearance of this site. Omit the second import and the look attribute to keep the base palette.</p>
      ${code("import '@signal/ui/styles.css'\nimport '@signal/ui/folio.css'\n\ndocument.documentElement.dataset.look = 'folio'\ndocument.documentElement.dataset.theme = 'light'")}
      <h2>Plain HTML</h2>
      <div class="specimen"><label class="sg-field">Site code<input value="North 07"></label></div>
      ${code('<label class="sg-field">Site code<input value="North 07"></label>')}
      <p>Without a bundler, serve the package dist directory intact and link styles.css and folio.css. Keep the font beside the CSS. See the <a href="./maintenance/">maintenance checklist</a>.</p>
      <h2>React 19</h2>
      ${code("import { formatValue } from '@signal/ui'\n\nexport function Reading({ value, time }) {\n  return <dl className=\"sg-metric\">\n    <dt>Last reading</dt>\n    <dd>{formatValue(value)}{value !== null && ' ms'}</dd>\n    <dd>{time}</dd>\n  </dl>\n}")}
      <p>Register <code>@signal/ui/trend</code> in the browser before rendering a chart. Pass a replacement model object and keep a readable caption and table. See <a href="./component-trend.html">Trend</a> for the working example.</p>`,
  },
];

export const resources = [
  {
    slug:'adoption', title:'Adoption', summary:'Check the package in a separate application before making it part of a product.',
    body:`<h2>Run an independent consumer</h2>
    <p>The <a href="./planner/">window planner</a> lets a coordinator choose a region and plan a maintenance window. It uses only the packed UI archive. The application owns the schedule and form validation.</p>
    <p><a download href="./signal-starter.zip">Download the starter project</a>. Unzip it and run the commands in the extracted directory. The archive includes the same local UI package as the installation guide.</p>
    ${code("pnpm install\npnpm dev")}
    <h2>Choose a host</h2>
    <ul><li><a href="./console/">React console</a> for sorting, filtering, modals and live time-series updates.</li>
    <li><a href="./report/8.html">HTML handover</a> for server-rendered evidence that survives script failure.</li>
    <li><a href="./alarms/">Alarm workspace</a> for state transitions, read-only access and acknowledgement.</li></ul>
    <h2>Verify a change</h2><p>Run <code>pnpm verify:package</code> in Signal after building. It installs the archive outside the workspace, checks the public manifest and builds the consumer fixtures. These are author-run compatibility checks. Independent team feedback and manual assistive technology reviews remain open.</p>`,
  },
  {
    slug:'figma', title:'Figma library', summary:'Use the same semantic color names in design and code. Review local differences before updating the design file.',
    body:`<div class="actions"><a class="sg-button" data-variant="primary" download href="./signal-figma.zip">Download Figma plugin ↓</a><a class="secondary" href="./figma/tokens.json">Inspect token data ↗</a></div>
    <h2>Generated library preview</h2>
    <p>Running the plugin on a blank Figma file generates editable light and dark previews of the North 07 reference scenario alongside all ${catalogue.length} component sets bound to repository variables.</p>
    <figure class="figma-shot"><img width="896" height="797" src="./docs/figma/north-07.png" alt="Figma preview showing North 07 at 10:05 UTC in light mode beside 10:08 UTC stale in dark mode"><figcaption>Generated North 07 incident previews in light and dark modes, bound to semantic Folio variables.</figcaption></figure>
    <div class="figma-grid">
      <figure class="figma-shot"><a class="sheet-link" href="./docs/figma/light.png"><img loading="lazy" src="./docs/figma/light.png" alt="Full light-mode Figma sheet showing all ${catalogue.length} Signal component sets and spacing tokens"><span>View full sheet ↗</span></a><figcaption>Light mode · ${catalogue.length} component sets</figcaption></figure>
      <figure class="figma-shot"><a class="sheet-link" href="./docs/figma/dark.png"><img loading="lazy" src="./docs/figma/dark.png" alt="Full dark-mode Figma sheet showing all ${catalogue.length} Signal component sets and spacing tokens"><span>View full sheet ↗</span></a><figcaption>Dark mode · ${catalogue.length} component sets</figcaption></figure>
    </div>
    <dialog class="sg-dialog sheet-viewer" aria-labelledby="sheet-title">
      <div class="sheet-tools">
        <h2 id="sheet-title" tabindex="-1">Component library</h2>
        <button type="button" class="sg-button" data-zoom aria-pressed="false">Enlarge</button>
        <form method="dialog"><button class="sg-button">Close</button></form>
      </div>
      <div class="sheet-scroll" tabindex="0" role="region" aria-label="Component sheet"><img alt=""></div>
    </dialog>
    <h2>Start in a draft</h2><ol><li>Unzip the development plugin. In Figma desktop, import the plugin from its manifest.json file.</li>
    <li>Open an editable scratch design file. Run the Signal plugin to create the library.</li>
    <li>Compare the light and dark examples with <a href="./color.html">Color</a> and <a href="./components.html">Components</a>. Inspect variable bindings on the selected layer.</li></ol>
    <h2>Review updates</h2><p>Git owns the source values. Run the review command before applying updates in an existing file. Bring intentional design changes back through a token change and rerun contrast and browser checks. Rebuild the plugin using <code>pnpm build:figma</code> after the libraries.</p>
    <h2>What the desktop test showed</h2><p>In a separate draft, I changed the light brand color and renamed “Inspect site” to “Review site”. The review command identified one color difference. Applying the repository values restored the color and kept the new label. All 55 variables, 56 component sets and 130 variants retained their original IDs in this single-mode file.</p>
    <p><a href="./figma-guide.html">Plugin scope and handoff instructions →</a></p>`,
  },
  {
    slug:'governance', title:'Contribution and releases', summary:'Keep changes small enough to review and show which consuming task gets better.',
    body:`<h2>Propose a change</h2><p>Start with the operator task, the existing limitation and a second use case. Put product decisions in the host. Promote only shared behavior to the UI package. <a href="./contributing.html">Contribution guide →</a></p>
    <h2>Component maturity</h2><p>All ${catalogue.length} recipes are experimental. Each has a usage example and a failure case. Before promotion, record a second adoption, keyboard and screen reader results, a compatibility check and the maintainer decision.</p>
    <h2>Release workflow</h2><ol><li>Describe the consumer impact in a Changeset. Review the exported types, token names and catalogue diff.</li><li>Run the checks below. Inspect screenshot differences and the packed consumer builds.</li><li>Rehearse the version and changelog in isolation. Keep publication and deprecation decisions with the maintainer.</li></ol>
    ${code('pnpm verify\npnpm release:rehearse')}
    <h2>Migration from the base theme</h2><p>Existing 0.1 consumers keep the base stylesheet. The next minor candidate adds the opt-in theme, palettes and more recipes. Remove any private workspace path and use the public entry point instead.</p>
    ${code("- import '../../../tokens/dist/folio.css'\n+ import '@signal/ui/folio.css'")}
    <p>Confirm both modes, density and focus visibility. To roll back, restore the previous lockfile and markup together. Keep old HTML reports readable throughout the migration.</p>`,
  },
];

export const referenceDocs = [
  {
    slug: 'figma-guide',
    title: 'Signal · Folio for Figma',
    summary: 'Import steps, update review workflow, variable bindings and scope for the local Figma plugin.',
    body: renderMarkdownFile('docs/figma.md', { rawHref: './figma.md' }),
  },
  {
    slug: 'accessibility-protocol',
    title: 'Verification record and manual protocol',
    summary: 'Keyboard walkthrough, assistive technology checks and human verification steps still required for WCAG 2.2 AA.',
    body: renderMarkdownFile('docs/accessibility.md', { rawHref: './accessibility.md' }),
  },
  {
    slug: 'contributing',
    title: 'Contributing to Signal',
    summary: 'Proposal expectations, compatibility rules, changesets and local release verification checklist.',
    body: renderMarkdownFile('CONTRIBUTING.md', {
      linkMap: { 'docs/accessibility.md': './accessibility-protocol.html' },
      rawHref: './CONTRIBUTING.md',
    }),
  },
];
