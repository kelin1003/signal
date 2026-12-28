import { bindCombobox, type ComboboxOption } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Combobox' }

const regions = ['North', 'West', 'South', 'East']
const cities = ['Málaga', 'Łódź', 'Zürich', 'Porto', 'Oslo']
const sites: ComboboxOption[] = Array.from({ length: 240 }, (_, index) => ({
  value: `site-${index + 1}`,
  label: `${regions[index % 4]} ${String(Math.floor(index / 4) + 1).padStart(2, '0')}`,
  detail: `${cities[index % 5]} · 192.0.2.${index + 1}`,
  disabled: index === 8,
}))

const render = recipe('Combobox', {
  inputs: 'bindCombobox(root, { options, value, keepOnReset, status, locale, messages, onChange, onQuery }) → { value, update, dispose }',
  keyboard: 'Type a part of a name, a city or an address. Use Down and Up to move, and Enter to select. Escape closes the list, and a second press clears the field. Tab does not select an option.',
  failure: 'The search on the server fails. The list reports the failure, the text stays, and Retry searches again.',
  setup(root, failed) {
    const container = root.querySelector<HTMLElement>('.sg-combobox')!
    const result = document.createElement('output')
    const onChange = (site: ComboboxOption | null) => { result.textContent = site ? `Selected site: ${site.label}` : 'No site is selected.' }
    if (!failed) {
      bindCombobox(container, { options: sites, onChange })
      root.append(result)
      return
    }
    let available = false
    const retry = document.createElement('button')
    retry.className = 'sg-button'
    retry.type = 'button'
    retry.textContent = 'Retry'
    retry.hidden = true
    // The open list covers the space below the field, so the button is next to it.
    const row = document.createElement('div')
    row.className = 'row fields'
    container.style.flex = '1'
    row.append(container, retry)
    root.append(row, result)
    const search = async (query: string, signal?: AbortSignal) => {
      combobox.update({ status: 'loading', options: [] })
      await new Promise(resolve => setTimeout(resolve, 300))
      if (signal?.aborted) return
      retry.hidden = available
      if (available) combobox.update({ status: 'ready', options: sites.filter(site => site.label.toLowerCase().includes(query.toLowerCase())) })
      else combobox.update({ status: 'error' })
    }
    const combobox = bindCombobox(container, {
      options: [], onChange, onQuery: search,
      messages: { error: 'The site search failed. Select Retry to search again.' },
    })
    const input = container.querySelector('input')!
    retry.onclick = async () => {
      available = true
      await search(input.value)
      input.focus()
      input.click()
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
