import { playground, recipe } from './recipe'

export default { title: 'Components/Icon Button' }

const render = recipe('Icon Button', {
  inputs: 'button.sg-button.sg-icon-button · aria-label · disabled',
  keyboard: 'Enter and Space activate the named button. Keep feedback outside the control.',
  failure: 'An offline source disables refresh and explains why.',
  setup(root, failed) {
    const button = root.querySelector('button')!
    const result = document.createElement('output')
    const row = document.createElement('div')
    row.className = 'row'
    row.append(button, result)
    root.append(row)
    button.disabled = failed
    result.textContent = failed ? 'Offline. Refresh unavailable.' : 'Last checked at 10:05 UTC.'
    button.onclick = () => { result.textContent = 'Checked again. No newer readings.' }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
/** Try each public attribute. */
export const Playground = playground('Icon Button')
