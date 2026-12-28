import { snapshot, type Site } from '@signal/incident-model'
import { bindTableSelection, bindVirtualRows, formatValue, sortRows, type SortDirection } from '@signal/ui'
import { page } from './guide'
import { recipe } from './recipe'

export default { title: 'Components/Table' }

function cell(row: HTMLTableRowElement, text: string, numeric = false) {
  const element = row.insertCell()
  element.textContent = text
  element.toggleAttribute('data-numeric', numeric)
}

function heading(row: HTMLTableRowElement, text: string) {
  const element = document.createElement('th')
  element.scope = 'row'
  element.textContent = text
  row.append(element)
}

function checkbox(row: HTMLTableRowElement, id: string, name: string) {
  const box = document.createElement('input')
  box.type = 'checkbox'
  box.dataset.select = ''
  box.value = id
  box.setAttribute('aria-label', 'Select ' + name)
  row.insertCell().append(box)
}

/** One row with one cell. The text gives the state, and an action when there is one. */
function message(text: string, options: { failed?: boolean; action?: [string, () => void] } = {}) {
  const row = document.createElement('tr')
  const element = row.insertCell()
  element.className = 'sg-table-message'
  element.colSpan = 4
  element.textContent = text
  if (options.failed) element.dataset.tone = 'danger'
  if (options.action) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'sg-button'
    button.dataset.size = 'small'
    button.textContent = options.action[0]
    button.onclick = options.action[1]
    element.append(' ', button)
  }
  return row
}

function siteRow(site: Site) {
  const row = document.createElement('tr')
  if (site.stale) row.dataset.state = 'stale'
  checkbox(row, site.id, site.name)
  heading(row, site.name)
  cell(row, formatValue(site.latency), true)
  cell(row, site.latency === null ? 'No reading' : `${site.lastTime} UTC${site.stale ? ', stale' : ''}`)
  return row
}

const count = (ids: readonly string[]) =>
  ids.length ? `${ids.length} ${ids.length === 1 ? 'site' : 'sites'} selected` : 'No sites selected'

const render = recipe('Table', {
  inputs: '.sg-table-scroll · .sg-table · data-numeric · data-state="stale" · .sg-table-message · sortRows(rows, getValue, direction) · bindTableSelection(table, { onChange, keepOnReset }?) → { selected, select, refresh, dispose }',
  keyboard: 'Tab to the header button and press Enter or Space to sort. Focus stays on the button. Press Space on a checkbox to select a row, and Shift+Space to select a range.',
  failure: 'Sort either way. The missing latency stays last. North 07 sends no new readings, so its row is stale. Select a state to see the row for a table that loads, has no results or failed.',
  setup(root, failed) {
    const table = root.querySelector('table')!
    const body = table.tBodies[0]
    const sort = root.querySelector('button')!
    const status = root.querySelector('[role="status"]')!
    const { time, sites } = snapshot(failed ? 8 : 5)
    table.caption!.textContent = `Site readings at ${time} UTC`
    const rows = sites.slice(0, 5).map((site, index) => failed && index === 2 ? { ...site, latency: null } : site)
    let direction: SortDirection = 'descending'
    const selection = bindTableSelection(table, { onChange: ids => { status.textContent = count(ids) } })

    function draw() {
      sort.parentElement!.setAttribute('aria-sort', direction)
      table.removeAttribute('aria-busy')
      body.replaceChildren(...sortRows(rows, site => site.latency, direction).map(siteRow))
      selection.refresh()
      status.textContent = count(selection.selected())
    }
    sort.onclick = () => {
      direction = direction === 'ascending' ? 'descending' : 'ascending'
      draw()
    }
    draw()
    if (!failed) return

    const states: Record<string, () => void> = {
      Readings: draw,
      Loading() {
        table.setAttribute('aria-busy', 'true')
        body.replaceChildren(message('Loading sites…'))
      },
      Empty: () => body.replaceChildren(message('No sites match the filters.', { action: ['Clear filters', draw] })),
      Error: () => body.replaceChildren(message('The site list did not load.', { failed: true, action: ['Try again', draw] })),
    }
    const field = document.createElement('label')
    field.className = 'sg-field'
    field.textContent = 'State'
    const select = document.createElement('select')
    for (const name of Object.keys(states)) select.add(new Option(name))
    select.onchange = () => {
      states[select.value]()
      if (body.querySelector('.sg-table-message')) status.textContent = body.querySelector('td')!.firstChild!.textContent
    }
    field.append(select)
    root.prepend(field)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }

type Port = { id: string; name: string; latency: number | null }

/** Only the visible rows are in the page. The selection covers all rows. */
export const TenThousandRows = {
  render() {
    const main = page('Components', 'Table', '10,000 interfaces. Only the visible rows are in the page.')
    main.insertAdjacentHTML('beforeend', `
      <p>The search of the browser finds only the rows in the page. A product must supply its own filter.</p>
      <section class="example"><div class="demo stack">
      <div class="sg-table-scroll" role="region" aria-label="Interfaces" tabindex="0">
        <table class="sg-table" style="table-layout: fixed; min-inline-size: 24rem">
          <caption class="sg-visually-hidden">Latency of 10,000 synthetic interfaces</caption>
          <thead><tr>
            <th scope="col" style="inline-size: 24px"><input type="checkbox" data-select-all aria-label="Select all interfaces"></th>
            <th scope="col">Interface</th>
            <th scope="col" data-numeric><button type="button">Latency (ms)</button></th>
          </tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <p role="status">No interfaces selected</p>
      </div></section>`)
    const table = main.querySelector('table')!
    const sort = main.querySelector('button')!
    const status = main.querySelector('[role="status"]')!
    let rows: Port[] = Array.from({ length: 10_000 }, (_, index) => {
      const number = String(index + 1).padStart(5, '0')
      return { id: 'if-' + number, name: 'Interface ' + number, latency: index % 97 === 0 ? null : (index * 73) % 211 }
    })
    // The rows can calculate their size only when the story is in the document.
    requestAnimationFrame(() => {
      const list = bindVirtualRows(table, {
        rows,
        render(port) {
          const row = document.createElement('tr')
          checkbox(row, port.id, port.name)
          heading(row, port.name)
          cell(row, formatValue(port.latency), true)
          return row
        },
      })
      const selection = bindTableSelection(table, {
        onChange(ids) {
          status.textContent = ids.length ? `${ids.length.toLocaleString('en')} interfaces selected` : 'No interfaces selected'
        },
      })
      selection.refresh(rows.map(port => port.id))
      sort.onclick = () => {
        const direction = sort.parentElement!.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending'
        sort.parentElement!.setAttribute('aria-sort', direction)
        rows = sortRows(rows, port => port.latency, direction)
        list.update(rows)
        list.scrollTo(0)
        selection.refresh(rows.map(port => port.id))
      }
    })
    return main
  },
}
