import { snapshot } from '@signal/incident-model'
import { formatValue, sortRows, type SortDirection } from '@signal/ui'
import { example } from './guide'

/** Bind sorting to header buttons. Use aria-sort only on the sorted header. Sort raw values, keep missing values last and preserve focus. */
export default { title: 'Components/Table' }

const guide = {
  name: 'Table' as const,
  inputs: '.sg-table · sortRows(rows, getValue, "ascending" | "descending")',
  guidance: 'Compare related records in rows. Use a plain table when users do not need cell editing or grid navigation.',
  keyboard: 'Tab to the header button and press Enter or Space. Update aria-sort only on the active header. Replace the body rows and leave the focused button in place.',
  failure: 'Sort either way. A missing latency remains at the bottom because the helper compares raw values before formatting.',
  html: `<th scope="col" aria-sort="ascending">
  <button type="button">Latency</button>
</th>

<script type="module">
import { sortRows } from '@signal/ui'
const sorted = sortRows(sites, site => site.latency, 'ascending')
</script>`,
  react: `<th scope="col" aria-sort={direction}>
  <button type="button" onClick={toggleDirection}>Latency</button>
</th>`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<table class="sg-table"><caption>Site readings at 10:05 UTC</caption>
      <thead><tr><th scope="col">Site</th><th scope="col"><button type="button">Latency (ms) <span aria-hidden="true"></span></button></th></tr></thead>
      <tbody></tbody></table>`
    const rows = snapshot().sites.slice(0, 4)
    if (failed) rows[2].latency = null
    const sort = root.querySelector('button')!
    const body = root.querySelector('tbody')!
    function draw(direction: SortDirection) {
      sort.parentElement!.setAttribute('aria-sort', direction)
      sort.querySelector('span')!.textContent = direction === 'ascending' ? '↑' : '↓'
      body.replaceChildren()
      for (const site of sortRows(rows, s => s.latency, direction)) {
        const row = body.insertRow()
        const label = document.createElement('th')
        label.scope = 'row'
        label.textContent = site.name
        row.append(label)
        row.insertCell().textContent = formatValue(site.latency)
      }
      sort.onclick = () => draw(direction === 'ascending' ? 'descending' : 'ascending')
    }
    draw('descending')
  },
}

/** <table class="sg-table"><caption>Latency</caption><thead><tr><th scope="col" aria-sort="ascending"><button type="button">Time</button></th></tr></thead><tbody><tr><td>10:05 UTC</td></tr></tbody></table> */
export const Overview = { render: () => example(guide) }
/** Sort either way. A missing latency remains at the bottom because the helper compares raw values before formatting. */
export const Failure = { render: () => example(guide, true) }
