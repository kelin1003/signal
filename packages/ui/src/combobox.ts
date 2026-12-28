import { activeIn, betweenPresses, fieldError, followReset, requireElement, reserve } from './binding.js';
import { placeOverlay } from './placement.js';
import { fold, languageOf, matchRanges, searchTerms } from './search-text.js';

export type ComboboxOption = Readonly<{
  /** The value that a form submits. It is unique in the list. */
  value: string;
  /** The visible name. The field shows it after the selection. */
  label: string;
  /** Secondary text, such as a region or an address. A search also matches it. */
  detail?: string;
  /** The operator sees this option and cannot select it. */
  disabled?: boolean;
}>;

export type ComboboxMessages = Readonly<{
  /** No option matches the text. */
  empty: string;
  /** The status is loading. */
  loading: string;
  /** The status is error. */
  error: string;
  /** Announced after each change of the list. */
  results(count: number): string;
  /** The last row of a list that is too long to show completely. */
  limited(shown: number, total: number): string;
  /** The error for text that is not a value. The operator sees it below the field. */
  unmatched(text: string): string;
}>;

export type ComboboxStatus = 'ready' | 'loading' | 'error';

export type ComboboxSettings = Readonly<{
  /** The options in the order of the list. The array is empty while they load. */
  options: readonly ComboboxOption[];
  /** The value of the selected option, or null. */
  value?: string | null;
  /**
   * Your application holds the value, so a form reset keeps it and does not run onChange. Set a different value in your
   * own listener for the reset. The default is false: a form reset returns to the first value.
   */
  keepOnReset?: boolean;
  /** The condition of a request for options. The default is ready. */
  status?: ComboboxStatus;
  /** The language of the search. Without it, Signal uses the nearest lang attribute. */
  locale?: string;
  /** The texts for a page that is not in English. */
  messages?: Partial<ComboboxMessages>;
  /**
   * Runs when the operator selects an option, or with null when an edit or Escape ends the selection. It also runs with the
   * first option, or with null, when a form reset changes the selection.
   */
  onChange?: (option: ComboboxOption | null) => void;
  /**
   * Supply this function to search on a server. It receives the text of the field.
   * Signal then shows the options as you supply them and does not filter them.
   * The signal aborts when a newer query starts. Pass it to fetch, and ignore an answer after it aborts.
   */
  onQuery?: (query: string, signal: AbortSignal) => void;
}>;

export type ComboboxControl = Readonly<{
  /** The selected value, or null. Text that matches no option is not a value. */
  value(): string | null;
  /** Change the options, the status or the value. The text of the operator stays. */
  update(change: Partial<ComboboxSettings>): void;
  dispose(): void;
}>;

// A longer list is slow to render and to read. The search is the way to the other options.
const mostRows = 100;

const defaultMessages: ComboboxMessages = {
  empty: 'No option matches.',
  loading: 'Options are loading.',
  error: 'The options did not load.',
  results: count => count === 1 ? '1 option' : `${count.toLocaleString('en')} options`,
  limited: (shown, total) => `First ${shown} of ${total.toLocaleString('en')} options. Type to find more.`,
  unmatched: text => `No option is selected for "${text}". Select an option from the list.`,
};

/**
 * Enhance the markup of a combobox: an input with role=combobox and a list with role=listbox
 * in one container. A hidden input in the container carries the value to a form.
 */
