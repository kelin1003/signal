import type { Sample } from './values.js';
import type { TrendModel, TrendSeries } from './trend-model.js';

/** A valid model: one to four series, and each time at which at least one series has a sample. */
export type TrendData = Readonly<{
  series: readonly TrendSeries[];
  times: readonly number[];
  start: number;
  end: number;
}>;

export const maxSeries = 4;
const validTime = (value: number) => Number.isInteger(value) && Math.abs(value) <= 8.64e15;

function fail(cause: string, correction: string): never {
  throw new TypeError(`sg-trend: ${cause}. ${correction}.`);
}

function checkText(model: TrendModel, name: 'label' | 'unit') {
  if (typeof model[name] !== 'string' || !model[name].trim()) {
    fail(`the model has no ${name}`, `Set ${name} to the text that the legend shows`);
  }
}

function checkFormat({ locale, timeZone }: TrendModel) {
  try {
    new Intl.DateTimeFormat(locale);
  } catch {
    fail(`the locale "${locale}" is not valid`, 'Use a language tag such as "en-GB"');
  }
  try {
    new Intl.DateTimeFormat('en', { timeZone });
  } catch {
    fail(`the time zone "${timeZone}" is not valid`, 'Use an IANA name such as "Europe/Paris"');
  }
}

function checkSamples(samples: readonly Sample[], path: string, start: number, end: number) {
  if (!Array.isArray(samples)) fail(`${path} is not an array`, 'Supply { atMs, value } objects');
  let previous = -Infinity;
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index] as Sample | null | undefined;
    const name = `${path}[${index}]`;
    if (!sample || !validTime(sample.atMs)) {
      fail(`${name}.atMs is ${sample?.atMs}`, 'Use UTC epoch milliseconds as an integer');
    }
    const { atMs, value } = sample;
    if (atMs <= previous) {
      fail(`${name}.atMs is ${atMs}, which is not after the sample before it (${previous})`,
        'Sort the samples by time and keep one sample for each time');
    }
    if (atMs < start || atMs > end) {
      fail(`${name}.atMs is ${atMs}, which is outside the interval ${start} to ${end}`,
        'Remove the sample or make the interval longer');
    }
    if (value !== null && !Number.isFinite(value)) {
      fail(`${name}.value is ${value}`, 'Use a finite number, or null for a missing reading');
    }
    previous = atMs;
  }
}

function mergeTimes(a: readonly number[], b: readonly number[]) {
  const result: number[] = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    const next = Math.min(a[i] ?? Infinity, b[j] ?? Infinity);
    result.push(next);
    if (a[i] === next) i++;
    if (b[j] === next) j++;
  }
  return result;
}

/** Check a model and find its series, times and interval. The error gives the cause and the correction. */
export function readModel(model: TrendModel): TrendData {
  checkText(model, 'label');
  checkText(model, 'unit');
  checkFormat(model);
  const { samples, series: several, threshold, domain, interval } = model;
  if (samples && several) fail('the model has samples and series', 'Supply only one of the two');
  if (!samples && !several) fail('the model has no samples', 'Set samples, or set series for more than one line');
  if (threshold !== undefined && !Number.isFinite(threshold)) {
    fail(`threshold is ${threshold}`, 'Use a finite number, or remove threshold when the metric has no limit');
  }
  if (domain !== undefined && domain !== 'zero' && domain !== 'data'
    && !(Array.isArray(domain) && domain.length === 2 && domain.every(Number.isFinite) && domain[0] < domain[1])) {
    fail(`domain is ${JSON.stringify(domain)}`, 'Use "zero", "data", or a pair with the low value first');
  }

  const series = several ?? [{ label: model.label, samples: samples! }];
  if (!Array.isArray(series) || !series.length || series.length > maxSeries) {
    fail(`the model has ${series.length} series`, `Supply one to ${maxSeries} series`);
  }
  if (interval && (!validTime(interval.startMs) || !validTime(interval.endMs) || interval.startMs > interval.endMs)) {
    fail(`the interval is ${interval.startMs} to ${interval.endMs}`,
      'Use UTC epoch milliseconds as integers, with startMs before endMs');
  }
  series.forEach((item, index) => {
    if (several && (typeof item?.label !== 'string' || !item.label.trim())) {
      fail(`series[${index}] has no label`, 'Set label to the text that the legend shows');
    }
    checkSamples(item.samples, several ? `series[${index}].samples` : 'samples',
      interval?.startMs ?? -Infinity, interval?.endMs ?? Infinity);
  });

  const times = series.map(item => item.samples.map(({ atMs }: Sample) => atMs)).reduce(mergeTimes);
  if (!interval && !times.length) {
    fail('the model has no samples and no interval', 'Set interval to the period without readings');
  }
  return { series, times, start: interval?.startMs ?? times[0], end: interval?.endMs ?? times[times.length - 1] };
}

/** The index of the first item that is not before the target. */
function lowerBound(length: number, time: (index: number) => number, target: number) {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (time(middle) < target) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The index of the nearest time. The earlier time wins when two are equally near. */
export function nearest(times: readonly number[], target: number) {
  const index = lowerBound(times.length, i => times[i], target);
  if (index === times.length) return index - 1;
  return index > 0 && target - times[index - 1] <= times[index] - target ? index - 1 : index;
}

/** The reading at exactly this time. A series without a sample at this time has no value: do not estimate one. */
export function valueAt(samples: readonly Sample[], atMs: number) {
  const sample = samples[lowerBound(samples.length, i => samples[i].atMs, atMs)];
  return sample?.atMs === atMs ? sample.value : null;
}

/**
 * Reduce a series to the readings that a screen can show. The result has one list of sample indexes for
 * each run between gaps. Each pixel column keeps its first, lowest, highest and last reading, so spikes stay.
 */
export function decimate(samples: readonly Sample[], column: (atMs: number) => number): number[][] {
  const runs: number[][] = [];
  let run: number[] | undefined;
  let current = NaN;
  let first = 0;
  let low = 0;
  let high = 0;
  let last = 0;
  function flush() {
    if (!run) return;
    for (const index of [first, Math.min(low, high), Math.max(low, high), last]) {
      if (run[run.length - 1] !== index) run.push(index);
    }
  }
  for (let index = 0; index < samples.length; index++) {
    const { atMs, value } = samples[index];
    if (value === null) {
      flush();
      run = undefined;
      continue;
    }
    const next = Math.floor(column(atMs));
    if (!run || next !== current) {
      flush();
      if (!run) runs.push(run = []);
      current = next;
      first = low = high = index;
    } else {
      if (value < samples[low].value!) low = index;
      if (value > samples[high].value!) high = index;
    }
    last = index;
  }
  flush();
  return runs;
}
