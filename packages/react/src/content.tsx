import type { ComponentProps, ReactNode } from 'react';
import { join } from './join.js';

type Inset = {
  /** Remove the padding, for a table or an image that fills the card. */
  inset?: 'none';
};

export type CardProps =
  | (ComponentProps<'div'> & Inset & { href?: never })
  | (ComponentProps<'a'> & Inset & {
    /** The page that the card opens. The card then contains no other control. */
    href: string;
  });

/** Group the evidence of one object. With href, the complete card is one link. */
export function Card({ inset, ...props }: CardProps) {
  const look = { className: join('sg-card', props.className), 'data-inset': inset };
  return props.href === undefined ? <div {...props} {...look} /> : <a {...props} {...look} />;
}

export type DisclosureProps = ComponentProps<'details'> & {
  /** The text that opens and closes the content. */
  label: ReactNode;
};

/** Hide supporting detail until the reader asks for it. */
export function Disclosure({ label, className, children, ...rest }: DisclosureProps) {
  return (
    <details {...rest} className={join('sg-disclosure', className)}>
      <summary>{label}</summary>
      {children}
    </details>
  );
}

export type VisuallyHiddenProps = ComponentProps<'span'>;

/** Give text to screen readers only. */
export function VisuallyHidden({ className, ...rest }: VisuallyHiddenProps) {
  return <span {...rest} className={join('sg-visually-hidden', className)} />;
}
