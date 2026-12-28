import type { Preview } from '@storybook/web-components-vite'
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import '../stories/catalogue.css'

type Display = Record<string, string>

declare global {
  interface Window { signalDisplay?: (display: Display) => void }
}

const initialGlobals = { look: 'folio', theme: 'light', contrast: 'standard', density: 'comfortable', direction: 'ltr' }

function applyDisplay(display: Display) {
  const { look, theme, contrast, density, direction } = { ...initialGlobals, ...display }
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.density = density
  root.dir = direction
  // Base and the contrast of the system have no attribute value.
  if (look === 'base') delete root.dataset.look
  else root.dataset.look = look
  if (contrast === 'more') root.dataset.contrast = contrast
  else delete root.dataset.contrast
}

// The documentation site changes the display of an embedded story without a reload.
if (new URLSearchParams(location.search).get('embed') === 'demo') {
  document.documentElement.dataset.embed = 'demo'
  window.signalDisplay = applyDisplay
}

const item = (title: string, items: string[]) => ({ description: title, toolbar: { title, items, dynamicTitle: true } })

export default {
  parameters: {
    layout: 'fullscreen',
  },
  globalTypes: {
    look: item('Look', ['folio', 'base']),
    theme: item('Theme', ['light', 'dark', 'auto']),
    contrast: item('Contrast', ['standard', 'more']),
    density: item('Density', ['comfortable', 'compact']),
    direction: item('Direction', ['ltr', 'rtl']),
  },
  initialGlobals,
  decorators: [ (Story, { globals }) => {
    applyDisplay(globals)
    return Story()
  } ],
} satisfies Preview
