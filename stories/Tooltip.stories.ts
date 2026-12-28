import { bindTooltip } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Tooltip' }

const render = recipe('Tooltip', {
  inputs: 'bindTooltip(trigger) → { dispose } · aria-describedby · adjacent role=tooltip',
  keyboard: 'Focus or hover to show the description. Escape hides it without moving focus. Pointer users can move over the description. A touch press runs the action and does not open it.',
  failure: 'An unavailable export is explained inline. A disabled button cannot receive keyboard focus.',
  setup(root, failed) {
    const trigger = root.querySelector('button')!
    if (failed) {
      trigger.disabled = true
      trigger.nextElementSibling!.remove()
      trigger.setAttribute('aria-describedby', 'why')
      root.insertAdjacentHTML('beforeend', '<p id="why">Export requires at least one site.</p>')
    } else {
      bindTooltip(trigger)
      const status = document.createElement('output')
      root.append(status)
      trigger.onclick = () => { status.textContent = 'Example export prepared.' }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
