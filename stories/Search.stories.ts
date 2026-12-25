import { recipe } from './recipe'

export default { title: 'Components/Search' }

const render = recipe('Search', {
  inputs: 'form.sg-search · role=search · input[type=search] · submit · reset',
  keyboard: 'Press Enter in the input to search. Clear returns focus to the input.',
  failure: 'A query returns no results. Clearing it restores the full list.',
  react: `<form className="sg-search" role="search" aria-label="Sites" onSubmit={searchSites}>
  <label className="sg-field">Site name<input className="sg-input" name="q" type="search" /></label>
  <button className="sg-button" type="submit">Search</button>
  <button className="sg-button" type="reset">Clear</button>
</form>`,
  setup(root, failed) {
    const form = root.querySelector('form')!
    const input = root.querySelector('input')!
    const results = document.createElement('output')
    root.append(results)
    function search(query: string) {
      const matches = ['North 07', 'West 12', 'North 03'].filter(site => site.toLowerCase().includes(query.trim().toLowerCase()))
      results.textContent = matches.length ? matches.length + ' found · ' + matches.join(', ') : 'No matches. Try another site name.'
    }
    if (failed) input.value = 'East'
    search(input.value)
    form.onsubmit = event => { event.preventDefault(); search(input.value) }
    form.onreset = () => { search(''); input.focus() }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
