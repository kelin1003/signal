import { requireElement, reserve } from './binding.js';
import { placeOverlay } from './placement.js';
import type { OverlayControl } from './popover.js';

const openDelay = 200;
const closeDelay = 120;

let hideCurrent: (() => void) | undefined;

/** The open dialog, menu or popover around an element, also when the element is in a shadow root. */
function layerOf(element: Element): Element | null {
  const root = element.getRootNode();
  return element.closest(':modal, :popover-open') ?? (root instanceof ShadowRoot ? layerOf(root.host) : null);
}

/**
 * Enhance an existing, adjacent role=tooltip description. A press on the trigger closes it.
 * Keep interactive content in a popover.
 */
export function bindTooltip(trigger: HTMLElement): OverlayControl {
  requireElement(trigger, 'bindTooltip', 'trigger');
  const description = trigger.nextElementSibling;
  const ids = trigger.getAttribute('aria-describedby')?.split(/\s+/);
  if (!(description instanceof HTMLElement) || description.getAttribute('role') !== 'tooltip') {
    throw new TypeError('bindTooltip: no tooltip follows the trigger. Put the element with role="tooltip" directly after it.');
  }
  if (!description.id || !ids?.includes(description.id)) {
    throw new TypeError('bindTooltip: the trigger does not refer to its tooltip. Set aria-describedby to the id of the tooltip.');
  }
  const controller = reserve(trigger, 'bindTooltip');
  const { signal } = controller;
  const { ownerDocument } = trigger;
  const tip = description;
  let timer: ReturnType<typeof setTimeout>;
  let stop: (() => void) | undefined;
  let pressedAt = -Infinity;

  function hide() {
    clearTimeout(timer);
    stop?.();
    stop = undefined;
    if (tip.matches(':popover-open')) tip.hidePopover();
    if (!tip.hidden) tip.hidden = true;
    ownerDocument.removeEventListener('keydown', escape, true);
    if (hideCurrent === hide) hideCurrent = undefined;
  }
  function escape(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    // A dialog or a menu around the trigger must stay open. The key of a different one does not belong to the tooltip.
    if (tip.matches(':popover-open') && layerOf(event.composedPath()[0] as Element) === layerOf(trigger)) {
      event.preventDefault();
      event.stopPropagation();
    }
    hide();
  }
  function show() {
    clearTimeout(timer);
    if (!tip.isConnected || tip.matches(':popover-open')) return;
    // The menu or the popover of the trigger opens in the same place.
    if ((trigger as HTMLButtonElement).popoverTargetElement?.matches(':popover-open')) return;
    hideCurrent?.();
    hideCurrent = hide;
    tip.hidden = false;
    tip.showPopover();
    stop = placeOverlay(tip, trigger, {}, hide);
    ownerDocument.addEventListener('keydown', escape, true);
  }
  function deferHide() {
    clearTimeout(timer);
    if (tip.hidden && !tip.matches(':popover-open')) return;
    timer = setTimeout(() => {
      if (!trigger.matches(':focus, :hover') && !tip.matches(':hover')) hide();
    }, closeDelay);
  }
  for (const node of [trigger, tip]) {
    node.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      clearTimeout(timer);
      timer = setTimeout(show, openDelay);
    }, { signal });
    node.addEventListener('pointerleave', deferHide, { signal });
  }
  // A press also moves the focus. That focus belongs to the action, so it does not open the tooltip.
  for (const type of ['pointerdown', 'pointerup'] as const) {
    trigger.addEventListener(type, event => {
      pressedAt = event.timeStamp;
      hide();
    }, { signal });
  }
  trigger.addEventListener('focus', event => {
    if (event.timeStamp - pressedAt > 500) show();
  }, { signal });
  trigger.addEventListener('blur', deferHide, { signal });

  const added = !tip.hasAttribute('popover');
  if (added) tip.setAttribute('popover', 'manual');
  hide();
  return {
    dispose() {
      controller.abort();
      hide();
      if (added) tip.removeAttribute('popover');
    },
  };
}
