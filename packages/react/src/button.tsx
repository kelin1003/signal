'use client';

import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import { join } from './join.js';
import type { ButtonVariant, ControlSize } from './vocabulary.js';

type Look = {
  /** The emphasis of the action. Use primary for one action of a view, and danger to remove data or to stop a service. */
  variant?: ButtonVariant;
  /** Use small in a dense toolbar or in a table row. */
  size?: ControlSize;
};

export type ButtonProps = ComponentProps<'button'> & Look & {
  /** The action is in progress. The button keeps focus and ignores activation. */
  busy?: boolean;
  /**
   * Use submit to send a form. A native button without a type also sends it, and this button does not.
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';
};

function ignore(event: MouseEvent) {
  // This also stops a form submission and the opening of a popover.
  event.preventDefault();
  event.stopPropagation();
}

/** Trigger a command. The type is "button", so a button in a form does not submit it by accident. */
export function Button({ variant, size, busy = false, type = 'button', className, onClick, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={join('sg-button', className)}
      data-variant={variant}
      data-size={size}
      aria-busy={busy || undefined}
      aria-disabled={busy || rest['aria-disabled']}
      onClick={busy ? ignore : onClick}
    />
  );
}

export type LinkButtonProps = ComponentProps<'a'> & Look & {
  /** The page to open. For an action on this page, use Button. */
  href: string;
};

/** Go to another page with the look of a button. */
export function LinkButton({ variant, size, className, ...rest }: LinkButtonProps) {
  return <a {...rest} className={join('sg-button', className)} data-variant={variant} data-size={size} />;
}

export type IconButtonProps = Omit<ButtonProps, 'children' | 'aria-label'> & {
  /** The accessible name. Use a verb and its object, such as "Refresh readings". */
  label: string;
  /** One decorative icon. Give it aria-hidden="true". */
  children: ReactNode;
};

/** Offer a familiar action where space is limited. */
export function IconButton({ label, className, ...rest }: IconButtonProps) {
  return <Button {...rest} aria-label={label} className={join('sg-icon-button', className)} />;
}

export type ButtonGroupProps = Omit<ComponentProps<'div'>, 'aria-label'> & {
  /** The accessible name of the group. */
  label: string;
  /** Join the buttons of a choice between views. Give each button aria-pressed. */
  layout?: 'segmented';
};

/** Keep related commands together. */
export function ButtonGroup({ label, layout, className, ...rest }: ButtonGroupProps) {
  return <div role="group" {...rest} aria-label={label} className={join('sg-button-group', className)} data-layout={layout} />;
}
