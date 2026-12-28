import { fieldError, followReset, requireElement, reserve } from './binding.js';

/** A period in epoch milliseconds. The end is after the start. */
export type TimeRange = Readonly<{ startMs: number; endMs: number }>;

export type TimeRangeProblem = 'incomplete' | 'reversed' | 'future' | 'too-long';

export type TimeRangeSettings = Readonly<{
  /** The time of the newest evidence. Presets end here, and a later end is a problem. */
  nowMs: number;
  /** The longest range that the data source can return. */
  maxMs?: number;
  /**
   * The range, or null. A range with the length of a preset that ends at nowMs selects that preset. Without this setting,
   * the markup gives the first range: the preset with aria-pressed="true", or the times in the two fields.
   */
  value?: TimeRange | null;
  /**
   * Your application holds the range, so a form reset keeps it and does not run onChange. Set a different range in your own
   * listener for the reset. The default is false: a form reset returns to the first range.
   */
  keepOnReset?: boolean;
  /** The text for each problem, for a page that is not in English. */
  messages?: Partial<Record<TimeRangeProblem, string>>;
  /**
   * Runs when the operator applies a valid range. It also runs with the first range, or with null, when a form reset
   * changes the range. A call of update does not run it.
   */
  onChange?: (range: TimeRange | null) => void;
}>;

export type TimeRangeControl = Readonly<{
  /** The last valid range, or null. A range with a problem does not replace it. */
  value(): TimeRange | null;
  /**
   * Change the settings. A new nowMs moves an active preset with the evidence, so read value()
   * after the call. A range that the operator typed stays. Call it also after you add or remove a preset button.
   */
  update(change: Partial<TimeRangeSettings>): void;
  dispose(): void;
}>;

type Check = () => TimeRangeProblem | null;

const minute = 60_000;

/** Find the first problem of a range, or return null for a range that a query can use. */
export function checkTimeRange(
  startMs: number | null,
  endMs: number | null,
  { nowMs, maxMs = Infinity }: Readonly<{ nowMs: number; maxMs?: number }>,
): TimeRangeProblem | null {
  if (startMs === null || endMs === null || !Number.isFinite(startMs) || !Number.isFinite(endMs)) return 'incomplete';
  if (endMs > nowMs) return 'future';
  if (startMs >= endMs) return 'reversed';
  return endMs - startMs > maxMs ? 'too-long' : null;
}

/** The value of a datetime-local input that shows UTC, for example 2026-01-15T10:05. */
export function toUtcInput(atMs: number): string {
  return new Date(atMs).toISOString().slice(0, 16);
}

/** Read a datetime-local value as UTC. An empty or invalid value is null, not a guess. */
export function fromUtcInput(value: string): number | null {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?$/.test(value)) return null;
  const atMs = Date.parse(value + 'Z');
  // A date such as 31 February can parse as a day in March.
  return Number.isFinite(atMs) && toUtcInput(atMs) === value.slice(0, 16) ? atMs : null;
}

function describe(problem: TimeRangeProblem, { nowMs, maxMs = Infinity }: TimeRangeSettings): string {
  switch (problem) {
    case 'incomplete': return 'A date or time is missing. Enter the complete start and end in UTC.';
    case 'reversed': return 'The end is not after the start. Enter a later end or an earlier start.';
    case 'future': return `The end is after the newest evidence. Enter ${toUtcInput(nowMs).replace('T', ' ')} UTC or earlier.`;
    case 'too-long': {
      const [size, unit] = [[1440, 'day'], [60, 'hour'], [1, 'minute']]
        .map(([minutes, unit]) => [maxMs / minute / Number(minutes), unit] as const)
        .find(([size]) => Number.isInteger(size)) ?? [Math.floor(maxMs / minute), 'minute'];
      return `The range is too long. Enter a range of ${size} ${unit}${size === 1 ? '' : 's'} or less.`;
    }
  }
}

function checkNow(nowMs: unknown) {
  if (typeof nowMs === 'number' && Number.isFinite(new Date(nowMs).getTime())) return;
  throw new RangeError(`bindTimeRange: nowMs is ${nowMs}. Supply epoch milliseconds.`);
}

let count = 0;

/**
 * Enhance a fieldset with preset buttons (data-minutes), a start field, an end field and a message.
 * All times are UTC, so a clock change cannot move the range.
 */
