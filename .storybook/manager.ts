import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming/create'

addons.setConfig({
  layout: { showPanel: false },
  theme: create({
    base: 'light',
    brandTitle: 'Signal',
    brandUrl: './?path=/story/introduction--start-here',
    brandTarget: '_self',
    colorPrimary: '#006e62',
    colorSecondary: '#006e62',
    textColor: '#132536',
    appBg: '#f6f8fa',
    appBorderColor: '#dce3ea',
  }),
})
