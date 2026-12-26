import { useRef, useState, type RefObject } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, ChevronRight, Network, Search, TimerOff, TriangleAlert, X } from 'lucide-react'
import { formatValue, sortRows, type SortDirection } from '@signal/ui'
import type { Site } from '@signal/incident-model'
import { SiteStatus } from './Evidence'

const filters = [
  { label: 'All sites', icon: Network, matches: () => true },
  { label: 'Normal', icon: CheckCircle2, matches: (site: Site) => site.status === 'Normal' },
  { label: 'Warnings', icon: TriangleAlert, matches: (site: Site) => site.warning },
  { label: 'Stale feeds', icon: TimerOff, matches: (site: Site) => site.stale },
]
const columns = [
  { key: 'name', label: 'Site' },
  { key: 'status', label: 'Status' },
  { key: 'latency', label: 'Latency' },
  { key: 'lastTime', label: 'Last reading' },
] as const
type Column = (typeof columns)[number]['key']
type Sort = { key: Column, direction: SortDirection }

type Props = {
  sites: Site[]
  selected: string
  open: (site: Site, opener: HTMLElement) => void
  results: RefObject<HTMLHeadingElement | null>
  announce: (message: string) => void
}

export function SiteList({ sites, selected, open, results, announce }: Props) {
  const [sort, setSort] = useState<Sort>({ key: 'latency', direction: 'descending' })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(filters[0])
  const search = useRef<HTMLInputElement>(null)

  function getMatches(text: string, status: typeof filter) {
    const substring = text.trim().toLowerCase()
    return sites.filter(site => site.name.toLowerCase().includes(substring) && status.matches(site))
  }
  const rows = sortRows(getMatches(query, filter), site => site[sort.key], sort.direction)

  function update(text: string, status: typeof filter) {
    setQuery(text)
    setFilter(status)
    const count = getMatches(text, status).length
    announce(`${count} ${count === 1 ? 'site' : 'sites'} found`)
  }

  function clear() {
    update('', filters[0])
    search.current?.focus()
  }

  return (
    <>
      <div className="totals" role="group" aria-label="Site status filters">
        {filters.map(item => (
          <button key={item.label} aria-pressed={filter === item} onClick={() => update('', item)}>
            <span className="total-icon" data-kind={item.label} aria-hidden="true"><item.icon /></span>
            <span>{item.label}</span>
            <strong>{sites.filter(item.matches).length}</strong>
          </button>
        ))}
      </div>
      <section className="panel sites" aria-labelledby="sites-title">
        <div className="site-toolbar">
          <h2 id="sites-title" ref={results} tabIndex={-1}>Sites <span>{rows.length} of {sites.length}</span></h2>
          <label className="sg-field site-search">
            <span className="sg-visually-hidden">Search sites</span>
            <Search />
            <input ref={search} className="sg-input" type="search" placeholder="Search sites" value={query}
              onChange={event => update(event.target.value, filter)} />
          </label>
          <label className="sg-field">
            <span className="sg-visually-hidden">Filter by status</span>
            <select className="sg-input" value={filter.label} onChange={event => update(query, filters[event.target.selectedIndex])}>
              {filters.map(item => <option key={item.label}>{item.label}</option>)}
            </select>
          </label>
          {(filter !== filters[0] || query) && <button className="sg-button" title="Clear filters" onClick={clear}><X /></button>}
        </div>
        <div className="table-scroll" role="region" aria-label="Site results" tabIndex={0}>
          <table className="sg-table site-table">
            <caption className="sg-visually-hidden">Sites by latest p95 latency. Last reading times in UTC.</caption>
            <thead>
              <tr>
                {columns.map(({ key, label }) => {
                  const current = sort.key === key ? sort.direction : undefined
                  const Icon = current === 'ascending' ? ArrowUp : current === 'descending' ? ArrowDown : ArrowUpDown
                  return (
                    <th key={key} scope="col" aria-sort={current}>
                      <button onClick={() => setSort({ key, direction: current === 'ascending' ? 'descending' : 'ascending' })}>
                        {label} <Icon />
                      </button>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map(site => (
                <tr key={site.id} data-selected={site.id === selected}>
                  <th scope="row">
                    <button aria-haspopup="dialog" onClick={event => open(site, event.currentTarget)}>
                      <bdi>{site.name}</bdi><ChevronRight />
                    </button>
                  </th>
                  <td><SiteStatus status={site.status} /></td>
                  <td>
                    {site.stale && <span className="sg-visually-hidden">Last known </span>}
                    <bdi>{formatValue(site.latency)}{site.latency !== null && ' ms'}</bdi>
                  </td>
                  <td><bdi>{site.lastTime} UTC</bdi></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <div className="empty">
          <p>No sites match these filters.</p>
          <button className="sg-button" onClick={clear}>Clear filters</button>
        </div>}
        <p className="site-note" dir="auto">
          {sites.some(site => site.stale)
            ? 'Stale values show the last known latency. Open warnings remain until fresh readings confirm recovery.'
            : 'Latency is the 95th percentile for each minute. All site data is synthetic.'}
        </p>
      </section>
    </>
  )
}