export function bindTimeRange(root: HTMLElement, settings: TimeRangeSettings): TimeRangeControl {
  requireElement(root, 'bindTimeRange');
  checkNow(settings?.nowMs);
  const inputs = root.querySelectorAll<HTMLInputElement>('input[type="datetime-local"]');
  const apply = root.querySelector<HTMLButtonElement>('[data-apply]');
  const message = root.querySelector<HTMLElement>('.sg-time-range-problem');
  if (inputs.length !== 2) {
    throw new TypeError(`bindTimeRange: the control has ${inputs.length} datetime-local fields. Add a start and an end.`);
  }
  if (!apply || !message) {
    throw new TypeError(`bindTimeRange: the control has no ${apply ? 'message' : 'apply button'}. Add an element with ${apply ? 'the class sg-time-range-problem' : 'data-apply'}.`);
  }
  const problemText = message;
  const [start, end] = inputs;
  const fields = Array.from(inputs, input => ({ input, showError: fieldError(input, problemText) }));
  /** The preset buttons in the page now. An application can add and remove them. */
  const presets = () => Array.from(root.querySelectorAll<HTMLButtonElement>('[data-minutes]'), button => {
    const length = Number(button.dataset.minutes) * minute;
    if (!(length > 0)) {
      throw new RangeError(`bindTimeRange: data-minutes is "${button.dataset.minutes}". Supply a number above zero.`);
    }
    return { button, length };
  });
  const pressed = presets().find(({ button }) => button.getAttribute('aria-pressed') === 'true');
  if (!problemText.id) problemText.id = `sg-time-range-${++count}`;

  let current = settings;
  let range: TimeRange | null = null;
  /** The operator typed the range, so it does not move with the evidence. */
  let fixed = false;
  /** The fields have a text that is not the range, because nobody applied it. */
  let draft = false;
  /** The problem in the message: the check that found it, and the time and the texts of the fields at that moment. */
  let failed: Readonly<{ check: Check; problem: TimeRangeProblem; nowMs: number; texts: string }> | null = null;

  const ending = (length: number): TimeRange => ({ startMs: current.nowMs - length, endMs: current.nowMs });
  /** The length of the active preset. */
  function active() {
    if (!range || fixed || range.endMs !== current.nowMs) return null;
    const length = range.endMs - range.startMs;
    return presets().some(preset => preset.length === length) ? length : null;
  }

  function showPresets() {
    const length = active();
    for (const preset of presets()) preset.button.setAttribute('aria-pressed', String(preset.length === length));
  }
  function write(property: 'value' | 'defaultValue', times: TimeRange | null) {
    // Native form submissions must preserve even a range shorter than a minute.
    function set(input: HTMLInputElement, ms?: number) {
      if (ms === undefined) {
        input[property] = '';
      } else if (ms % minute === 0) {
        input[property] = toUtcInput(ms);
      } else {
        input.step = ms % 1000 === 0 ? '1' : '0.001';
        input[property] = new Date(ms).toISOString().slice(0, -1);
      }
    }
    set(start, times?.startMs);
    set(end, times?.endMs);
  }
  function show() {
    showPresets();
    if (!draft) write('value', range);
    sync();
  }

  const textOf = (problem: TimeRangeProblem, nowMs = current.nowMs) =>
    current.messages?.[problem] ?? describe(problem, { ...current, nowMs });
  const concerns = (problem: TimeRangeProblem, input: HTMLInputElement) =>
    problem === 'incomplete' ? fromUtcInput(input.value) === null : input === (problem === 'too-long' ? start : end);

  const texts = () => fields.map(({ input }) => input.value).join();
  function explain(problem: TimeRangeProblem | null, nowMs?: number) {
    const text = problem ? textOf(problem, nowMs) : '';
    if (problemText.textContent !== text) problemText.textContent = text;
    for (const { input, showError } of fields) showError(problem !== null && concerns(problem, input));
  }
  /** Show the problem that a check finds, or no problem. */
  function mark(check: Check | null) {
    const problem = check?.() ?? null;
    failed = problem && check && { check, problem, nowMs: current.nowMs, texts: texts() };
    explain(problem);
    return problem;
  }

  const typed = () => [fromUtcInput(start.value), fromUtcInput(end.value)] as const;
  const checkTyped: Check = () => checkTimeRange(...typed(), current);
  /** Two empty fields are no range, and this is a problem only when the form needs one. A part of a date is not empty. */
  const checkForm: Check = () =>
    fields.some(({ input }) => input.value || input.required || input.validity.badInput) ? checkTyped() : null;

  /** A form cannot submit a range that a query cannot use. */
  function sync() {
    const problem = checkForm();
    for (const { input } of fields) input.setCustomValidity(problem && concerns(problem, input) ? textOf(problem) : '');
  }
  /** A new setting can end or change a problem, although the operator changes nothing. */
  function checkAgain() {
    sync();
    if (!failed) return;
    const problem = failed.check();
    // The operator can be in the middle of a date. Then a different problem waits until they apply it.
    if (problem && problem !== failed.problem && texts() !== failed.texts) return;
    // The first time stays in the text, because it is still correct. A screen reader would read a new text at each reading.
    failed = problem && { ...failed, problem, nowMs: Math.min(failed.nowMs, current.nowMs) };
    explain(problem, failed?.nowMs);
  }

  function applyTyped() {
    if (mark(checkTyped)) return;
    const [startMs, endMs] = typed();
    draft = false;
    if (startMs === range?.startMs && endMs === range?.endMs) return;
    range = { startMs: startMs!, endMs: endMs! };
    fixed = true;
    show();
    current.onChange?.(range);
  }

  function applyPreset(length: number) {
    draft = false;
    if (mark(() => checkTimeRange(current.nowMs - length, current.nowMs, current))) return show();
    range = ending(length);
    fixed = false;
    show();
    current.onChange?.(range);
  }

  /** Start again without a problem, and show the range or the text that a server wrote. */
  function restart(keepText = false) {
    draft = keepText;
    show();
    mark(null);
  }
  function assign(value: TimeRange | null, keepText?: boolean) {
    range = value;
    fixed = false;
    restart(keepText);
  }

  const controller = reserve(root, 'bindTimeRange');
  const { signal } = controller;
  root.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-minutes]:enabled');
    if (button) applyPreset(Number(button.dataset.minutes) * minute);
  }, { signal });
  apply.addEventListener('click', applyTyped, { signal });
  // The application can need a range only for some answers.
  const observer = new MutationObserver(checkAgain);
  for (const input of inputs) {
    observer.observe(input, { attributeFilter: ['required'] });
    input.addEventListener('input', () => {
      draft = true;
      sync();
      // Remove a problem as soon as it is corrected. Report a new one only when the operator applies.
      if (failed && !checkForm()) mark(null);
    }, { signal });
    // A part of a date makes no input event.
    input.addEventListener('keyup', checkAgain, { signal });
    // The form checks its fields before it submits.
    input.addEventListener('invalid', () => { mark(checkForm); }, { signal });
    input.addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      applyTyped();
    }, { signal });
  }

  if (settings.value !== undefined) {
    assign(settings.value);
  } else if (pressed) {
    assign(ending(pressed.length));
  } else {
    const [startMs, endMs] = typed();
    const problem = checkTyped();
    // A wrong text of a server stays, so that the operator can correct it.
    assign(problem ? null : { startMs: startMs!, endMs: endMs! }, problem !== null && fields.some(({ input }) => input.value));
  }
  const first = { range, length: active(), draft, errors: fields.map(({ input }) => input.validationMessage) };
  // A preset always ends at the newest evidence, also after a reset.
  const firstRange = () => first.length === null ? first.range : ending(first.length);
  const endReset = followReset(root, form => form === start.form, signal, (reset, quiet) => {
    if (!reset) return sync();
    if (current.keepOnReset) return restart();
    const before = range;
    assign(firstRange(), first.draft);
    if (!quiet && (range?.startMs !== before?.startMs || range?.endMs !== before?.endMs)) current.onChange?.(range);
  }, () => {
    const wrong = first.draft && !current.keepOnReset;
    if (!wrong) write('defaultValue', current.keepOnReset ? range : firstRange());
    fields.forEach(({ input }, index) => input.setCustomValidity(wrong ? first.errors[index] : ''));
  });

  return {
    value() {
      endReset();
      return range;
    },
    update(change) {
      if (change.nowMs !== undefined) checkNow(change.nowMs);
      endReset(change.value !== undefined);
      const length = active();
      current = { ...current, ...change };
      if (change.value !== undefined) return assign(change.value);
      if (length === null) {
        // The fields stay as they are, because the operator can be in the middle of a date.
        showPresets();
      } else {
        range = ending(length);
        show();
      }
      checkAgain();
    },
    dispose() {
      controller.abort();
      observer.disconnect();
      mark(null);
      for (const { input } of fields) input.setCustomValidity('');
    },
  };
}
