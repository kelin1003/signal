export type Tone = 'neutral' | 'warning' | 'success' | 'info' | 'danger';

/**
 * Health, evidence and alarm states with one fixed tone each. The styles read the
 * same names from data-state, so static HTML and applications show the same result.
 */
export const networkStates = {
  normal: 'success',
  warning: 'warning',
  critical: 'danger',
  stale: 'neutral',
  unknown: 'neutral',
  maintenance: 'info',
  acknowledged: 'info',
  suppressed: 'neutral',
  cleared: 'success',
} as const satisfies Record<string, Tone>;
export type NetworkState = keyof typeof networkStates;

/** Find a state from a feed, in any letter case. A name that Signal does not know is unknown, never normal. */
export function knownState(state: string): NetworkState {
  const name = String(state).toLowerCase();
  return Object.hasOwn(networkStates, name) ? name as NetworkState : 'unknown';
}

/** Return the tone of a state. A state that Signal does not know is neutral, never a success. */
export function stateTone(state: string): Tone {
  return networkStates[knownState(state)];
}

/** Perceived severity from ITU-T X.733, from the highest rank to the lowest. */
export const severities = ['critical', 'major', 'minor', 'warning', 'indeterminate', 'cleared'] as const;
export type AlarmSeverity = (typeof severities)[number];

/** Find a severity from a feed, in any letter case. The result is undefined for a name that X.733 does not have. */
export function knownSeverity(severity: string): AlarmSeverity | undefined {
  return severities.find(name => name === String(severity).toLowerCase());
}

/**
 * Order two severities for Array.sort, with the highest rank first. A name that X.733 does not have
 * gets the rank of indeterminate, because nobody knows how severe it is.
 */
export function compareSeverity(a: AlarmSeverity, b: AlarmSeverity): number {
  const rank = (severity: string) => severities.indexOf(knownSeverity(severity) ?? 'indeterminate');
  return rank(a) - rank(b);
}
