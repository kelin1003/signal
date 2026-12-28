import { recipe } from './recipe'

export default { title: 'Components/Checkbox' }

const render = recipe('Checkbox', {
  inputs: 'label.sg-checkbox · input[type=checkbox] · checked · disabled · required · div.sg-choice > small · aria-describedby · aria-invalid',
  keyboard: 'Use Space to toggle the option. The whole label is clickable.',
  failure: 'The period has no history, so the option is not available. The help gives the reason, and a screen reader reads it after the label.',
  setup(root, failed) {
    if (!failed) return
    root.innerHTML = `<div class="sg-choice">${root.innerHTML}<small id="history-help">This period has no incident history.</small></div>`
    const checkbox = root.querySelector('input')!
    checkbox.disabled = true
    checkbox.setAttribute('aria-describedby', 'history-help')
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
