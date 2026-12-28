import { expect, it, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { decimate, nearest, readModel, valueAt } from '../src/trend-data.js';
import { roundTimes, spacedTimes, timeFormat, valueAxis, valueLabels, zoneOffset } from '../src/trend-scale.js';
import type { Sample, TrendModel } from '../src/index.js';

const minute = 60_000;
const inputs = { threshold: 80, unit: 'ms', label: 'Latency' };
const samples = [{ atMs: 0, value: 0 }, { atMs: minute, value: null }];
const readings = (values: (number | null)[], step = minute, from = 0) =>
  values.map((value, index) => ({ atMs: from + index * step, value }));
const labels = (values: number[], options: Pick<TrendModel, 'domain' | 'threshold'> = {}) =>
  valueLabels(valueAxis({ series: [{ label: 'a', samples: readings(values) }] }, options), 'en');

it('respects the requested time window, including trailing missing periods', () => {
  expect(readModel({ ...inputs, samples })).toMatchObject({ start: 0, end: minute });
  const interval = { startMs: -minute, endMs: 3 * minute };
  expect(readModel({ ...inputs, samples, interval })).toMatchObject({ start: -minute, end: 3 * minute });
  expect(readModel({ ...inputs, samples: [], interval })).toMatchObject({ start: -minute, end: 3 * minute, times: [] });
});

it('explains an invalid model with the cause, the index and the correction', () => {
  const cases: [Partial<Record<keyof TrendModel, unknown>>, RegExp][] = [
    [{ samples: [...samples].reverse() }, /samples\[1\]\.atMs is 0, which is not after .* Sort the samples/],
    [{ samples: [...samples, samples[1]] }, /samples\[2\]\.atMs/],
    [{ samples: [{ atMs: NaN, value: 1 }] }, /samples\[0\]\.atMs is NaN. Use UTC epoch milliseconds/],
    [{ samples: [{ atMs: 0, value: Infinity }] }, /samples\[0\]\.value is Infinity. .*null for a missing reading/],
    [{ samples: [{ atMs: 0 }] }, /samples\[0\]\.value is undefined/],
    [{ samples, interval: { startMs: 0, endMs: 10 } }, /samples\[1\]\.atMs is 60000, which is outside the interval/],
    [{ samples, interval: { startMs: 10, endMs: 0 } }, /the interval is 10 to 0/],
    [{ samples: [] }, /no samples and no interval/],
    [{}, /no samples. Set samples, or set series/],
    [{ samples, series: [] }, /only one of the two/],
    [{ series: [] }, /0 series. Supply one to 4/],
    [{ series: Array(5).fill({ label: 'a', samples }) }, /5 series/],
    [{ series: [{ label: '', samples }] }, /series\[0\] has no label/],
    [{ series: [{ label: 'a', samples }, { label: 'b', samples: [...samples].reverse() }] }, /series\[1\]\.samples\[1\]\.atMs/],
    [{ samples, unit: ' ' }, /no unit/],
    [{ samples, label: undefined }, /no label/],
    [{ samples, threshold: NaN }, /threshold is NaN/],
    [{ samples, domain: [1, 1] }, /domain is \[1,1\]/],
    [{ samples, timeZone: 'Mars/Base' }, /time zone "Mars\/Base" is not valid/],
    [{ samples, locale: 'not_a_locale' }, /locale "not_a_locale" is not valid/],
  ];
  for (const [change, message] of cases) {
    expect(() => readModel({ ...inputs, ...change } as TrendModel)).toThrow(message);
  }
});

it('joins the times of all series and never estimates a value', () => {
  const a = readings([1, 2, 3]);
  const b = readings([7, 8], minute, minute / 2);
  const { times } = readModel({ ...inputs, series: [{ label: 'a', samples: a }, { label: 'b', samples: b }] } as TrendModel);
  expect(times).toEqual([0, .5, 1, 1.5, 2].map(count => count * minute));
  expect([a, b].map(item => valueAt(item, minute / 2))).toEqual([null, 7]);
  expect(nearest(times, minute * .7)).toBe(1);
  expect(nearest(times, minute * .75)).toBe(1);
  expect(nearest(times, -5)).toBe(0);
  expect(nearest(times, 9e9)).toBe(4);
});

it('uses round steps and labels that keep ticks apart', () => {
  expect(labels([32, 91], { threshold: 80 })).toEqual(['0', '25', '50', '75', '100']);
  expect(labels([0, 110])).toEqual(['0', '50', '100', '150']);
  expect(labels([99.82, 99.99], { domain: 'data' })).toEqual(['99.80', '99.85', '99.90', '99.95', '100.00']);
  expect(labels([-14.9, -12.4], { domain: 'data' })).toEqual(['-15', '-14', '-13', '-12']);
  expect(labels([-14.9, -12.4])).toEqual(['-15', '-10', '-5', '0']);
  expect(labels([15_000])).toEqual(['0', '5K', '10K', '15K']);
  expect(labels([1_000_000, 1_010_000], { domain: 'data' })).toEqual(['1M', '1.0025M', '1.005M', '1.0075M', '1.01M']);
  expect(labels([0, 0])).toEqual(['0.00', '0.25', '0.50', '0.75', '1.00']);
  expect(labels([99, 99], { domain: 'data' })).toEqual(['98.0', '98.5', '99.0', '99.5', '100.0']);
});

it('keeps a fixed domain and includes the threshold in an automatic one', () => {
  const data = { series: [{ label: 'a', samples: readings([5, 500]) }] };
  expect(valueAxis(data, { domain: [10, 95], threshold: 900 })).toMatchObject({ low: 10, high: 95, ticks: [25, 50, 75] });
  expect(valueAxis(data, { domain: 'data', threshold: 900 }).high).toBeGreaterThanOrEqual(900);
});

it('gives separate ticks for each size of counter', () => {
  const near = [2e16, 2 ** 53, Number.MAX_VALUE / 4, 1e-300, -(2 ** 60)].map(value => [value, value]);
  const pairs = [[2e16, 2e16 + 4], [2 ** 53 - 1, 2 ** 53], [0, Number.MAX_VALUE / 4], ...near];
  for (const domain of ['zero', 'data'] as const) for (const values of pairs) {
    const { low, high, ticks } = valueAxis({ series: [{ label: 'Octets', samples: readings(values) }] }, { domain });
    expect(low, String(values)).toBeLessThan(high);
    expect(ticks.length, String(values)).toBeLessThan(12);
    expect(new Set(ticks).size, String(values)).toBe(ticks.length);
    expect(ticks.every(Number.isFinite), String(values)).toBe(true);
  }
  const fixed = valueAxis({ series: [{ label: 'Octets', samples: readings([2e16]) }] }, { domain: [2e16, 2e16 + 4] });
  expect(fixed.ticks.length).toBeLessThan(12);
});

it('keeps spikes, gaps and isolated readings after decimation', () => {
  const values: (number | null)[] = Array.from({ length: 10_000 }, (_, i) => i % 7);
  values[4321] = 900;
  values[4322] = -900;
  for (let i = 6000; i < 6100; i++) values[i] = null;
  values[6050] = 5;
  const dense = readings(values, 1);
  const runs = decimate(dense, at => at / 10);
  expect(runs.map(run => [run[0], run.at(-1)])).toEqual([[0, 5999], [6050, 6050], [6100, 9999]]);
  const kept = runs.flat();
  expect(kept.length).toBeLessThanOrEqual(4 * 1000);
  expect(kept).toEqual(expect.arrayContaining([4321, 4322]));
  expect(kept).toEqual([...new Set(kept)].sort((a, b) => a - b));
  expect(decimate(readings([1, 2, null, 3]), at => at / minute * 20)).toEqual([[0, 1], [3]]);
  expect(decimate(readings([null, null]), at => at)).toEqual([]);
});

it('places round local times and labels that do not touch', () => {
  const start = Date.UTC(2026, 0, 15, 10, 7);
  const offset = zoneOffset(start, 'Asia/Kolkata');
  expect(offset).toBe(5.5 * 60 * minute);
  expect(zoneOffset(start)).toBe(0);
  expect(zoneOffset(start, 'America/New_York')).toBe(-5 * 60 * minute);
  expect(roundTimes(start, start + 180 * minute, 50 * minute, offset).map(at => new Date(at).toISOString().slice(11, 16)))
    .toEqual(['10:30', '11:30', '12:30']);
  expect(spacedTimes([0, 10, 60, 70, 100], at => at, 40)).toEqual([0, 60, 100]);
});

it('shows the date only when the interval passes midnight in the time zone', () => {
  const format = (startHour: number, hours: number, timeZone: string, step = 60 * minute) => {
    const start = Date.UTC(2026, 0, 15, startHour);
    const times = [start, start + step, start + hours * 60 * minute];
    return timeFormat({ start, end: times[2], times }, { timeZone }).format(start);
  };
  expect(format(20, 2, 'UTC')).toBe('20:00');
  expect(format(20, 5, 'UTC')).toMatch(/15 Jan.*20:00/);
  expect(format(20, 2, 'Asia/Tokyo')).toBe('05:00');
  expect(format(14, 2, 'Asia/Tokyo')).toMatch(/15 Jan.*23:00/);
  expect(format(20, 2, 'UTC', 5000)).toBe('20:00:00');
  expect(format(20, 24 * 365, 'UTC')).toMatch(/2026/);
});

it('loads in Node and registers nothing', async () => {
  expect(globalThis.HTMLElement).toBeUndefined();
  expect((await import('../src/trend.js')).SignalTrend).toBeTypeOf('function');
});

it('keeps the first registration and warns about a second copy', async () => {
  const { defineElement } = await import('../src/define-element.js');
  const registry = new Map<string, unknown>();
  const [first, second] = [class {}, class {}] as unknown as (typeof HTMLElement)[];
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.stubGlobal('customElements', {
    get: (name: string) => registry.get(name),
    define: (name: string, element: unknown) => registry.set(name, element),
  });
  defineElement('sg-x', first);
  defineElement('sg-x', first);
  expect(warn).not.toHaveBeenCalled();
  defineElement('sg-x', second);
  expect(registry.get('sg-x')).toBe(first);
  expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('sg-x: the page loads a second copy'));
  vi.unstubAllGlobals();
  warn.mockRestore();
});

it('prepares 10,000 samples for each of four series quickly', () => {
  const many: readonly Sample[] = readings(Array.from({ length: 10_000 }, (_, i) => i % 97));
  const model = { ...inputs, series: Array.from({ length: 4 }, (_, i) => ({ label: `s${i}`, samples: many })) };
  const start = performance.now();
  const data = readModel(model);
  valueAxis(data, model);
  for (const series of data.series) decimate(series.samples, at => at / minute / 10);
  expect(performance.now() - start).toBeLessThan(200);
});

it('stays under 6 KB for a page that loads it, after gzip', async () => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: { write: false, lib: { entry: new URL('../src/trend.ts', import.meta.url).pathname, formats: ['iife'], name: 'trend' } },
  });
  const [{ output }] = result as { output: { code: string }[] }[];
  expect(gzipSync(output[0].code).length).toBeLessThan(6 * 1024);
});
