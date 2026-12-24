import '@signal/ui/trend'
import { formatValue } from '@signal/ui'
import { formatTime, replayMinutes, snapshot } from '@signal/incident-model'
import { example } from './guide'

/** Assign the TrendModel property after registration. Provide a visible caption and accessible HTML readings table outside this element. Supply ordered unique samples with explicit nulls for gaps. Use a replacement model for updates. */
export default { title: 'Components/Trend', component: 'sg-trend' }

const guide = {
  name: 'Trend' as const,
  inputs: 'sg-trend.model → { samples: [{ atMs, value }], label, unit, threshold, interval?, locale?, timeZone? }',
  guidance: 'Plot one ordered series with a labelled limit. Register the element before mounting. Replace its model property when the data changes. Supply UTC epoch milliseconds and a null for each missing period. Keep the time interval open through the observation cutoff.',
  keyboard: 'Use the previous and next buttons to inspect each minute with Enter or Space. A click selects the nearest sample. Include the caption and a native readings table outside the chart for equivalent access.',
  failure: 'The series contains no valid values. Show the selected time interval and preserve the missing readings. A request failure should instead offer retry.',
  html: `<sg-trend dir="ltr"></sg-trend>
<script type="module">
  import '@signal/ui/trend'
  const start = Date.UTC(2026, 0, 15, 10)
  const samples = [32, 36, null, 84, 91, 88].map((value, i) => ({
    atMs: start + 60000 * i, value
  }))
  document.querySelector('sg-trend').model = {
    label: 'p95 latency', samples, threshold: 80, unit: 'ms', timeZone: 'UTC'
  }
</script>`,
  react: `import '@signal/ui/trend'
import type { TrendModel } from '@signal/ui'
import type { HTMLAttributes } from 'react'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'sg-trend': HTMLAttributes<HTMLElement> & { model: TrendModel }
    }
  }
}

function Trend({ model }: { model: TrendModel }) {
  return <sg-trend dir="ltr" model={model} />
}`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="stack">
      <label class="sg-field">Observation cutoff (UTC)<select></select></label>
      <figure><sg-trend dir="ltr"></sg-trend><figcaption></figcaption></figure>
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
      const body = root.querySelector('tbody')!
      body.replaceChildren()
      for (const { atMs, value } of samples) {
        const row = body.insertRow()
        const label = document.createElement('th')
        label.scope = 'row'
        label.textContent = formatTime(atMs)
        row.append(label)
        row.insertCell().textContent = formatValue(value)
      }
    }
    select.onchange = update
    update()
  },
}

/** <sg-trend></sg-trend> */
export const Overview = { render: () => example(guide) }
/** The series contains no valid values. Show the selected time interval and preserve the missing readings. A request failure should instead offer retry. */
export const Failure = { render: () => example(guide, true) }
