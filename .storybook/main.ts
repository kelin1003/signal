import type { StorybookConfig } from '@storybook/web-components-vite'
import catalogue from '@signal/ui/catalogue.json' with { type: 'json' }

// Storybook lists the components in the order of the catalogue.
const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.ts'],
  storySorts: [{
    order: ['Introduction', 'Foundations', 'Components', catalogue.map(entry => entry.name), 'Patterns'],
  }],
  addons: ['@storybook/addon-docs'],
  framework: {
    name: '@storybook/web-components-vite',
    options: {
      customElementsManifest: '../packages/ui/dist/custom-elements.json',
      codeSnippetFormat: 'html',
    },
  },
  staticDirs: ['../public'],
  core: { disableTelemetry: true },
}
export default config
