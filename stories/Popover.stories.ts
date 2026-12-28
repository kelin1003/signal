import { bindPopover } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Popover' }

const render = recipe('Popover', {
  inputs: 'bindPopover(trigger, placement?) → { dispose } · [popover].sg-popover · popovertarget · popovertargetaction',
  keyboard: 'Press Enter on the trigger to open. Tab reaches Close. Escape or clicking outside dismisses the popover.',
  failure: 'When the sampling interval cannot be determined, the popover reports that explicitly.',
  setup(root, failed) {
    if (failed) root.querySelector('p')!.textContent = 'Sampling interval unavailable. Check the source configuration.'
    bindPopover(root.querySelector('button')!)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
