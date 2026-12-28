import { recipe } from './recipe'

export default { title: 'Components/Switch' }

const render = recipe('Switch', {
  inputs: 'label.sg-switch · input[type=checkbox][role=switch] · checked · disabled · div.sg-choice > small · aria-describedby · aria-invalid',
  keyboard: 'Space toggles the switch. The change takes effect immediately and the label stays the same.',
  failure: 'The server did not save the change. The switch returned to its last state, and the error says so. The next change succeeds.',
  setup(root, failed) {
    if (failed) root.innerHTML = `<div class="sg-choice">${root.innerHTML}<small id="dense-help">The setting was not saved. Try again.</small></div>`
    const toggle = root.querySelector('input')!
    if (failed) {
      toggle.setAttribute('aria-describedby', 'dense-help')
      toggle.setAttribute('aria-invalid', 'true')
    }
    root.insertAdjacentHTML('beforeend', '<table class="sg-table"><caption>Latest readings</caption><tbody><tr><th scope="row">North 07</th><td>88 ms</td></tr><tr><th scope="row">West 12</th><td>32 ms</td></tr></tbody></table>')
    const table = root.querySelector('table')!
    toggle.onchange = () => {
      table.dataset.density = toggle.checked ? 'compact' : 'comfortable'
      if (!failed) return
      toggle.removeAttribute('aria-invalid')
      root.querySelector('small')!.textContent = 'The setting is saved.'
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