export function bindCombobox(root: HTMLElement, settings: ComboboxSettings): ComboboxControl {
  requireElement(root, 'bindCombobox');
  if (!settings?.options) throw new TypeError('bindCombobox: supply options, or [] while loading.');
  function part<T extends HTMLElement>(selector: string) {
    const element = root.querySelector<T>(selector);
    if (!element) throw new TypeError(`bindCombobox: add ${selector} to the container.`);
    return element;
  }
  const input = part<HTMLInputElement>('input[role="combobox"]');
  const list = part('[role="listbox"][popover="manual"][id]');
  const status = part('[role="status"]');
  /** The field for the form. An application can add it later. */
  const field = () => root.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (input.getAttribute('aria-controls') !== list.id) {
    throw new TypeError(`bindCombobox: set aria-controls to "${list.id}".`);
  }
  const { ownerDocument } = root;
  const controller = reserve(root, 'bindCombobox');
  const { signal } = controller;
  const afterPress = betweenPresses(list, signal);
  const showError = fieldError(input, status);

  let current = settings;
  let locale: string | undefined;
  let messages = defaultMessages;
  let searchable: Readonly<{ option: ComboboxOption; text: string }>[] = [];
  let chosen: ComboboxOption | null = null;
  let shown: readonly ComboboxOption[] = [];
  /** What the rows in the page show. With equal content they stay, because a new row would lose a press. */
  let drawn = '';
  let total = 0;
  let active: string | null = null;
  let stop: (() => void) | undefined;
  let asked: string | undefined;
  let request = new AbortController();
  let marked = false;
  let pressing = false;

  const rows = () => Array.from(list.querySelectorAll<HTMLElement>('[role="option"]:not([data-message])'));
  // The label of the selection is not a search. The operator then sees all options.
  const query = () => chosen ? '' : input.value.trim();

  function configure() {
    locale = current.locale ?? languageOf(input);
    messages = { ...defaultMessages, ...current.messages };
    searchable = current.onQuery ? [] : current.options.map(option => ({
      option, text: fold(`${option.label}\n${option.detail ?? ''}`, locale),
    }));
  }
  /** Look for the option of a value. An unknown value stays visible as it is, and is not lost. */
  function optionOf(value: string | null | undefined) {
    if (value == null || value === '') return null;
    return current.options.find(option => option.value === value) ?? { value, label: value };
  }
  /** The newest data of an option. The answer of a server search can miss it, and then it stays as it is. */
  function renew(option: ComboboxOption | null) {
    return option && (current.options.find(({ value }) => value === option.value) ?? option);
  }

  function mark(on: boolean) {
    if (on === marked) return;
    marked = on;
    status.id ||= `${list.id}-status`;
    showError(on);
    if (on) status.dataset.tone = 'danger';
    else delete status.dataset.tone;
    status.textContent = on ? messages.unmatched(input.value.trim()) : '';
  }
  function fill(option: ComboboxOption | null) {
    const hidden = field();
    if (hidden) hidden.value = option?.value ?? '';
  }
  /** Keep the form in agreement with the selection. A form cannot submit text that is not a value. */
  function sync() {
    fill(chosen);
    const text = input.value.trim();
    input.setCustomValidity(chosen || !text ? '' : messages.unmatched(text));
  }

  function textWithMarks(text: string, terms: readonly string[]) {
    const parts: (Node | string)[] = [];
    let from = 0;
    for (const [start, end] of matchRanges(text, terms, locale)) {
      const match = ownerDocument.createElement('mark');
      match.textContent = text.slice(start, end);
      parts.push(text.slice(from, start), match);
      from = end;
    }
    return [...parts, text.slice(from)];
  }
  function optionRow(option: ComboboxOption, index: number, terms: readonly string[]) {
    const row = ownerDocument.createElement('li');
    row.id = `${list.id}-${index}`;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', String(option.value === chosen?.value));
    if (option.disabled) row.setAttribute('aria-disabled', 'true');
    const label = ownerDocument.createElement('span');
    label.append(...textWithMarks(option.label, terms));
    row.append(label);
    if (option.detail) {
      const detail = ownerDocument.createElement('small');
      detail.append(...textWithMarks(option.detail, terms));
      row.append(' ', detail);
    }
    return row;
  }
  /** A listbox can contain options only, so a message is an option that nobody can reach or select. */
  function messageRow(text: string) {
    const row = ownerDocument.createElement('li');
    row.setAttribute('role', 'option');
    row.setAttribute('aria-disabled', 'true');
    row.setAttribute('aria-selected', 'false');
    row.setAttribute('data-message', '');
    row.textContent = text;
    return row;
  }

  function showActive() {
    const index = shown.findIndex(option => option.value === active);
    if (index < 0) active = null;
    list.querySelector('[data-active]')?.removeAttribute('data-active');
    const row = rows()[index];
    if (!row) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    row.setAttribute('data-active', '');
    input.setAttribute('aria-activedescendant', row.id);
    // scrollIntoView would also scroll the page.
    const above = row.offsetTop - list.scrollTop;
    const below = above + row.offsetHeight - list.clientHeight;
    if (above < 0) list.scrollTop += above;
    else if (below > 0) list.scrollTop += below;
  }
  function render() {
    const state = current.status ?? 'ready';
    const terms = searchTerms(query(), locale);
    const found = current.onQuery ? current.options
      : searchable.filter(({ text }) => terms.every(term => text.includes(term))).map(({ option }) => option);
    total = state === 'error' ? 0 : found.length;
    shown = found.slice(0, state === 'error' ? 0 : mostRows);
    const notes = [];
    if (state !== 'ready') notes.push(messages[state]);
    else if (!total) notes.push(messages.empty);
    const limited = total > shown.length ? messages.limited(shown.length, total) : '';
    list.setAttribute('aria-busy', String(state === 'loading'));
    const content = JSON.stringify([
      notes, limited, terms, locale, chosen?.value,
      shown.map(({ value, label, detail, disabled }) => [value, label, detail, disabled]),
    ]);
    if (content !== drawn) {
      drawn = content;
      list.replaceChildren(
        ...notes.map(messageRow),
        ...shown.map((option, index) => optionRow(option, index, terms)),
        ...(limited ? [messageRow(limited)] : []),
      );
    }
    showActive();
    const announcement = notes[0] ?? (limited || messages.results(total));
    if (status.textContent !== announcement) status.textContent = announcement;
  }

  function ask() {
    if (!current.onQuery || query() === asked) return;
    asked = query();
    request.abort();
    request = new AbortController();
    current.onQuery(asked, request.signal);
  }
  /** Ask the browser, because it also closes a list that moves in the document. */
  const isOpen = () => list.matches(':popover-open');
  function open() {
    if (isOpen() || locked()) return;
    close();
    mark(false);
    list.showPopover();
    stop = placeOverlay(list, input, { matchWidth: true }, close);
    input.setAttribute('aria-expanded', 'true');
    ask();
    render();
  }
  function close() {
    if (!stop) return;
    stop();
    stop = undefined;
    active = null;
    list.hidePopover();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    status.textContent = '';
  }
  function choose(option: ComboboxOption | null, quiet = false) {
    const changed = option?.value !== chosen?.value;
    chosen = option;
    input.value = option?.label ?? '';
    request.abort();
    asked = undefined;
    close();
    mark(false);
    sync();
    if (changed && !quiet) current.onChange?.(option);
  }
  const locked = () => input.matches(':read-only');
  const lockObserver = new MutationObserver(() => {
    if (locked()) close();
  });
  lockObserver.observe(input, { attributeFilter: ['readonly', 'disabled'] });
  /** Decide about the text when the operator leaves the field or submits the form. */
  function settle() {
    if (locked()) return;
    const text = input.value.trim();
    if (chosen || !text) return;
    const same = current.options.filter(option => !option.disabled && fold(option.label, locale) === fold(text, locale));
    if (same.length === 1) {
      choose(same[0]);
    } else if (pressing) {
      // The error moves the content below the field. During a press, a button there would lose its click.
      ownerDocument.addEventListener('mouseup', () => setTimeout(() => {
        if (!isOpen() && !signal.aborted && activeIn(input) !== input) settle();
      }), { signal, once: true });
    } else {
      mark(true);
    }
  }

  function move(step: 1 | -1) {
    if (!isOpen()) {
      open();
      active = step === 1 && chosen ? chosen.value : null;
      showActive();
      if (active !== null) return;
    }
    if (!shown.length) return;
    const index = shown.findIndex(option => option.value === active);
    const next = index < 0 && step < 0 ? shown.length - 1 : (index + step + shown.length) % shown.length;
    active = shown[next].value;
    showActive();
  }
  /** Give the arrow keys back to the text. */
  function leaveList() {
    active = null;
    showActive();
  }

  input.addEventListener('input', () => {
    const ended = chosen !== null;
    chosen = null;
    active = null;
    mark(false);
    sync();
    if (ended) current.onChange?.(null);
    if (isOpen()) {
      ask();
      render();
    } else {
      open();
    }
  }, { signal });
  input.addEventListener('click', open, { signal });
  ownerDocument.addEventListener('mousedown', () => { pressing = true; }, { signal, capture: true });
  ownerDocument.addEventListener('mouseup', () => { pressing = false; }, { signal, capture: true });
  input.addEventListener('blur', () => {
    close();
    // The field keeps the focus when the operator changes to a different window.
    if (activeIn(input) !== input) settle();
  }, { signal });
  input.addEventListener('keydown', event => {
    if (locked()) return close();
    // Safari reports the Enter key that ends a composition with the code 229 only.
    if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey) return;
    if (event.altKey) {
      if (event.key === 'ArrowDown') open();
      else if (event.key === 'ArrowUp') close();
      else return;
      event.preventDefault();
      return;
    }
    if (event.shiftKey && event.key !== 'Enter' && event.key !== 'Escape') return;
    switch (event.key) {
      case 'ArrowDown': move(1); break;
      case 'ArrowUp': move(-1); break;
      case 'ArrowLeft':
      case 'ArrowRight':
        if (isOpen()) leaveList();
        return;
      case 'Home':
      case 'End': {
        if (!isOpen()) return;
        const position = event.key === 'Home' ? 0 : input.value.length;
        leaveList();
        input.setSelectionRange(position, position);
        break;
      }
      case 'Enter': {
        if (!isOpen()) {
          settle();
          return;
        }
        const option = shown.find(item => item.value === active);
        if (option && !option.disabled) {
          choose(option);
        } else if (!option) {
          close();
          settle();
        }
        break;
      }
      case 'Escape':
        if (isOpen()) close();
        else if (input.value) choose(null);
        else return;
        event.stopPropagation();
        break;
      default: return;
    }
    event.preventDefault();
  }, { signal });

  // A press in the list must not take the focus from the field.
  list.addEventListener('mousedown', event => event.preventDefault(), { signal });
  list.addEventListener('click', event => {
    if (locked()) return close();
    const option = shown[rows().findIndex(row => row.contains(event.target as Node))];
    if (option && !option.disabled) choose(option);
  }, { signal });

  configure();
  chosen = optionOf(settings.value === undefined ? field()?.value : settings.value);
  let first = chosen;
  if (chosen) input.value = chosen.label;
  sync();
  const afterReset = () => current.keepOnReset ? chosen : first;
  const endReset = followReset(input, form => form === input.form, signal, (reset, quiet) => {
    if (reset) choose(afterReset(), quiet);
    else sync();
  }, () => {
    input.defaultValue = afterReset()?.label ?? '';
    input.setCustomValidity('');
    fill(afterReset());
  });

  return {
    value() {
      endReset();
      return chosen?.value ?? null;
    },
    update(change) {
      endReset('value' in change);
      current = { ...current, ...change };
      configure();
      first = renew(first);
      const before = chosen;
      if ('value' in change && (change.value ?? null) !== (chosen?.value ?? null)) {
        chosen = optionOf(change.value);
        input.value = chosen?.label ?? '';
        mark(false);
      } else if (chosen) {
        // The label can change, for example after a site gets a new name.
        chosen = renew(chosen)!;
        if (input.value === before?.label) input.value = chosen.label;
      }
      sync();
      if (isOpen()) afterPress(() => { if (isOpen()) render(); });
      // The options can arrive after the operator typed a complete label and left the field.
      else if (marked) settle();
    },
    dispose() {
      lockObserver.disconnect();
      controller.abort();
      request.abort();
      close();
      mark(false);
      input.setCustomValidity('');
    },
  };
}
