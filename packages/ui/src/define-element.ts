/** Node has no HTMLElement. A class with this base can load there, for a server that renders the page. */
export const ElementBase: typeof HTMLElement =
  globalThis.HTMLElement ?? (class {} as unknown as typeof HTMLElement);

/** Register an element in a browser. A second copy of the package on a page must not stop the page. */
export function defineElement(name: string, element: typeof HTMLElement) {
  if (!globalThis.customElements) return;
  const registered = customElements.get(name);
  if (!registered) customElements.define(name, element);
  else if (registered !== element) {
    console.warn(`${name}: the page loads a second copy of the element. The first copy stays active. Load one copy of @signal/ui.`);
  }
}
