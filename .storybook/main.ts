import type { StorybookConfig } from '@storybook/web-components-vite'

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.ts'],
  storySorts: [{
    order: ['Introduction', 'Foundations', 'Components', [
      'Action', 'Icon Button', 'Button Group',
      'Text Input', 'Select', 'Checkbox', 'Radio', 'Switch', 'Search', 'Filter',
      'Status', 'Notice', 'Toast', 'Badge', 'Progress', 'Skeleton',
      'Tabs', 'Breadcrumbs', 'Pagination', 'Side Navigation',
      'Dialog', 'Drawer', 'Tooltip', 'Popover',
      'Table', 'Metric', 'Trend', 'Empty State',
    ]],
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
