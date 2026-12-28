import { activeIn, arrange, betweenPresses, requireElement, reserve } from './binding.js';

export type RowWindow = Readonly<{
  /** The first row to render, and the row after the last one. */
  start: number;
  end: number;
  /** The height in pixels of the rows that are not rendered, above and below. */
  before: number;
  after: number;
}>;

/**
 * Calculate the rows to render for a scroll position. The function has no DOM dependency.
 * Browsers limit the height of an element, so nobody can reach the end of more than about 300,000 rows.
 */
export function rowWindow({ scrollTop, height, rowHeight, count, overscan = 8 }: Readonly<{
  scrollTop: number;
  height: number;
  rowHeight: number;
  count: number;
  /** Extra rows on each side, so that a fast scroll does not show a gap. The default is 8. */
  overscan?: number;
}>): RowWindow {
  if (!(rowHeight > 0)) {
    throw new RangeError(`rowWindow: rowHeight is ${rowHeight}. Supply the height of one row in pixels.`);
  }
  const visible = Math.ceil(height / rowHeight) + 1;
  // Safari reports a position outside the content while the page bounces.
  const first = Math.max(0, Math.min(Math.floor(scrollTop / rowHeight), count - visible));
  const start = Math.max(0, first - overscan);
  const end = Math.min(count, first + visible + overscan);
  return { start, end, before: start * rowHeight, after: (count - end) * rowHeight };
}

export type VirtualRows<T> = Readonly<{
  /**
   * Replace the data. The scroll position stays. Focus stays in the same row when the row still
   * exists, and moves to the scroll container when it does not. While the operator presses a control
   * in the rows, the update waits for the end of the press, so that the click is not lost.
   */
  update(rows: readonly T[]): void;
  /** Scroll until the row is in view. The first row is 0. */
  scrollTo(index: number): void;
  /** Stop. The rows that are in the page stay there. */
  dispose(): void;
}>;

// Firefox has the lowest limit for the height of an element. Rows below it have no place on the page.
const highest = 17_800_000;

/**
 * Render only the visible rows of a long table. Put the table in a .sg-table-scroll container
 * with a limited height. Signal keeps aria-rowcount and aria-rowindex correct.
 *
 * Signal owns the first tbody and replaces its rows. All rows must have the height of the first one.
 * Put a message row in a second tbody.
 */
