import type { StorybookConfig } from '@storybook/web-components-vite'

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.ts'],
  storySorts: [{
    order: ['Introduction', 'Foundations', 'Components', ['Action', 'Filter', 'Status', 'Metric', 'Table', 'Trend', 'Dialog', 'Notice']],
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
