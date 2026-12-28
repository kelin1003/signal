import { recipe } from './recipe'

export default { title: 'Components/Radio' }

const render = recipe('Radio', {
  inputs: 'fieldset.sg-choice[role=radiogroup] · legend · small · aria-describedby · aria-invalid · label.sg-radio · input[type=radio] · name · value · checked · required',
  keyboard: 'Tab into the group. Arrow keys move the selection among available options.',
  failure: 'The operator sends the report without an answer. The set shows the error until the operator selects an option.',
  setup(root, failed) {
    if (!failed) return
    const set = root.querySelector('fieldset')!
    set.querySelector('input')!.checked = false
    set.insertAdjacentHTML('beforeend', '<small id="interval-help">Select the period of the report.</small>')
    set.setAttribute('aria-describedby', 'interval-help')
    set.setAttribute('aria-invalid', 'true')
    set.onchange = () => {
      set.removeAttribute('aria-invalid')
      set.querySelector('small')!.textContent = 'A full shift has 8 hours.'
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
