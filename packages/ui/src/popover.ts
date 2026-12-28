import { requireElement, reserve } from './binding.js';
import { placeOverlay, type Placement } from './placement.js';

/** The control of a menu, a popover or a tooltip. The browser opens and closes the overlay. */
export type OverlayControl = Readonly<{
  /** Disconnect all listeners. */
  dispose(): void;
}>;

/** Find the popover of a button. The lookup also works before the nodes are in the document. */
export function popoverOf(trigger: HTMLElement, caller: string): HTMLElement {
  requireElement(trigger, caller, 'button');
  const name = `"${trigger.textContent?.trim() || trigger.getAttribute('aria-label') || trigger.id}"`;
  const id = trigger.getAttribute('popovertarget');
  if (!id) throw new TypeError(`${caller}: the button ${name} has no popovertarget. Set it to the id of its popover.`);
  const popover = (trigger.getRootNode() as ParentNode).querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  if (!popover) throw new TypeError(`${caller}: no element has the id "${id}". Add the popover of the button ${name}.`);
  if (!popover.hasAttribute('popover')) {
    throw new TypeError(`${caller}: the element "${id}" is not a popover. Add the popover attribute.`);
  }
  return popover;
}

/**
 * Place a native popover while it is open, and report each change. The returned function
 * reads the state immediately, because the browser reports it in a later task.
 */
export function watchPopover(
  popover: HTMLElement,
  anchor: HTMLElement,
  signal: AbortSignal,
  placement?: Placement,
  onChange?: (open: boolean) => void,
): () => void {
  let stop: (() => void) | undefined;

  function update() {
    if (signal.aborted) return;
    const open = popover.matches(':popover-open');
    if (open === Boolean(stop)) return;
    if (open) {
      stop = placeOverlay(popover, anchor, placement, update);
    } else {
      stop?.();
      stop = undefined;
    }
    onChange?.(open);
  }
  // The toggle event can arrive after the first paint. The next frame comes before that paint.
  popover.addEventListener('beforetoggle', () => { requestAnimationFrame(update); }, { signal });
  popover.addEventListener('toggle', update, { signal });
  signal.addEventListener('abort', () => stop?.());
  update();
  return update;
}

/**
 * Open a native popover next to its button. The button names the popover in popovertarget.
 * Use one button for each popover.
 */
export function bindPopover(trigger: HTMLElement, placement?: Placement): OverlayControl {
  const popover = popoverOf(trigger, 'bindPopover');
  const controller = reserve(trigger, 'bindPopover');
  watchPopover(popover, trigger, controller.signal, placement);
  return { dispose: () => controller.abort() };
}
