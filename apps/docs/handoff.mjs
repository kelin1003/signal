export function handoff(title) {
  return `<section id="figma-handoff">
  <div class="row">${title(5,'Figma handoff')}<a class="more" href="./figma.html">Figma workflow →</a></div>
  <div class="handoff-grid">
    <div class="handoff-copy">
      <p class="section-lead">Generate editable components from the same tokens used in code. Review local differences before applying a new palette, keeping existing components and their labels intact.</p>
      <dl class="var-map">
        <div><dt><i style="background:var(--sg-brand)"></i><code>sg/brand</code></dt><dd><code>var(--sg-brand)</code></dd></div>
        <div><dt><i style="background:var(--sg-warning)"></i><code>sg/warning</code></dt><dd><code>var(--sg-warning)</code></dd></div>
        <div><dt><code>sg/space-3</code></dt><dd><code>var(--sg-space-3)</code></dd></div>
        <div><dt><code>sg/radius</code></dt><dd><code>var(--sg-radius)</code></dd></div>
      </dl>
      <div class="actions">
        <a class="sg-button" data-variant="primary" href="./figma.html">Explore Figma workflow <span aria-hidden="true">→</span></a>
        <a class="secondary" download href="./signal-figma.zip">Download plugin ↓</a>
        <a class="secondary" href="./figma/tokens.json">Token JSON ↗</a>
      </div>
    </div>
    <figure class="handoff-shot">
      <img loading="lazy" width="896" height="797" src="./docs/figma/north-07.png" alt="Generated Figma preview of North 07 in light mode at 10:05 UTC beside dark mode stale at 10:08 UTC">
      <figcaption>North 07 in the generated Figma library.</figcaption>
    </figure>
  </div>
</section>`;
}
