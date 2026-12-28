import { requireElement, reserve } from './binding.js';
import { knownSeverity, type AlarmSeverity } from './vocabulary.js';

export type LogEntry = Readonly<{
  /** The identity of the event. The log ignores a second entry with the same id. */
  id: string;
  /** The time of the event in epoch milliseconds, not the time when it arrived. */
  atMs: number;
  /** What occurred, in one line of plain text. */
  message: string;
  /** The device or service that sent the event. */
  source?: string;
  /** The rank from ITU-T X.733. A name that Signal does not know shows as indeterminate. */
  severity?: AlarmSeverity;
}>;

export type EventLogMessages = Readonly<{
  /**
   * The number of entries that arrived. The button that returns to the newest entry shows it,
   * and a screen reader hears it in place of a burst.
   */
  unread(count: number): string;
  /** The names of the severities, for a page that is not in English. */
  severity(severity: AlarmSeverity): string;
}>;

export type EventLogSettings = Readonly<{
  /** The most entries to keep. The oldest entries go first. The default is 500. */
  limit?: number;
  /** The language of the times and the numbers. The default is "en". */
  locale?: string;
  /** The IANA name of the time zone. The default is UTC. Name the zone in the label of the log. */
  timeZone?: string;
  /** The texts for a page that is not in English. */
  messages?: Partial<EventLogMessages>;
}>;

export type EventLogControl = Readonly<{
  /**
   * Add entries at the end, in the order that you supply. Signal writes them in the next frame.
   * An entry with a known id is ignored.
   */
  append(entries: readonly LogEntry[]): void;
  /** Show the newest entry and follow new ones. */
  follow(): void;
  /** Remove all entries, for example when the operator selects a different site. */
  clear(): void;
  dispose(): void;
}>;

/** A screen reader reads this many entries in one period. More entries become one summary. */
const readable = 5;
const period = 2000;

/**
 * Enhance a .sg-log container. The log follows new entries while the newest entry is in view.
 * It stops when the operator scrolls back, and then offers a button with the number of new entries.
 */
