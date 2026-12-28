import type { Sample } from './values.js';

export type TrendSeries = Readonly<{
  /** The name in the legend and in each reading. */
  label: string;
  /** Sorted, unique observations. Include null for each missing period. */
  samples: readonly Sample[];
}>;

/** Text for a page that is not in English. */
export type TrendMessages = Readonly<{
  /** The word for a reading without a value. */
  missing: string;
  /** The word before the value of the limit. */
  threshold: string;
  /** The name of the button to the reading before. */
  previous: string;
  /** The name of the button to the reading after. */
  next: string;
  /** The accessible name of the reading control. */
  inspect(label: string): string;
  /** Shown when no series has a value. The parameter is the formatted period. */
  empty(period: string): string;
  /** Shown instead of the chart for an incorrect model. The console and sg-trend-error give the cause. */
  invalid: string;
}>;

type TrendBase = Readonly<{
  /** What the chart measures, such as "North 07 latency". It is also the accessible name. */
  label: string;
  /** The unit of all values, such as "ms". */
  unit: string;
  /** The limit that the values are compared with. The chart shows no limit without it. */
  threshold?: number;
  /**
   * The value axis. "zero" includes zero and is the default. "data" fits the readings, for units
   * such as dBm where zero has no meaning. A pair keeps the axis fixed while the data changes.
   */
  domain?: 'zero' | 'data' | readonly [low: number, high: number];
  /** The language of the numbers and the times. */
  locale?: string;
  /** The IANA name of the time zone. The default is UTC. */
  timeZone?: string;
  /** The period of the query. Without it, the chart starts at the first sample and ends at the last one. */
  interval?: Readonly<{ startMs: number; endMs: number }>;
  /** The texts for a page that is not in English. */
  messages?: Partial<TrendMessages>;
}>;

/** Supply samples for one series, or up to four series with the same unit. */
export type TrendModel = TrendBase & (
  | Readonly<{
    /** Sorted, unique observations. Include null for each missing period. */
    samples: readonly Sample[];
    series?: never;
  }>
  | Readonly<{
    /** One to four series with the same unit. */
    series: readonly TrendSeries[];
    samples?: never;
  }>
);

/** The reading that the operator selected. The values follow the order of the series. */
export type TrendSelection = Readonly<{ atMs: number; values: readonly (number | null)[] }>;
