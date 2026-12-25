import mark from '../tokens/mark.json' with { type: 'json' };
import folio from '../tokens/folio.json' with { type: 'json' };
import { mkdir, writeFile } from 'node:fs/promises';
import StyleDictionary from 'style-dictionary';

const destination = 'tokens/dist';
const pairs = ['text', 'muted', 'focus', 'chart', 'control-border', 'brand'];
const surfaces = ['bg', 'surface', 'subtle'];

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255);
  const [r, g, b] = rgb.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}

function checkContrast(colors, foreground, background, minimum = 4.5) {
  const a = luminance(colors[foreground]);
  const b = luminance(colors[background]);
  const ratio = (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
  if (ratio < minimum) throw Error(`${foreground} on ${background} has contrast ${ratio.toFixed(2)}`);
}

async function theme(mode) {
  const dictionary = new StyleDictionary({
    source: ['tokens/palette.json', `tokens/${mode}.json`],
    usesDtcg: true,
    log: { errors: { brokenReferences: 'throw' } },
    platforms: { web: { transforms: ['color/css'] } },
  });
  const tokens = await dictionary.exportPlatform('web');
  const colors = {};
  for (const [key, token] of Object.entries(tokens.sg)) {
    const hex = token.$value.hex ?? token.$value;
    if (!/^#[a-f\d]{6}$/i.test(hex)) throw Error(`Unsupported color at ${mode}.sg.${key}`);
    colors[key] = hex;
  }
  validate(colors);
  return colors;
}

function validate(colors) {
  for (const bg of surfaces) {
    for (const fg of pairs) checkContrast(colors, fg, bg, ['control-border','chart','focus'].includes(fg) ? 3 : 4.5);
  }
  for (const tone of ['warning', 'success', 'danger', 'info']) {
    checkContrast(colors, tone, tone + '-bg');
    checkContrast(colors, tone, 'surface');
  }
  checkContrast(colors, 'on-brand', 'brand');
}

const modes = { light: await theme('light'), dark: await theme('dark') };
for (const key of new Set(Object.values(modes).flatMap(Object.keys))) {
  if (!modes.light[key] || !modes.dark[key]) throw Error('Missing theme alias sg.' + key);
}

const css = Object.entries(modes).map(([mode, colors]) => {
  const selector = mode === 'light' ? ':root, [data-theme="light"]' : '[data-theme="dark"]';
  return `${selector} {
    color-scheme: ${mode};
    ${Object.entries(colors).map(([name, value]) => `--sg-${name}: ${value};`).join('\n    ')}
  }`;
}).join('\n  ');

await mkdir(destination, {recursive:true});
await writeFile(destination + '/colors.json', JSON.stringify(modes, null, 2));
await writeFile(destination + '/tokens.css', `@font-face {
  font-family: "Inter";
  src: url("./inter-latin-wght-normal.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
@layer signal.tokens {
  ${css}
  :root {
    --sg-font: "Inter", system-ui, sans-serif;
    --sg-mono: ui-monospace, "SFMono-Regular", Consolas, monospace;
    --sg-radius: 6px;
    --sg-control-height: 40px;
    --sg-cell-padding: 14px;
    --sg-motion-fast: 120ms;
    --sg-elevation: 0 12px 32px rgb(10 25 45 / 14%);
    ${Array.from({length:8},(_,i)=>`--sg-space-${i+1}: ${4*(i+1)}px;`).join('\n    ')}
  }
  [data-density="compact"] { --sg-control-height: 32px; --sg-cell-padding: 8px; }
  @media (prefers-reduced-motion: reduce) { :root { --sg-motion-fast: 0s; } }
}
`);

// The site, Storybook and console opt in without changing package defaults.
const palettes = {};
const folioCSS = Object.entries(folio).map(([mode, { art, ...aliases }]) => {
  palettes[mode] = { ...modes[mode], ...aliases };
  validate(palettes[mode]);
  const selector = mode === 'light' ? '[data-look=atlas], [data-look=folio]' : '[data-look=folio][data-theme=dark]';
  return `${selector} {
    --sg-art: ${art};
    --art: var(--sg-art);
    ${Object.entries(aliases).map(([key,value]) => `--sg-${key}: ${value};`).join('\n    ')}
  }`;
}).join('\n');
await writeFile(destination + '/palettes.json', JSON.stringify({ base: modes, folio: palettes }, null, 2));
await writeFile(destination + '/folio.css', `[data-look=atlas], [data-look=folio] {
  --sg-display: Georgia, 'Times New Roman', serif;
  --display: var(--sg-display);
  --label: var(--sg-mono);
  --sg-radius: 0px;
}
.folio-mark {
  display: inline-block;
  width: 32px;
  height: 32px;
  background: var(--art);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='${mark.path}' stroke='black' stroke-width='3.8' stroke-linecap='round'/%3E%3C/svg%3E") center / contain no-repeat;
}
${folioCSS}
`);
