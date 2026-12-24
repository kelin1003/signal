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
