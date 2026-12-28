const bound = new WeakMap<Element, Set<string>>();

/** Stop at the call when a selector found nothing. A later error would name a part of the library. */
export function requireElement(element: unknown, caller: string, name = 'element') {
  if ((element as Node | null)?.nodeType === 1) return;
  throw new TypeError(`${caller}: the ${name} is ${element}. Pass an element of the page. Look at the selector, and run the script after the markup.`);
}

/**
 * Reserve an element for one helper and return the controller of its listeners. An abort releases the element.
 * With two controls, each key would count two times.
 */
export function reserve(element: Element, caller: string): AbortController {
  const callers = bound.get(element) ?? new Set();
  if (callers.has(caller)) {
    throw new Error(`${caller}: this element has a control already. Call dispose() on that control before you bind the element again.`);
  }
  bound.set(element, callers.add(caller));
  const controller = new AbortController();
  controller.signal.addEventListener('abort', () => callers.delete(caller));
  return controller;
}

/** The element with the focus in the document or in the shadow root of a node. */
export function activeIn(node: Node): Element | null {
  return (node.getRootNode() as Document | ShadowRoot).activeElement ?? null;
}

/**
 * Follow the reset of a form. The browser resets its fields immediately after the event, and a script can read the form
 * data in the next line. So prepare gives the browser the new value of each field during the event. A later listener can
 * prevent the reset, so finish runs after it. It gets false when there was no reset.
 *
 * Return a function that ends a reset now, when its event is over. Call it first in each function that the application can
 * call. With quiet, the application gives a new value, and it needs no report of the value from the reset.
 */
export function followReset(
  field: Element, owns: (form: EventTarget | null) => boolean, signal: AbortSignal,
  finish: (reset: boolean, quiet: boolean) => void, prepare: () => void,
): (quiet?: boolean) => void {
  const root = field.getRootNode();
  // A reset event does not leave its shadow root.
  const area = root instanceof ShadowRoot ? root : field.ownerDocument;
  let last: Event | undefined;

  function end(quiet = false) {
    if (!last || last.eventPhase || signal.aborted) return;
    const reset = !last.defaultPrevented;
    last = undefined;
    finish(reset, quiet);
  }
  // The page can remove the field in its own listener, so look for the form before it.
  area.addEventListener('reset', event => {
    if (!owns(event.target)) return;
    end();
    last = event;
    setTimeout(end);
  }, { signal, capture: true });
  area.addEventListener('reset', event => { if (event === last && !event.defaultPrevented) prepare(); }, { signal });
  return end;
}

/**
 * Return a function that shows or ends the error of a helper on a field. The application can have its own error on the
 * same field, and it can start or end that error at any time. The field is valid again only after the two errors end.
 */
export function fieldError(field: HTMLElement, text: HTMLElement): (on: boolean) => void {
  let shown = false;
  let given: string | null = null;

  function read(changes: readonly MutationRecord[]) {
    if (changes.some(change => change.attributeName === 'aria-invalid')) given = field.getAttribute('aria-invalid');
  }
  function write() {
    const ids = (field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(id => id && id !== text.id);
    if (shown) ids.push(text.id);
    for (const [name, value] of [['aria-describedby', ids.join(' ')], ['aria-invalid', shown ? 'true' : given]] as const) {
      if (value) field.setAttribute(name, value);
      else field.removeAttribute(name);
    }
    // The styles use it: with only this error, the text of the application is help.
    field.toggleAttribute('data-own-error', shown && given !== 'true');
    // Only a change of the application counts.
    observer.takeRecords();
  }
  const observer = new MutationObserver(changes => {
    read(changes);
    write();
  });

  return on => {
    if (on === shown) return;
    shown = on;
    if (on) {
      given = field.getAttribute('aria-invalid');
      observer.observe(field, { attributeFilter: ['aria-invalid', 'aria-describedby'] });
    } else {
      read(observer.takeRecords());
      observer.disconnect();
    }
    write();
  };
}

// After this time a press is not a click, and old content must not stay longer.
const longestPress = 1000;
// On a touch screen the click can come this long after the finger leaves.
const clickDelay = 350;

/**
 * Return a function that runs a change now, or after the press that is active in this area.
 * A new element under the pointer or under the Space key would lose the click.
 */
export function betweenPresses(area: HTMLElement, signal: AbortSignal): (change: () => void) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting: (() => void)[] = [];

  function endAfter(delay: number) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      const changes = waiting;
      waiting = [];
      for (const change of changes) change();
    }, delay);
  }
  area.addEventListener('pointerdown', event => { if (event.button === 0) endAfter(longestPress); }, { signal });
  area.addEventListener('keydown', event => { if (event.key === ' ' && !event.repeat) endAfter(longestPress); }, { signal });
  for (const [type, delay] of [['pointerup', clickDelay], ['pointercancel', 0], ['keyup', 0], ['click', 0]] as const) {
    // The pointer can leave the area before it goes up.
    area.ownerDocument.addEventListener(type, () => { if (timer !== undefined) endAfter(delay); }, { signal, capture: true });
  }
  signal.addEventListener('abort', () => clearTimeout(timer));
  return change => {
    if (signal.aborted) return;
    if (timer === undefined) change();
    else waiting.push(change);
  };
}

/** Put the children in this order and do not touch a child that is already in its place. */
export function arrange(parent: Element, children: readonly Element[]) {
  const keep = new Set(children);
  for (const child of [...parent.children]) if (!keep.has(child)) child.remove();
  let next = parent.firstElementChild;
  for (const child of children) {
    if (child === next) next = next.nextElementSibling;
    else parent.insertBefore(child, next);
  }
}
