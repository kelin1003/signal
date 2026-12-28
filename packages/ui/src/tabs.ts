import { requireElement, reserve } from './binding.js';

export type TabsSettings = Readonly<{
  /** Runs with the id of the open panel when the operator opens a different tab. A call of select does not run it. */
  onChange?: (panelId: string) => void;
}>;

export type TabsControl = Readonly<{
  /** The id of the open panel. */
  selected(): string;
  /** Open the panel with this id. The focus does not move. */
  select(panelId: string): void;
  dispose(): void;
}>;

/**
 * Enhance a horizontal tablist with automatic activation. Give each tab a
 * unique aria-controls target inside root. Dispose before replacing its markup.
 */
export function bindTabs(root: HTMLElement, { onChange }: TabsSettings = {}): TabsControl {
  requireElement(root, 'bindTabs');
  const list = root.querySelector('[role="tablist"]');
  if (!list) throw new TypeError('bindTabs: the container has no element with role="tablist". Add one around the tabs and give it a name.');
  const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('button[role="tab"]'));
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
  const panels = tabs.map(tab => {
    const id = tab.getAttribute('aria-controls');
    const panel = id && targets.find(target => target.id === id);
    if (!panel) {
      throw new TypeError(`bindTabs: the tab "${tab.textContent?.trim()}" has no panel. Set aria-controls to the id of a role="tabpanel" element in the same container.`);
    }
    return panel;
  });
  const enabled = tabs.filter(tab => !tab.disabled);
  if (new Set(panels).size !== tabs.length) {
    throw new TypeError('bindTabs: two tabs use the same panel. Give each tab its own panel.');
  }
  if (!enabled.length) {
    throw new TypeError('bindTabs: no tab is enabled. Enable one tab, or show the content without tabs.');
  }

  const panelOf = (tab: HTMLButtonElement) => panels[tabs.indexOf(tab)].id;
  let open = '';
  function activate(current: HTMLButtonElement) {
    open = panelOf(current);
    tabs.forEach((tab, index) => {
      const selected = current === tab;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute('aria-selected', String(selected));
      panels[index].hidden = !selected;
    });
  }
  function choose(tab: HTMLButtonElement) {
    if (panelOf(tab) === open) return;
    activate(tab);
    onChange?.(open);
  }

  const controller = reserve(root, 'bindTabs');
  const { signal } = controller;
  activate(enabled.find(tab => tab.getAttribute('aria-selected') === 'true') ?? enabled[0]);
  enabled.forEach((tab, index) => {
    tab.addEventListener('click', () => choose(tab), { signal });
    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const forward = getComputedStyle(tab).direction === 'rtl' ? -1 : 1;
      let destination: number;
      switch (event.key) {
        case 'ArrowRight': destination = index + forward; break;
        case 'ArrowLeft': destination = index - forward; break;
        case 'Home': destination = 0; break;
        case 'End': destination = enabled.length - 1; break;
        default: return;
      }
      event.preventDefault();
      const next = enabled[(destination + enabled.length) % enabled.length];
      choose(next);
      next.focus();
    }, { signal });
  });

  return {
    selected: () => open,
    select(panelId) {
      const tab = enabled.find(item => panelOf(item) === panelId);
      if (!tab) throw new RangeError(`bindTabs: no enabled tab opens the panel "${panelId}". Use one of these: ${enabled.map(panelOf).join(', ')}.`);
      activate(tab);
    },
    dispose: () => controller.abort(),
  };
}
