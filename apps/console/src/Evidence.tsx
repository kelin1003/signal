import type { DetailedHTMLProps, HTMLAttributes } from 'react'
import { Expand, Lightbulb } from 'lucide-react'
import { formatTime, type Site, type Status } from '@signal/incident-model'
import { formatValue, type TrendModel } from '@signal/ui'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'sg-trend': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & { model: TrendModel }
    }
  }
}

const tones = { Warning: 'warning', Stale: 'neutral', Normal: 'success', Unknown: 'neutral' }

export function SiteStatus({ status }: { status: Status }) {
  return <span className="sg-status" data-tone={tones[status]}>{status}</span>
}

export function SiteTitle({ site, onInspect }: { site: Site, onInspect?: (opener: HTMLElement) => void }) {
  return (
    <div className="site-title">
      <h2 id={onInspect ? undefined : 'inspection-title'} tabIndex={onInspect ? undefined : -1}>
        <bdi>{site.name}</bdi>
      </h2>
      <SiteStatus status={site.status} />
      {onInspect && <button className="sg-button" aria-haspopup="dialog" onClick={event => onInspect(event.currentTarget)}>
        <Expand />Inspect
      </button>}
    </div>
  )
}

function Readings({ site }: { site: Site }) {
  return (
    <table className="sg-table readings">
      <caption className="sg-visually-hidden">{site.name} latency readings</caption>
      <thead><tr><th scope="col">Time (UTC)</th><th scope="col">p95 latency</th></tr></thead>
      <tbody>
        {site.samples.map(({ atMs, value }) => (
          <tr key={atMs}>
            <th scope="row">{formatTime(atMs)}</th>
            <td>{formatValue(value)}{value !== null && ' ms'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Evidence({ site, detailed = false }: { site: Site, detailed?: boolean }) {
  const missing = site.samples.filter(sample => sample.value === null)
  return (
    <>
      <dl className="sg-metric latency">
        <dt>{site.stale ? 'Last known p95 latency' : 'p95 latency'}</dt>
        <dd dir="ltr">{formatValue(site.latency)} {site.latency !== null && <span>ms</span>}</dd>
        <dd><bdi>{site.lastTime} UTC</bdi></dd>
      </dl>
      <figure>
        <sg-trend model={site.model} dir="ltr" />
        <figcaption dir="auto">
          {site.summary}
          {missing.length > 0 && <> Missing at <bdi>{missing.map(({ atMs }) => formatTime(atMs)).join(', ')} UTC</bdi>.</>}
        </figcaption>
      </figure>
      <div className="sg-notice suggestion" data-tone={site.stale ? 'warning' : 'info'}>
        <Lightbulb />
        <div>
          <strong>Suggested check</strong> <span>· Simulated rule</span>
          <p dir="auto">{site.recommendation}</p>
        </div>
      </div>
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
      </> : <details key={site.id}><summary>Minute readings</summary><Readings site={site} /></details>}
    </>
  )
}
