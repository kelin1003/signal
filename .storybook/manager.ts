import mark from '../tokens/mark.json'
import { addons } from 'storybook/manager-api'
import { GLOBALS_UPDATED } from 'storybook/internal/core-events'
import { create } from 'storybook/theming/create'
import folio from '../tokens/folio.json'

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
    colorPrimary: colors.brand,
    colorSecondary: colors.brand,
    textColor: colors.text,
    textMutedColor: colors.muted,
    textInverseColor: colors['on-brand'],
    appBg: colors.bg,
    appContentBg: colors.surface,
    appPreviewBg: colors.surface,
    appBorderColor: colors.border,
    appBorderRadius: 2,
    barBg: colors.surface,
    barTextColor: colors.muted,
    barSelectedColor: colors.brand,
    barHoverColor: colors.brand,
    inputBg: colors.subtle,
    inputBorder: colors.border,
    inputTextColor: colors.text,
    inputBorderRadius: 3,
  })
}

// Storybook always uses white text for the selected sidebar item.
document.documentElement.style.setProperty('--folio-selection', folio.light.brand)
const globals = new URLSearchParams(location.search).get('globals')?.split(';')
let mode: keyof typeof folio = globals?.includes('theme:dark') ? 'dark' : 'light'
addons.setConfig({ layout: { showPanel: false }, theme: theme(mode) })
addons.register('signal/folio', api => {
  api.on(GLOBALS_UPDATED, ({ globals }) => {
    const next = globals.theme === 'dark' ? 'dark' : 'light'
    if (next === mode) return
    mode = next
    addons.setConfig({ theme: theme(mode) })
  })
})
