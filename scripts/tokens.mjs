// Build CSS, JSON and typed tokens from the DTCG sources. See tokens/README.md.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import StyleDictionary from 'style-dictionary';
import mark from '../tokens/mark.json' with { type: 'json' };
import { checkTheme } from '../packages/ui/src/theme.ts';

const destination = 'tokens/dist';
const layers = '@layer signal.tokens, signal.themes, signal.preferences, signal.components;';
const modes = ['light', 'dark'];

/** Resolve references and return tokens keyed by CSS name without the --sg- prefix. */
async function resolve(files, overrides) {
  const dictionary = new StyleDictionary({
    include: ['reference/color.json', ...files].map(file => 'tokens/' + file),
    source: overrides.map(file => 'tokens/' + file),
    usesDtcg: true,
    log: { warnings: 'disabled', verbosity: 'silent', errors: { brokenReferences: 'throw' } },
    platforms: { web: { transforms: [] } },
  });
  const { sg } = await dictionary.exportPlatform('web');
  const tokens = {};
  (function walk(node, path) {
    if ('$value' in node) tokens[path.join('-')] = node;
    else for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) walk(child, [...path, key]);
  })(sg, []);
  return tokens;
}

const variable = alias => typeof alias === 'string' && /^\{sg\.[\w.-]+\}$/.test(alias)
  ? `var(--sg-${alias.slice(4, -1).replaceAll('.', '-')})` : null;
const unit = ({ value, unit }) => value + unit;
const shade = value => value.alpha === undefined ? value.hex
  : `rgb(${value.components.map(v => Math.round(v * 255)).join(' ')} / ${Math.round(value.alpha * 100)}%)`;
const families = list => list.map(name => /[^\w-]/.test(name) ? `"${name}"` : name).join(', ');
const formats = {
  color: shade,
  dimension: unit,
  duration: unit,
  number: String,
  fontFamily: families,
  typography: (v, source) => `${v.fontWeight} ${unit(v.fontSize)}/${v.lineHeight} ${variable(source.fontFamily) ?? families(v.fontFamily)}`,
  border: (v, source) => `${unit(v.width)} ${v.style} ${variable(source.color) ?? shade(v.color)}`,
  shadow: v => [v.offsetX, v.offsetY, v.blur, ...(v.spread.value ? [v.spread] : [])].map(unit).join(' ') + ' ' + shade(v.color),
};
function css({ $type, $value, original }) {
  const format = formats[$type];
  if (!format) throw Error('Unsupported token type ' + $type);
  return variable(original.$value) ?? format($value, original.$value);
}
const block = (selector, declarations) => `${selector} {\n${Object.entries(declarations).map(([name, value]) => `    --sg-${name}: ${value};`).join('\n')}\n  }`;
const pick = (tokens, names) => Object.fromEntries(names.map(name => [name, css(tokens[name])]));
const isRole = token => token.$type === 'color' && token.$value.alpha === undefined;
/** One declaration serves both modes, and color-scheme selects the side. */
const pair = (light, dark, names) => Object.fromEntries(names.map(name => [name,
  light[name] === dark[name] ? light[name] : `light-dark(${light[name]}, ${dark[name]})`]));

const foundation = await resolve(['system/light.json'], ['system/foundation.json']);
const scale = Object.keys(foundation).filter(name => !isRole(foundation[name]));
const roles = Object.keys(foundation).filter(name => isRole(foundation[name]));

async function palette(look, contrast) {
  const result = {};
  for (const mode of modes) {
    const files = [...(look === 'base' ? [] : [`themes/${look}.${mode}.json`]), ...(contrast ? [`preferences/contrast.${mode}.json`] : [])];
    const base = ['system/foundation.json', ...(files.length ? [`system/${mode}.json`] : [])];
    const tokens = await resolve([...base, ...files.slice(0, -1)], files.length ? files.slice(-1) : [`system/${mode}.json`]);
    const colors = Object.fromEntries(Object.entries(tokens).filter(([, token]) => isRole(token)).map(([name, token]) => [name, token.$value.hex]));
    const differing = [...roles.filter(name => !(name in colors)), ...Object.keys(colors).filter(name => !roles.includes(name))];
    if (differing.length) throw Error(`${look}.${mode}: supply the same roles as system/light.json. Check ${differing.join(', ')}.`);
    const problems = checkTheme(colors, contrast ? 'more' : 'standard');
    if (problems.length) throw Error(`${look}.${mode}${contrast ? ' with more contrast' : ''}:\n  ${problems.join('\n  ')}`);
    result[mode] = colors;
  }
  return result;
}

// A theme is data. Each tokens/themes/<name>.json has a light and a dark companion.
const looks = (await readdir('tokens/themes')).filter(file => /^[\w-]+\.json$/.test(file)).map(file => file.slice(0, -5));
const palettes = {};
const contrasts = {};
for (const look of ['base', ...looks]) {
  palettes[look] = await palette(look);
  contrasts[look] = await palette(look, true);
}

