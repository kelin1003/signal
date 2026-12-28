'use client';

import {
  useEffect, useId, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode,
} from 'react';
import { join } from './join.js';
import { useSharedRef } from './refs.js';

export type TabItem<Value extends string = string> = Readonly<{
  /** The name of the tab for your code. It is unique in the list. */
  value: Value;
  /** The visible name of the tab. */
  label: ReactNode;
  /** The panel. All panels stay in the page, so a change of tab is immediate. */
  content: ReactNode;
  /** The operator cannot open this tab. */
  disabled?: boolean;
}>;

export type TabsProps<Value extends string = string> = Omit<ComponentProps<'div'>, 'children' | 'defaultValue'> & {
  /** The accessible name of the tab list. */
  label: string;
  /** The tabs with their panels, in the order of the page. */
  items: readonly TabItem<Value>[];
  /** The selected tab, when your state holds it. */
  value?: NoInfer<Value>;
  /** The first selected tab, when Signal holds the selection. Without it, this is the first tab that is not disabled. */
  defaultValue?: NoInfer<Value>;
  /** Runs with the value of the tab that the operator selects. */
  onValueChange?: (value: Value) => void;
};

/** Switch between related panels in one view. */
export function Tabs<const Value extends string>({
  label, items, value, defaultValue, onValueChange, className, ...rest
}: TabsProps<Value>) {
  const id = useId();
  const [own, setOwn] = useState<string | undefined>(defaultValue);
  const enabled = items.filter(item => !item.disabled);
  const wanted = value ?? own;
  const selected = enabled.find(item => item.value === wanted) ?? enabled[0];

  function select(item: TabItem<Value>) {
    if (item === selected) return;
    setOwn(item.value);
    onValueChange?.(item.value);
  }

  function move(event: KeyboardEvent<HTMLButtonElement>, item: TabItem<Value>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = enabled.indexOf(item);
    const forward = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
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
    select(next);
    (event.currentTarget.parentElement!.children[items.indexOf(next)] as HTMLElement).focus();
  }

  return (
    <div {...rest} className={join('sg-tabs', className)}>
      <div role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={item === selected}
            tabIndex={item === selected ? 0 : -1}
            disabled={item.disabled}
            onClick={() => select(item)}
            onKeyDown={event => move(event, item)}
          >{item.label}</button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          key={item.value}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={item !== selected}
        >{item.content}</div>
      ))}
    </div>
  );
}

/** A destination. It accepts all anchor properties, such as onClick for the router of your application. */
export type Destination = Omit<ComponentProps<'a'>, 'aria-current' | 'children' | 'href'> & {
  /** The visible name of the page. */
  label: ReactNode;
  /** The address of the page. */
  href: string;
};

export type BreadcrumbsProps = Omit<ComponentProps<'nav'>, 'aria-label' | 'children'> & {
  /**
   * The accessible name of the navigation.
   * @default 'Breadcrumb'
   */
  label?: string;
  /** The parent pages, from the highest level. */
  items: readonly Destination[];
  /** The name of this page. */
  current: ReactNode;
};

/** Go back to a parent page. */
export function Breadcrumbs({ label = 'Breadcrumb', items, current, className, ...rest }: BreadcrumbsProps) {
  return (
    <nav {...rest} className={join('sg-breadcrumbs', className)} aria-label={label}>
      <ol>
        {items.map(({ label: text, ...link }) => <li key={link.href}><a {...link}>{text}</a></li>)}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}

export type SideNavigationProps = Omit<ComponentProps<'nav'>, 'aria-label' | 'children'> & {
  /** The accessible name of the navigation. */
  label: string;
  /** The pages, in the order of the list. */
  items: readonly Destination[];
  /** The href of the item for this page. */
  current?: string;
  /** Use compact for a long list. Each link keeps a height of 24 pixels or more. */
  density?: 'compact';
};

/** Move between the sections of an application. */
export function SideNavigation({ label, items, current, density, className, ...rest }: SideNavigationProps) {
  return (
    <nav {...rest} className={join('sg-side-navigation', className)} aria-label={label} data-density={density}>
      <ul>
        {items.map(({ label: text, ...link }) => (
          <li key={link.href}><a {...link} aria-current={link.href === current ? 'page' : undefined}>{text}</a></li>
        ))}
      </ul>
    </nav>
  );
}

export type PaginationProps = Omit<ComponentProps<'nav'>, 'aria-label' | 'children'> & {
  /** The accessible name of the navigation. */
  label: string;
  /** The current page. The first page is 1. */
  page: number;
  /** The number of pages. */
  pageCount: number;
  /** Runs with the page that the operator selects. Show this page, and pass it in page. */
  onPageChange: (page: number) => void;
  /**
   * The text of the button to the page before.
   * @default 'Previous'
   */
  previousLabel?: string;
  /**
   * The text of the button to the page after.
   * @default 'Next'
   */
  nextLabel?: string;
  /** The accessible name of a page button. Without it, the name is "Page" and the number. */
  pageLabel?: (page: number) => string;
};

/** With many pages, show the first, the last and the neighbors of the current page. */
function visiblePages(page: number, count: number) {
  return Array.from({ length: count }, (_, index) => index + 1)
    .filter(number => count <= 7 || number === 1 || number === count || Math.abs(number - page) <= 1);
}

/** Move through bounded sets of results. Announce the new range of results after a change. */
export function Pagination({
  label, page, pageCount, onPageChange,
  previousLabel = 'Previous', nextLabel = 'Next', pageLabel = number => `Page ${number}`, className, ref, ...rest
}: PaginationProps) {
  const nav = useRef<HTMLElement>(null);
  const shared = useSharedRef(nav, ref);
  const atLimit = useRef(false);

  // The direction button is disabled at the first and the last page, so it cannot keep focus.
  useEffect(() => {
    const { activeElement, body } = nav.current!.ownerDocument;
    // The page can change later. Do not take the focus from the place where the operator works now.
    if (atLimit.current && (activeElement === body || nav.current!.contains(activeElement))) {
      nav.current!.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
    }
    atLimit.current = false;
  }, [page]);

  function step(next: number) {
    atLimit.current = next <= 1 || next >= pageCount;
    onPageChange(next);
  }

  return (
    <nav {...rest} ref={shared} className={join('sg-pagination', className)} aria-label={label}>
      <button type="button" disabled={page <= 1} onClick={() => step(page - 1)}>{previousLabel}</button>
      {visiblePages(page, pageCount).flatMap((number, index, all) => [
        index > 0 && number - all[index - 1] > 1 && <span aria-hidden="true" key={`gap-${number}`}>…</span>,
        <button
          type="button"
          key={number}
          aria-current={number === page ? 'page' : undefined}
          aria-label={pageLabel(number)}
          onClick={() => onPageChange(number)}
        >{number}</button>,
      ])}
      <button type="button" disabled={page >= pageCount} onClick={() => step(page + 1)}>{nextLabel}</button>
    </nav>
  );
}
