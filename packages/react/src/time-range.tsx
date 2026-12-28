'use client';

import { bindTimeRange, type TimeRange, type TimeRangeControl, type TimeRangeProblem } from '@signal/ui';
import { useEffect, useId, useReducer, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { controlOf, HelpText, type FieldText } from './field.js';
import { join } from './join.js';
import { useLatest, useSharedRef } from './refs.js';

export type TimeRangePreset = Readonly<{
  /** The length of the period. It ends at nowMs. */
  minutes: number;
  /** The text of the button, such as "15 min". */
  label: string;
}>;

export type TimeRangeFieldMessages = Readonly<Record<TimeRangeProblem, string> & {
  /** The accessible name of the group of presets. */
  presets: string;
  start: string;
  end: string;
  /** The text of the button that applies the two times. */
  apply: string;
}>;

export type TimeRangeFieldProps = Omit<ComponentProps<'fieldset'>, 'children' | 'defaultValue'> & Pick<FieldText, 'help' | 'error'> & {
  /** The visible name of the group. */
  label: ReactNode;
  /** The name of the start in the form data. The form sends a time in UTC, such as 2026-01-15T09:05. */
  startName?: string;
  /** The name of the end in the form data. */
  endName?: string;
  /** The form needs a start and an end. */
  required?: boolean;
  /** The time of the newest evidence. Presets end here. */
  nowMs: number;
  /** The longest range that the data source can return. */
  maxMs?: number;
  /** The range, or null, when your state holds it. */
  value?: TimeRange | null;
  /** The first range, when Signal holds the range. */
  defaultValue?: TimeRange | null;
  /**
   * Runs with a valid range that the operator applies, and when a new nowMs moves the active preset. After a form reset it
   * runs with the first range, or with null, but only when Signal holds the range. When your state holds it, set the range
   * again in onReset of the form.
   */
  onValueChange?: (range: TimeRange | null) => void;
  /**
   * The buttons for a fixed period. An empty array removes them.
   * @default 15 minutes, 1 hour, 6 hours and 24 hours
   */
  presets?: readonly TimeRangePreset[];
  /** The texts for a page that is not in English. */
  messages?: Partial<TimeRangeFieldMessages>;
};

const same = (one?: TimeRange | null, two?: TimeRange | null) => one?.startMs === two?.startMs && one?.endMs === two?.endMs;

const defaultPresets: readonly TimeRangePreset[] = [
  { minutes: 15, label: '15 min' },
  { minutes: 60, label: '1 h' },
  { minutes: 360, label: '6 h' },
  { minutes: 1440, label: '24 h' },
];

/** Choose the period of a query. All times are UTC, so a clock change cannot move the range. */
export function TimeRangeField(props: TimeRangeFieldProps) {
  const {
    label, help, error, startName, endName, required, nowMs, maxMs, value, defaultValue, onValueChange,
    presets = defaultPresets, messages, className, ref, ...rest
  } = props;
  const automatic = useId();
  const id = rest.id ?? automatic;
  const root = useRef<HTMLFieldSetElement>(null);
  const shared = useSharedRef(root, ref);
  const control = useRef<TimeRangeControl>(null);
  const latest = useLatest(props);
  const [first] = useState({ nowMs, value: value ?? defaultValue ?? null });
  // The range and the time of the last binding, because Activity can disconnect the control.
  const kept = useRef(first);
  const [changes, countChange] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const { maxMs, messages } = latest.current;
    const bound = bindTimeRange(root.current!, {
      // The binding keeps its first range for a form reset.
      ...first, maxMs, messages,
      onChange(range) {
        latest.current.onValueChange?.(range);
        // Return to the value of the owner when the owner did not accept the change.
        countChange();
      },
    });
    bound.update(kept.current);
    control.current = bound;
    return () => {
      control.current = null;
      kept.current = { ...kept.current, value: bound.value() };
      bound.dispose();
    };
  }, [first, latest]);

  const owned = value !== undefined;
  const startMs = value?.startMs;
  const endMs = value?.endMs;
  useEffect(() => {
    const { value, nowMs } = latest.current;
    // The owner can change the value and nowMs together. Then the preset must not move the new value.
    if (value !== undefined && !same(value, control.current!.value())) control.current!.update({ value, nowMs });
  }, [latest, startMs, endMs, changes]);
  // The control must also know when a preset button comes or goes, and when the form needs a range.
  const minutes = presets.map(preset => preset.minutes).join();
  useEffect(() => {
    const before = control.current!.value();
    control.current!.update({ nowMs, maxMs, messages, keepOnReset: owned });
    kept.current = { ...kept.current, nowMs };
    const range = control.current!.value();
    if (!range || same(before, range)) return;
    latest.current.onValueChange?.(range);
    countChange();
  }, [latest, nowMs, maxMs, messages, minutes, required, owned]);

  const { 'aria-describedby': text, 'aria-invalid': invalid } = controlOf(id, help, error);
  // The help belongs to the group. An error belongs to the two fields, because a group cannot be invalid.
  const field = {
    className: 'sg-input', type: 'datetime-local', form: rest.form, required,
    'aria-describedby': error ? text : undefined, 'aria-invalid': invalid,
  };
  return (
    <fieldset {...rest} ref={shared} className={join('sg-time-range', className)}
      aria-describedby={join(error ? undefined : text, rest['aria-describedby'])}>
      <legend>{label}</legend>
      {presets.length > 0 && (
        <div className="sg-button-group" role="group" aria-label={messages?.presets ?? 'Recent periods'} data-layout="segmented">
          {presets.map(preset => (
            <button type="button" className="sg-button" data-minutes={preset.minutes} key={preset.minutes}>{preset.label}</button>
          ))}
        </div>
      )}
      <label className="sg-field">{messages?.start ?? 'Start (UTC)'}
        <input {...field} name={startName} />
      </label>
      <label className="sg-field">{messages?.end ?? 'End (UTC)'}
        <input {...field} name={endName} />
      </label>
      <button type="button" className="sg-button" data-apply="">{messages?.apply ?? 'Apply'}</button>
      <p className="sg-time-range-problem" role="alert" />
      <HelpText id={id} help={help} error={error} />
    </fieldset>
  );
}
