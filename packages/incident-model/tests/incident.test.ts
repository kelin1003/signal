import { describe, expect, it } from 'vitest'
import { evaluate, formatTime, replayMinutes, snapshot } from '../src/index.js'

const minute = 60_000
function series(...values: (number | null)[]) {
  const readings = values.map((value, i) => ({ atMs: i * minute, value }))
  return evaluate(readings, 0, (values.length - 1) * minute)
}

describe('North 07 replay', () => {
  it('retains five observations, a gap and the moment the warning opened', () => {
    const { north, sites, nowMs } = snapshot()
    expect(sites.filter(site => site.warning)).toEqual([north])
    expect(north.samples.map(sample => sample.value)).toEqual([32, 36, null, 84, 91, 88])
    expect(north.model.samples).toEqual(north.samples)
    expect(north.model.interval.endMs).toBe(nowMs)
    expect(north.openedAtMs).toBe(snapshot(4).nowMs)
    expect(north.summary).toBe('88 ms at 10:05 UTC. Three readings above 80 ms since 10:03.')
    expect(north.recommendation).toMatch(/neighboring sites/)
  })

  it('expires strictly after two minutes without discarding the last measurement', () => {
    expect(snapshot(7).north.stale).toBe(false)
    const { north, nowMs } = snapshot(8)
    expect(north).toMatchObject({ status: 'Stale', latency: 88, lastTime: '10:05', warning: true })
    expect(north.summary).toContain('Stale. Last reading 88 ms at 10:05 UTC.')
    expect(north.recommendation).toMatch(/monitoring feed/)
    expect(north.recommendation).not.toMatch(/neighboring/)
    expect(north.samples.slice(0, 6)).toEqual(snapshot().north.samples)
    expect(north.samples.slice(6).map(sample => sample.value)).toEqual([null, null, null])
    expect(north.model.interval.endMs).toBe(nowMs)
  })

  it('recovers freshness before closing the incident, preserving its history', () => {
    const openedAtMs = snapshot(4).nowMs
    expect(snapshot(9).north).toMatchObject({
      status: 'Warning', stale: false, latency: 52, openedAtMs, closedAtMs: null,
    })
    const { north, nowMs } = snapshot(10)
    expect(north).toMatchObject({
      status: 'Normal', warning: false, latency: 47, openedAtMs, closedAtMs: nowMs,
    })
    expect(formatTime(nowMs)).toBe('10:10')
  })

  it('resets without sharing mutated application data', () => {
    const initial = snapshot()
    for (const step of replayMinutes) snapshot(step).sites.reverse()
    expect(snapshot()).toEqual(initial)
    expect(() => snapshot(11)).toThrow(RangeError)
  })
})

describe('minute p95 evidence', () => {
  it('sorts a copy, deduplicates and inserts omitted minutes without losing zero', () => {
    const high = { atMs: 2 * minute, value: 82 }
    const zero = { atMs: 0, value: 0 }
    const readings = [high, zero, high]
    expect(evaluate(readings, 0, 2 * minute).samples).toEqual([zero, { atMs: minute, value: null }, high])
    expect(readings).toEqual([high, zero, high])
    expect(series(0).latency).toBe(0)
  })

  it('requires two adjacent elevated readings, even across implicit gaps', () => {
    expect(series(80, 81).warning).toBe(false)
    expect(series(81, 80).warning).toBe(false)
    expect(series(81, 82).warning).toBe(true)
    expect(series(81, null, 83).warning).toBe(false)
    expect(evaluate([{ atMs: 0, value: 81 }, { atMs: 2 * minute, value: 83 }], 0, 2 * minute).warning).toBe(false)
  })

  it('treats exactly 80 as a recovery reading and resets recovery on a gap', () => {
    expect(series(90, 90, 80, null, 80).warning).toBe(true)
    expect(series(90, 90, 80, 80).warning).toBe(false)
    expect(series(90, 90, 80, 80, 81, 82)).toMatchObject({
      warning: true, openedAtMs: 5 * minute, closedAtMs: null,
    })
  })

  it('avoids asserting health when no samples exist', () => {
    expect(evaluate([], 0, minute)).toMatchObject({ latency: null, status: 'Unknown' })
    expect(series(null, null).summary).toContain('No readings')
  })

  it('rejects conflicts including null versus a valid reading', () => {
    expect(() => evaluate([{ atMs: 0, value: null }, { atMs: 0, value: 42 }], 0, minute))
      .toThrow(/Conflicting/)
  })

  it.each([NaN, Infinity, -1])('rejects unusable latency %s', value => {
    expect(() => series(value)).toThrow(RangeError)
  })

  it.each([minute, -minute, NaN, 1])('rejects out of range or unaligned time %s', atMs => {
    expect(() => evaluate([{ atMs, value: 20 }], 0, 0)).toThrow(RangeError)
  })
})
