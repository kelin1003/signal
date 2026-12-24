import { snapshot } from '@signal/incident-model'
import { example } from './guide'

/** Label every input and select. Provide a clear action, result count and zero-results explanation. Keep focus in the input during filtering. */
export default { title: 'Components/Filter' }

const guide = {
  name: 'Filter' as const,
  inputs: '.sg-field on a label · input[type=search] · select · .sg-input for standalone controls',
  guidance: 'Use local filters for a bounded list. Preserve the query when no sites match and offer a way to clear it.',
  keyboard: 'Keep labels visible. Use native keyboard support and announce the result count without moving focus away from the field.',
  failure: 'No matches and a failed request need different messages. Use Clear to restore the unfiltered list.',
  html: `<label class="sg-field">Search sites
  <input type="search" name="query">
</label>
<output>8 sites</output>`,
  react: `<label className="sg-field">Search sites
  <input type="search" value={query} onChange={e => setQuery(e.currentTarget.value)} />
</label>
<output>{matches.length} sites</output>`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="row fields">
      <label class="sg-field">Search sites<input type="search" placeholder="Site name"></label>
      <label class="sg-field">Status<select><option>All</option><option>Normal</option><option>Warning</option></select></label>
      <button class="sg-button" type="button">Clear</button>
    </div><p class="note"><output></output></p><p></p>`
    const query = root.querySelector('input')!
    const status = root.querySelector('select')!
    const { sites } = snapshot()
    function filter() {
      const matches = sites.filter(site =>
        site.name.toLowerCase().includes(query.value.toLowerCase().trim()) &&
        (status.value === 'All' || site.status === status.value))
      root.querySelector('output')!.textContent = matches.length
        ? matches.length + (matches.length === 1 ? ' site' : ' sites')
        : 'No matching sites. Clear the filters or try a different name.'
      root.querySelector('p:last-child')!.textContent = matches.map(site => site.name).join(' · ')
    }
    if (failed) query.value = 'North 99'
    query.oninput = status.onchange = filter
    root.querySelector('button')!.onclick = () => {
      query.value = ''
      status.selectedIndex = 0
      filter()
      query.focus()
    }
    filter()
  },
}

/** <label class="sg-field">Search <input class="sg-input" type="search"></label> */
export const Overview = { render: () => example(guide) }
/** No matches and a failed request need different messages. Use Clear to restore the unfiltered list. */
export const Failure = { render: () => example(guide, true) }
