// Write the custom data that gives completion and descriptions in VS Code and in editors that use its language services.
import { readFile, writeFile } from 'node:fs/promises';

const json = async file => JSON.parse(await readFile(file, 'utf8'));
const catalogue = await json('./catalogue.json');
const { color, themes, scale, descriptions } = await json('./dist/tokens.json');

const elements = catalogue.filter(entry => entry.selector.startsWith('sg-'));
const tags = elements.map(({ selector, description, guidance, register, property }) => ({
  name: selector,
  description: `${description} ${guidance} Import ${register} and set the "${property}" property from JavaScript.`,
  attributes: [],
}));

const css = await readFile('./dist/tokens.css', 'utf8');
const values = name => [...new Set([...css.matchAll(RegExp(`\\[${name}="([\\w-]+)"\\]`, 'g'))].map(match => match[1]))];
const settings = [
  { name: 'data-theme', description: 'The color mode of this element and its content.', values: values('data-theme') },
  { name: 'data-look', description: 'The theme of this element and its content. Import the style sheet of the theme.', values: Object.keys(themes) },
  { name: 'data-density', description: 'The density of controls and tables in this element.', values: values('data-density') },
  { name: 'data-contrast', description: 'More contrast for this element and its content.', values: values('data-contrast') },
];

// Editors already know ARIA. Two components can use the same attribute with different values.
const attributes = new Map(settings.map(({ name, description, values }) => [name, { lines: [description], values: new Set(values) }]));
for (const entry of catalogue) {
  for (const { name, on, values = [], default: fallback, description } of entry.attributes ?? []) {
    if (!name.startsWith('data-')) continue;
    const item = attributes.get(name) ?? { lines: [], values: new Set() };
    attributes.set(name, item);
    const place = `${entry.name} (${on ?? entry.selector})`;
    const choices = values.length ? ` Values: ${values.join(', ')}.` : '';
    item.lines.push(`${place}: ${description}${choices}${fallback ? ` Without it: ${fallback}.` : ''}`);
    for (const value of values) item.values.add(value);
  }
}

await writeFile('./dist/vscode.html-custom-data.json', JSON.stringify({
  version: 1.1,
  tags,
  globalAttributes: [...attributes].map(([name, { lines, values }]) => ({
    name,
    description: lines.join('\n\n'),
    values: [...values].map(value => ({ name: value })),
  })),
}, null, 2) + '\n');

const { light, dark } = color.base;
await writeFile('./dist/vscode.css-custom-data.json', JSON.stringify({
  version: 1.1,
  properties: [
    ...Object.keys(light).map(name => [name, `light ${light[name]}, dark ${dark[name]}`]),
    ...Object.entries(scale).map(([name, { value }]) => [name, value]),
  ].map(([name, value]) => ({
    name: `--sg-${name}`,
    description: `${descriptions[name] ? `${descriptions[name]} ` : ''}Value: ${value}`,
  })),
}, null, 2) + '\n');
