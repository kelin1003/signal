import { networkStates, severities } from '@signal/ui';
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import { slugOf, version } from './library.mjs';
import { pages } from './reference.mjs';

/** The fields that a tool needs to write correct markup. */
export const index = {
  package: '@signal/ui',
  version,
  components: catalogue.map(({ name, aliases, status, selector, styles, needs = [], description, useWhen, avoidWhen, attributes, helpers, register, property, events, react, markup, script, ...entry }) => ({
    name, aliases, status, selector, styles: [styles, ...needs].map(file => `@signal/ui/css/${file}.css`), page: slugOf(entry) + '.html', description, useWhen, avoidWhen,
    attributes, helpers, register, property, events, react, markup, script,
  })),
};

const guides = pages.filter(page => !page.group);
export const llms = `# Signal

> A design system for network operations interfaces: native HTML with styles, small functions for behavior, and typed React components. Version ${version}, experimental.

Rules:

- Import \`@signal/ui/styles.css\` one time. For the Folio theme also import \`@signal/ui/folio.css\` and set \`data-look="folio"\` on the html element.
- Use the markup of the catalogue. Do not invent a class or an attribute.
- Set \`data-state\` for a network state: ${Object.keys(networkStates).join(', ')}. Do not select a color.
- Set \`data-severity\` for the rank of an alarm: ${severities.join(', ')}.
- A missing value is null and shows as Missing without a unit. Never replace it with 0.
- Old data is stale. Never show it as normal.
- Use tokens such as \`var(--sg-space-4)\`. Never use \`!important\`.
- Give each time its zone. Use UTC between teams.

## Data

- [components.json](./components.json): the selector, attributes, functions, markup and script of each component

## Guides

${guides.map(page => `- [${page.title}](./${page.slug}.html): ${page.summary}`).join('\n')}

## Components

${catalogue.map(entry => `- [${entry.name}](./${slugOf(entry)}.html)${entry.aliases ? ` (${entry.aliases.join(', ')})` : ''}: \`${entry.selector}\`. ${entry.description}`).join('\n')}
`;
