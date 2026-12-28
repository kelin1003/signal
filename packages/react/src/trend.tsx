'use client';

import type { TrendModel, TrendSelection } from '@signal/ui';
import '@signal/ui/trend';
import type { SignalTrend } from '@signal/ui/trend';
import { useLayoutEffect, useRef } from 'react';
import { useElementEvents } from './element.js';
import type { TrendElementProps } from './jsx.js';
import { useSharedRef } from './refs.js';

export type { TopologyElementProps, TrendElementProps } from './jsx.js';

export type TrendProps = Omit<
  TrendElementProps,
  'children' | 'onError' | 'onSelect' | `onsg-${string}` | 'model' | 'selectedAt'
> & {
  /** Keep the same object while the data stays the same. */
  model: TrendModel;
  /** The time of the selected reading, when your state holds it. Null follows the newest reading. */
  selectedAt?: number | null;
  /** Runs when the operator selects a reading. */
  onSelect?: (selection: TrendSelection) => void;
  /** Runs when the model is not valid. The chart then shows a message. */
  onError?: (error: Error) => void;
};

/**
 * Inspect readings over time, with a gap for each missing period. Put a caption and a table with
 * the same readings next to it, because the chart needs scripts.
 */
export function Trend({ model, selectedAt, onSelect, onError, ref, ...rest }: TrendProps) {
  const chart = useRef<SignalTrend>(null);
  const shared = useSharedRef(chart, ref);
  const changes = useElementEvents<TrendSelection>(chart, 'sg-trend', { onSelect, onError });
  // An effect also sets the objects after hydration, where the server markup cannot carry them.
  useLayoutEffect(() => { chart.current!.model = model; }, [model]);
  useLayoutEffect(() => {
    if (selectedAt !== undefined) chart.current!.selectedAt = selectedAt;
  }, [selectedAt, model, changes]);
  return <sg-trend {...rest} ref={shared} />;
}
