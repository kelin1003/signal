import { formatValue } from '@signal/ui';
import type { ComponentProps, ReactNode } from 'react';
import type { MeasuredProps } from './feedback.js';
import { join } from './join.js';

export type MetricProps = Omit<ComponentProps<'dl'>, 'children'> & MeasuredProps & {
  /** The name of the measurement. For stale data, say "Last known latency". */
  label: ReactNode;
  /** The measurement, or null when there is no reading. */
  value: number | null;
  /** The unit, such as "ms". A missing value has no unit. */
  unit?: string;
  /** When the value was measured, such as "10:05 UTC". */
  time: ReactNode;
  /** The value is old, or its age is not known. Also say so in the label. */
  state?: 'stale' | 'unknown';
};

/** Present a measurement, its unit and its time. */
export function Metric({ label, value, unit, time, state, locale, missing, className, ...rest }: MetricProps) {
  const known = value !== null && Number.isFinite(value);
  return (
    <dl {...rest} className={join('sg-metric', className)} data-state={state}>
      <dt>{label}</dt>
      <dd><bdi>{formatValue(value, locale, missing)}{known && unit && ` ${unit}`}</bdi></dd>
      <dd>{time}</dd>
    </dl>
  );
}

export type TableProps = ComponentProps<'table'> & {
  /** The name of the data set, with its time or unit when that applies to all rows. */
  caption: ReactNode;
  /** Keep the caption for screen readers only, when a heading next to the table gives the same text. */
  hideCaption?: boolean;
  /** Native thead, tbody and tfoot elements. */
  children: ReactNode;
};

/** Compare records in rows and columns. */
export function Table({ caption, hideCaption = false, className, children, ...rest }: TableProps) {
  return (
    <table {...rest} className={join('sg-table', className)}>
      <caption className={hideCaption ? 'sg-visually-hidden' : undefined}>{caption}</caption>
      {children}
    </table>
  );
}

export type TableScrollProps = Omit<ComponentProps<'div'>, 'aria-label'> & {
  /** The accessible name of the scroll region. */
  label: string;
};

/** Let a wide or long table scroll without the page. The keyboard can scroll it too. */
export function TableScroll({ label, className, ...rest }: TableScrollProps) {
  return <div role="region" tabIndex={0} {...rest} aria-label={label} className={join('sg-table-scroll', className)} />;
}
