'use client';

import type { TopologyModel, TopologySelection } from '@signal/ui';
import '@signal/ui/topology';
import type { SignalTopology } from '@signal/ui/topology';
import { useLayoutEffect, useRef } from 'react';
import { useElementEvents } from './element.js';
import type { TopologyElementProps } from './jsx.js';
import { useSharedRef } from './refs.js';

export type { TopologyElementProps, TrendElementProps } from './jsx.js';

export type TopologyProps = Omit<
  TopologyElementProps,
  'children' | 'onError' | 'onSelect' | `onsg-${string}` | 'model' | 'selected'
> & {
  /** Keep the same object while the data stays the same. */
  model: TopologyModel;
  /** The id of the selected node, or null, when your state holds it. */
  selected?: string | null;
  /** Runs when the operator selects a node. */
  onSelect?: (selection: TopologySelection) => void;
  /** Runs when the model is not valid. The map then shows a message. */
  onError?: (error: Error) => void;
};

/**
 * Show how sites and links depend on each other. Put a list or a table with the same states
 * next to it, because the map needs scripts.
 */
export function Topology({ model, selected, onSelect, onError, ref, ...rest }: TopologyProps) {
  const map = useRef<SignalTopology>(null);
  const shared = useSharedRef(map, ref);
  const changes = useElementEvents<TopologySelection>(map, 'sg-topology', { onSelect, onError });
  // An effect also sets the objects after hydration, where the server markup cannot carry them.
  useLayoutEffect(() => { map.current!.model = model; }, [model]);
  useLayoutEffect(() => {
    if (selected !== undefined) map.current!.selected = selected;
  }, [selected, model, changes]);
  return <sg-topology {...rest} ref={shared} />;
}
