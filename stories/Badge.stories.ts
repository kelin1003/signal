import { recipe } from './recipe'

export default { title: 'Components/Badge' }

const render = recipe('Badge', {
  inputs: 'span.sg-badge · text content',
  keyboard: 'A badge is ordinary text. Put an interactive count inside a properly named button or link.',
  failure: 'An unknown count is labelled unavailable. Zero would incorrectly imply no incidents.',
  react: `Open incidents <span className="sg-badge">{count ?? 'Unavailable'}</span>`,
  setup(root, failed) {
    if (failed) root.querySelector('.sg-badge')!.textContent = 'Unavailable'
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
