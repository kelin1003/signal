export const minuteMs = 60_000
export const threshold = 80

export type Sample = Readonly<{ atMs: number; value: number | null }>
export type Status = 'Warning' | 'Stale' | 'Normal' | 'Unknown'

export function formatTime(atMs: number): string {
  return new Date(atMs).toISOString().slice(11, 16)
}

// Keep absent minutes on the axis, including those after the last observation.
// Reject ambiguous data before computing any health or recovery claims.
function timeline(readings: readonly Sample[], startMs: number, nowMs: number): Sample[] {
  if (![startMs, nowMs].every(t => Number.isSafeInteger(t) && t % minuteMs === 0) || nowMs < startMs) {
    throw new RangeError('Expected an ordered interval in whole UTC minutes')
  }

  const byTime = new Map<number, number | null>()
  for (const { atMs, value } of readings) {
    if (atMs % minuteMs !== 0 || atMs < startMs || atMs > nowMs) {
      throw new RangeError('Reading outside the expected minute range')
    }
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      throw new RangeError('Latency must be a finite, non-negative number or null')
    }
    if (byTime.has(atMs) && byTime.get(atMs) !== value) {
      throw new Error(`Conflicting readings at ${formatTime(atMs)} UTC`)
    }
    byTime.set(atMs, value)
  }

  return Array.from({ length: (nowMs - startMs) / minuteMs + 1 }, (_, i) => {
    const atMs = startMs + i * minuteMs
    return { atMs, value: byTime.get(atMs) ?? null }
  })
}

export function evaluate(readings: readonly Sample[], startMs: number, nowMs: number) {
  const samples = timeline(readings, startMs, nowMs)
  let latest: Sample | undefined
  let openedAtMs: number | null = null
  let closedAtMs: number | null = null
  let elevated = 0
  let recovering = 0

  for (const sample of samples) {
    if (sample.value !== null) latest = sample
    elevated = sample.value !== null && sample.value > threshold ? elevated + 1 : 0
    recovering = sample.value !== null && sample.value <= threshold ? recovering + 1 : 0
    // A gap resets both runs, never an already established incident.
    if (elevated === 2 && (openedAtMs === null || closedAtMs !== null)) {
      openedAtMs = sample.atMs
      closedAtMs = null
    }
    if (recovering === 2 && openedAtMs !== null && closedAtMs === null) {
      closedAtMs = sample.atMs
    }
  }

  const latency = latest?.value ?? null
  const lastTime = latest ? formatTime(latest.atMs) : '—'
  const stale = latest !== undefined && nowMs - latest.atMs > 2 * minuteMs
  const warning = openedAtMs !== null && closedAtMs === null
  let status: Status
  let summary: string
  let recommendation: string
  const reading = `${latency} ms at ${lastTime} UTC.`
  if (latency === null) {
    status = 'Unknown'
    summary = 'No readings for this period.'
    recommendation = 'Check the monitoring feed before assessing site health.'
  } else if (stale) {
    status = 'Stale'
    summary = `Stale. Last reading ${reading}`
    if (warning) summary += ' The previous warning remains open.'
    recommendation = 'Check the monitoring feed. Current site health is unknown.'
  } else if (warning) {
    status = 'Warning'
    summary = reading
    if (elevated >= 2) {
      const since = formatTime(nowMs - (elevated - 1) * minuteMs)
      const count = elevated === 3 ? 'Three' : String(elevated)
      summary += ` ${count} readings above ${threshold} ms since ${since}.`
    }
    if (recovering === 1) {
      summary += ` One reading at or below ${threshold} ms. The warning remains open.`
      recommendation = 'Wait for a second consecutive reading at or below the threshold to confirm recovery.'
    } else {
      recommendation = 'Compare neighboring sites over the same period to check whether elevated latency extends beyond this site.'
    }
  } else if (latency > threshold) {
    status = 'Unknown'
    summary = `${reading} One elevated reading. Warning unconfirmed.`
    recommendation = 'Check the next reading for a consecutive threshold breach.'
  } else {
    status = 'Normal'
    summary = reading
    if (closedAtMs !== null) summary += ` Warning cleared at ${formatTime(closedAtMs)} UTC.`
    recommendation = 'Continue routine monitoring.'
  }

  return { samples, latency, lastTime, stale, warning, status, openedAtMs, closedAtMs, summary, recommendation }
}
