import { recipe } from './recipe'

export default { title: 'Components/Disclosure' }

const render = recipe('Disclosure', {
  inputs: '.sg-disclosure on details · summary · open',
  keyboard: 'Enter or Space on the summary opens and closes the detail.',
  failure: 'The detail did not load. The summary stays, and the open content gives the reason and a retry.',
  setup(root, failed) {
    if (!failed) return
    const details = root.querySelector('details')!
    const content = details.querySelector('p')!
    const text = content.textContent
    details.open = true
    content.textContent = 'The readings did not load. '
    const retry = document.createElement('button')
    retry.type = 'button'
    retry.className = 'sg-button'
    retry.textContent = 'Load again'
    retry.onclick = () => {
      content.textContent = text
      root.querySelector('summary')!.focus()
    }
    content.append(retry)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
