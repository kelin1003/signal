import colors from '@signal/ui/colors.json' with { type: 'json' };
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageSizes } from '../../scripts/package-sizes.mjs';
import { contrastRatio } from '../../scripts/contrast.mjs';

const { core, trend } = packageSizes(dirname(fileURLToPath(import.meta.resolve('@signal/ui/styles.css'))));
const kb = bytes => (bytes / 1000).toFixed(1);
function rating(a, b) {
  const ratio = contrastRatio(a, b);
  return ratio.toFixed(1) + ':1 ' + (ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Below AA');
}

const contrastProofs = [
  ['Text on surface', 'text', 'surface'],
  ['Brand on surface', 'brand', 'surface'],
  ['Warning on warning-bg', 'warning', 'warning-bg'],
].map(([label, fg, bg]) => ({
  label, fg, bg,
  light: rating(colors.folio.light[fg], colors.folio.light[bg]),
  dark: rating(colors.folio.dark[fg], colors.folio.dark[bg]),
}));

export const engineering = {
  slug: 'engineering',
  title: 'Engineering',
  summary: 'How Signal handles keyboard access, checks contrast and tests compatibility across products.',
  body: `<h2>Accessibility in practice</h2>
  <div class="a11y-proof-grid">
    <div class="sg-card proof-card">
      <span class="spec-kicker">Never color alone</span>
      <h3>Shape + label encoding</h3>
      <div class="proof-chips">
        <span class="sg-status" data-tone="warning">Warning</span>
        <span class="sg-status" data-tone="success">Normal</span>
        <span class="sg-status" data-tone="danger">Critical</span>
        <span class="sg-status" data-tone="neutral">Stale</span>
      </div>
      <p>Every state pairs a distinct geometric shape with explicit text so meaning survives color-vision deficiency and forced colors.</p>
    </div>
    <div class="sg-card proof-card">
      <span class="spec-kicker">Measured contrast · Live theme</span>
      <h3>Build-enforced WCAG ratios</h3>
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
      <p><code>openDialog</code> restores focus to the trigger — or a fallback heading if filters removed it. <a href="./accessibility.html">Try focus path →</a></p>
    </div>
    <div class="sg-card proof-card">
      <span class="spec-kicker">Resilience &amp; edge cases</span>
      <h3>Static HTML, RTL &amp; failure cases</h3>
      <p>Every component ships an explicit failure story, chronological LTR axes hold inside RTL layouts, and shift handovers stay readable with scripts disabled.</p>
      <div class="proof-links">
        <a href="./report/8.html">Static report ↗</a>
        <a href="./console/?dir=rtl&amp;density=compact">Compact RTL ↗</a>
        <a href="./component-trend.html?state=failure">Failure case →</a>
      </div>
    </div>
  </div>
  <h2>Package and verification</h2>
  <div class="spec-grid">
    <div class="sg-card spec-card">
      <span class="spec-kicker">Web standards · ${kb(core)} KB gzip</span>
      <h3>Zero-dependency UI core</h3>
      <p>One autonomous Web Component (<code>&lt;sg-trend&gt;</code>, ${kb(trend)} KB gzip) is one of ${catalogue.length} entries in the catalogue. Sizes are measured after gzip, excluding fonts and the optional theme.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">DTCG 2025.10 · Style Dictionary 5</span>
      <h3>Build-time contrast gates</h3>
      <p>Semantic aliases validate WCAG contrast automatically on every build (4.5:1 text, 3:1 graphics, focus and control edges) across Base and Folio in Light and Dark modes.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">React 19 · Vite 8 · Zero-JS HTML</span>
      <h3>Multi-runtime resilience</h3>
      <p>The same UI package supports a React 19 operations console, a vanilla-JS alarm queue, a standalone Vite starter and pre-rendered shift reports that work with scripts disabled.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">TypeScript 5.9 · CEM · JSON</span>
      <h3>Locked public contracts</h3>
      <p>Ships strict types, a Custom Elements Manifest and a machine-readable pattern catalogue. Automated API snapshots catch breaking changes to exports, types and CSS variables.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">Vitest 5 · Playwright · axe-core</span>
      <h3>Three-engine verification</h3>
      <p>Unit tests, simulated Figma host tests, offline tarball installs and browser journeys across Chromium, Firefox and WebKit with automated accessibility checks. Chromium adds RTL and forced-colors snapshots.</p>
    </div>
    <div class="sg-card spec-card">
      <span class="spec-kicker">Storybook 11 · Changesets</span>
      <h3>Adoption &amp; release discipline</h3>
      <p>Every component ships both an overview and a failure case in Storybook, paired with Changesets release rehearsals and a documented manual screen-reader verification protocol.</p>
    </div>
  </div>
  <div class="actions">
    <a class="secondary" href="./installation.html">Installation →</a>
    <a class="secondary" href="./adoption.html">Adoption &amp; starter →</a>
    <a class="secondary" href="./accessibility-protocol.html">Manual a11y protocol →</a>
    <a class="secondary" href="./contributing.html">Contribution guide →</a>
    <a class="secondary" href="https://github.com/kelin1003/signal" target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>
  </div>
`,
};
