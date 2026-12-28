import { gallery } from './figma.mjs';
import { code, table } from './html.mjs';
import { localization, migration, platform } from './integration.mjs';
import { renderMarkdownFile } from './markdown.mjs';
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };

const count = status => String(catalogue.filter(entry => entry.status === status).length);

export const resources = [
  migration,
  localization,
  platform,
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
    <h2>Verify a change</h2><p>Run <code>pnpm verify:package</code> in Signal after building. It installs the archive outside the workspace, checks the public manifest and builds the consumer fixtures.</p>
    <h2 id="assistants">Give Signal to a coding assistant</h2>
    <p>Two files describe the library in a short form. The build makes them from the catalogue, so they agree with the package.</p>
    <ul><li><a href="./llms.txt">llms.txt</a> has the rules, the pages and one line for each component.</li>
      <li><a href="./components.json">components.json</a> has the selector, the attributes, the functions and the markup of each component.</li></ul>
    <p>In a project that has the package, the same data is in <code>@signal/ui/catalogue.json</code>.</p>`,
  },
  {
    slug:'figma', title:'Figma library', summary:'Use the same semantic color names in design and code. Review local differences before updating the design file.',
    body:`<div class="actions"><a class="sg-button" data-variant="primary" download href="./signal-figma.zip">Download Figma plugin ↓</a><a class="secondary" href="./figma/tokens.json">Inspect token data ↗</a></div>
    ${gallery(catalogue.length)}
    <h2>Start in a draft</h2><ol><li>Unzip the development plugin. In Figma desktop, import the plugin from its manifest.json file.</li>
    <li>Open an editable scratch design file. Run the Signal plugin to create the library.</li>
    <li>Compare the available examples with <a href="./color.html">Color</a> and <a href="./components.html">Components</a>. Inspect variable bindings on the selected layer.</li></ol>
    <h2 id="verification">Review and apply updates</h2>
    <p>Run <strong>Review the differences</strong> to see local edits without changing the file. To keep an edit, update the source token in Git, check contrast and rebuild the plugin.</p>
    <p><strong>Create or update the library</strong> restores managed values and aliases in place. Variables, component sets and variants keep their IDs. Existing instances stay connected and keep their label overrides. Running the same build again leaves the file unchanged.</p>
    <p><a href="./figma-guide.html">Plugin scope and handoff instructions →</a></p>`,
  },
  {
    slug:'governance', title:'Contribution and releases', summary:'How a change goes into Signal, what the status of a component means, and how a release is made.',
    body:`<h2 id="propose">Propose a change</h2><p>Start with the task of the operator, the limit of the present components and a second use. A rule of one product stays in that product. Only shared behavior goes into a package. <a href="./contributing.html">Contribution guide →</a></p>
    <h2 id="status">Status of a component</h2>
    ${table('Status of the components', ['Status', 'Components', 'Meaning'], [
      ['Experimental', count('experimental'), 'It can change in a minor release. Each one has an example and a failure case.'],
      ['Stable', count('stable'), 'A second product uses it, and changes follow semantic versioning.'],
      ['Deprecated', count('deprecated'), 'It has a replacement and a release that removes it.'],
    ])}
    <p>The maintainer changes the status. The <a href="./contributing.html">contribution guide</a> gives the criteria.</p>
    <h2 id="release">Release workflow</h2><ol><li>Describe the effect on a product in a changeset. Add a deprecation to <code>packages/ui/deprecations.json</code> with its replacement.</li>
      <li>Review the difference of the public API, the tokens and the catalogue. Run the commands below.</li>
      <li>Examine each changed screenshot, and the builds of the consumers from the packed archives.</li>
      <li>The maintainer approves the release. There is no automatic publication.</li></ol>
    ${code('pnpm verify\npnpm release:rehearse')}
    <h2 id="upgrade">Upgrade a product</h2><p><a href="./migration.html">Migrate from 0.1 to 0.2 →</a></p>`,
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
    title: 'Accessibility checks',
    summary: 'The steps for a complete task with the keyboard and a screen reader.',
    body: renderMarkdownFile('docs/accessibility.md', { rawHref: './accessibility.md' }),
  },
  {
    slug: 'contributing',
    title: 'Contributing to Signal',
    summary: 'What a proposal needs, the compatibility rules and the steps before a release.',
    body: renderMarkdownFile('CONTRIBUTING.md', {
      linkMap: { 'docs/accessibility.md': './accessibility-protocol.html' },
      rawHref: './CONTRIBUTING.md',
    }),
  },
];
