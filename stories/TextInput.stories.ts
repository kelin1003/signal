import { playground, recipe } from './recipe'

export default { title: 'Components/Text Input' }

const render = recipe('Text Input', {
  inputs: 'input.sg-input.sg-text-input · required · maxlength · aria-describedby · aria-invalid',
  keyboard: 'Tab to the field and type a name. Focus stays in the field while correcting an error.',
  failure: 'An empty report name is rejected. Enter a value to clear the error.',
  setup(root, failed) {
    const input = root.querySelector('input')!
    const help = root.querySelector('small')!
    function validate() {
      const invalid = !input.value.trim()
      input.setAttribute('aria-invalid', String(invalid))
      help.textContent = invalid ? 'Enter a report name.' : 'Use up to 40 characters.'
    }
    if (failed) validate()
    input.onblur = validate
    input.oninput = validate
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
/** Try each public attribute. */
export const Playground = playground('Text Input')
