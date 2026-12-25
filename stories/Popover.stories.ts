import { recipe } from './recipe'

export default { title: 'Components/Popover' }

const render = recipe('Popover', {
  inputs: '[popover].sg-popover · popovertarget · popovertargetaction',
  keyboard: 'Press Enter on the trigger to open. Tab reaches Close. Escape or clicking outside dismisses the popover.',
  failure: 'When the sampling interval cannot be determined, the popover reports that explicitly.',
  react: `<button className="sg-button" popoverTarget="sampling">Sampling details</button>
<div className="sg-popover" id="sampling" popover="auto">
  One reading per minute.
  <button popoverTarget="sampling" popoverTargetAction="hide">Close</button>
</div>`,
  setup(root, failed) {
    if (failed) root.querySelector('p')!.textContent = 'Sampling interval unavailable. Check the source configuration.'
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
