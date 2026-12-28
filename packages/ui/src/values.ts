/** One observation. A null value is a missing observation, not zero. */
export type Sample = Readonly<{ atMs: number; value: number | null }>;

export type SortDirection = 'ascending' | 'descending';

const isMissing = (value: unknown) => value == null || (typeof value === 'number' && !Number.isFinite(value));

/**
 * Sort unformatted values of one kind. Missing values stay last in either direction: null, undefined
 * and a number that is not finite, such as the result of Number('Missing').
 * Pass the page locale, so that names sort in the order that the reader expects.
 */
export function sortRows<T>(
  rows: readonly T[],
  get: (row: T) => string | number | null | undefined,
  direction: SortDirection,
  locale?: string,
): T[] {
  const collator = new Intl.Collator(locale, { numeric: true });
  const sign = direction === 'ascending' ? 1 : -1;
  return [...rows].sort((left, right) => {
    const a = get(left);
    const b = get(right);
    if (isMissing(a) || isMissing(b)) return Number(isMissing(a)) - Number(isMissing(b));
    const delta = typeof a === 'number' && typeof b === 'number'
      ? a - b
      : collator.compare(String(a), String(b));
    return sign * delta;
  });
}

/** Format a measurement. Supply the translated word for a missing value when the page is not in English. */
export function formatValue(value: number | null, locale = 'en', missing = 'Missing'): string {
  if (isMissing(value)) return missing;
  return new Intl.NumberFormat(locale, { maximumSignificantDigits: 15 }).format(value!);
}
