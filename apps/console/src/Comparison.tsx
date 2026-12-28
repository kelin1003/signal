import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatTime, type Site } from '@signal/incident-model'
import { Button, Combobox, EventLog, Table, TableScroll, TimeRangeField, useRowWindow, useTableSelection } from '@signal/react'
import { Topology } from '@signal/react/topology'
import { formatValue, type TimeRange, type TopologyModel } from '@signal/ui'
import { SiteStatus, states } from './Evidence'

// Synthetic adjacency only. No link telemetry is available in this replay.
const pairs = [
  ['north-07', 'north-02'], ['north-07', 'west-03'], ['north-07', 'east-12'],
  ['north-02', 'west-09'], ['west-03', 'south-04'], ['east-12', 'east-05'], ['south-04', 'south-11'],
] as const

function neighbors(id: string): string[] {
  return pairs.flatMap(([a, b]) => a === id ? [b] : b === id ? [a] : [])
}

const reading = (value: number | null) => value === null ? 'Missing' : formatValue(value) + ' ms'
const presets = [{ minutes: 3, label: '3 min' }, { minutes: 5, label: '5 min' }]

function observations(sites: Site[], range: TimeRange) {
  return sites.flatMap(site => site.samples
    .filter(sample => sample.atMs >= range.startMs && sample.atMs <= range.endMs)
    .map(({ atMs, value }) => ({
      id: site.id + '-' + atMs, atMs, source: site.name, value,
      transition: atMs === site.openedAtMs || atMs === site.closedAtMs,
      message: atMs === site.openedAtMs ? 'Warning opened' : atMs === site.closedAtMs ? 'Warning cleared'
        : value === null ? 'No measurement' : reading(value),
    }))).sort((a, b) => a.atMs - b.atMs)
}

function Readings({ rows }: { rows: ReturnType<typeof observations> }) {
  const [all, setAll] = useState(false)
  const window = useRowWindow({ count: rows.length, rowHeight: 44, overscan: 4 })
  const long = rows.length > 40
  const { start, end, before, after } = long && !all ? window : { start: 0, end: rows.length, before: 0, after: 0 }
  const spacer = (height: number) => height > 0 && <tr aria-hidden="true" style={{ height }} />
  return <>
    {long && <Button onClick={() => setAll(!all)}>{all ? 'Use scrolling view' : 'Show all readings'}</Button>}
    <TableScroll label="Selected readings" className="comparison-readings" ref={window.ref}>
      <Table caption={rows.length + ' observations · UTC'} aria-rowcount={rows.length + 1}>
        <thead><tr><th scope="col">Time</th><th scope="col">Site</th><th scope="col" data-numeric>p95 latency</th></tr></thead>
        <tbody>
          {spacer(before)}
          {rows.slice(start, end).map((row, i) => <tr key={row.id} aria-rowindex={start + i + 2}>
            <th scope="row">{formatTime(row.atMs)}</th><td>{row.source}</td><td data-numeric>{reading(row.value)}</td>
          </tr>)}
          {spacer(after)}
        </tbody>
      </Table>
    </TableScroll>
  </>
}

