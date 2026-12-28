/** The language of an element, or undefined for the language of the browser. */
export function languageOf(element: Element): string | undefined {
  const language = element.closest<HTMLElement>('[lang]')?.lang;
  try {
    return language ? Intl.getCanonicalLocales(language)[0] : undefined;
  } catch {
    return undefined;
  }
}

/** Remove the differences of case and accents. Vowel signs, for example in Hindi, stay. */
export function fold(text: string, locale?: string): string {
  return text.toLocaleLowerCase(locale).normalize('NFD').replace(/(?=\p{M})\p{Diacritic}/gu, '');
}

/** The words of a search. An option must contain each word. */
export function searchTerms(query: string, locale?: string): string[] {
  return fold(query, locale).split(/\s+/).filter(Boolean);
}

/** The parts of a text that match the terms, as sorted start and end offsets without overlap. */
export function matchRanges(text: string, terms: readonly string[], locale?: string): [number, number][] {
  let folded = '';
  const origins: number[] = [];
  let offset = 0;
  for (const character of text) {
    const plain = fold(character, locale);
    folded += plain;
    for (let unit = 0; unit < plain.length; unit += 1) origins.push(offset);
    offset += character.length;
  }
  const found = terms.flatMap((term): [number, number][] => {
    const start = folded.indexOf(term);
    if (start < 0) return [];
    let end = start + term.length;
    while (end < origins.length && origins[end] === origins[end - 1]) end += 1;
    return [[origins[start], origins[end] ?? text.length]];
  }).sort((a, b) => a[0] - b[0]);
  const ranges: [number, number][] = [];
  for (const [start, end] of found) {
    const last = ranges.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else ranges.push([start, end]);
  }
  return ranges;
}
