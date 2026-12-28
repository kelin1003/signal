import { activeIn, requireElement } from './binding.js';

/** The focus return of the last call for each dialog. */
const returns = new WeakMap<HTMLDialogElement, AbortController>();

/**
 * Open a native modal dialog and return focus to the opener when it closes. Give the title
 * tabindex="-1" for long content. Supply a stable fallback for an opener that a filter can remove.
 * To send focus to a different control, focus it after you close the dialog.
 */
export function openDialog(
  dialog: HTMLDialogElement,
  opener: HTMLElement,
  fallback?: HTMLElement,
): void {
  if (typeof dialog?.showModal !== 'function') {
    throw new TypeError('openDialog: the first argument is not a <dialog> element. Pass the dialog and not its container.');
  }
  requireElement(opener, 'openDialog', 'opener');
  if (dialog.open) return;
  const focused = () => activeIn(opener) ?? opener.ownerDocument.activeElement;
  const before = focused();
  const title = dialog.querySelector<HTMLElement>(':is(h1, h2, h3, h4, h5, h6)[tabindex="-1"]');
  // Without autofocus, showModal() first gives focus to the first control, and its tooltip opens.
  if (title) title.autofocus = true;
  dialog.showModal();

  returns.get(dialog)?.abort();
  const controller = new AbortController();
  returns.set(dialog, controller);
  // The event comes some time after the close. The dialog can be open again, or a different control can have the focus.
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    controller.abort();
    const now = focused();
    if (now && now !== before && now !== opener.ownerDocument.body && !dialog.matches(':focus-within')) return;
    if (opener.isConnected && !opener.matches(':disabled')) opener.focus();
    if (activeIn(opener) !== opener) fallback?.focus();
  }, { signal: controller.signal });
}
