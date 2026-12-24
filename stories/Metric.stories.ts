import { formatValue } from '@signal/ui'
import { example } from './guide'

/** Supply a label, unit and timestamp. Preserve zero and distinguish missing from stale. Never append a unit to a missing value. */
export default { title: 'Components/Metric' }

const guide = {
  name: 'Metric' as const,
  inputs: '.sg-metric on dl · label in dt · value and timestamp in dd · formatValue(value, locale?)',
  guidance: 'Show a single measurement with its observation time. Use a trend to explain how it changed.',
  keyboard: 'Keep the unit in visible text. A definition list associates the measurement and timestamp with their label without extra tab stops.',
  failure: 'A missing sample has no unit or numeric value. A measured zero remains visible as 0 ms.',
  html: `<dl class="sg-metric">
  <dt>p95 latency</dt>
  <dd>88 ms</dd>
  <dd><time datetime="2026-01-15T10:05Z">10:05 UTC</time></dd>
</dl>`,
  react: `import { formatValue } from '@signal/ui'

<dl className="sg-metric">
  <dt>p95 latency</dt>
  <dd>{formatValue(value)}{value !== null && ' ms'}</dd>
  <dd>{time} UTC</dd>
</dl>`,
  demo(root: HTMLElement, failed: boolean) {
    const metric = (value: number | null, minute: string) => `<dl class="sg-metric">
      <dt>p95 latency</dt><dd>${formatValue(value)}${value === null ? '' : ' ms'}</dd>
      <dd><time datetime="2026-01-15T10:${minute}Z">10:${minute} UTC</time></dd>
    </dl>`
    root.innerHTML = '<div class="row">' + (failed ? metric(null, '02') + metric(0, '03') : metric(88, '05')) + '</div>'
  },
}

/** <dl class="sg-metric"><dt>Last known latency</dt><dd>88 ms</dd><dd>10:05 UTC</dd></dl> */
export const Overview = { render: () => example(guide) }
/** A missing sample has no unit or numeric value. A measured zero remains visible as 0 ms. */
export const Failure = { render: () => example(guide, true) }
