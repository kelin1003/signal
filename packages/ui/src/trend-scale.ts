import type { TrendModel } from './trend-model.js';
import type { TrendData } from './trend-data.js';

export type ValueAxis = Readonly<{ low: number; high: number; step: number; ticks: readonly number[] }>;

// Floating point division can put a round value just beside its integer.
const tolerance = 1e-9;

function roundStep(minimum: number) {
  const power = 10 ** Math.floor(Math.log10(minimum));
  return power * [1, 2, 2.5, 5, 10].find(factor => factor * power >= minimum * (1 - tolerance))!;
}

/** Find an axis with round steps. Only a pair of numbers can leave a reading or the threshold outside. */
export function valueAxis({ series }: Pick<TrendData, 'series'>, { domain = 'zero', threshold }: Pick<TrendModel, 'domain' | 'threshold'>): ValueAxis {
  const fixed = typeof domain === 'string' ? undefined : domain;
  let low = Infinity;
  let high = -Infinity;
  function include(value: number) {
    if (value < low) low = value;
    if (value > high) high = value;
  }
  if (fixed) fixed.forEach(include);
  else {
    if (domain === 'zero') include(0);
    if (threshold !== undefined) include(threshold);
    for (const { samples } of series) for (const { value } of samples) if (value !== null) include(value);
    if (low === high) {
      const room = Math.max(1, Math.abs(low) / 1000);
      high += room;
      if (domain === 'data') low -= room;
    }
  }
  // With a finer step, two ticks of a large counter would be the same number.
  const finest = Math.max(Math.abs(low), Math.abs(high)) * 2 ** -50;
  const step = roundStep(Math.max((high - low) / 4, finest));
  const inward = fixed ? 1 : 0;
  const first = inward ? Math.ceil(low / step - tolerance) : Math.floor(low / step + tolerance);
  const last = inward ? Math.floor(high / step + tolerance) : Math.ceil(high / step - tolerance);
  // The addition removes a negative zero.
  const ticks = Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => (first + index) * step + 0);
  return fixed ? { low, high, step, ticks } : { low: ticks[0], high: ticks[ticks.length - 1], step, ticks };
}

/** Labels with enough digits to give each tick its exact value. */
export function valueLabels({ step, ticks }: Pick<ValueAxis, 'step' | 'ticks'>, locale?: string) {
  const exponent = Math.floor(Math.log10(step) + tolerance);
  const smallest = exponent - (Math.abs(step / 10 ** exponent - 2.5) < .01 ? 1 : 0);
  const largest = Math.max(...ticks.map(Math.abs), step);
  const digits = Math.min(20, Math.max(0, -smallest));
  const format = new Intl.NumberFormat(locale, largest < 10_000
    ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
    : { notation: 'compact', maximumSignificantDigits: Math.min(21, Math.floor(Math.log10(largest)) - smallest + 1) });
  return ticks.map(tick => format.format(tick));
}

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;
const timeSteps = [
  ...[1, 2, 5, 10, 15, 30].map(count => count * second),
  ...[1, 2, 5, 10, 15, 30].map(count => count * minute),
  ...[1, 2, 3, 6, 12].map(count => count * hour),
  ...[1, 2, 7, 14, 28].map(count => count * day),
];

/** Round clock times in the interval. The offset is the difference between local time and UTC. */
export function roundTimes(start: number, end: number, minimumStep: number, offset = 0) {
  const largest = timeSteps[timeSteps.length - 1];
  const step = timeSteps.find(item => item >= minimumStep) ?? Math.ceil(minimumStep / largest) * largest;
  const times: number[] = [];
  for (let at = Math.ceil((start + offset) / step) * step - offset; at <= end; at += step) times.push(at);
  return times;
}

/** Take the times that have room for a label. The last time always stays. */
export function spacedTimes(times: readonly number[], x: (atMs: number) => number, gap: number) {
  const end = times[times.length - 1];
  const result: number[] = [];
  let previous = -Infinity;
  for (const at of times) {
    const position = x(at);
    if (at !== end && (position - previous < gap || x(end) - position < gap)) continue;
    result.push(at);
    previous = position;
  }
  return result;
}

/** Format times in the zone of the model. The date and the seconds appear when the time alone is ambiguous. */
export function timeFormat({ start, end, times }: Pick<TrendData, 'start' | 'end' | 'times'>, { locale = 'en-GB', timeZone = 'UTC' }: Pick<TrendModel, 'locale' | 'timeZone'>) {
  const date = new Intl.DateTimeFormat('en', { timeZone, dateStyle: 'short' });
  const [first, last] = [date.format(start), date.format(end)];
  const year = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric' });
  const close = times.some((at, index) => index > 0 && at - times[index - 1] < minute);
  return new Intl.DateTimeFormat(locale, {
    timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    ...(close && { second: '2-digit' }),
    ...(first !== last && { day: 'numeric', month: 'short' }),
    ...(year.format(start) !== year.format(end) && { year: 'numeric' }),
  });
}

/** The difference between local time and UTC in milliseconds. */
export function zoneOffset(atMs: number, timeZone = 'UTC') {
  const name = new Intl.DateTimeFormat('en', { timeZone, timeZoneName: 'longOffset' }).format(atMs);
  const [, sign, hours, minutes] = /GMT([+-])(\d\d):(\d\d)/.exec(name) ?? [];
  return sign ? Number(sign + 1) * (Number(hours) * hour + Number(minutes) * minute) : 0;
}
