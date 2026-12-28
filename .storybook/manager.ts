import mark from '../tokens/mark.json'
import { addons } from 'storybook/manager-api'
import { GLOBALS_UPDATED, STORY_CHANGED } from 'storybook/internal/core-events'
import { create } from 'storybook/theming/create'
import palettes from '@signal/ui/colors.json'

const { folio } = palettes

function theme(base: keyof typeof folio) {
  const colors = folio[base]
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="134" height="36">
    <path d="${mark.path}" transform="translate(0 2)" stroke="${colors.art}" stroke-width="3.8" stroke-linecap="round"/>
    <text x="40" y="27" fill="${colors.text}" font-family="Georgia,serif" font-weight="bold" font-size="28" letter-spacing="-1.5">Signal</text>
  </svg>`
  return create({
    brandImage: 'data:image/svg+xml,' + encodeURIComponent(logo),
    base,
    brandTitle: 'Signal',
    brandUrl: './?path=/story/introduction--start-here',
    brandTarget: '_self',
    colorPrimary: colors.accent,
    colorSecondary: colors.accent,
    textColor: colors.text,
    textMutedColor: colors.muted,
    textInverseColor: colors['on-accent'],
    appBg: colors.bg,
    appContentBg: colors.surface,
    appPreviewBg: colors.surface,
    appBorderColor: colors.border,
    appBorderRadius: 2,
    barBg: colors.surface,
    barTextColor: colors.muted,
    barSelectedColor: colors.accent,
    barHoverColor: colors.accent,
    inputBg: colors.subtle,
    inputBorder: colors.border,
    inputTextColor: colors.text,
    inputBorderRadius: 3,
  })
}

// Storybook always uses white text for the selected sidebar item.
document.documentElement.style.setProperty('--folio-selection', folio.light.accent)
const system = matchMedia('(prefers-color-scheme: dark)')
const resolve = (theme?: string): keyof typeof folio => theme === 'dark' || (theme === 'auto' && system.matches) ? 'dark' : 'light'
let selected = new URLSearchParams(location.search).get('globals')?.match(/theme:(\w+)/)?.[1]
let mode = resolve(selected)
// Only a playground has controls. The panel would be empty next to the other stories.
addons.setConfig({ layout: { showPanel: location.search.includes('--playground') }, theme: theme(mode) })
function follow() {
  const next = resolve(selected)
  if (next === mode) return
  mode = next
  addons.setConfig({ theme: theme(mode) })
}
system.addEventListener('change', follow)
addons.register('signal/folio', api => {
  api.on(GLOBALS_UPDATED, ({ globals }) => {
    selected = globals.theme
    follow()
  })
  api.on(STORY_CHANGED, id => api.togglePanel(id.endsWith('--playground')))
})
