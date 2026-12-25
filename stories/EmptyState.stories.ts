import { recipe } from './recipe'

export default { title: 'Components/Empty State' }

const render = recipe('Empty State', {
  inputs: 'div.sg-empty-state · explanation · optional recovery action',
  keyboard: 'Keep help visible. When the recovery action disappears, move focus to the restored result.',
  failure: 'A failed request gives a retry action. It does not imply the filter matched zero records.',
  react: `<div className="sg-empty-state">
  <strong>No matching sites</strong>
  <p>Try another region.</p>
  <button className="sg-button" type="button" onClick={clear}>Clear filters</button>
</div>`,
  setup(root, failed) {
    const button = root.querySelector('button')!
    if (failed) {
      root.querySelector('strong')!.textContent = 'Unable to load sites'
      root.querySelector('p')!.textContent = 'Check the connection and try again.'
      button.textContent = 'Retry'
    }
    button.onclick = () => {
      const results = document.createElement('strong')
      results.tabIndex = -1
      results.textContent = '2 sites found · North 07, West 12'
      root.replaceChildren(results)
      results.focus()
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
