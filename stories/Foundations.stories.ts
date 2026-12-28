import { codeExample, page } from './guide'

export default { title: 'Foundations' }

export const Tokens = {
  render() {
    const main = page('Foundations', 'Design tokens', 'Use semantic CSS properties to keep intent consistent across themes. Set look, theme, contrast, density and direction independently.')
    const names = ['success', 'info', 'warning', 'danger']
    main.insertAdjacentHTML('beforeend', `
      <h2>Semantic color</h2>
      <p>Inspect each text and surface pair in light and dark mode. Use words and shapes to carry meaning alongside color.</p>
      <div class="palette">${names.map(name => `
        <div class="swatch" style="background:var(--sg-${name}-bg);color:var(--sg-${name})">
          <strong>--sg-${name}</strong><span>--sg-${name}-bg</span>
        </div>`).join('')}</div>
      <h2>Typography and spacing</h2>
      <p>Folio pairs Georgia headings with Inter for interface text and monospace for technical labels. Measurements use tabular figures. Use the 4 px spacing scale to align controls and groups.</p>
      <div class="row" style="margin-block:1rem">
        ${Array.from({ length: 8 }, (_, i) => `<div style="text-align:center">
          <div style="block-size:1rem;inline-size:var(--sg-space-${i+1});background:var(--sg-brand);margin-inline:auto"></div>
          ${(i+1)*4}
        </div>`).join('')}
      </div>
      <h2>Density and focus</h2>
      <p>Comfortable controls start at 40 px. Compact controls start at 32 px. Tab through the example to inspect the focus ring. Button transitions follow reduced motion preferences.</p>
      <div class="example"><div class="demo row fields">
        <label class="sg-field">Site code<input type="text" value="North 07"></label>
        <label class="sg-field">State<select><option>Warning</option><option>Normal</option></select></label>
      </div></div>`)
    main.append(codeExample('Theme and direction', `<html lang="en" data-theme="dark" data-density="compact" dir="ltr">`, true))
    main.append(codeExample('CSS properties', `.cluster {
  display: flex;
  gap: var(--sg-space-3);
  padding-inline: var(--sg-space-4);
  font-family: var(--sg-font);
  color: var(--sg-text);
  background: var(--sg-surface);
  border: 1px solid var(--sg-border);
  border-radius: var(--sg-radius);
}`, true))
    return main
  },
}
