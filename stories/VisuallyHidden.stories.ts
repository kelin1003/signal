import { recipe } from './recipe'

export default { title: 'Components/Visually Hidden' }

const render = recipe('Visually Hidden', {
  inputs: '.sg-visually-hidden on text',
  keyboard: 'The text takes no focus. Never put a control in it.',
  failure: 'The count is not available. The visible text and the text for a screen reader say the same thing.',
  setup(root, failed) {
    if (failed) root.querySelector('p')!.textContent = 'The number of normal sites is not available.'
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
