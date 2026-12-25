import { recipe } from './recipe'

export default { title: 'Components/Switch' }

const render = recipe('Switch', {
  inputs: 'label.sg-switch · input[type=checkbox][role=switch] · checked',
  keyboard: 'Space toggles the switch. The change takes effect immediately and the label stays the same.',
  failure: 'A fixed layout locks the density preference.',
  react: `<label className="sg-switch">
  <input type="checkbox" role="switch" checked={compact}
    onChange={event => setCompact(event.target.checked)} />
  Compact readings
</label>`,
  setup(root, failed) {
    const toggle = root.querySelector('input')!
    toggle.disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>Layout locked for this report.</p>')
    root.insertAdjacentHTML('beforeend', '<table class="sg-table"><caption>Latest readings</caption><tbody><tr><th scope="row">North 07</th><td>88 ms</td></tr><tr><th scope="row">West 12</th><td>32 ms</td></tr></tbody></table>')
    const table = root.querySelector('table')!
    toggle.onchange = () => { table.dataset.density = toggle.checked ? 'compact' : 'comfortable' }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
