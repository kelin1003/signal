'use client';

import { useCallback, useLayoutEffect, useRef, useState, type Ref, type RefObject } from 'react';

/** Give one element to the ref of the caller and to a ref of the component. */
export function useSharedRef<T>(own: RefObject<T | null>, given: Ref<T> | undefined) {
  return useCallback((element: T | null) => {
    own.current = element;
    if (typeof given !== 'function') {
      if (given) given.current = element;
      return () => {
        own.current = null;
        if (given) given.current = null;
      };
    }
    const cleanup = given(element);
    return () => {
      own.current = null;
      if (typeof cleanup === 'function') cleanup();
      else given(null);
    };
  }, [own, given]);
}

/** Read the newest props in a listener that stays bound between renders. */
export function useLatest<T>(value: T): RefObject<T> {
  const latest = useRef(value);
  // A layout effect runs before the effects that call the helpers, so they see this value.
  useLayoutEffect(() => { latest.current = value; });
  return latest;
}

/**
 * Run a function after the reset of a form. Give the ref that it returns to each input that belongs to the state.
 * A page can render during the event, before the browser resets the inputs, or after it.
 */
export function useFormReset(run: () => void) {
  const latest = useLatest(run);
  const [form] = useState(() => {
    const inputs = new Set<HTMLInputElement>();
    const roots = new Set<Node>();
    /** The form of the inputs that a filter removed. */
    let known: HTMLFormElement | null = null;
    let events: Event[] = [];

    function end() {
      if (!events.length || events.at(-1)!.eventPhase) return;
      const reset = events.some(event => !event.defaultPrevented);
      events = [];
      if (reset) latest.current();
    }
    function hear(event: Event) {
      const forms = inputs.size ? [...inputs].map(input => input.form) : [known];
      if (events.includes(event) || !forms.includes(event.target as HTMLFormElement)) return;
      events.push(event);
      // The browser resets the inputs after this event, and a later listener can prevent that.
      setTimeout(end);
    }
    return {
      end,
      track(input: HTMLInputElement | null) {
        if (!input) return;
        // A reset event does not leave its shadow root. The capture phase comes before a listener that removes the inputs.
        const root = input.getRootNode();
        root.addEventListener('reset', hear, true);
        roots.add(root);
        inputs.add(input);
        return () => {
          known = input.form;
          inputs.delete(input);
        };
      },
      stop() {
        for (const root of roots) root.removeEventListener('reset', hear, true);
        events = [];
      },
    };
  });
  useLayoutEffect(() => form.stop, [form]);
  useLayoutEffect(form.end);
  return form.track;
}
