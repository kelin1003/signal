import { activeIn } from './binding.js';

/** Where an overlay opens next to its anchor. Signal turns or moves it when the viewport has no room. */
export type Placement = Readonly<{
  /** The preferred side. The default is block-end, which is below in horizontal text. */
  side?: 'block-end' | 'block-start' | 'inline-end' | 'inline-start';
  /** The edge that lines up with the anchor. The default is start. */
  align?: 'start' | 'center' | 'end';
  /** Make the overlay as wide as its anchor, or wider. */
  matchWidth?: boolean;
}>;

export type Box = Readonly<{ left: number; top: number; width: number; height: number }>;

// The gap keeps the focus ring of the anchor visible: 3 px of ring and 2 px of offset.
const gap = 6;
const margin = 8;
// With less room than this on both sides, an overlay that covers its anchor is easier to read.
const leastHeight = 64;

const opposite = {
  'block-end': 'block-start', 'block-start': 'block-end',
  'inline-end': 'inline-start', 'inline-start': 'inline-end',
} as const;

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(value, high));
}

/**
 * Calculate the position of an overlay in the visible area. The function has no DOM dependency.
 * maxHeight is null when the overlay has room for its full height.
 */
export function fitOverlay(
  anchor: Box,
  size: Readonly<{ width: number; height: number }>,
  view: Box,
  rtl: boolean,
  { side = 'block-end', align = 'start' }: Placement = {},
): { left: number; top: number; maxHeight: number | null } {
  const area = {
    left: view.left + margin, right: view.left + view.width - margin,
    top: view.top + margin, bottom: view.top + view.height - margin,
  };
  const right = anchor.left + anchor.width;
  const bottom = anchor.top + anchor.height;
  const roomRight = area.right - right - gap;
  const roomLeft = anchor.left - gap - area.left;
  const room = {
    'block-end': area.bottom - bottom - gap,
    'block-start': anchor.top - gap - area.top,
    'inline-end': rtl ? roomLeft : roomRight,
    'inline-start': rtl ? roomRight : roomLeft,
  };
  const roomier = room['block-end'] >= room['block-start'] ? 'block-end' : 'block-start';
  const chosen = ([side, opposite[side], 'block-end', 'block-start'] as const)
    .find(name => room[name] >= (name.startsWith('block') ? size.height : size.width)) ?? roomier;
  const beside = chosen.startsWith('inline');
  const full = area.bottom - area.top;
  const limit = beside || room[chosen] < leastHeight ? full : Math.min(room[chosen], full);
  const height = Math.max(0, Math.min(size.height, limit));

  let left: number;
  let top: number;
  if (beside) {
    left = (chosen === 'inline-end') === rtl ? anchor.left - gap - size.width : right + gap;
    top = align === 'start' ? anchor.top : align === 'end' ? bottom - height : anchor.top + (anchor.height - height) / 2;
  } else {
    left = align === 'center' ? anchor.left + (anchor.width - size.width) / 2
      : (align === 'start') === rtl ? right - size.width : anchor.left;
    top = chosen === 'block-end' ? bottom + gap : anchor.top - gap - height;
  }
  const lastLeft = area.right - size.width;
  return {
    left: lastLeft < area.left ? (rtl ? lastLeft : area.left) : clamp(left, area.left, lastLeft),
    top: clamp(top, area.top, area.bottom - height),
    maxHeight: height < size.height ? height : null,
  };
}

/** Whether a part of the anchor is visible in the viewport and in each scroll container around it. */
function isVisible(anchor: Element, view: Box) {
  const box = anchor.getBoundingClientRect();
  let { left, top, right, bottom } = box;
  function clip(area: Readonly<{ left: number; top: number; right: number; bottom: number }>) {
    left = Math.max(left, area.left);
    top = Math.max(top, area.top);
    right = Math.min(right, area.right);
    bottom = Math.min(bottom, area.bottom);
  }
  clip({ left: view.left, top: view.top, right: view.left + view.width, bottom: view.top + view.height });
  const { body } = anchor.ownerDocument;
  for (let node: Element | null = anchor; node && node !== body; node = node.parentElement) {
    const { overflow, position } = getComputedStyle(node);
    if (node !== anchor && overflow !== 'visible') clip(node.getBoundingClientRect());
    if (position === 'fixed') break;
  }
  return right - left >= 1 && bottom - top >= 1;
}

const properties = ['position', 'inset', 'margin', 'box-sizing', 'min-width', 'max-height', 'visibility'];

/**
 * Keep an open overlay next to its anchor. Call the returned function when the overlay closes.
 * Give the overlay a width that does not depend on its position, for example max-content.
 * onLost runs when the overlay leaves the page while it is open. The browser sends no event for that.
 */
export function placeOverlay(overlay: HTMLElement, anchor: Element, placement: Placement = {}, onLost?: () => void): () => void {
  const { style } = overlay;
  const root = overlay.ownerDocument.documentElement;
  const page = overlay.ownerDocument.defaultView!;
  let frame = 0;
  let seen = '';

  function visibleArea(): Box {
    const visual = page.visualViewport!;
    return { left: visual.offsetLeft, top: visual.offsetTop, width: visual.width, height: visual.height };
  }
  function geometry() {
    const { left, top, width, height } = anchor.getBoundingClientRect();
    const area = visibleArea();
    return [
      left, top, width, height, area.left, area.top, area.width, area.height, root.clientWidth,
      overlay.offsetWidth, overlay.offsetHeight, overlay.scrollHeight,
    ].join();
  }
  function place() {
    const area = visibleArea();
    const visible = isVisible(anchor, area);
    // An overlay with the focus stays visible at the edge, because a hidden element loses the focus.
    style.visibility = visible || overlay.contains(activeIn(overlay)) ? '' : 'hidden';
    if (!anchor.getClientRects().length) return;

    const { scrollTop } = overlay;
    const target = anchor.getBoundingClientRect();
    style.position = 'fixed';
    style.inset = 'auto';
    style.margin = '0';
    style.boxSizing = 'border-box';
    style.left = '0px';
    style.top = '0px';
    style.maxHeight = '';
    if (placement.matchWidth) style.minWidth = `${Math.min(target.width, root.clientWidth - 2 * margin)}px`;
    // The box at 0, 0 also gives the origin, which moves when an ancestor has a transform.
    const box = overlay.getBoundingClientRect();
    // With pinch zoom, an overlay that is wider than the visible area stays still, so a person can pan to its end.
    const view = box.width <= area.width - 2 * margin ? area : { ...area, left: 0, width: root.clientWidth };
    const fit = fitOverlay(target, box, view, getComputedStyle(anchor).direction === 'rtl', placement);
    style.left = `${Math.round(fit.left - box.left)}px`;
    style.top = `${Math.round(fit.top - box.top)}px`;
    if (fit.maxHeight !== null) style.maxHeight = `${Math.floor(fit.maxHeight)}px`;
    overlay.scrollTop = scrollTop;
  }
  // A comparison in each frame also finds rows that arrive above the anchor. No event reports that movement.
  function follow() {
    if (geometry() !== seen) {
      place();
      seen = geometry();
    }
    frame = page.requestAnimationFrame(() => {
      if (overlay.isConnected && (overlay.popover === null || overlay.matches(':popover-open'))) follow();
      else onLost?.();
    });
  }
  follow();
  return () => {
    page.cancelAnimationFrame(frame);
    for (const property of properties) style.removeProperty(property);
  };
}
