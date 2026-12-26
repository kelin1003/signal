import { StrictMode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Clock3, RotateCcw, StepForward, X } from 'lucide-react'
import { replayMinutes, snapshot, type ReplayMinute, type Site } from '@signal/incident-model'
import { openDialog } from '@signal/ui'
import '@signal/ui/trend'
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import './console.css'
import '../../operations/operations.css'
import '../../operations/operations.js'
import { Evidence, SiteTitle } from './Evidence'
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
      {next && <button className="sg-button reset" title="Reset replay" disabled={minute === replayMinutes[0]}
        onClick={() => change(replayMinutes[0])}><RotateCcw /></button>}
      <button className="sg-button" data-variant="primary" onClick={() => change(next ?? replayMinutes[0])}>
        {next ? <><StepForward />Advance to 10:{String(next).padStart(2, '0')}</> : <><RotateCcw />Reset replay</>}
      </button>
    </div>
  )
}

function Console() {
  const [minute, setMinute] = useState<ReplayMinute>(startMinute)
  const [selected, select] = useState<string>('north-07')
  const [inspection, inspect] = useState<HTMLElement | null>(null)
  const [message, announce] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const results = useRef<HTMLHeadingElement>(null)
  const { sites, time, north } = useMemo(() => snapshot(minute), [minute])
  const site = sites.find(candidate => candidate.id === selected) ?? north

  useLayoutEffect(() => {
    window.dispatchEvent(new Event('signal:links'))
  }, [inspection, site])
  function open(site: Site, opener: HTMLElement) {
    select(site.id)
    inspect(opener)
    announce('')
  }

  useLayoutEffect(() => {
    if (inspection && dialog.current) openDialog(dialog.current, inspection, results.current ?? undefined)
  }, [inspection])

  function replay(next: ReplayMinute) {
    const frame = snapshot(next)
    window.dispatchEvent(new CustomEvent('signal:minute', {detail: next}))
    if (next === replayMinutes[0]) select('north-07')
    setMinute(next)
    announce(`${frame.time} UTC. ${frame.north.name}. ${frame.north.summary}`)
  }

  const links = site.id === north.id && <div className="ops-links">
    <a href={`../alarms/?minute=${minute}`}>View alarm →</a>
    <a href={`../report/${minute}.html`}>Read report →</a>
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
        {!inspection && live}
        <SiteList sites={sites} selected={site.id} open={open} results={results} announce={announce} />
        <aside className="panel investigation" aria-label="Selected site">
          <SiteTitle site={site} onInspect={opener => open(site, opener)} />
          <Evidence site={site} />
          {links}
        </aside>
      </main>
      <dialog className="sg-dialog inspection" ref={dialog} aria-labelledby="inspection-title"
        onClose={() => { announce(''); inspect(null) }}>
        {inspection && <>
          <div className="inspection-header">
            <SiteTitle site={site} />
            <button className="sg-button" data-variant="quiet" title="Close details"
              onClick={() => dialog.current?.close()}><X /></button>
          </div>
          {controls}
          {live}
          <Evidence site={site} detailed />
          {links}
        </>}
      </dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Console /></StrictMode>)
