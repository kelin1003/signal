'use client';

import {
  bindCombobox, type ComboboxControl, type ComboboxMessages, type ComboboxOption, type ComboboxStatus,
} from '@signal/ui';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { controlOf, describe, HelpText, type FieldText } from './field.js';
import { join } from './join.js';
import { useLatest } from './refs.js';

export type ComboboxProps =
  Omit<ComponentProps<'input'>, 'children' | 'defaultValue' | 'list' | 'role' | 'size' | 'type' | 'value'>
  & Omit<FieldText, 'label'> & {
    /** The visible name of the control. */
    label: string;
    /** All options, or the answer of the server when you supply onQuery. Keep the same array while the data stays the same. */
    options: readonly ComboboxOption[];
    /** The value of the selected option, or null, when your state holds it. */
    value?: string | null;
    /** The value of the first selected option, when Signal holds the selection. */
    defaultValue?: string | null;
    /**
     * Runs with the selected option, or with null after the operator clears the field. After a form reset it runs only when
     * Signal holds the selection. When your state holds it, set the value again in onReset of the form.
     */
    onValueChange?: (option: ComboboxOption | null) => void;
    /** Search on a server. Signal then shows the options as you supply them. It aborts the signal when a newer query starts. */
    onQuery?: (query: string, signal: AbortSignal) => void;
    /**
     * The condition of a request for options.
     * @default 'ready'
     */
    status?: ComboboxStatus;
    /** The language of the search. Without it, Signal uses the nearest lang attribute. */
    locale?: string;
    /** The texts for a page that is not in English. */
    messages?: Partial<ComboboxMessages>;
  };

/** Choose one option from a long list by typing. A form receives the value of the option, not its text. */
export function Combobox(props: ComboboxProps) {
  const {
    label, hideLabel = false, help, error, options, value, defaultValue, onValueChange, onQuery, status = 'ready',
    locale, messages, name, className, ...rest
  } = props;
  const automatic = useId();
  const id = rest.id ?? automatic;
  const root = useRef<HTMLDivElement>(null);
  const control = useRef<ComboboxControl>(null);
  const latest = useLatest(props);
  const [initial] = useState(() => {
    const first = value ?? defaultValue ?? null;
    return { value: first, option: options.find(option => option.value === first) };
  });
  // React writes the hidden field again in each render, so it must know the last selection.
  const [held, hold] = useState<Readonly<{ value: string | null }>>(initial);
  // The option of the last binding, because Activity can disconnect the control.
  const kept = useRef<ComboboxOption | null>(undefined);
  const search = Boolean(onQuery);
  const owned = value !== undefined;

  useEffect(() => {
    const { options, status, locale, messages, value } = latest.current;
    const element = root.current!;
    const bound = bindCombobox(element, {
      // The binding keeps its first value for a form reset. The options can change before Activity connects it again.
      options: initial.option ? [initial.option] : options,
      value: initial.value,
      keepOnReset: owned,
      status, locale, messages,
      onChange(option) {
        latest.current.onValueChange?.(option);
        // A new object also returns to the value of the owner when the owner did not accept the change.
        hold({ value: option?.value ?? null });
      },
      onQuery: search ? (query, signal) => latest.current.onQuery?.(query, signal) : undefined,
    });
    const last = kept.current;
    if (value === undefined ? last !== undefined : last?.value === value) {
      bound.update({ options: last ? [last] : [], value: last?.value ?? null });
    }
    bound.update({ options });
    control.current = bound;
    return () => {
      control.current = null;
      const selected = bound.value();
      const label = element.querySelector<HTMLInputElement>('[role="combobox"]')!.value;
      kept.current = selected === null ? null : { value: selected, label };
      bound.dispose();
    };
  }, [initial, latest, search, owned]);

  useEffect(() => {
    // Read the messages here only. A new object in each render must not change the list.
    const { messages } = latest.current;
    control.current!.update({ options, status, locale, messages });
  }, [latest, options, status, locale]);
  useEffect(() => {
    if (value !== undefined) control.current!.update({ value });
  }, [value, held]);
  // A render can come before the end of a form reset, and React then writes the old value again. This call ends the reset.
  useLayoutEffect(() => { control.current?.value(); });

  return (
    <div className="sg-combobox sg-field" ref={root}>
      <label htmlFor={id} className={hideLabel ? 'sg-visually-hidden' : undefined}>{label}</label>
      <input
        autoComplete="off"
        {...rest}
        {...describe(controlOf(id, help, error), rest)}
        type="text"
        role="combobox"
        className={join('sg-input', className)}
        aria-controls={`${id}-list`}
        aria-expanded="false"
        aria-autocomplete="list"
        defaultValue={initial.option?.label}
      />
      <ul role="listbox" className="sg-listbox" id={`${id}-list`} aria-label={label} popover="manual" />
      {name && <input type="hidden" name={name} form={rest.form} disabled={rest.disabled}
        value={(value === undefined ? held.value : value) ?? ''} />}
      <span role="status" className="sg-visually-hidden" />
      <HelpText id={id} help={help} error={error} />
    </div>
  );
}
