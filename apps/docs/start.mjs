import { readFileSync } from 'node:fs';
import { snapshot, replayMinutes } from '@signal/incident-model';
import { code, table } from './html.mjs';
import { completeStyleSize, kilobytes, styleSizes } from './library.mjs';

/** The code on a page is a file that tests/docs-consumption.spec.ts runs. */
export const example = file => readFileSync(new URL('./examples/' + file, import.meta.url), 'utf8').trim();

const observations = replayMinutes.map(minute => {
  const {time,north} = snapshot(minute);
  return `<a class="observation" href="./console/?minute=${minute}"><code>${time} UTC</code>
    <strong>${north.status} ↗</strong><span>${north.summary}</span></a>`;
}).join('');

const installation = {
  slug: 'installation',
  title: 'Start in five minutes',
  summary: 'Select one of three ways: a static page, a bundler with JavaScript, or React.',
  body: `<h2 id="archive">Get the packages</h2>
    <p class="sg-notice" data-tone="warning"><strong>Signal has no license, so the archives are for evaluation only.</strong></p>
    <p>Signal has no registry release. Make an empty directory for your project. Download the archives that you need into this directory:</p>
    ${table('Packages', ['Package', 'Use it for', 'Archive'], [
      ['<code>@signal/ui</code>', 'Styles, tokens, themes, functions for behavior, the chart and the topology map. It has no dependencies.'],
      ['<code>@signal/react</code>', 'Typed components for React 19. It needs <code>@signal/ui</code>.'],
      ['<code>@signal/tools</code>', 'Lint rules and migrations for development. It does not go to the browser.'],
    ].map(([name, text]) => {
      const file = name.replace(/<[^>]+>|@/g, '').replace('/', '-') + '.tgz';
      return [name, text, `<a href="./${file}" download>${file}</a>`];
    }))}
    <p>In the repository, <code>pnpm pack:all</code> writes the same archives to the directory <code>artifacts</code>.</p>

    <h2 id="page">Rules for the page</h2>
    <p><code>styles.css</code> has no rules for the page itself, on purpose. Your product sets the font, the colors and the headings of the page. Each example has these rules for <code>body</code> and <code>h1</code>.</p>

    <h2 id="static">1. Static HTML</h2>
    <p>Extract the archive, and copy its <code>dist</code> directory as <code>ui</code>. Keep the font file next to the style files.</p>
    ${code('tar -xzf signal-ui.tgz\ncp -R package/dist ui\nmkdir north-07')}
    <h3><code>north-07/index.html</code></h3>${code(example('static.html'))}
    <p>Open the file in a browser.</p>
    <p><a href="./start/static.html">Open this page</a>. It has no script.</p>

    <h2 id="bundler">2. A bundler with JavaScript</h2>
    <p>Use a bundler that imports CSS from JavaScript. This example uses Vite.</p>
    ${code('pnpm add ./signal-ui.tgz\npnpm add --save-dev vite')}
    <h3><code>index.html</code></h3>${code(example('bundler/index.html'))}
    <h3><code>main.js</code></h3>${code(example('bundler/main.js'))}
    <h3><code>page.css</code></h3>${code(example('bundler/page.css'))}
    <p>Start the page, and open the address that Vite shows:</p>
    ${code('pnpm exec vite')}
    <p>The page shows the word Missing, because the value is null. A dialog gives the reason, and focus returns to the button.</p>

    <h2 id="react">3. React 19</h2>
    ${code('pnpm add ./signal-ui.tgz ./signal-react.tgz react react-dom\npnpm add --save-dev vite @vitejs/plugin-react typescript@5.9 @types/react @types/react-dom')}
    <h3><code>index.html</code></h3>${code(example('react/index.html'))}
    <h3><code>main.tsx</code></h3>${code(example('react/main.tsx'))}
    <h3><code>page.css</code></h3>${code(example('react/page.css'))}
    <h3><code>vite.config.mjs</code></h3>${code(example('react/vite.config.mjs'))}
    <h3><code>tsconfig.json</code></h3>${code(example('react/tsconfig.json'))}
    <p>Check the types, and start the page:</p>
    ${code('pnpm exec tsc\npnpm exec vite')}

    <h2 id="editor">Find mistakes in the editor</h2>
    <p>The package <code>@signal/tools</code> finds an unknown class, token or value, a deprecated name, and an icon button without a name.</p>
    ${code('pnpm add --save-dev ./signal-tools.tgz eslint typescript@5.9 typescript-eslint')}
    <p>The command names TypeScript 5.9, because <code>typescript-eslint</code> 8 does not accept TypeScript 7.</p>
    <h3><code>eslint.config.mjs</code></h3>${code(example('eslint.config.mjs'))}
    <p>ESLint reads JavaScript and TypeScript, also with JSX. The command <code>signal check</code> also reads HTML and CSS:</p>
    ${code('pnpm exec eslint .\npnpm exec signal check .')}
    <p>In VS Code, two data files add the Signal attributes and variables to the completion list:</p>
    <h3><code>.vscode/settings.json</code></h3>${code(example('vscode.json'))}

    <h2 id="next">Next steps</h2>
    <ul><li><a href="./styling.html">Put your reset in a layer</a> before you add other styles.</li>
      <li><a href="./theming.html">Select a theme, a density and the contrast.</a></li>
      <li><a href="./states.html">Learn the names of the states.</a> Old data is never green.</li>
      <li><a href="./components.html">Find a component.</a> The search accepts names from other systems, such as Alert.</li></ul>`,
};

