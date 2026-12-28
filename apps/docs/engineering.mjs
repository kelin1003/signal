import colors from '@signal/ui/colors.json' with { type: 'json' };
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { measureSizes } from '../../scripts/package-sizes.mjs';
import { contrastRatio } from '@signal/ui/theme';
import { customElements, kilobytes, styleSizes } from './library.mjs';

const { css, entries } = await measureSizes('packages/ui', 'packages/react');
const elements = customElements.map(entry => `<code>&lt;${entry.selector}&gt;</code>`).join(' and ');
const smallest = Math.min(...styleSizes.filter(size => size > 200));
function rating(a, b) {
  const ratio = contrastRatio(a, b);
  return ratio.toFixed(1) + ':1 ' + (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Below AA');
}

const contrastProofs = [
  ['Text on surface', 'text', 'surface'],
  ['Accent on surface', 'accent', 'surface'],
  ['Warning on warning-bg', 'warning', 'warning-bg'],
].map(([label, fg, bg]) => ({
  label, fg, bg,
  light: rating(colors.folio.light[fg], colors.folio.light[bg]),
  dark: rating(colors.folio.dark[fg], colors.folio.dark[bg]),
}));

export const engineering = {
  slug: 'engineering',
  title: 'Engineering',
  summary: 'How Signal handles keyboard access, contrast, package size and changes of its public API.',
  body: `<h2>Accessibility in practice</h2>
  <div class="a11y-proof-grid">
    <div class="sg-card proof-card">
      <span class="spec-kicker">Never color alone</span>
      <h3>Shape + label encoding</h3>
      <div class="proof-chips">
        <span class="sg-status" data-state="warning">Warning</span>
        <span class="sg-status" data-state="normal">Normal</span>
        <span class="sg-status" data-state="critical">Critical</span>
        <span class="sg-status" data-state="stale">Stale</span>
      </div>
      <p>Each state has a shape and a text, so the meaning stays with a color vision deficiency and with forced colors.</p>
    </div>
    <div class="sg-card proof-card">
      <span class="spec-kicker">Measured contrast · Live theme</span>
      <h3>Contrast in each theme</h3>
      <div class="contrast-list">${contrastProofs.map(c => `
        <div class="contrast-row">
          <span class="contrast-chip" style="color:var(--sg-${c.fg});background:var(--sg-${c.bg})">Aa</span>
          <span>${c.label}</span>
          <code data-value-light="${c.light}" data-value-dark="${c.dark}">${c.light}</code>
        </div>`).join('')}
      </div>
    </div>
    <div class="sg-card proof-card">
      <span class="spec-kicker">Focus &amp; keyboard flow</span>
      <h3>Visible rings &amp; focus return</h3>
      <div class="focus-proof">
        <span class="focus-sample">3px focus ring</span>
        <span class="focus-keys"><kbd>Tab</kbd> <kbd>Enter</kbd> <kbd>Esc</kbd></span>
      </div>
      <p><code>openDialog</code> returns focus to the button, or to a heading when a filter removed the button. <a href="./accessibility.html">Try focus path →</a></p>
    </div>
    <div class="sg-card proof-card">
      <span class="spec-kicker">Resilience &amp; edge cases</span>
      <h3>Static HTML, RTL &amp; failure cases</h3>
      <p>Each component has a failure story. A time axis stays left to right in a right-to-left page. A shift report is readable without scripts.</p>
      <div class="proof-links">
        <a href="./report/8.html">Static report ↗</a>
        <a href="./console/?dir=rtl&amp;density=compact">Compact RTL ↗</a>
        <a href="./component-trend.html?state=failure">Failure case →</a>
      </div>
    </div>
  </div>
  <h2>Packages and releases</h2>
  <div class="spec-grid">
    <div class="sg-card spec-card">
      <span class="spec-kicker">@signal/ui · ${kilobytes(css['styles.css'] + entries['@signal/ui'])} gzip</span>
      <h3>Styles and behavior</h3>
      <p>All styles of the ${catalogue.length} components are ${kilobytes(css['styles.css'])}, and all functions are ${kilobytes(entries['@signal/ui'])}. One style file starts at ${kilobytes(smallest)}, and a bundler removes the functions that you do not import. The package has no dependencies.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">Custom elements · ${kilobytes(entries['@signal/ui/trend'])} gzip</span>
      <h3>Charts on request</h3>
      <p>${elements} ${customElements.length === 1 ? 'is' : 'are'} custom. All other components are native HTML. The size is for the trend, and a page loads it only when it imports it.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">@signal/react · ${kilobytes(entries['@signal/react'])} gzip</span>
      <h3>Typed components</h3>
      <p>The React 19 package renders the same markup. The size is for all components, without React and without <code>@signal/ui</code>.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">@signal/tools · Development only</span>
      <h3>Rules for your code</h3>
      <p>Lint rules, editor data and migrations read the same catalogue as this site. They do not go to the browser.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">DTCG 2025.10 · Style Dictionary 5</span>
      <h3>Themes are data</h3>
      <p>The token build stops when a color pair has too little contrast. It also stops when an interaction color is too similar to an alarm color. The data series stay different with a color vision deficiency.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">TypeScript · Manifest · JSON</span>
      <h3>A recorded public API</h3>
      <p>One file records the types, variables, attributes and functions. A person must approve each change of this file.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">Browsers · Servers · Security</span>
      <h3>Clear support ranges</h3>
      <p>The <a href="./platform.html">platform page</a> gives the first version of each browser, the imports that are safe on a server, and a strict content security policy.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">Storybook · Changesets</span>
      <h3>Failure cases and releases</h3>
      <p>Each component has a story for normal use and a story for a failure. A rehearsal makes a release in a temporary directory. The maintainer approves the real one.</p>
    </div>
  </div>
  <div class="actions">
    <a class="secondary" href="./installation.html">Start in five minutes →</a>
    <a class="secondary" href="./adoption.html">Adoption &amp; starter →</a>
    <a class="secondary" href="./accessibility-protocol.html">Accessibility checks →</a>
    <a class="secondary" href="./contributing.html">Contribution guide →</a>
    <a class="secondary" href="https://github.com/kelin1003/signal" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>
  </div>
`,
};
