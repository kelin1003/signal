export const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function code(source) {
  return `<div class="sg-code-block"><pre><code>${escape(source)}</code></pre>
    <button type="button" class="sg-button" data-copy hidden>Copy</button>
    <span class="sg-visually-hidden" role="status"></span></div>`;
}

/** The first cell of each row is its header. The region scrolls, so the page does not. */
export function table(caption, headers, rows) {
  return `<div class="sg-table-scroll table-scroll" role="region" aria-label="${escape(caption)}" tabindex="0"><table class="sg-table">
    <caption class="sg-visually-hidden">${escape(caption)}</caption>
    <thead><tr>${headers.map(header => `<th scope="col">${header}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([head, ...cells]) => `<tr><th scope="row">${head}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

export const list = items => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
export const keys = names => names.map(name => `<kbd>${escape(name)}</kbd>`).join(' ');
