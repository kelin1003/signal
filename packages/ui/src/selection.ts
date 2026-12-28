import { followReset, requireElement, reserve } from './binding.js';

export type TableSelectionSettings = Readonly<{
  /** Runs one time for each action of the operator, also for a reset of the form that changes the selection. */
  onChange?: (ids: readonly string[]) => void;
  /**
   * Your application holds the selection, so a form reset keeps it and does not run onChange. Select different rows in your
   * own listener for the reset. The default is false: a form reset returns to the first selection.
   */
  keepOnReset?: boolean;
}>;

export type TableSelection = Readonly<{
  /** The values of the selected rows that the table lists now, in table order. */
  selected(): readonly string[];
  /** Select exactly these rows. This call does not run onChange. */
  select(ids: Iterable<string>): void;
  /**
   * Read the rows again after the body changes. A row that a filter removes is not in selected(),
   * so no action can change a row that the operator does not see. When the row returns, it is
   * selected again. This call does not run onChange.
   *
   * With bindVirtualRows, supply the values of all rows in table order, because the page contains
   * only some of them. Leave out each row that the operator cannot select. Signal keeps this list
   * until the next call that supplies one.
   */
  refresh(ids?: Iterable<string>): void;
  dispose(): void;
}>;

/**
 * Enhance the checkboxes of a table. Each row checkbox has data-select and a value. The header
 * checkbox has data-select-all and shows a mixed state. Shift selects a range of rows.
 */
export function bindTableSelection(table: HTMLTableElement, { onChange, keepOnReset }: TableSelectionSettings = {}): TableSelection {
  requireElement(table, 'bindTableSelection', 'table');
  let chosen = new Set<string>();
  let listed: readonly string[] | undefined;
  let anchor: string | undefined;
  let extend = false;
  /** The form of the rows. It stays when a filter removes all of them. */
  let form: HTMLFormElement | null = null;

  function boxes() {
    const found = Array.from(table.querySelectorAll<HTMLInputElement>('[data-select]'));
    if (found.some(box => !box.hasAttribute('value'))) {
      throw new TypeError('bindTableSelection: a row checkbox has no value. Set value to the identifier of its row.');
    }
    return found;
  }
  const order = () => listed
    ?? boxes().filter(box => !box.disabled && !box.closest('[hidden]')).map(box => box.value);
  const selected = () => order().filter(id => chosen.has(id));

  function show() {
    const rows = boxes();
    for (const box of rows) box.checked = !box.disabled && chosen.has(box.value);
    form = rows[0]?.form ?? form;
    const header = table.querySelector<HTMLInputElement>('[data-select-all]');
    if (!header) return;
    const count = selected().length;
    const total = order().length;
    header.checked = count > 0 && count === total;
    header.indeterminate = count > 0 && count < total;
  }

  for (const box of boxes()) if (box.checked) chosen.add(box.value);
  const first = new Set(chosen);
  const controller = reserve(table, 'bindTableSelection');
  const { signal } = controller;
  table.addEventListener('mousedown', event => {
    const box = event.target as HTMLElement;
    if (!event.shiftKey || !box.matches('[data-select]')) return;
    // The browser would also select the text between the two rows.
    event.preventDefault();
    box.focus();
  }, { signal });
  // In Firefox, the click that Shift+Space makes has no shiftKey.
  table.addEventListener('keydown', event => {
    if (event.key === ' ') extend = event.shiftKey;
  }, { signal });
  table.addEventListener('click', event => {
    if (event.detail > 0 || event.shiftKey) extend = event.shiftKey;
  }, { signal });
  table.addEventListener('change', event => {
    const box = event.target as HTMLInputElement;
    const rows = order();
    let changed: readonly string[];
    if (box.matches('[data-select-all]')) {
      changed = rows;
      anchor = undefined;
    } else if (box.matches('[data-select]')) {
      const from = extend && anchor !== undefined ? rows.indexOf(anchor) : -1;
      const to = rows.indexOf(box.value);
      changed = from < 0 || to < 0 ? [box.value] : rows.slice(Math.min(from, to), Math.max(from, to) + 1);
      anchor = box.value;
    } else return;
    for (const id of changed) {
      if (box.checked) chosen.add(id);
      else chosen.delete(id);
    }
    extend = false;
    show();
    onChange?.(selected());
  }, { signal });

  const afterReset = () => keepOnReset ? chosen : first;
  const endReset = followReset(table, target => target === (boxes()[0]?.form ?? form), signal, (reset, quiet) => {
    if (!reset) return;
    const before = selected().join('\n');
    chosen = new Set(afterReset());
    anchor = undefined;
    show();
    if (!quiet && selected().join('\n') !== before) onChange?.(selected());
  }, () => {
    for (const box of boxes()) box.defaultChecked = afterReset().has(box.value);
  });
  function refresh(ids?: Iterable<string>) {
    endReset();
    if (ids) listed = [...ids];
    show();
  }
  // A host can replace rows at any time, for example during a scroll. New checkboxes get their state before the paint.
  const observer = new MutationObserver(() => refresh());
  observer.observe(table, { childList: true, subtree: true });
  show();

  return {
    selected() {
      endReset();
      return selected();
    },
    select(ids) {
      endReset(true);
      chosen = new Set(ids);
      show();
    },
    refresh,
    dispose() {
      controller.abort();
      observer.disconnect();
    },
  };
}
