'use client';

import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react';
import { controlOf, describe, HelpText, type FieldText } from './field.js';
import { join } from './join.js';
import { useSharedRef } from './refs.js';

type ChoiceProps = Omit<ComponentProps<'input'>, 'children' | 'size' | 'type'> & Pick<FieldText, 'help' | 'error'> & {
  /** The visible name of the control. */
  label: ReactNode;
};

/** The wrapper is always there. If it came with an error, the input would be new and would lose its focus and its state. */
function Choice({ kind, label, help, error, ...rest }: ChoiceProps & { kind: 'sg-checkbox' | 'sg-switch' }) {
  const automatic = useId();
  const id = rest.id ?? automatic;
  return (
    <div className="sg-choice">
      <label className={kind}><input {...rest} {...describe(controlOf(id, help, error), rest)} type="checkbox" /> {label}</label>
      <HelpText id={id} help={help} error={error} />
    </div>
  );
}

export type CheckboxProps = ChoiceProps & {
  /** Some of the items below this checkbox are selected. */
  indeterminate?: boolean;
};

/** Include or exclude an independent option. */
export function Checkbox({ indeterminate, ref, ...rest }: CheckboxProps) {
  const input = useRef<HTMLInputElement>(null);
  const shared = useSharedRef(input, ref);
  // The mixed state has no attribute, and each activation clears it. So set it after each render.
  useEffect(() => {
    if (indeterminate !== undefined) input.current!.indeterminate = indeterminate;
  });
  return <Choice {...rest} ref={shared} kind="sg-checkbox" />;
}

export type SwitchProps = Omit<ChoiceProps, 'role'>;

/** Apply an on or off preference immediately. */
export function Switch(props: SwitchProps) {
  return <Choice {...props} role="switch" kind="sg-switch" />;
}

export type RadioOption<Value extends string = string> = Readonly<{
  /** The value in the form data. */
  value: Value;
  /** The visible name of the option. */
  label: ReactNode;
  /** The operator cannot select this option. Give the reason near the group. */
  disabled?: boolean;
}>;

export type RadioGroupProps<Value extends string = string> =
  Omit<ComponentProps<'fieldset'>, 'children' | 'defaultValue' | 'role'> & Pick<FieldText, 'help' | 'error'> & {
    /** The question that the options answer. */
    label: ReactNode;
    /** The options, in the order of the page. Each value is unique. */
    options: readonly RadioOption<Value>[];
    /** The name in the form data. */
    name?: string;
    /** The form needs a selection. */
    required?: boolean;
    /** The value of the selected option, or null, when your state holds it. */
    value?: NoInfer<Value> | null;
    /** The value of the first selected option, when the browser holds the selection. */
    defaultValue?: NoInfer<Value>;
    /** Runs with the value of the option that the operator selects. */
    onValueChange?: (value: Value) => void;
  };

/** Choose exactly one of several visible options. */
export function RadioGroup<const Value extends string>({
  label, help, error, options, name, required, value, defaultValue, onValueChange, className, ...rest
}: RadioGroupProps<Value>) {
  const automatic = useId();
  const id = rest.id ?? automatic;
  return (
    <fieldset {...rest} {...describe(controlOf(id, help, error), rest)} role="radiogroup" className={join('sg-choice', className)}>
      <legend>{label}</legend>
      {options.map(option => (
        <label className="sg-radio" key={option.value}>
          <input
            type="radio"
            form={rest.form}
            name={name ?? automatic}
            value={option.value}
            required={required}
            disabled={option.disabled}
            {...(value === undefined
              ? { defaultChecked: option.value === defaultValue }
              : { checked: option.value === value })}
            onChange={() => onValueChange?.(option.value)}
          /> {option.label}
        </label>
      ))}
      <HelpText id={id} help={help} error={error} />
    </fieldset>
  );
}