export function bindEventLog(root: HTMLElement, settings: EventLogSettings = {}): EventLogControl {
  requireElement(root, 'bindEventLog');
  const log = root.querySelector<HTMLElement>('[role="log"]');
  const list = log?.querySelector('ol');
  const button = root.querySelector<HTMLButtonElement>('[data-follow]');
  if (!log || !list) {
    throw new TypeError('bindEventLog: the container has no log. Add an element with role="log" and an ol in it.');
  }
  if (!button) {
    throw new TypeError('bindEventLog: the container has no return button. Add a button with data-follow.');
  }
  const { limit = 500, locale = 'en', timeZone = 'UTC' } = settings;
  if (!(limit >= 1)) throw new RangeError(`bindEventLog: limit is ${limit}. Supply 1 or more.`);
  const controller = reserve(root, 'bindEventLog');
  const { signal } = controller;
  const number = new Intl.NumberFormat(locale);
  const time = new Intl.DateTimeFormat(locale, {
    month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZone,
  });
  const messages: EventLogMessages = {
    unread: count => `${number.format(count)} new ${count === 1 ? 'event' : 'events'}`,
    severity: severity => severity[0].toUpperCase() + severity.slice(1),
    ...settings.messages,
  };

  const known = new Set<string>();
  let queue: LogEntry[] = [];
  let arrived = 0;
  let unread = 0;
  let following = true;
  let position = 0;
  let frame = 0;
  let heard = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  // A live region must exist before its text changes.
  const summary = document.createElement('p');
  summary.className = 'sg-log-summary';
  summary.setAttribute('role', 'status');
  root.append(summary);

  function part(name: string, text: string, className: string) {
    const element = document.createElement(name);
    element.className = className;
    element.textContent = text;
    return element;
  }

  function item({ atMs, severity, source, message }: LogEntry) {
    const entry = document.createElement('li');
    const at = part('time', time.format(atMs), 'sg-log-time') as HTMLTimeElement;
    at.dateTime = new Date(atMs).toISOString();
    entry.append(at);
    if (severity) {
      const level = knownSeverity(severity) ?? severity;
      const label = part('span', messages.severity(level), 'sg-severity');
      label.dataset.severity = level;
      entry.append(' ', label);
    }
    for (const [text, className] of [[source, 'sg-log-source'], [message, 'sg-log-message']] as const) {
      if (text === undefined) continue;
      // A message can be in a different direction than the page.
      const isolated = document.createElement('bdi');
      isolated.textContent = text;
      const element = part('span', '', className);
      element.append(isolated);
      entry.append(' ', element);
    }
    return entry;
  }

  function setFollowing(next: boolean) {
    following = next;
    if (!next) {
      log!.setAttribute('aria-live', 'off');
      return;
    }
    unread = 0;
    // A hidden button cannot hold focus.
    if (button!.matches(':focus')) log!.focus({ preventScroll: true });
    button!.hidden = true;
  }

  function toEnd() {
    log!.scrollTo({ top: log!.scrollHeight, behavior: 'instant' });
    position = log!.scrollTop;
  }

  /** Read a few entries one by one. For a burst, stay silent and then give the number. */
  function announce(count: number) {
    heard += count;
    log!.setAttribute('aria-live', heard > readable ? 'off' : 'polite');
    timer ??= setTimeout(() => {
      timer = undefined;
      summary.textContent = heard > readable ? messages.unread(heard) : '';
      heard = 0;
    }, period);
  }

  function flush() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!arrived) return;
    if (following) announce(arrived);
    else unread += arrived;

    const edge = log!.getBoundingClientRect().top;
    const reading = following ? undefined
      : Array.from(list!.children).find(entry => entry.getBoundingClientRect().bottom > edge);
    const before = reading?.getBoundingClientRect().top ?? 0;
    const fragment = document.createDocumentFragment();
    fragment.append(...queue.map(item));
    list!.append(fragment);
    queue = [];
    arrived = 0;
    while (list!.children.length > limit) list!.firstElementChild!.remove();

    if (following) return toEnd();
    // Safari has no scroll anchoring, so keep the entry that the operator reads in its place.
    const shift = reading?.isConnected ? reading.getBoundingClientRect().top - before : -log!.scrollTop;
    log!.scrollBy({ top: shift, behavior: 'instant' });
    button!.textContent = messages.unread(unread);
    button!.hidden = false;
  }

  function follow() {
    setFollowing(true);
    flush();
    toEnd();
  }

  button.addEventListener('click', follow, { signal });
  log.addEventListener('scroll', () => {
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 8;
    // Entries that grow, for example when a font loads, also move the end away. Only a move back is the operator.
    const back = log.scrollTop < position;
    position = log.scrollTop;
    if (atEnd ? !following : following && back) setFollowing(atEnd);
  }, { signal, passive: true });
  // The log can start in a closed panel, and a font or a new width can change the height of the entries.
  const observer = new ResizeObserver(() => { if (following) toEnd(); });
  observer.observe(log);
  observer.observe(list);
  button.hidden = true;
  log.setAttribute('aria-live', 'polite');

  return {
    append(entries) {
      const invalid = entries.find(entry => !Number.isFinite(new Date(entry.atMs).getTime()));
      if (invalid) {
        throw new RangeError(`bindEventLog: the entry "${invalid.id}" has no valid atMs. Supply epoch milliseconds.`);
      }
      for (const entry of entries) {
        if (known.has(entry.id)) continue;
        known.add(entry.id);
        queue.push(entry);
        arrived += 1;
      }
      // A hidden page draws no frames, so the queue must have a limit too.
      queue = queue.slice(-limit);
      // Remember more ids than entries. A feed that repeats its history must not add old entries again.
      for (const id of known) {
        if (known.size <= 10 * limit) break;
        known.delete(id);
      }
      if (arrived) frame ||= requestAnimationFrame(flush);
    },
    follow,
    clear() {
      queue = [];
      arrived = 0;
      known.clear();
      list.replaceChildren();
      setFollowing(true);
    },
    dispose() {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      summary.remove();
      button.hidden = true;
    },
  };
}
