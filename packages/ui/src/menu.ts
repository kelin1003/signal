import { activeIn, reserve } from './binding.js';
import type { Placement } from './placement.js';
import { popoverOf, watchPopover, type OverlayControl } from './popover.js';
import { fold, languageOf } from './search-text.js';

const typingPause = 500;

/**
 * Enhance a button that opens a menu of commands. The button names the menu in popovertarget.
 * Each item is a native button or link with role=menuitem, so a click handler is all it needs.
 * The menu closes and returns the focus before that handler runs, so a handler can move the focus.
 */
export function bindMenu(trigger: HTMLElement, placement?: Placement): OverlayControl {
  const menu = popoverOf(trigger, 'bindMenu');
  if (menu.getAttribute('role') !== 'menu') {
    throw new TypeError(`bindMenu: the element "${menu.id}" is not a menu. Add role="menu".`);
  }
  const { ownerDocument } = trigger;
  const controller = reserve(trigger, 'bindMenu');
  const { signal } = controller;
  let openAtEnd = false;
  let typed = '';
  let typedAt = 0;

  function items() {
    return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled, [hidden])'));
  }
  function focusEdge() {
    items().at(openAtEnd ? -1 : 0)?.focus();
    openAtEnd = false;
  }
  function close() {
    menu.hidePopover();
    trigger.focus();
    update();
  }
  function findTyped(all: HTMLElement[], index: number, event: KeyboardEvent) {
    typed = event.timeStamp - typedAt > typingPause ? event.key : typed + event.key;
    typedAt = event.timeStamp;
    const locale = languageOf(menu);
    const text = fold(typed, locale);
    if (!text) return undefined;
    // The same letter again goes to the next item with that letter.
    const repeated = Array.from(text).every(letter => letter === text[0]);
    const search = repeated ? text[0] : text;
    const from = repeated ? index + 1 : Math.max(index, 0);
    return [...all.slice(from), ...all.slice(0, from)]
      .find(item => fold(item.textContent?.trim() ?? '', locale).startsWith(search));
  }

  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-expanded', 'false');
  if (!menu.hasAttribute('aria-label') && !menu.hasAttribute('aria-labelledby')) {
    trigger.id ||= `${menu.id}-button`;
    menu.setAttribute('aria-labelledby', trigger.id);
  }

  const update = watchPopover(menu, trigger, signal, placement, open => {
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      typed = '';
      for (const item of items()) item.tabIndex = -1;
      focusEdge();
    } else if (!ownerDocument.activeElement || ownerDocument.activeElement === ownerDocument.body) {
      // A press outside the menu closes it and can leave the page without a focus.
      trigger.focus({ preventScroll: true });
    }
  });

  trigger.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    openAtEnd = event.key === 'ArrowUp';
    if (menu.matches(':popover-open')) {
      focusEdge();
    } else {
      // A click keeps the relation between the button and the popover, which showPopover() would lose.
      trigger.click();
      update();
    }
  }, { signal });

  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab') {
      // The browser continues from the button.
      close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const all = items();
    const index = all.indexOf(activeIn(menu) as HTMLElement);
    let next: HTMLElement | undefined;
    switch (event.key) {
      case 'ArrowDown': next = all[(index + 1) % all.length]; break;
      case 'ArrowUp': next = all.at(index < 0 ? -1 : index - 1); break;
      case 'Home': next = all[0]; break;
      case 'End': next = all.at(-1); break;
      case 'Escape':
        event.stopPropagation();
        close();
        break;
      case ' ':
        // A link does not answer to Space without help.
        if (!(all[index] instanceof HTMLAnchorElement)) return;
        all[index].click();
        break;
      default:
        if (Array.from(event.key).length !== 1) return;
        next = findTyped(all, index, event);
    }
    event.preventDefault();
    next?.focus();
  }, { signal });

  // The capture phase comes before the handler of the item and before the handlers of a framework.
  menu.addEventListener('click', event => {
    const item = (event.target as Element).closest('[role="menuitem"]');
    if (!item) return;
    if (item.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      event.stopPropagation();
    } else {
      close();
    }
  }, { signal, capture: true });

  return {
    dispose() {
      controller.abort();
      if (menu.matches(':popover-open')) menu.hidePopover();
      trigger.setAttribute('aria-expanded', 'false');
    },
  };
}