const compact = await resolve(['system/foundation.json', 'system/light.json'], ['system/compact.json']);
const density = pick(compact, Object.keys(compact).filter(name => compact[name].filePath?.endsWith('system/compact.json')));
const themes = {};
for (const look of looks) {
  const overrides = await resolve(['system/foundation.json', 'system/light.json'], [`themes/${look}.json`]);
  const names = Object.keys(overrides).filter(name => overrides[name].filePath?.endsWith(`themes/${look}.json`));
  // The operator selects the density, and a theme in a part of the page would undo that.
  const taken = names.filter(name => name in density);
  if (taken.length) throw Error(`themes/${look}.json: the density sets ${taken.join(', ')}. Remove it from the theme, or change the system files.`);
  themes[look] = pick(overrides, names);
}

const scaleCSS = pick(foundation, scale);
// Bundlers can replace light-dark() with variables that resolve where the token is declared.
// Declare the colors again on each nested look and theme, so that the result stays the same.
const nested = ':is([data-look], [data-theme])';
const within = look => `[data-look="${look}"], [data-look="${look}"] [data-theme]:not([data-look], [data-look]:not([data-look="${look}"]) *)`;
// Values that a theme overrides, and values that refer to other tokens, depend on the look.
const perLook = scale.filter(name => scaleCSS[name].includes('var(') || Object.values(themes).some(theme => name in theme));
const contrastRoles = roles.filter(name => modes.some(mode => palettes.base[mode][name] !== contrasts.base[mode][name]));
const more = pair(contrasts.base.light, contrasts.base.dark, contrastRoles);
// Paper is light. Text and data get more contrast, and thin lines stay quiet.
const paper = Object.fromEntries(contrastRoles.filter(name => name !== 'border').map(name => [name, contrasts.base.light[name]]));

await mkdir(destination, { recursive: true });
const write = (file, content) => writeFile(`${destination}/${file}`, content);
await write('tokens.css', `${layers}
@font-face {
  font-family: "Inter";
  src: url("./inter-latin-wght-normal.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;
}
@layer signal.tokens {
  :root, [data-theme="light"] { color-scheme: light; }
  [data-theme="dark"] { color-scheme: dark; }
  [data-theme="auto"] { color-scheme: light dark; }
  ${block(':root', pick(foundation, scale.filter(name => !perLook.includes(name))))}
  ${block(`:root, ${nested}`, { ...pair(palettes.base.light, palettes.base.dark, roles), ...pick(foundation, perLook) })}
}
@layer signal.preferences {
  ${block('[data-density="comfortable"]', pick(foundation, Object.keys(density)))}
  ${block('[data-density="compact"]', density)}
  @media (prefers-reduced-motion: reduce) { :root { --sg-motion-fast: 0s; } }
  @media (prefers-contrast: more) {
  ${block(`:root:not([data-contrast]), :root:not([data-contrast]) ${nested}`, more)}
  }
  ${block(`[data-contrast="more"], [data-contrast="more"] ${nested}`, more)}
  @media print {
  :root, [data-theme] { color-scheme: light; }
  ${block(`:root, ${nested}`, paper)}
  }
}
`);

const mask = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath d='${mark.path}' stroke='black' stroke-width='3.8' stroke-linecap='round'/%3E%3C/svg%3E")`;
for (const look of looks) {
  const changed = roles.filter(name => modes.some(mode => palettes[look][mode][name] !== palettes.base[mode][name]));
  await write(look + '.css', `${layers}
@layer signal.themes {
  ${block(within(look), { ...pair(palettes[look].light, palettes[look].dark, changed), ...themes[look] })}
}
@layer signal.components {
  .sg-mark {
    display: inline-block;
    inline-size: 32px;
    block-size: 32px;
    background: var(--sg-art);
    mask: ${mask} center / contain no-repeat;
  }
}
`);
}

const descriptions = Object.fromEntries(Object.entries(foundation).map(([name, token]) => [name, token.$description]).filter(([, text]) => text));
const values = Object.fromEntries(scale.map(name => [name, { type: foundation[name].$type, value: scaleCSS[name], source: foundation[name].$value }]));
await write('palettes.json', JSON.stringify(palettes, null, 2));
await write('tokens.json', JSON.stringify({ color: palettes, contrast: contrasts, scale: values, themes, density: { compact: density }, descriptions }, null, 2));

const names = [...roles, ...scale];
await write('tokens.js', `export const tokens = Object.freeze({\n${names.map(name => `  '${name}': 'var(--sg-${name})',`).join('\n')}\n});\n`);
await write('tokens.d.ts', `/** CSS references to each Signal token, for style properties in TypeScript. */
export declare const tokens: Readonly<{
${names.map(name => `${descriptions[name] ? `  /** ${descriptions[name]} */\n` : ''}  '${name}': 'var(--sg-${name})';`).join('\n')}
}>;
export type TokenName = keyof typeof tokens;
`);
console.log(`Checked ${Object.keys(palettes).length} looks in 2 modes and 2 contrast levels. Wrote ${names.length} tokens.`);
