const repeat = (length, fn) => Array.from({length}, (_, i) => fn(i)).join('');
const svg = content => `<svg class="art" viewBox="0 0 520 340" aria-hidden="true" fill="none">${content}</svg>`;

export const precision = svg(`
  <defs>
    <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="1.1" fill="var(--pale)"/></pattern>
    <pattern id="stripe" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0V6" stroke="var(--mid)" stroke-width="2"/></pattern>
    <g id="plate"><path d="M0 0L145 -75L290 0L145 75Z"/></g>
  </defs>
  <rect width="520" height="340" fill="url(#dots)"/>
  <g stroke="var(--mid)" stroke-dasharray="4 4"><path d="M0 113L430 335M0 231L430 9M90 334L520 112M90 9L520 231M115 100V244M405 100V244M260 20V320"/></g>
  <g transform="translate(115,235)" stroke="var(--art)">
    <use href="#plate" fill="var(--wash)"/><use href="#plate" fill="url(#stripe)"/>
    <use href="#plate" y="-58" fill="var(--pale)" fill-opacity=".83"/>
    ${repeat(7,i=>`<path d="M${i*18.125+18.125} ${-58-(i+1)*9.375}l145 75M${i*18.125+18.125} ${-58+(i+1)*9.375}l145 -75" stroke-opacity=".55"/>`)}
    <use href="#plate" y="-120" fill="var(--art)"/>
    <g transform="matrix(1 .517 -1 .517 145 -195)" fill="var(--sg-on-brand)" stroke="none">
      ${repeat(5,i=>`<rect x="${34+i*17}" y="${72-[18,37,25,45,15][i]}" width="10" height="${[36,74,50,90,30][i]}" rx="5"/>`)}
    </g>
    ${repeat(3,i=>`<path d="M290 ${-60*i}h45l12 -12" /><circle cx="347" cy="${-60*i-12}" r="3" fill="var(--art)"/>`)}
  </g>
  <path stroke="var(--art)" d="M38 54h12m-6-6v12M462 284h12m-6-6v12"/>
`);

export const relay = svg(`
  <defs>
    <pattern id="matrix" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40V0H40" stroke="var(--grid)" stroke-width="2"/></pattern>
    <linearGradient id="signal" x2="0" y2="1"><stop stop-color="var(--art)"/><stop offset="1" stop-color="var(--mid)" stop-opacity=".2"/></linearGradient>
  </defs>
  <rect y="10" width="520" height="320" fill="url(#matrix)"/>
  <g stroke="var(--pale)" stroke-dasharray="2 4"><path d="M0 170h520M260 10v320"/></g>
  <g fill="url(#signal)">${repeat(85,i=>{
    const h=4 + Math.abs(Math.cos(i*.16)) * (118*Math.exp(-(((i-39)/22)**2))+18)+25*Math.exp(-(((i-57)/5)**2));
    return `<rect x="${6*i+6}" y="${170-h}" width="3.5" height="${2*h}" rx="1.5"/>`;
  })}</g>
  <path d="M0 30V10H20M500 10H520V30M0 310V330H20M500 330H520V310" stroke="var(--mid)" stroke-width="2"/>
  <path d="M240 26V310" stroke="var(--art)" stroke-dasharray="3 4"/><circle cx="240" cy="37" r="5" fill="var(--art)"/>
`);

export const atlas = svg(`
  <defs><clipPath id="poster"><rect width="520" height="340"/></clipPath></defs>
  <g clip-path="url(#poster)">
    <rect width="520" height="340" fill="var(--art)"/>
    ${repeat(24,i=>`<path d="M-20 ${70+11*i}H116a${63+11*i} ${63+11*i} 0 0 0 ${63+11*i} ${-63-11*i}V-20" stroke="var(--sg-text)" stroke-width="5.5"/>`)}
    ${repeat(21,i=>`<path d="M540 ${290-11*i}H430a${63+11*i} ${63+11*i} 0 0 0 ${-63-11*i} ${63+11*i}V360" stroke="var(--sg-surface)" stroke-width="5.5"/>`)}
    <circle cx="64" cy="34" r="16" fill="var(--sg-text)"/><circle cx="456" cy="317" r="12" fill="var(--sg-surface)"/>
  </g>`);
