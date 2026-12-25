import { recipe } from './recipe'

export default { title: 'Components/Checkbox' }

const render = recipe('Checkbox', {
  inputs: 'label.sg-checkbox · input[type=checkbox] · checked · disabled',
  keyboard: 'Use Space to toggle the option. The whole label is clickable.',
  failure: 'Unavailable history cannot be included. Explain the disabled option in visible text.',
  react: `<label className="sg-checkbox">
  <input type="checkbox" checked={includeHistory}
    onChange={event => setIncludeHistory(event.target.checked)} />
  Include incident history
</label>`,
  setup(root, failed) {
    const checkbox = root.querySelector('input')!
    checkbox.disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>History is unavailable for this period.</p>')
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
