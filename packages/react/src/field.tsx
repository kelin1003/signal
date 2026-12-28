'use client';

import { useId, useRef, type ComponentProps, type FormEvent, type ReactNode } from 'react';
import { join } from './join.js';
import { useSharedRef } from './refs.js';

export type FieldText = {
  /** The visible name of the control. */
  label: ReactNode;
  /**
   * Keep the label for screen readers only. It is right in a toolbar where an icon, a placeholder
   * or the position already shows the purpose to a sighted operator. In a form, keep the label visible.
   */
  hideLabel?: boolean;
  /** A short instruction below the control. */
  help?: ReactNode;
  /** The reason that the value is not valid, and the correction. It replaces the help text. */
  error?: ReactNode;
};

/** Spread these properties on the control, so that the label and the text belong to it. */
export type FieldControl = {
  /** The id that the label points to. */
  id: string;
  /** The id of the help text or of the error. */
  'aria-describedby'?: string;
  /** The field has an error. */
  'aria-invalid'?: true;
};

export type FieldProps = Omit<ComponentProps<'div'>, 'children'> & FieldText & {
  /** The id of the control. Without it, React makes one. */
  controlId?: string;
  /** A function that returns the control. Spread its argument on the control. */
  children: (control: FieldControl) => ReactNode;
};

/** Give a label, help and an error to a control that Signal does not have. */
export function Field({ label, hideLabel = false, help, error, controlId, className, children, ...rest }: FieldProps) {
  const automatic = useId();
  const id = controlId ?? automatic;
  return (
    <div {...rest} className={join('sg-field', className)}>
      <label htmlFor={id} className={hideLabel ? 'sg-visually-hidden' : undefined}>{label}</label>
      {children(controlOf(id, help, error))}
      <HelpText id={id} help={help} error={error} />
    </div>
  );
}

/** Connect a control to the text that HelpText shows. */
export function controlOf(id: string, help: ReactNode, error: ReactNode): FieldControl {
  return { id, 'aria-describedby': error || help ? `${id}-text` : undefined, 'aria-invalid': error ? true : undefined };
}

/** The error, or the help when there is no error. */
export function HelpText({ id, help, error }: { id: string; help: ReactNode; error: ReactNode }) {
  const text = error || help;
  return text ? <small id={`${id}-text`}>{text}</small> : null;
}

type Described = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: ComponentProps<'input'>['aria-invalid'] };

/** Keep the description and the validity that the caller supplies. */
export function describe(control: FieldControl, given: Described) {
  return {
    id: control.id,
    'aria-describedby': join(control['aria-describedby'], given['aria-describedby']),
    'aria-invalid': control['aria-invalid'] ?? given['aria-invalid'],
  };
}

export type TextFieldProps = Omit<ComponentProps<'input'>, 'children' | 'size' | 'type'> & FieldText & {
  /**
   * The native type. For a search, use SearchField.
   * @default 'text'
   */
  type?: 'text' | 'email' | 'number' | 'password' | 'tel' | 'url' | 'date' | 'time' | 'datetime-local';
};

/** Collect a short value. */
export function TextField({ label, hideLabel, help, error, type = 'text', className, ...rest }: TextFieldProps) {
  return (
    <Field label={label} hideLabel={hideLabel} help={help} error={error} controlId={rest.id}>
      {control => <input {...rest} {...describe(control, rest)} type={type}
        className={join('sg-input sg-text-input', className)} />}
    </Field>
  );
}

export type TextAreaProps = Omit<ComponentProps<'textarea'>, 'children'> & FieldText;

/** Collect text of more than one line, such as a handover note. */
export function TextArea({ label, hideLabel, help, error, className, ...rest }: TextAreaProps) {
  return (
    <Field label={label} hideLabel={hideLabel} help={help} error={error} controlId={rest.id}>
      {control => <textarea {...rest} {...describe(control, rest)} className={join('sg-input sg-text-area', className)} />}
    </Field>
  );
}

export type SelectFieldProps = Omit<ComponentProps<'select'>, 'multiple' | 'size'> & FieldText & {
  /** Native option and optgroup elements. */
  children: ReactNode;
};

/** Choose one option from a short, known list. */
export function SelectField({ label, hideLabel, help, error, className, ...rest }: SelectFieldProps) {
  return (
    <Field label={label} hideLabel={hideLabel} help={help} error={error} controlId={rest.id}>
      {control => <select {...rest} {...describe(control, rest)} className={join('sg-input sg-select', className)} />}
    </Field>
  );
}

export type SearchFieldProps = Omit<ComponentProps<'input'>, 'children' | 'size' | 'type'> & FieldText & {
  /** The accessible name of the search landmark, such as "Site directory". */
  landmark: string;
  /** Runs with the text on submission, and with an empty string after the operator clears the field. */
  onSearch: (query: string) => void;
  /**
   * The text of the submit button.
   * @default 'Search'
   */
  searchLabel?: string;
  /**
   * The text of the button that clears the field.
   * @default 'Clear'
   */
  clearLabel?: string;
};

/** Find records by entering and submitting a query. Announce the number of results after it. */
export function SearchField({
  label, hideLabel, help, error, landmark, onSearch, searchLabel = 'Search', clearLabel = 'Clear', className, ref, ...rest
}: SearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const shared = useSharedRef(input, ref);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(input.current!.value);
  }
  function clear() {
    const element = input.current!;
    // React sees a change only when the value comes from the setter of the browser.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')!.set!.call(element, '');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    onSearch('');
    element.focus();
  }

  return (
    <form className="sg-search" role="search" aria-label={landmark} onSubmit={submit}>
      <Field label={label} hideLabel={hideLabel} help={help} error={error} controlId={rest.id}>
        {control => <input {...rest} {...describe(control, rest)} ref={shared} type="search"
          className={join('sg-input', className)} />}
      </Field>
      <button className="sg-button" type="submit">{searchLabel}</button>
      <button className="sg-button" type="button" onClick={clear}>{clearLabel}</button>
    </form>
  );
}
