import { recipe } from './recipe'

export default { title: 'Components/Text Input' }

const render = recipe('Text Input', {
  inputs: 'input.sg-input.sg-text-input · required · maxlength · aria-describedby · aria-invalid',
  keyboard: 'Tab to the field and type a name. Focus stays in the field while correcting an error.',
  failure: 'An empty report name is rejected. Enter a value to clear the error.',
  react: `<label className="sg-field">Report name
  <input className="sg-input sg-text-input" required maxLength={40}
    aria-describedby="help" aria-invalid={!!error} />
  <small id="help">{error || 'Use up to 40 characters.'}</small>
</label>`,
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