export function bindVirtualRows<T>(
  table: HTMLTableElement,
  settings: Readonly<{
    /** All rows of the data, in the order of the table. */
    rows: readonly T[];
    /**
     * Make the element of a row. After an update, current is the element of the row with the same key.
     * Change it and return it to keep an open menu or a text field in the row. A new element replaces it.
     */
    render: (row: T, index: number, current?: HTMLTableRowElement) => HTMLTableRowElement;
    /** Extra rows on each side. The default is 8. */
    overscan?: number;
    /** The identity of a row. Supply it when an update brings new objects for the same rows. */
    key?: (row: T) => unknown;
  }>,
): VirtualRows<T> {
  requireElement(table, 'bindVirtualRows', 'table');
  const scroll = table.closest<HTMLElement>('.sg-table-scroll');
  if (!scroll) {
    throw new TypeError('bindVirtualRows: the table has no scroll container. Put it in an element with the class sg-table-scroll.');
  }
  const { render, overscan, key = (row: T) => row } = settings;
  const body = table.tBodies[0] ?? table.createTBody();
  const headings = Array.from(table.tHead?.rows ?? []);
  const controller = reserve(table, 'bindVirtualRows');
  const { signal } = controller;
  const afterPress = betweenPresses(body, signal);
  let rows = settings.rows;
  let rendered = new Map<number, HTMLTableRowElement>();
  /** The key of each element. The application can change its array before it calls update. */
  const keys = new WeakMap<HTMLTableRowElement, unknown>();
  /** The elements of the previous data, by key. */
  let previous = new Map<unknown, HTMLTableRowElement>();
  let shown = '';
  // The first draw uses this estimate. The first row then gives the real height.
  let rowHeight = 40;
  let height = scroll.clientHeight;
  /** The scroll position at which the first row touches the sticky header. */
  let lead = 0;

  function focusedIndex() {
    const active = activeIn(table);
    if (!active || !body.contains(active)) return -1;
    for (const [index, row] of rendered) if (row.contains(active)) return index;
    return -1;
  }

  function make(index: number) {
    const id = key(rows[index]);
    const row = render(rows[index], index, previous.get(id));
    previous.delete(id);
    keys.set(row, id);
    row.setAttribute('aria-rowindex', String(headings.length + index + 1));
    return row;
  }

  /** The row with focus stays in the page when it is out of view, because its removal would lose focus. */
  function draw(top = scroll!.scrollTop, held = focusedIndex()) {
    const { start, end } = rowWindow({ scrollTop: top - lead, height, rowHeight, count: rows.length, overscan });
    const next = `${start} ${end}`;
    if (next === shown) return;
    shown = next;

    const indexes = Array.from({ length: end - start }, (_, offset) => start + offset);
    if (held >= end) indexes.push(held);
    else if (held >= 0 && held < start) indexes.unshift(held);

    const before = rendered;
    rendered = new Map();
    const content: HTMLTableRowElement[] = [];
    let position = 0;
    function fill(to: number) {
      if (to === position) return;
      const spacer = document.createElement('tr');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = `${(to - position) * rowHeight}px`;
      content.push(spacer);
    }
    for (const index of indexes) {
      fill(index);
      const row = before.get(index) ?? make(index);
      rendered.set(index, row);
      content.push(row);
      position = index + 1;
    }
    fill(rows.length);
    arrange(body, content);
  }

  /** Draw again for a position that the old content can be too short for. */
  function redraw(top: number, held?: number) {
    shown = '';
    draw(top, held);
    scroll!.scrollTo({ top, behavior: 'instant' });
  }

  /** Read the sizes again after a change of density, text size or container. The first visible row stays. */
  function measure() {
    const position = (scroll!.scrollTop - lead) / rowHeight;
    height = scroll!.clientHeight;
    lead = body.getBoundingClientRect().top - scroll!.getBoundingClientRect().top - scroll!.clientTop
      + scroll!.scrollTop - (table.tHead?.offsetHeight ?? 0);
    const [first] = rendered.values();
    const measured = first?.getBoundingClientRect().height;
    if (!measured || measured === rowHeight) return draw();
    rowHeight = measured;
    count();
    redraw(position > 0 ? lead + position * rowHeight : scroll!.scrollTop);
  }

  let warned = false;
  function count() {
    table.setAttribute('aria-rowcount', String(headings.length + rows.length));
    if (warned || rows.length * rowHeight <= highest) return;
    warned = true;
    console.warn(`bindVirtualRows: ${rows.length} rows are higher than a browser can show, so nobody can reach the last ones. Give the operator a filter or pages.`);
  }

  function replace(next: readonly T[]) {
    const top = scroll!.scrollTop;
    const active = activeIn(table);
    const held = focusedIndex();
    const identity = held < 0 ? undefined : keys.get(rendered.get(held)!);
    const path: number[] = [];
    if (held >= 0) {
      for (let node = active!; node !== rendered.get(held); node = node.parentElement!) {
        path.unshift(Array.from(node.parentElement!.children).indexOf(node));
      }
    }
    previous = new Map(Array.from(rendered.values(), row => [keys.get(row), row]));
    rendered = new Map();
    rows = next;
    count();
    const index = held < 0 ? -1 : rows.findIndex(row => key(row) === identity);
    redraw(top, index);
    previous.clear();
    if (held < 0 || activeIn(table) === active) return;
    const target = path.reduce<Element | undefined>((node, child) => node?.children[child], rendered.get(index));
    (target as HTMLElement | undefined)?.focus({ preventScroll: true });
    if (!target || activeIn(table) !== target) scroll!.focus({ preventScroll: true });
  }

  headings.forEach((row, index) => row.setAttribute('aria-rowindex', String(index + 1)));
  body.replaceChildren();
  count();
  draw();
  measure();

  scroll.addEventListener('scroll', () => draw(), { signal, passive: true });
  // Signal keeps the position. The anchoring of the browser would move it a second time.
  const anchoring = scroll.style.overflowAnchor;
  scroll.style.overflowAnchor = 'none';
  /** The newest data that waits for the end of a press. */
  let latest: readonly T[] | undefined;
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  });
  observer.observe(scroll);
  observer.observe(table);

  return {
    update(next) {
      latest = next;
      afterPress(() => {
        if (!latest) return;
        const data = latest;
        latest = undefined;
        replace(data);
      });
    },
    scrollTo(index) {
      afterPress(() => redraw(lead + Math.max(0, Math.min(index, rows.length - 1)) * rowHeight));
    },
    dispose() {
      controller.abort();
      scroll.style.overflowAnchor = anchoring;
      observer.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
