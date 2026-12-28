'use client';

import { useLayoutEffect, useReducer, type RefObject } from 'react';
import { useLatest } from './refs.js';

type Handlers<Selection> = {
  onSelect?: (selection: Selection) => void;
  onError?: (error: Error) => void;
};

/**
 * Connect the events of a Signal element. Call it before the effect that sets the model, because
 * the element reports a bad model at once. The result changes after each selection of the operator.
 */
export function useElementEvents<Selection>(
  element: RefObject<HTMLElement | null>,
  name: 'sg-trend' | 'sg-topology',
  handlers: Handlers<Selection>,
): number {
  const latest = useLatest(handlers);
  const [changes, countChange] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    element.current!.addEventListener(`${name}-select`, event => {
      latest.current.onSelect?.((event as CustomEvent<Selection>).detail);
      countChange();
    }, { signal });
    element.current!.addEventListener(`${name}-error`, event => {
      latest.current.onError?.((event as CustomEvent<Error>).detail);
    }, { signal });
    return () => controller.abort();
  }, [element, name, latest]);
  return changes;
}
