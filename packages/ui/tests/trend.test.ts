import { expect, it } from 'vitest';
import { getInterval } from '../src/plot.js';

const inputs = { threshold: 80, unit: 'ms', label: 'Latency' };
const samples = [{ atMs: 0, value: 0 }, { atMs: 60_000, value: null }];

it('respects the requested time window, including trailing missing periods', () => {
  expect(getInterval({ ...inputs, samples })).toEqual({ start: 0, end: 60_000 });
  const interval = { startMs: -60_000, endMs: 180_000 };
  expect(getInterval({ ...inputs, samples, interval })).toEqual({ start: -60_000, end: 180_000 });
  expect(getInterval({ ...inputs, samples: [], interval })).toEqual({ start: -60_000, end: 180_000 });
});

it('rejects ambiguous or invalid series instead of connecting unrelated points', () => {
  for (const invalid of [
    [...samples].reverse(),
    [...samples, samples[1]],
    [{ atMs: NaN, value: 1 }],
    [{ atMs: 0, value: Infinity }],
  ]) {
    expect(() => getInterval({ ...inputs, samples: invalid })).toThrow(TypeError);
  }
  expect(() => getInterval({ ...inputs, samples, interval: { startMs: 0, endMs: 10 } })).toThrow();
});
