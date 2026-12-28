'use client';

import { openDialog } from '@signal/ui';
import { useEffect, useId, useReducer, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { join } from './join.js';
import { useLatest, useSharedRef } from './refs.js';

export type DialogProps = Omit<ComponentProps<'dialog'>, 'open' | 'title' | 'onClose'> & {
  /** The heading. It names the dialog and receives focus first. */
  title: ReactNode;
  /** Your state holds this value. The operator closes the dialog with Escape or with the close button. */
  open: boolean;
  /** Runs after the operator closes the dialog. Set open to false here, or the dialog opens again. */
  onClose: () => void;
  /**
   * The control that opened the dialog. Focus returns to it. It is necessary because
   * Safari does not focus a button that a pointer activates.
   */
  opener: RefObject<HTMLElement | null>;
  /** Receives focus when the opener is gone, such as a row that a filter removed. */
  fallback?: RefObject<HTMLElement | null>;
  /** Buttons before the close button. */
  actions?: ReactNode;
  /**
   * The text of the close button.
   * @default 'Close'
   */
  closeLabel?: string;
};

/** Ignore the close event of a change that the operator did not make. The browser sends it later, when the dialog can be open again. */
function ignoreClose(dialog: HTMLDialogElement) {
  dialog.addEventListener('close', event => event.stopImmediatePropagation(), { once: true, capture: true });
}

function Modal(props: DialogProps) {
  const {
    title, open, onClose, onCancel, opener, fallback, actions, closeLabel = 'Close', ref, children, ...rest
  } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const shared = useSharedRef(dialog, ref);
  const id = useId();
  const latest = useLatest(props);
  const [closes, countClose] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current!;
    const { opener, fallback } = latest.current;
    const target = opener.current ?? element.ownerDocument.activeElement;
    const from = target instanceof HTMLElement ? target : element.ownerDocument.body;
    openDialog(element, from, fallback?.current ?? undefined);
    return () => {
      if (element.isConnected) {
        if (!element.open) return;
        ignoreClose(element);
        element.close();
        // Activity hides the dialog, and the owner keeps it open. It opens again when the view returns.
        if (latest.current.open) return;
      }
      (from.isConnected && !from.matches(':disabled') ? from : fallback?.current)?.focus();
    };
    // After each close, open the dialog again when the owner keeps it open.
  }, [latest, open, closes]);

  function close() {
    onClose();
    countClose();
  }

  return (
    <dialog {...rest} ref={shared} aria-labelledby={id} onClose={close}
      onCancel={event => {
        onCancel?.(event);
        if (event.defaultPrevented) return;
        // Notify the owner before focus returns. A queued native close can otherwise cancel a new open.
        event.preventDefault();
        close();
      }}>
      <h2 id={id} tabIndex={-1}>{title}</h2>
      {children}
      <form method="dialog" className="sg-dialog-actions">
        {actions}
        <button type="button" className="sg-button" onClick={close}>{closeLabel}</button>
      </form>
    </dialog>
  );
}

/** Inspect details or make a decision without leaving the current task. */
export function Dialog({ className, ...rest }: DialogProps) {
  return <Modal {...rest} className={join('sg-dialog', className)} />;
}

export type DrawerProps = DialogProps;

/** Inspect supporting details from the edge of the screen. */
export function Drawer({ className, ...rest }: DrawerProps) {
  return <Modal {...rest} className={join('sg-dialog sg-drawer', className)} />;
}
