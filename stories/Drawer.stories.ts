import { openDialog } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Drawer' }

const render = recipe('Drawer', {
  inputs: 'dialog.sg-dialog.sg-drawer · .sg-dialog-actions on the form with the buttons · openDialog(dialog, opener, fallback?)',
  keyboard: 'Open with Enter. Tab remains inside the drawer. Escape or Close returns focus to the opener.',
  failure: 'A failed history request is explained inside the drawer. Closing still returns to the original view.',
  setup(root, failed) {
    const drawer = root.querySelector('dialog')!
    const opener = root.querySelector('button')!
    if (failed) drawer.querySelector('p')!.textContent = 'History unavailable. Check the connection.'
    opener.onclick = () => openDialog(drawer, opener)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
