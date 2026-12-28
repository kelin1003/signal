'use client';

import { rowWindow, type RowWindow, type SortDirection } from '@signal/ui';
import {
  useCallback, useRef, useState, type ChangeEvent, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode,
  type RefCallback,
} from 'react';
import { useFormReset } from './refs.js';

export type SortHeaderProps = Omit<ComponentProps<'th'>, 'aria-sort' | 'children'> & {
  /** The direction of the sorted column. Omit it on all other columns. */
  direction?: SortDirection | null;
  /** Runs with the direction to use now. Pass it to sortRows from @signal/ui. */
  onSort: (direction: SortDirection) => void;
  /** The visible name of the column, with its unit. */
  children: ReactNode;
};

/** Sort a table by one column. The button stays in place, so it keeps focus. */
export function SortHeader({ direction, onSort, children, ...rest }: SortHeaderProps) {
  return (
    <th scope="col" {...rest} aria-sort={direction ?? undefined}>
      <button type="button" onClick={() => onSort(direction === 'ascending' ? 'descending' : 'ascending')}>
        {children}
      </button>
    </th>
  );
}

export type TableSelectionSettings = Readonly<{
  /** The selected ids, when your state holds them. Keep the ids of rows that a filter removed. */
  selected?: readonly string[];
  /** The first selected ids, when the hook holds them. */
  defaultSelected?: readonly string[];
  /**
   * Runs with all selected ids after each change: first the rows of the table, then the rows that a filter removed. For an
   * action, use the selected list that the hook returns. After a form reset it runs only when the hook holds the ids.
   */
  onSelectedChange?: (ids: readonly string[]) => void;
}>;

/** Properties for a native input with aria-label, or for the Checkbox component. */
export type SelectionCheckbox = Readonly<{
  type: 'checkbox';
  checked: boolean;
  /** Sets the mixed state, which has no attribute, and finds the form for a reset. */
  ref: RefCallback<HTMLInputElement>;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  onMouseDown?: (event: MouseEvent<HTMLInputElement>) => void;
}>;

export type ReactTableSelection = Readonly<{
  /** The selected rows that the table lists now, in table order. An action must not change a row that the operator does not see. */
  selected: readonly string[];
  /** The checkbox in the header. It shows a mixed state when some rows are selected. */
  all: SelectionCheckbox;
  /** The checkbox of one row. Shift changes all rows from the last one. */
  row(id: string): SelectionCheckbox;
  /** Select exactly these ids, also ids of rows that a filter removed. */
  select(ids: Iterable<string>): void;
}>;

/**
 * Select rows. Supply the ids of the rows that the table lists now, in table order. Leave out each row that the operator
 * cannot select. When a filter removes a row, its id is not in selected. When the row returns, it is selected again.
 * A form reset returns to the first selection. When your state holds the ids, set them again in onReset of the form.
 */
export function useTableSelection(ids: readonly string[], settings: TableSelectionSettings = {}): ReactTableSelection {
  const [first] = useState(settings.selected ?? settings.defaultSelected ?? []);
  const [own, setOwn] = useState(first);
  const last = useRef<string>(null);
  const extend = useRef(false);
  const chosen = new Set(settings.selected ?? own);
  const selected = ids.filter(id => chosen.has(id));

  function select(next: Iterable<string>) {
    const wanted = new Set(next);
    const result = [...new Set([...ids.filter(id => wanted.has(id)), ...wanted])];
    setOwn(result);
    settings.onSelectedChange?.(result);
  }
  function change(rows: readonly string[], on: boolean) {
    const next = new Set(chosen);
    for (const id of rows) {
      if (on) next.add(id);
      else next.delete(id);
    }
    select(next);
  }
  const inForm = useFormReset(() => {
    last.current = null;
    const changed = new Set(first).size !== chosen.size || first.some(id => !chosen.has(id));
    if (changed && !settings.selected) return select(first);
    // The browser changed the checkboxes. Render again, so that React writes the state in them.
    setOwn([...own]);
  });

  return {
    selected,
    select,
    all: {
      ...{ 'data-select-all': '' },
      type: 'checkbox',
      checked: ids.length > 0 && selected.length === ids.length,
      ref: input => {
        if (input) input.indeterminate = selected.length > 0 && selected.length < ids.length;
        return inForm(input);
      },
      onChange: event => {
        last.current = null;
        change(ids, event.currentTarget.checked);
      },
    },
    row: id => ({
      ...{ 'data-select': '' },
      type: 'checkbox',
      checked: chosen.has(id),
      ref: inForm,
      // In Firefox, the click that Shift+Space makes has no shiftKey.
      onKeyDown: event => { if (event.key === ' ') extend.current = event.shiftKey; },
      onMouseDown: event => {
        if (!event.shiftKey) return;
        // The browser would also select the text between the two rows.
        event.preventDefault();
        event.currentTarget.focus();
      },
      onChange: event => {
        // React reports a change of a checkbox from its click event.
        const click = event.nativeEvent as globalThis.MouseEvent;
        const range = click.shiftKey || (click.detail === 0 && extend.current);
        const from = range && last.current !== null ? ids.indexOf(last.current) : -1;
        const to = ids.indexOf(id);
        extend.current = false;
        last.current = id;
        change(from < 0 || to < 0 ? [id] : ids.slice(Math.min(from, to), Math.max(from, to) + 1), event.currentTarget.checked);
      },
    }),
  };
}

export type RowWindowSettings = Readonly<{
  /** The number of rows in the data. */
  count: number;
  /** The height of each row in pixels. All rows have the same height. */
  rowHeight: number;
  /** Extra rows on each side. */
  overscan?: number;
  /**
   * The height to assume on the server and before the first measurement.
   * @default 480
   */
  initialHeight?: number;
}>;

export type ReactRowWindow = RowWindow & Readonly<{
  /** Give this ref to the element that scrolls, such as TableScroll. */
  ref: RefCallback<HTMLElement>;
}>;

/** Render only the visible rows of a long table. Set aria-rowcount on the table and aria-rowindex on each row. */
export function useRowWindow({ count, rowHeight, overscan, initialHeight = 480 }: RowWindowSettings): ReactRowWindow {
  const [view, setView] = useState({ row: 0, height: initialHeight });
  const ref = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    // The state changes once for each row and not for each pixel, so most scroll events do not render.
    const measure = () => {
      const row = Math.max(0, Math.floor(element.scrollTop / rowHeight));
      const height = element.clientHeight;
      setView(old => old.row === row && old.height === height ? old : { row, height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, [rowHeight]);

  return {
    ref,
    ...rowWindow({ scrollTop: view.row * rowHeight, height: view.height, rowHeight, count, overscan }),
  };
}
