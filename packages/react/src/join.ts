/** Join class names or id lists. An absent part leaves no trace. */
export function join(...parts: (string | false | null | undefined)[]): string | undefined {
  return parts.filter(Boolean).join(' ') || undefined;
}
