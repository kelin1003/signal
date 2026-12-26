export type Sample = Readonly<{ atMs: number; value: number | null }>;

export type TrendModel = Readonly<{
  /** Sorted, unique observations. Include null for each missing period. */
  samples: readonly Sample[];
  threshold: number;
  unit: string;
  label: string;
  locale?: string;
  timeZone?: string;
  interval?: Readonly<{ startMs: number; endMs: number }>;
}>;

export type SortDirection = 'ascending' | 'descending';

/** Sort unformatted values of one kind. Missing values stay last in either direction. */
export function sortRows<T>(
  rows: readonly T[],
  get: (row: T) => string | number | null,
  direction: SortDirection,
): T[] {
  const collator = new Intl.Collator(undefined, { numeric: true });
  const sign = direction === 'ascending' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = get(left);
    const b = get(right);
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    const delta = typeof a === 'number' && typeof b === 'number'
      ? a - b
      : collator.compare(String(a), String(b));
    return sign * delta;
  });
}

export function formatValue(value: number | null, locale = 'en'): string {
  if (value === null || !Number.isFinite(value)) return 'Missing';
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 15 }).format(value);
}

/** Give the title tabindex="-1" for long content. Supply a stable fallback when filtering. */
export function openDialog(
  dialog: HTMLDialogElement,
  opener: HTMLElement,
  fallback?: HTMLElement,
): void {
  if (dialog.open) return;
  dialog.showModal();
  dialog.querySelector<HTMLElement>(':is(h1, h2, h3, h4, h5, h6)[tabindex="-1"]')?.focus();
  dialog.addEventListener('close', () => {
    if (opener.isConnected && !opener.matches(':disabled')) opener.focus();
    if (opener.ownerDocument.activeElement !== opener) fallback?.focus();
  }, { once: true });
}

/**
 * Enhance a horizontal tablist with automatic activation. Give each tab a
 * unique aria-controls target inside root. Dispose before replacing its markup.
 */
export function bindTabs(root: HTMLElement): () => void {
  const list = root.querySelector('[role="tablist"]');
  if (!list) throw new TypeError('Tabs must include a labelled tablist.');
  const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
  const panels = tabs.map(tab => {
    const id = tab.getAttribute('aria-controls');
    const panel = id && targets.find(target => target.id === id);
    if (!panel) {
      throw new TypeError('Each tab must reference its own tabpanel in the same container.');
    }
    return panel;
  });
  const enabled = tabs.filter(tab => !tab.disabled);
  if (!enabled.length || new Set(panels).size !== tabs.length) {
    throw new TypeError('Tabs require distinct panels and at least one enabled tab.');
  }

  function activate(current: HTMLButtonElement) {
    tabs.forEach((tab, index) => {
      const selected = current === tab;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      panels[index].hidden = !selected;
    });
  }

  const controller = new AbortController();
  const { signal } = controller;
  activate(enabled.find(tab => tab.getAttribute('aria-selected') === 'true') ?? enabled[0]);
  enabled.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab), { signal });
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const forward = getComputedStyle(tab).direction === 'rtl' ? -1 : 1;
      let destination: number;
      switch (event.key) {
        case 'ArrowRight': destination = index + forward; break;
        case 'ArrowLeft': destination = index - forward; break;
        case 'Home': destination = 0; break;
        case 'End': destination = enabled.length - 1; break;
        default: return;
      }
      event.preventDefault();
      const next = enabled[(destination + enabled.length) % enabled.length];
      activate(next);
      next.focus();
    }, { signal });
  });
  return () => controller.abort();
}

/**
 * Enhance an existing, adjacent role=tooltip description. Keep interactive
 * content in a popover. The returned function disconnects all listeners.
 */
export function bindTooltip(trigger: HTMLElement): () => void {
  const description = trigger.nextElementSibling;
  const ids = trigger.getAttribute('aria-describedby')?.split(/\s+/);
  if (!(description instanceof HTMLElement) || description.getAttribute('role') !== 'tooltip' || !ids?.includes(description.id)) {
    throw new TypeError('The trigger must describe itself with the adjacent tooltip ID.');
  }
  const controller = new AbortController();
  const { signal } = controller;
  let timer: ReturnType<typeof setTimeout>;

  const tip = description;
  function hide() {
    clearTimeout(timer);
    tip.hidden = true;
    trigger.ownerDocument.removeEventListener('keydown', escape);
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      hide();
    }
  }
  function show() {
    clearTimeout(timer);
    tip.hidden = false;
    trigger.ownerDocument.addEventListener('keydown', escape);
  }
  function deferHide() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!trigger.matches(':focus, :hover') && !tip.matches(':hover')) hide();
    }, 120);
  }
  for (const node of [trigger, tip]) {
    node.addEventListener('pointerenter', show, { signal });
    node.addEventListener('pointerleave', deferHide, { signal });
  }
  trigger.addEventListener('focus', show, { signal });
  trigger.addEventListener('blur', deferHide, { signal });
  hide();
  return () => {
    controller.abort();
    hide();
  };
}

/** Copy only the supplied text. Keep the source selectable if clipboard access is denied. */
export async function copyText(source: HTMLElement): Promise<'copied' | 'selected' | 'unavailable'> {
  try {
    await navigator.clipboard.writeText(source.textContent ?? '');
    return 'copied';
  } catch {
    const selection = source.ownerDocument.getSelection();
    if (!selection || !source.isConnected) return 'unavailable';
    selection.selectAllChildren(source);
    return selection.isCollapsed ? 'unavailable' : 'selected';
  }
}
