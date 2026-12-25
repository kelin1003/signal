import { recipe } from './recipe'

export default { title: 'Components/Select' }

const render = recipe('Select', {
  inputs: 'select.sg-input.sg-select · required · option · disabled',
  keyboard: 'Use the browser select keyboard commands. The label remains visible after selection.',
  failure: 'No regions are available. The control is disabled until options load.',
  react: `<label className="sg-field">Region
  <select className="sg-input sg-select" name="region" defaultValue="" required>
    <option value="">Choose region</option>
    <option>North</option><option>West</option>
  </select>
</label>`,
  setup(root, failed) {
    const select = root.querySelector('select')!
    const status = document.createElement('output')
    root.append(status)
    if (failed) {
      select.disabled = true
      select.replaceChildren(new Option('No regions available'))
      status.textContent = 'Region directory unavailable.'
    }
    select.onchange = () => { status.textContent = select.value || 'No region selected.' }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
