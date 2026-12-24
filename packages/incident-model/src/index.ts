import { evaluate, formatTime, minuteMs, threshold } from './incident.js'

export { evaluate, formatTime, threshold, type Sample, type Status } from './incident.js'

export const replayMinutes = [5, 8, 9, 10] as const
export type ReplayMinute = (typeof replayMinutes)[number]

const startMs = Date.UTC(2026, 0, 15, 10)
type Fixture = { name: string; region: string; values: (number | null)[] }
const observations: Fixture[] = [
  { name: 'North 07', region: 'North', values: [32, 36, null, 84, 91, 88, null, null, null, 52, 47] },
  { name: 'West 03', region: 'West', values: [42, 43, 39, 37, 40, 42, 38, 41, 43, 41, 42] },
  { name: 'East 12', region: 'East', values: [33, 29, 28, 35, 32, 31, 30, 31, 29, 30, 31] },
  { name: 'South 04', region: 'South', values: [50, 51, 53, 51, 49, 54, 52, 48, 52, 51, 50] },
  { name: 'North 02', region: 'North', values: [26, 25, 27, 26, 27, 24, 26, 25, 23, 24, 25] },
  { name: 'West 09', region: 'West', values: [37, 31, 33, 39, 33, 36, 34, 34, 35, 37, 33] },
  { name: 'South 11', region: 'South', values: [34, 36, 34, 35, 38, 39, 35, 38, 33, 35, 36] },
  { name: 'East 05', region: 'East', values: [45, 50, 42, 47, 43, 45, 48, 49, 50, 47, 44] },
]

function siteAt(site: Fixture, minute: number) {
  const nowMs = startMs + minute * minuteMs
  const readings = site.values.slice(0, minute + 1).map((value, index) => ({
    atMs: startMs + index * minuteMs,
    value,
  }))
  const evidence = evaluate(readings, startMs, nowMs)
  return {
    id: site.name.toLowerCase().replace(' ', '-'),
    name: site.name,
    region: site.region,
    ...evidence,
    model: {
      samples: evidence.samples,
      threshold,
      unit: 'ms',
      label: 'p95 latency',
      locale: 'en-GB',
      timeZone: 'UTC',
      interval: { startMs, endMs: nowMs },
    },
  }
}

export type Site = ReturnType<typeof siteAt>

export type Snapshot = { nowMs: number; time: string; sites: Site[]; north: Site }

export function snapshot(minute = 5): Snapshot {
  if (!Number.isInteger(minute) || minute < 0 || minute > 10) {
    throw new RangeError('Replay spans 10:00 through 10:10 UTC')
  }
  const sites = observations.map(site => siteAt(site, minute))
  const nowMs = startMs + minute * minuteMs
  return { nowMs, time: formatTime(nowMs), sites, north: sites[0]! }
}
