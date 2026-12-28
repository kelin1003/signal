import { describe, expect, it } from 'vitest';
import { checkTimeRange, fromUtcInput, rowWindow, toUtcInput } from '../src/index.js';

describe('rowWindow', () => {
  const view = { scrollTop: 0, height: 400, rowHeight: 40, count: 10_000 };

  it('renders the visible rows and the overscan', () => {
    expect(rowWindow(view)).toEqual({ start: 0, end: 19, before: 0, after: 9981 * 40 });
    expect(rowWindow({ ...view, scrollTop: 40_010 })).toEqual({ start: 992, end: 1019, before: 992 * 40, after: 8981 * 40 });
    expect(rowWindow({ ...view, scrollTop: 40_010, overscan: 0 })).toMatchObject({ start: 1000, end: 1011 });
  });

  it('keeps the total height for each position', () => {
    for (let scrollTop = -200; scrollTop < 401_000; scrollTop += 3331) {
      const { start, end, before, after } = rowWindow({ ...view, scrollTop });
      expect(before + (end - start) * view.rowHeight + after).toBe(400_000);
    }
  });

  it('shows the last rows when the position is after the end', () => {
    expect(rowWindow({ ...view, scrollTop: 9e9 })).toMatchObject({ end: 10_000, after: 0 });
    expect(rowWindow({ ...view, scrollTop: 9e9, count: 3 })).toEqual({ start: 0, end: 3, before: 0, after: 0 });
    expect(rowWindow({ ...view, count: 0 })).toEqual({ start: 0, end: 0, before: 0, after: 0 });
  });

  it('refuses a row without a height', () => {
    expect(() => rowWindow({ ...view, rowHeight: 0 })).toThrow('rowWindow: rowHeight is 0.');
    expect(() => rowWindow({ ...view, rowHeight: NaN })).toThrow(RangeError);
  });
});

describe('time range', () => {
  const nowMs = Date.UTC(2026, 0, 15, 10, 5);
  const hour = 3_600_000;

  it('finds the first problem', () => {
    const limits = { nowMs, maxMs: 24 * hour };
    expect(checkTimeRange(nowMs - hour, nowMs, limits)).toBeNull();
    expect(checkTimeRange(nowMs - 24 * hour, nowMs, limits)).toBeNull();
    expect(checkTimeRange(null, nowMs, limits)).toBe('incomplete');
    expect(checkTimeRange(NaN, nowMs, limits)).toBe('incomplete');
    expect(checkTimeRange(nowMs, nowMs, limits)).toBe('reversed');
    expect(checkTimeRange(nowMs - hour, nowMs + 1, limits)).toBe('future');
    expect(checkTimeRange(nowMs - 25 * hour, nowMs, limits)).toBe('too-long');
    expect(checkTimeRange(0, nowMs, { nowMs })).toBeNull();
  });

  it('reads and writes UTC', () => {
    expect(toUtcInput(nowMs + 59_999)).toBe('2026-01-15T10:05');
    expect(fromUtcInput('2026-01-15T10:05')).toBe(nowMs);
    expect(fromUtcInput('2026-01-15T10:05:30')).toBe(nowMs + 30_000);
    // This local time does not exist in New York.
    expect(fromUtcInput('2026-03-08T02:30')).toBe(Date.UTC(2026, 2, 8, 2, 30));
  });

  it('does not guess a value', () => {
    for (const value of ['', '2026-01-15', '10:05', '2026-02-31T10:00', '2026-01-15T25:00', '2026-01-15T24:00', '2026-01-15T10:05Z']) {
      expect(fromUtcInput(value), value).toBeNull();
    }
  });
});
