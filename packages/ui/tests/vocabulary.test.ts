import { describe, expect, it } from 'vitest';
import { compareSeverity, networkStates, severities, stateTone, type AlarmSeverity } from '../src/index.js';

describe('network vocabulary', () => {
  it('never shows old, absent or unknown evidence as a success', () => {
    for (const state of ['stale', 'unknown', 'suppressed', '', 'OK?', 'toString', '__proto__']) {
      expect(stateTone(state), state).toBe('neutral');
    }
    expect(Object.entries(networkStates).filter(([, tone]) => tone === 'success').map(([state]) => state))
      .toEqual(['normal', 'cleared']);
  });

  it('accepts the state names of a source in any case', () => {
    expect(stateTone('Warning')).toBe('warning');
    expect(stateTone('CRITICAL')).toBe('danger');
  });

  it('sorts alarms from the highest severity to the lowest', () => {
    const alarms: AlarmSeverity[] = ['cleared', 'warning', 'critical', 'indeterminate', 'major', 'minor'];
    expect(alarms.sort(compareSeverity)).toEqual([...severities]);
  });

  it('ranks a severity from a feed in any case, and a word that X.733 does not have as indeterminate', () => {
    const alarms = ['cleared', 'MAJOR', 'catastrophic', 'Critical', 'warning'] as AlarmSeverity[];
    expect(alarms.sort(compareSeverity)).toEqual(['Critical', 'MAJOR', 'warning', 'catastrophic', 'cleared']);
    expect(compareSeverity('catastrophic' as AlarmSeverity, 'indeterminate')).toBe(0);
  });
});
