import { StrictMode, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, BookOpen, Clock3, FileText, LayoutDashboard, Moon, RotateCcw, Rows3, StepForward, Sun, X } from 'lucide-react'
import { replayMinutes, snapshot, type ReplayMinute, type Site } from '@signal/incident-model'
import { openDialog } from '@signal/ui'
import '@signal/ui/trend'
import '@signal/ui/styles.css'
import '@signal/ui/folio.css'
import './console.css'
import { Evidence, SiteTitle } from './Evidence'
import { SiteList } from './SiteList'

const params = new URLSearchParams(location.search)
const startMinute = replayMinutes.find(value => value === Number(params.get('minute'))) ?? replayMinutes[0]

function Header({ minute }: { minute: ReplayMinute }) {
  const [dark, setDark] = useState(params.get('theme') === 'dark')
  const [compact, setCompact] = useState(params.get('density') === 'compact')
  const [rtl, setRtl] = useState(params.get('dir') === 'rtl')

  useLayoutEffect(() => {
    const html = document.documentElement
    html.dataset.theme = dark ? 'dark' : 'light'
    html.dataset.density = compact ? 'compact' : 'comfortable'
    html.dir = rtl ? 'rtl' : 'ltr'
    const query = new URLSearchParams({
      minute: String(minute), theme: html.dataset.theme, density: html.dataset.density, dir: html.dir,
    })
    history.replaceState(null, '', `?${query}${location.hash}`)
  }, [dark, compact, rtl, minute])

  return (
    <header className="topbar">
      <a className="sg-button skip-link" href="#overview">Skip to overview</a>
      <div className="shell masthead">
        <a className="brand" href="../"><span className="folio-mark" aria-hidden="true" />Signal</a>
        <nav aria-label="Signal">
          <a aria-current="page" href="#overview"><LayoutDashboard />Console</a>
          <a href={`../report/${minute}.html`}><FileText /><span>Handover<span className="wide-label"> report</span></span></a>
          <a href="../"><BookOpen />Docs<ArrowUpRight /></a>
        </nav>
        <div className="preferences" role="group" aria-label="Display preferences">
          <button className="sg-button" data-variant="quiet" title="Compact density" aria-pressed={compact}
            onClick={() => setCompact(!compact)}><Rows3 /></button>
          <button className="sg-button" data-variant="quiet" title="Right-to-left layout" aria-pressed={rtl}
            onClick={() => setRtl(!rtl)}>RTL</button>
          <button className="sg-button" data-variant="quiet" title="Dark theme" aria-pressed={dark}
            onClick={() => setDark(!dark)}>{dark ? <Sun /> : <Moon />}</button>
        </div>
      </div>
    </header>
  )
}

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
    setMinute(next)
    announce(`${frame.time} UTC. ${frame.north.name}. ${frame.north.summary}`)
  }

  const controls = <Replay minute={minute} time={time} change={replay} />
  const live = <div className="sg-visually-hidden" role="status">{message}</div>

  return (
    <>
      <Header minute={minute} />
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
        </>}
      </dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><Console /></StrictMode>)
