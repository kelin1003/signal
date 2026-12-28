import { copyText } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Code Block' }

const render = recipe('Code Block', {
  inputs: '.sg-code-block · pre > code · hidden copy button · role="status" · copyText(code)',
  keyboard: 'Tab moves to the copy button. Enter or Space copies the text and announces the result.',
  failure: 'The browser refuses the clipboard. Signal selects the text, and the status tells the operator to copy it with the keyboard.',
  setup(root, failed) {
    const button = root.querySelector('button')!
    const code = root.querySelector('code')!
    const status = root.querySelector('[role="status"]')!
    button.hidden = false
    button.onclick = async () => {
      if (failed) getSelection()?.selectAllChildren(code)
      const result = failed ? 'selected' : await copyText(code)
      status.textContent = result === 'copied' ? 'Copied.' : 'The text is selected. Copy it with the keyboard.'
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
