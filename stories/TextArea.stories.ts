import { recipe } from './recipe'

export default { title: 'Components/Text Area' }

const render = recipe('Text Area', {
  inputs: '.sg-field · .sg-input.sg-text-area · rows · maxlength · aria-describedby · aria-invalid="true"',
  keyboard: 'Enter starts a new line and does not submit. Tab moves to the next control.',
  failure: 'The request failed. The text stays in the field, the message says so, and the operator can send it again.',
  setup(root, failed) {
    const field = root.querySelector('textarea')!
    const help = root.querySelector('small')!
    const save = document.createElement('button')
    save.type = 'button'
    save.className = 'sg-button'
    save.textContent = failed ? 'Send again' : 'Send note'
    const result = document.createElement('p')
    result.setAttribute('role', 'status')
    root.append(save, result)
    if (failed) {
      field.value = 'North 07: latency is above 80 ms since 10:03 UTC. The backup path is not tested.'
      field.setAttribute('aria-invalid', 'true')
      help.textContent = 'The note was not sent. The text is still here. Send it again.'
    }
    save.onclick = () => {
      const empty = !field.value.trim()
      field.toggleAttribute('aria-invalid', empty)
      if (empty) field.setAttribute('aria-invalid', 'true')
      help.textContent = empty ? 'Write what the next shift must know.' : 'The next shift reads this note. Use up to 500 characters.'
      result.textContent = empty ? '' : 'Note sent in this example.'
      if (empty) field.focus()
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
