import { playground, recipe } from './recipe'

export default { title: 'Components/Card' }

const render = recipe('Card', {
  inputs: '.sg-card on any element or link · data-inset="none"',
  keyboard: 'Tab moves to a card that is a link. Enter follows it.',
  failure: 'The site has no reading. The card keeps its place and says what is missing.',
  setup(root, failed) {
    const card = root.querySelector<HTMLAnchorElement>('a')!
    card.onclick = event => event.preventDefault()
    if (failed) card.lastChild!.textContent = 'No readings since 10:05 UTC. The condition is not known.'
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
export const Playground = playground('Card')
