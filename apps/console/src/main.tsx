import { StrictMode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Clock3, Expand, RotateCcw, StepForward } from 'lucide-react'
import { replayMinutes, snapshot, type ReplayMinute, type Site } from '@signal/incident-model'
import { Button, Dialog, IconButton } from '@signal/react'
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import './console.css'
import '../../operations/operations.css'
import '../../operations/operations.js'
import { Evidence, SiteStatus } from './Evidence'
import { Comparison } from './Comparison'
import { SiteList } from './SiteList'

const params = new URLSearchParams(location.search)
const startMinute = replayMinutes.find(value => value === Number(params.get('minute'))) ?? replayMinutes[0]

function Replay({ minute, time, change }: {
  minute: ReplayMinute
  time: string
  change: (minute: ReplayMinute) => void
}) {
  const next = replayMinutes[replayMinutes.indexOf(minute) + 1]
  return (
    <div className="replay" role="group" aria-label="Synthetic replay">
      <span className="clock"><Clock3 />Simulation <bdi>{time} UTC</bdi></span>
      {next && <IconButton label="Reset replay" title="Reset replay" disabled={minute === replayMinutes[0]}
        onClick={() => change(replayMinutes[0])}><RotateCcw /></IconButton>}
      <Button variant="primary" onClick={() => change(next ?? replayMinutes[0])}>
        {next ? <><StepForward />Advance to 10:{String(next).padStart(2, '0')}</> : <><RotateCcw />Reset replay</>}
      </Button>
    </div>
  )
}

function Console() {
  const [minute, setMinute] = useState<ReplayMinute>(startMinute)
  const [selected, select] = useState<string>('north-07')
  const [comparing, compare] = useState(false)
  const [inspecting, inspect] = useState(false)
  const [message, announce] = useState('')
  const opener = useRef<HTMLElement>(null)
  const results = useRef<HTMLHeadingElement>(null)
  const { sites, time, north, nowMs } = useMemo(() => snapshot(minute), [minute])
  const site = sites.find(candidate => candidate.id === selected) ?? north

  useLayoutEffect(() => {
    window.dispatchEvent(new Event('signal:links'))
  }, [inspecting, site, comparing])
  function open(site: Site, from: HTMLElement) {
    compare(false)
    opener.current = from
    select(site.id)
    inspect(true)
    announce('')
  }

  function replay(next: ReplayMinute) {
    const frame = snapshot(next)
    window.dispatchEvent(new CustomEvent('signal:minute', {detail: next}))
    if (next === replayMinutes[0]) {
      select('north-07')
      compare(false)
    }
    setMinute(next)
    announce(`${frame.time} UTC. ${frame.north.name}. ${frame.north.summary}`)
  }

  const arrow = <span className="ops-arrow" aria-hidden="true">→</span>
  const links = site.id === north.id && <div className="ops-links">
    <a href={`../alarms/?minute=${minute}`}>View alarm {arrow}</a>
    <a href={`../report/${minute}.html`}>Read report {arrow}</a>
  </div>
  const controls = <Replay minute={minute} time={time} change={replay} />
  const live = <div className="sg-visually-hidden" role="status">{message}</div>

  return (
    <>
      <main className="shell" id="overview" tabIndex={-1}>
        <div className="page-title">
          <div><div className="kicker">Operations / Site health</div><h1>Network overview</h1></div>
          {controls}
        </div>
        {!inspecting && live}
        <SiteList sites={sites} selected={site.id} open={open} results={results} announce={announce} />
        <aside className="panel investigation" aria-label="Selected site">
          <div className="site-title">
            <h2><bdi>{site.name}</bdi></h2>
            <SiteStatus status={site.status} />
            <Button aria-haspopup="dialog" onClick={event => open(site, event.currentTarget)}><Expand />Inspect</Button>
          </div>
          <Evidence site={site} />
          {links}
        </aside>
      </main>
      <Dialog className="inspection" open={inspecting} opener={opener} fallback={results}
        title={<><bdi>{site.name}</bdi> <SiteStatus status={site.status} /></>}
        onClose={() => { announce(''); inspect(false) }}>
        {inspecting && <>
          {controls}
          {live}
          <Button aria-expanded={comparing} onClick={() => compare(!comparing)}>{comparing ? 'Back to site details' : 'Compare sites'}</Button>
          {comparing ? <Comparison sites={sites} site={site} minute={minute} nowMs={nowMs} /> : <>
            <Evidence site={site} detailed />
            {links}
          </>}
        </>}
      </Dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Console /></StrictMode>)
