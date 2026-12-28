import { Lightbulb } from 'lucide-react'
import { formatTime, type Site, type Status as SiteState } from '@signal/incident-model'
import { formatValue, type NetworkState } from '@signal/ui'
import { Disclosure, Metric, Notice, Status, Table } from '@signal/react'
import { Trend } from '@signal/react/trend'

export const states: Record<SiteState, NetworkState> = { Warning: 'warning', Stale: 'stale', Normal: 'normal', Unknown: 'unknown' }

export function SiteStatus({ status }: { status: SiteState }) {
  return <Status state={states[status]}>{status}</Status>
}

function Readings({ site }: { site: Site }) {
  return (
    <Table caption={`${site.name} latency readings`} hideCaption>
      <thead><tr><th scope="col">Time (UTC)</th><th scope="col" data-numeric>p95 latency</th></tr></thead>
      <tbody>
        {site.samples.map(({ atMs, value }) => (
          <tr key={atMs}>
            <th scope="row">{formatTime(atMs)}</th>
            <td data-numeric>{formatValue(value)}{value !== null && ' ms'}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

export function Evidence({ site, detailed = false }: { site: Site, detailed?: boolean }) {
  const missing = site.samples.filter(sample => sample.value === null)
  return (
    <>
      <Metric className="latency" value={site.latency} unit="ms"
        label={site.stale ? 'Last known p95 latency' : 'p95 latency'}
        state={site.stale ? 'stale' : site.latency === null ? 'unknown' : undefined}
        time={<bdi>{site.lastTime} UTC</bdi>} />
      <figure>
        <Trend model={site.model} dir="ltr" />
        <figcaption dir="auto">
          {site.summary}
          {missing.length > 0 && <> Missing at <bdi>{missing.map(({ atMs }) => formatTime(atMs)).join(', ')} UTC</bdi>.</>}
        </figcaption>
      </figure>
      <Notice className="suggestion" tone={site.stale ? 'warning' : 'info'}>
        <Lightbulb />
        <div>
          <strong>Suggested check</strong> <span>· Simulated rule</span>
          <p dir="auto">{site.recommendation}</p>
        </div>
      </Notice>
      {detailed ? <>
        <h3>Warning history</h3>
        <p>
          {site.openedAtMs === null ? 'No warnings in this period.'
            : `Warning opened at ${formatTime(site.openedAtMs)} UTC.`}
          {site.closedAtMs !== null && ` Closed at ${formatTime(site.closedAtMs)} UTC.`}
        </p>
        <p>
          Two consecutive minutes above {site.model.threshold} ms open a warning.
          Two at or below it close the warning. A gap breaks either sequence.
          Readings more than two minutes old are stale.
        </p>
        <h3>Minute readings</h3>
        <Readings site={site} />
      </> : <Disclosure key={site.id} label="Minute readings"><Readings site={site} /></Disclosure>}
    </>
  )
}
