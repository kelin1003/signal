import { formatValue, type AlarmSeverity } from '@signal/ui';
import type { ComponentProps, ReactNode } from 'react';
import { join } from './join.js';
import type { StateOrTone } from './vocabulary.js';

export type StatusProps = ComponentProps<'span'> & StateOrTone & {
  /** The name of the state. Color and shape alone do not tell it. */
  children: ReactNode;
};

/** Show a state that your rules decided. Signal does not calculate health. */
export function Status({ state, tone, className, ...rest }: StatusProps) {
  return <span {...rest} className={join('sg-status', className)} data-state={state} data-tone={tone} />;
}

const severityNames: Record<AlarmSeverity, string> = {
  critical: 'Critical',
  major: 'Major',
  minor: 'Minor',
  warning: 'Warning',
  indeterminate: 'Indeterminate',
  cleared: 'Cleared',
};

export type SeverityProps = ComponentProps<'span'> & {
  /** The rank from ITU-T X.733. */
  severity: AlarmSeverity;
  /** The name of the severity for a page that is not in English. */
  children?: ReactNode;
};

/** Show the perceived severity of an alarm. */
export function Severity({ severity, className, children = severityNames[severity], ...rest }: SeverityProps) {
  return <span {...rest} className={join('sg-severity', className)} data-severity={severity}>{children}</span>;
}

export type MeasuredProps = {
  /**
   * The language of the number format. It does not follow the browser, so that server and client agree.
   * @default 'en'
   */
  locale?: string;
  /** The text for a value that is null. */
  missing?: string;
};

export type BadgeProps = Omit<ComponentProps<'span'>, 'children'> & MeasuredProps & {
  /** The count, or null when the count is not known. */
  value: number | null;
};

/** Attach a count to a label. */
export function Badge({ value, locale, missing, className, ...rest }: BadgeProps) {
  return <span {...rest} className={join('sg-badge', className)}>{formatValue(value, locale, missing)}</span>;
}

export type NoticeProps = ComponentProps<'div'> & StateOrTone & {
  /** The fact, its time and the next step. Put the fact in a strong element. */
  children: ReactNode;
};

/** Explain what changed and what the reader can do. It is not a live region. */
export function Notice({ state, tone, className, ...rest }: NoticeProps) {
  return <div {...rest} className={join('sg-notice', className)} data-state={state} data-tone={tone} />;
}

export type EmptyStateProps = Omit<ComponentProps<'div'>, 'title'> & {
  /** What is empty, such as "No matching sites". */
  title: ReactNode;
  /** The reason, in one or two sentences of text. */
  children: ReactNode;
  /** One button or link that helps. */
  action?: ReactNode;
};

/** Explain why a view contains no records. */
export function EmptyState({ title, children, action, className, ...rest }: EmptyStateProps) {
  return (
    <div {...rest} className={join('sg-empty-state', className)}>
      <strong>{title}</strong>
      <p>{children}</p>
      {action}
    </div>
  );
}

export type ProgressProps = Omit<ComponentProps<'progress'>, 'children' | 'value' | 'max'> & MeasuredProps & {
  /** The task that is in progress. */
  label: ReactNode;
  /** The completed part, or null when it is not known. */
  value: number | null;
  /**
   * The value of a completed task.
   * @default 100
   */
  max?: number;
};

/** Show the completion of a bounded task. */
export function Progress({ label, value, max = 100, locale = 'en', missing, className, ...rest }: ProgressProps) {
  const known = value !== null && Number.isFinite(value);
  const text = known
    ? new Intl.NumberFormat(locale, { style: 'percent' }).format(value / max)
    : formatValue(null, locale, missing);
  return (
    <label className="sg-progress">{label} · {text}
      <progress {...rest} className={className} value={known ? value : undefined} max={max}>{text}</progress>
    </label>
  );
}

export type SkeletonProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The message for all readers, such as "Loading site summary…". */
  label: ReactNode;
  /**
   * The number of lines that the content will have.
   * @default 2
   */
  lines?: number;
};

/** Reserve space while the first data loads. */
export function Skeleton({ label, lines = 2, ...rest }: SkeletonProps) {
  return (
    <>
      <p role="status">{label}</p>
      <div {...rest} aria-busy="true">
        {Array.from({ length: lines }, (_, line) => <span className="sg-skeleton" aria-hidden="true" key={line} />)}
      </div>
    </>
  );
}

export type SpinnerProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The work that is in progress. */
  label: ReactNode;
};

/** Show that work is in progress. Put it in an element with role="status" that exists before the work starts. */
export function Spinner({ label, className, ...rest }: SpinnerProps) {
  return <span {...rest} className={join('sg-spinner', className)}>{label}</span>;
}
