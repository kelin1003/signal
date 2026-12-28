'use client';

import type { ComponentProps, ReactNode } from 'react';
import { join } from './join.js';

export type ToastProps = Omit<ComponentProps<'div'>, 'children' | 'hidden'> & {
  /** The result of the action, or null to empty and hide the toast. */
  message: ReactNode;
  /** Set the message to null, and move focus to a control that remains. */
  onDismiss: () => void;
  /**
   * The text of the button.
   * @default 'Dismiss'
   */
  dismissLabel?: string;
};

/**
 * Acknowledge an action without taking focus. Render it before the action and then change the
 * message. The empty status region stays in the page, because a screen reader can miss a region that
 * arrives together with its text. The style sheet hides the toast while it is empty.
 */
export function Toast({ message, onDismiss, dismissLabel = 'Dismiss', className, ...rest }: ToastProps) {
  return (
    <div {...rest} className={join('sg-toast', className)}>
      <span role="status">{message}</span>
      <button type="button" className="sg-button" onClick={onDismiss}>{dismissLabel}</button>
    </div>
  );
}
