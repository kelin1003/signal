import { describe, expect, it } from 'vitest';
import { formatValue, sortRows } from '../src/index.js';

describe('native pattern helpers', () => {
  it('distinguishes missing and invalid data from real zero', () => {
    expect(formatValue(null)).toBe('Missing');
    expect(formatValue(NaN)).toBe('Missing');
    expect(formatValue(0)).toBe('0');
    expect(formatValue(1.25, 'de-DE')).toBe('1,25');
  });

  it('preserves the source, keeps ties stable and sorts missing values last', () => {
    const rows = Object.freeze([null, 50, 0, 100, null]);
    expect(sortRows(rows, n => n, 'ascending')).toEqual([0, 50, 100, null, null]);
    expect(sortRows(rows, n => n, 'descending')).toEqual([100, 50, 0, null, null]);
    const failed = [Number('Missing'), 50, undefined, Infinity, 0].map(value => ({ value }));
    const values = (direction: 'ascending' | 'descending') => sortRows(failed, row => row.value, direction).map(row => row.value);
    expect(values('ascending')).toEqual([0, 50, NaN, undefined, Infinity]);
    expect(values('descending')).toEqual([50, 0, NaN, undefined, Infinity]);
    const names = ['Site 10', 'Site 02', 'Site 2'];
    expect(sortRows(names, n => n, 'ascending')).toEqual(['Site 02', 'Site 2', 'Site 10']);
  });
});