export function Comparison({ sites, site, nowMs, minute }: { sites: Site[], site: Site, nowMs: number, minute: number }) {
  const windowHeading = useRef<HTMLHeadingElement>(null)
  const [focus, setFocus] = useState<string | null>(site.id)
  const [reset, setReset] = useState(0)
  const [period, setPeriod] = useState<TimeRange | null>(null)
  const range = period ?? { startMs: site.model.interval.startMs, endMs: nowMs }
  const selection = useTableSelection(sites.map(item => item.id), {
    defaultSelected: ['north-07', site.id === 'north-07' ? 'north-02' : site.id],
  })
  const options = useMemo(() => sites.map(item => ({ value: item.id, label: item.name })), [sites])
  const model = useMemo<TopologyModel>(() => ({
    label: 'Site connections',
    nodes: sites.map(item => ({ id: item.id, label: item.name, state: states[item.status] })),
    links: pairs.map(([source, target]) => ({ source, target, state: 'unknown' })),
  }), [sites])
  const chosen = sites.filter(item => selection.selected.includes(item.id))
  const rows = observations(chosen, range)
  const events = rows.filter(row => row.transition || row.value === null)
  const evidence = [minute, range.startMs, range.endMs, ...selection.selected].join(',')
  useLayoutEffect(() => {
    window.dispatchEvent(new Event('signal:links'))
  }, [evidence])
  const handover = selection.selected.includes('north-07') && chosen.length > 1
  return <section className="comparison" aria-label="Compare sites">
    <div className="comparison-toolbar">
      <strong>{chosen.length} of {sites.length} sites selected</strong>
      <Button variant="quiet" onClick={() => windowHeading.current?.focus()}>Jump to evidence ↓</Button>
    </div>
    <div className="comparison-grid">
      <div>
        <h3>Explore connections</h3>
        <Combobox label="Find a site" options={options} value={focus} onValueChange={option => setFocus(option?.value ?? null)} />
        <Topology model={model} selected={focus} onSelect={({ id }) => setFocus(id)} />
        <p>Simulated connections. Link health is unknown. Site states reflect {formatTime(nowMs)} UTC.</p>
        {focus && <Button onClick={() => selection.select([focus, ...neighbors(focus)])}>Select site and neighbors</Button>}
      </div>
      <div>
        <h3>Choose evidence</h3>
        <TableScroll label="Sites to compare">
          <Table caption="Select sites for the shift report" hideCaption>
            <thead><tr><th scope="col"><input {...selection.all} aria-label="Select all sites" /></th>
              <th scope="col">Site</th><th scope="col">State</th><th scope="col">Connected to</th></tr></thead>
            <tbody>{sites.map(item => <tr key={item.id} data-focused={item.id === focus}>
              <td><input {...selection.row(item.id)} aria-label={'Include ' + item.name} /></td>
              <th scope="row">{item.name}</th><td><SiteStatus status={item.status} /></td>
              <td>{sites.filter(other => neighbors(item.id).includes(other.id)).map(node => node.name).join(', ')}</td>
            </tr>)}</tbody>
          </Table>
        </TableScroll>
      </div>
    </div>
    <h3 tabIndex={-1} ref={windowHeading}>Review evidence</h3>
    <TimeRangeField key={reset} label="Evidence window · UTC" nowMs={nowMs} value={range} required presets={presets}
      onValueChange={setPeriod} />
    <Button onClick={() => { setPeriod(null); setReset(reset + 1) }}>Full replay</Button>
    {range.startMs < site.model.interval.startMs && <p>The replay starts at 10:00 UTC. Earlier readings are unavailable.</p>}
    <p role="status">Applied window · {chosen.length} sites · {formatTime(range.startMs)}–{formatTime(range.endMs)} UTC · {rows.length} observations, including {rows.filter(row => row.value === null).length} missing.</p>
    {rows.length > 0 && <div className="comparison-grid">
      <div><h3>Warnings and gaps</h3>
        {events.length ? <EventLog key={evidence} label="Evidence events" entries={events} timeZone="UTC" locale="en-GB" />
          : <p>No warning transitions or missing readings in this window.</p>}
      </div>
      <div><h3>Minute readings</h3><Readings key={evidence} rows={rows} /></div>
    </div>}
    {handover && rows.length > 0 ? <div className="ops-links">
      <a href={`../alarms/?minute=${minute}&evidence=${encodeURIComponent(evidence)}`}>Review alarm with evidence →</a>
      <a href={`../report/${minute}.html?evidence=${encodeURIComponent(evidence)}`}>Open shift report with evidence →</a>
    </div> : <p>Include North 07 and at least one other site with readings to prepare a comparison for handover.</p>}
  </section>
}