const smallest = Math.min(...styleSizes.filter(size => size > 200));
const styling = {
  slug: 'styling',
  title: 'Styling and overrides',
  summary: 'Signal puts each rule in a cascade layer. Your usual CSS wins without !important and without longer selectors.',
  body: `<h2 id="order">The order of the layers</h2>
    <p>A later layer wins against an earlier layer. A rule without a layer wins against all layers. The specificity of the selector does not change this.</p>
    ${table('Layers', ['Layer', 'Contents'], [
      ['<code>signal.tokens</code>', 'The variables of the base theme.'],
      ['<code>signal.themes</code>', 'The variables that a theme such as Folio changes.'],
      ['<code>signal.preferences</code>', 'Density, more contrast and reduced motion.'],
      ['<code>signal.components</code>', 'The components.'],
      ['Your rules without a layer', 'They win.'],
    ])}
    <h2 id="reset">Put your reset in a layer</h2>
    <p>A reset without a layer also wins. The rule <code>button { all: unset }</code> then removes the border, the space and the focus ring of each Signal button. Name a layer for the reset before the Signal layers. This line must come first in the first style file:</p>
    ${code(example('layers.css'))}
    <p>With a bundler, import this file before all other styles.</p>
    <h2 id="override">Change a component</h2>
    <ol><li>First look for an attribute on the <a href="./components.html">component page</a>.</li>
      <li>Then change a <a href="./tokens.html">token</a> on a container, when the change is about color, space or type.</li>
      <li>Then write a usual rule. Give your container a class and use the public class of the component.</li></ol>
    ${code(example('override.css'))}
    <p>Do not use variables that start with <code>--_</code>, or elements inside <code>sg-trend</code>. They can change in each release.</p>
    <h2 id="parts">Load only what you use</h2>
    <p><code>styles.css</code> contains the tokens and all components: ${kilobytes(completeStyleSize)} with gzip. A single file starts at ${kilobytes(smallest)}, and needs <code>tokens.css</code>:</p>
    ${code("import '@signal/ui/tokens.css';\nimport '@signal/ui/css/action.css';\nimport '@signal/ui/css/status.css';")}
    <p>The <a href="./component-combobox.html#style">Style section</a> of each component page names its file. When a component contains other components, the section also names their files. For example, a combobox needs the files of the field and of the hidden label. A busy button needs <code>progress.css</code> for its ring.</p>`,
};

export const start = [
  installation,
  styling,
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
];
