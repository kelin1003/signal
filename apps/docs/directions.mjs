export const directions = ['Precision','Relay','Atlas','Fusion','Folio'];

const notes = ['Technical reference', 'Compact dark mode', 'Editorial typography', 'Two color modes', 'Current documentation'];
export const studies = {
  slug: 'design-directions',
  title: 'Design directions',
  summary: 'Compare the same trend in five layouts. Change the snapshot in any study and switch directions to keep that point in time.',
  body: `  <div class="directions-grid">${directions.map((name, i) => `<a class="sg-card" href="./directions/${name.toLowerCase()}.html#example"${name === 'Folio' ? ' data-chosen="true"' : ''}>
    <span class="dir-swatches" data-look="${name.toLowerCase()}" data-theme="${name === 'Relay' ? 'dark' : 'light'}" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="dir-code">${String.fromCharCode(65 + i)}</span>
    <strong>${name}</strong>
    <span class="dir-note">${notes[i]}</span>
  </a>`).join('')}</div>
<h2>Why Folio?</h2>
    <p>Folio combines the navigation of Precision with the serif headings of Atlas. The console uses the same palette, with tabular figures for scanning measurements. All five Operations screens use Folio.</p>
    <p><a href="./theming.html">Explore themes and density →</a></p>`,
};
