import { bindMenu, openDialog } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Menu' }

const render = recipe('Menu', {
  inputs: 'bindMenu(trigger, placement?) → { dispose } · [popover][role=menu].sg-menu · popovertarget · role=menuitem · data-variant="danger" · aria-disabled',
  keyboard: 'Press Enter, Space or Down on the button to open the menu at the first command, or Up for the last. Use the arrow keys, Home, End or a letter to move. Escape closes the menu and returns the focus.',
  failure: 'The feed of North 07 is stale, so an acknowledgement is not available. The command stays reachable and gives the reason.',
  setup(root, failed) {
    const trigger = root.querySelector('button')!
    bindMenu(trigger)
    const [acknowledge, assign, remove] = root.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]')
    const status = document.createElement('output')
    root.insertAdjacentHTML('beforeend', `<dialog class="sg-dialog" aria-labelledby="assign-title">
      <h2 id="assign-title" tabindex="-1">Assign North 07</h2>
      <form method="dialog"><button class="sg-button">Assign to the night shift</button></form>
    </dialog>`)
    root.append(status)
    const dialog = root.querySelector('dialog')!
    if (failed) {
      acknowledge.setAttribute('aria-disabled', 'true')
      acknowledge.innerHTML = '<span>Acknowledge <small>Not available. The last reading is 12 minutes old.</small></span>'
    }
    acknowledge.onclick = () => { status.textContent = 'North 07 is acknowledged.' }
    assign.onclick = () => openDialog(dialog, trigger)
    dialog.onclose = () => { status.textContent = 'North 07 is assigned to the night shift.' }
    root.querySelector('a')!.onclick = event => {
      event.preventDefault()
      status.textContent = 'The runbook opens in the application.'
    }
    remove.onclick = () => { status.textContent = 'North 07 is removed from the watch list.' }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
