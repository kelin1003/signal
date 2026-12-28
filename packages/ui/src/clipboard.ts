/** Copy only the supplied text. Keep the source selectable if clipboard access is denied. */
export async function copyText(source: HTMLElement): Promise<'copied' | 'selected' | 'unavailable'> {
  try {
    await navigator.clipboard.writeText(source.textContent ?? '');
    return 'copied';
  } catch {
    const selection = source.ownerDocument.getSelection();
    if (!selection || !source.isConnected) return 'unavailable';
    selection.selectAllChildren(source);
    return selection.isCollapsed ? 'unavailable' : 'selected';
  }
}
