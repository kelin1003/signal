import { bindTabs } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Tabs' }

const render = recipe('Tabs', {
  inputs: 'bindTabs(root, { onChange }?) → { selected, select, dispose } · tablist · tab · tabpanel · aria-controls · aria-labelledby',
  keyboard: 'Tab enters the selected tab. Use Left and Right to activate adjacent tabs, Home and End for the first and last. Tab again to read the panel.',
  failure: 'The Events tab is disabled because history is unavailable. Arrow keys skip disabled tabs.',
  setup(root, failed) {
    root.querySelectorAll('button')[1].disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>Event history unavailable.</p>')
    bindTabs(root.querySelector<HTMLElement>('.sg-tabs')!)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
