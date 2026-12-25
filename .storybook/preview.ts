import type { Preview } from '@storybook/web-components-vite'
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import '../stories/catalogue.css'

if (new URLSearchParams(location.search).get('embed') === 'demo') document.documentElement.dataset.embed = 'demo'

export default {
  parameters: {
    layout: 'fullscreen',
  },
  globalTypes: {
    theme: { toolbar: { title: 'Theme', items: ['light', 'dark'], dynamicTitle: true } },
    density: { toolbar: { title: 'Density', items: ['comfortable', 'compact'], dynamicTitle: true } },
    direction: { toolbar: { title: 'Direction', items: ['ltr', 'rtl'], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'light', density: 'comfortable', direction: 'ltr' },
  decorators: [ (Story, { globals }) => {
    const root = document.documentElement
    root.dataset.look = 'folio'
    root.dataset.theme = globals.theme
    root.dataset.density = globals.density
    root.dir = globals.direction
    return Story()
  } ],
} satisfies Preview
