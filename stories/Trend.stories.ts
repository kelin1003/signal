import '@signal/ui/trend'
import catalogue from '@signal/ui/catalogue.json'
import { formatValue, type TrendModel } from '@signal/ui'
import { formatTime, replayMinutes, snapshot } from '@signal/incident-model'
import { components, example, page } from './guide'

const { guidance } = catalogue.find(entry => entry.name === 'Trend')!

/** Assign the TrendModel property after registration. Provide a visible caption and accessible HTML readings table outside this element. Supply ordered unique samples with explicit nulls for gaps. Use a replacement model for updates. */
export default { title: 'Components/Trend', component: 'sg-trend' }

const guide = {
  name: 'Trend' as const,
  inputs: 'sg-trend.model → { label, unit, samples | series, threshold?, domain?, interval?, locale?, timeZone?, messages? }, sg-trend.selectedAt → number | null',
  guidance,
  keyboard: 'Focus the plot. The arrow keys select the previous or next reading, Page Up and Page Down move faster, and Home and End select the first and the latest reading. The two buttons, a click and a horizontal drag do the same. Include the caption and a native readings table outside the chart for equivalent access.',
  failure: 'The series contains no valid values. Show the selected time interval and preserve the missing readings. A request failure should instead offer retry.',
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="stack">
      <label class="sg-field">Observation cutoff (UTC)<select></select></label>
      <figure><sg-trend></sg-trend><figcaption></figcaption></figure>
      <details><summary>Minute readings</summary><table class="sg-table">
        <caption class="sg-visually-hidden">North 07 latency</caption>
        <thead><tr><th scope="col">Time (UTC)</th><th scope="col">p95 (ms)</th></tr></thead>
        <tbody></tbody>
      </table></details>
    </div>`
    const select = root.querySelector('select')!
    for (const minute of replayMinutes) select.add(new Option(snapshot(minute).time, String(minute)))
    function update() {
      const { north } = snapshot(Number(select.value))
      const samples = failed ? north.samples.map(s => ({ ...s, value: null })) : north.samples
      root.querySelector('sg-trend')!.model = { ...north.model, samples }
      root.querySelector('figcaption')!.textContent = failed
        ? 'North 07 · No measurements received. Site health unknown.'
        : 'North 07 · ' + north.summary + ' Missing at ' +
          samples.filter(s => s.value === null).map(s => formatTime(s.atMs)).join(', ') + ' UTC.'
      fill(root.querySelector('table')!, samples.map(({ atMs, value }) => [formatTime(atMs), formatValue(value)]))
    }
    select.onchange = update
    update()
  },
}

function fill(table: HTMLTableElement, rows: string[][]) {
  table.tBodies[0].replaceChildren()
  for (const [head, ...cells] of rows) {
    const row = table.tBodies[0].insertRow()
    const label = document.createElement('th')
    label.scope = 'row'
    label.textContent = head
    row.append(label)
    for (const cell of cells) row.insertCell().textContent = cell
  }
}

const minute = 60_000
const start = Date.UTC(2026, 0, 15, 10)

function readings(values: (number | null)[], from = start) {
  return values.map((value, i) => ({ atMs: from + i * minute, value }))
}

/** A chart with its caption and readings table. The function that it returns shows a new model. */
function chart(title: string, lead: string, caption: string, columns: string[]) {
  const main = page('Components', title, lead)
  const root = document.createElement('div')
  root.className = 'demo stack'
  root.innerHTML = `<figure><sg-trend></sg-trend><figcaption></figcaption></figure>
    <details><summary>Readings</summary><table class="sg-table">
      <caption class="sg-visually-hidden"></caption><thead><tr></tr></thead><tbody></tbody>
    </table></details>`
  root.querySelector('figcaption')!.textContent = caption
  root.querySelector('caption')!.textContent = title
  for (const column of columns) {
    const head = document.createElement('th')
    head.scope = 'col'
    head.textContent = column
    root.querySelector('thead tr')!.append(head)
  }
  main.append(root)
  const trend = root.querySelector('sg-trend')!
  return {
    main, root, trend,
    show(model: TrendModel, rows: string[][]) {
      trend.model = model
      fill(root.querySelector('table')!, rows)
    },
  }
}

/** <sg-trend></sg-trend> */
export const Overview = { render: () => example(guide) }
/** The series contains no valid values. Show the selected time interval and preserve the missing readings. A request failure should instead offer retry. */
export const Failure = { render: () => example(guide, true) }

/** Two to four series with the same unit. Color and dash pattern identify each line. */
export const SeveralSeries = {
  render() {
    const primary = readings([420, 431, 428, 440, 180, 60, 55, 58, 61, 57])
    const backup = readings([40, 42, 41, 39, 290, 402, null, 411, 408, 415])
    const view = chart('Several series', components.Trend,
      'Traffic moved from the primary link to the backup link at 10:04 UTC. The backup link has no reading at 10:06 UTC.',
      ['Time (UTC)', 'Primary link (Mbit/s)', 'Backup link (Mbit/s)'])
    view.show({
      label: 'Interface traffic', unit: 'Mbit/s',
      series: [{ label: 'Primary link', samples: primary }, { label: 'Backup link', samples: backup }],
    }, primary.map(({ atMs, value }, i) => [formatTime(atMs), formatValue(value), formatValue(backup[i].value)]))
    return view.main
  },
}

/** Set domain to "data" for a unit such as dBm, where zero has no meaning. */
export const WithoutZero = {
  render() {
    const samples = readings([-12.4, -12.5, -12.4, -12.6, -13.1, -14.8, -14.9, -14.7])
    const view = chart('Metric without zero', 'Use domain: "data" when zero has no meaning for the unit.',
      'Optical power decreased from -12.6 dBm at 10:03 UTC to -14.8 dBm at 10:05 UTC.', ['Time (UTC)', 'Optical power (dBm)'])
    view.show({ label: 'Optical power', unit: 'dBm', domain: 'data', samples },
      samples.map(({ atMs, value }) => [formatTime(atMs), formatValue(value)]))
    return view.main
  },
}

/** One reading for each minute of a day. The plot keeps each spike and each gap. */
export const DenseDay = {
  render() {
    const from = Date.UTC(2026, 0, 15)
    const samples = readings(Array.from({ length: 1440 }, (_, i) =>
      i >= 400 && i < 460 ? null : i === 905 ? 143 : Math.round(38 + 14 * Math.sin(i / 230) + (i * 7919 % 11))), from)
    const view = chart('Dense day', 'A day has 1,440 minute readings. The plot shows the lowest and highest reading of each pixel column.',
      'One spike of 143 ms at 15:05 UTC. No readings from 06:40 to 07:39 UTC.',
      ['Hour (UTC)', 'Lowest (ms)', 'Highest (ms)', 'Missing readings'])
    view.show({ label: 'p95 latency', unit: 'ms', threshold: 80, samples }, Array.from({ length: 24 }, (_, hour) => {
      const values = samples.slice(hour * 60, hour * 60 + 60).flatMap(({ value }) => value === null ? [] : [value])
      return [formatTime(from + hour * 60 * minute),
        formatValue(values.length ? Math.min(...values) : null), formatValue(values.length ? Math.max(...values) : null),
        String(60 - values.length)]
    }))
    return view.main
  },
}

/** Select an earlier reading, then add a reading. The selection and the focus stay. */
export const LiveUpdate = {
  render() {
    const values = [41, 44, 43, 52, 61, 58]
    const view = chart('Live update', 'Select an earlier reading, then add a reading. The selected time stays. Select the latest reading to follow new readings.',
      'Synthetic latency. Each new reading replaces the model.', ['Time (UTC)', 'p95 (ms)'])
    const add = document.createElement('button')
    add.type = 'button'
    add.className = 'sg-button'
    add.textContent = 'Add a reading'
    const output = document.createElement('p')
    output.textContent = 'The operator has not selected a reading.'
    view.root.prepend(add)
    view.root.append(output)
    view.trend.addEventListener('sg-trend-select', ({ detail }) => {
      output.textContent = `Selected ${formatTime(detail.atMs)} UTC: ${detail.values.map(value => formatValue(value)).join(', ')} ms.`
    })
    function update() {
      const samples = readings(values)
      view.show({ label: 'p95 latency', unit: 'ms', threshold: 80, samples },
        samples.map(({ atMs, value }) => [formatTime(atMs), formatValue(value)]))
    }
    add.onclick = () => {
      values.push(45 + values.length * 7 % 20)
      update()
    }
    update()
    return view.main
  },
}
