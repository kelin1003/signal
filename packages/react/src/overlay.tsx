'use client';

import { bindMenu, bindPopover, bindTooltip, type Placement } from '@signal/ui';
import {
  cloneElement, useEffect, useId, useRef, type ComponentProps, type ReactElement, type ReactNode, type RefObject,
} from 'react';
import { join } from './join.js';
import { useSharedRef } from './refs.js';

/** The properties that a Menu or a Popover gives to its trigger. */
type TriggerProps = { id?: string; popoverTarget?: string; 'aria-haspopup'?: 'menu' };

export type TooltipProps = Omit<ComponentProps<'span'>, 'children' | 'hidden' | 'role' | keyof TriggerProps> & {
  /** One or two sentences of plain text. Keep necessary instructions visible on the page. */
  text: string;
  /** The control that the text explains. It can receive focus. */
  children: ReactElement<TriggerProps & { 'aria-describedby'?: string }>;
};

/**
 * Explain an unfamiliar control on hover or focus. For the button of a Menu or a Popover, put the
 * Tooltip in the trigger: `<Menu trigger={<Tooltip text="…"><IconButton label="…">…</IconButton></Tooltip>}>`.
 */
export function Tooltip({ text, children, className, ...props }: TooltipProps) {
  const { id: controlId, popoverTarget, 'aria-haspopup': popup, ...rest } = props as typeof props & TriggerProps;
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const [control, tip] = anchor.current!.children;
    if (tip?.id !== id) {
      throw new Error('Tooltip: the child does not render exactly one element. Use one control. For a Menu or a Popover, put the Tooltip in its trigger.');
    }
    return bindTooltip(control as HTMLElement).dispose;
  }, [id, children.type, children.key]);
  return (
    <span className="sg-tooltip-anchor" ref={anchor}>
      {cloneElement(children, {
        ...(popoverTarget && { id: controlId ?? children.props.id, popoverTarget }),
        ...(popup && { 'aria-haspopup': popup }),
        'aria-describedby': join(children.props['aria-describedby'], id),
      })}
      <span {...rest} className={join('sg-tooltip', className)} role="tooltip" id={id} hidden>{text}</span>
    </span>
  );
}

type Trigger = ReactElement<TriggerProps>;

/** The control in the trigger. A Tooltip can be around it. */
const controlOf = (trigger: Trigger) =>
  trigger.type === Tooltip ? (trigger as ReactElement<TooltipProps>).props.children : trigger;

/** Bind the button outside the surface, because a close button inside names the same surface. */
function useTrigger(
  surface: RefObject<HTMLElement | null>,
  trigger: Trigger,
  bind: typeof bindPopover,
  { side, align, matchWidth }: Placement = {},
) {
  const { type, key } = controlOf(trigger);
  useEffect(() => {
    const element = surface.current!;
    const button = Array.from(element.parentNode!.querySelectorAll('button'))
      .find(item => item.getAttribute('popovertarget') === element.id && !element.contains(item));
    if (!button) {
      throw new Error('Popover or Menu: the trigger did not render a button with popovertarget. Use Button or IconButton, or pass all properties to a native button. A Tooltip goes in the trigger, around the button.');
    }
    return bind(button, { side, align, matchWidth }).dispose;
  }, [surface, bind, type, key, side, align, matchWidth]);
}

export type PopoverProps = Omit<ComponentProps<'div'>, 'id' | 'popover'> & {
  /** A Button or an IconButton. A Tooltip can be around it. */
  trigger: Trigger;
  /** The side of the trigger. Signal selects a different side when the page has too little space. */
  placement?: Placement;
  /**
   * The text of the close button.
   * @default 'Close'
   */
  closeLabel?: string;
};

/** Reveal nearby information on demand. The page stays usable. */
export function Popover({ trigger, placement, closeLabel = 'Close', className, ref, children, ...rest }: PopoverProps) {
  const id = useId();
  const surface = useRef<HTMLDivElement>(null);
  const shared = useSharedRef(surface, ref);
  useTrigger(surface, trigger, bindPopover, placement);
  return (
    <>
      {cloneElement(trigger, { popoverTarget: id })}
      <div {...rest} ref={shared} className={join('sg-popover', className)} id={id} popover="auto">
        {children}
        <button className="sg-button" type="button" popoverTarget={id} popoverTargetAction="hide">{closeLabel}</button>
      </div>
    </>
  );
}

export type MenuProps = Omit<ComponentProps<'div'>, 'id' | 'popover' | 'role'> & {
  /** A Button or an IconButton. A Tooltip can be around it. Its name is also the name of the menu. */
  trigger: Trigger;
  /** The side of the trigger. Signal selects a different side when the page has too little space. */
  placement?: Placement;
  /** MenuItem components, and hr elements between groups. */
  children: ReactNode;
};

/** Offer a short list of commands for one object. */
export function Menu({ trigger, placement, className, ref, children, ...rest }: MenuProps) {
  const id = useId();
  const button = controlOf(trigger).props.id ?? `${id}-trigger`;
  const surface = useRef<HTMLDivElement>(null);
  const shared = useSharedRef(surface, ref);
  useTrigger(surface, trigger, bindMenu, placement);
  return (
    <>
      {cloneElement(trigger, { id: button, popoverTarget: id, 'aria-haspopup': 'menu' })}
      <div aria-labelledby={button} {...rest} ref={shared} className={join('sg-menu', className)}
        id={id} role="menu" popover="auto">
        {children}
      </div>
    </>
  );
}

type MenuItemLook = {
  /** A command that removes data or stops a service. */
  variant?: 'danger';
};

export type MenuItemProps =
  | (Omit<ComponentProps<'button'>, 'role' | 'type'> & MenuItemLook & { href?: never })
  | (Omit<ComponentProps<'a'>, 'role'> & MenuItemLook & {
    /** The page to open. Without it, the item is a button. */
    href: string;
  });

/** One command, or one link when it has href. */
export function MenuItem({ variant, ...props }: MenuItemProps) {
  return props.href === undefined
    ? <button {...props} type="button" role="menuitem" data-variant={variant} />
    : <a {...props} role="menuitem" data-variant={variant} />;
}
