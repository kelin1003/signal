const repeat = (length, fn) => Array.from({length}, (_, i) => fn(i)).join('');

export const art = `<svg class="art" viewBox="0 0 520 340" aria-hidden="true" fill="none">
  <defs><clipPath id="poster"><rect width="520" height="340"/></clipPath></defs>
  <g clip-path="url(#poster)">
    <rect width="520" height="340" fill="var(--sg-art)"/>
    ${repeat(24,i=>`<path d="M-20 ${70+11*i}H116a${63+11*i} ${63+11*i} 0 0 0 ${63+11*i} ${-63-11*i}V-20" stroke="var(--sg-text)" stroke-width="5.5"/>`)}
    ${repeat(21,i=>`<path d="M540 ${290-11*i}H430a${63+11*i} ${63+11*i} 0 0 0 ${-63-11*i} ${63+11*i}V360" stroke="var(--sg-surface)" stroke-width="5.5"/>`)}
    <circle cx="64" cy="34" r="16" fill="var(--sg-text)"/><circle cx="456" cy="317" r="12" fill="var(--sg-surface)"/>
  </g></svg>`;
