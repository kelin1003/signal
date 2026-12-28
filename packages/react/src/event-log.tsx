'use client';

import { bindEventLog, type EventLogControl, type EventLogSettings, type LogEntry } from '@signal/ui';
import { useEffect, useRef, type ComponentProps } from 'react';
import { join } from './join.js';
import { useLatest, useSharedRef } from './refs.js';

export type EventLogProps = Omit<ComponentProps<'div'>, 'aria-label' | 'children'> & EventLogSettings & {
  /** The accessible name of the log. */
  label: string;
  /** All entries, from the oldest to the newest. Each entry keeps its id and its content. */
  entries: readonly LogEntry[];
};

/** Follow events as they arrive. The log stops when the operator scrolls back. */
export function EventLog(props: EventLogProps) {
  const { label, entries, limit, locale, timeZone, messages, className, ref, ...rest } = props;
  const root = useRef<HTMLDivElement>(null);
  const shared = useSharedRef(root, ref);
  const control = useRef<EventLogControl>(null);
  const newest = useRef<string>(null);
  const latest = useLatest(props);

  useEffect(() => {
    // Read the messages here only. A new object in each render must not reset the log.
    const { messages } = latest.current;
    const bound = bindEventLog(root.current!, { limit, locale, timeZone, messages });
    control.current = bound;
    return () => {
      control.current = null;
      newest.current = null;
      bound.clear();
      bound.dispose();
    };
  }, [latest, limit, locale, timeZone]);

  useEffect(() => {
    // Another filter or source gives a list without the newest entry on the screen.
    if (newest.current !== null && !entries.some(entry => entry.id === newest.current)) control.current!.clear();
    control.current!.append(entries);
    newest.current = entries.at(-1)?.id ?? null;
  }, [entries, limit, locale, timeZone]);

  return (
    <div {...rest} ref={shared} className={join('sg-log', className)} role="group" aria-label={label}>
      <div role="log" tabIndex={0} aria-label={label}><ol /></div>
      <button type="button" className="sg-button" data-follow="" hidden />
    </div>
  );
}
