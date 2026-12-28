import type { NetworkState, Tone } from '@signal/ui';

/** The emphasis of an action. Without it, the button has a border. */
export type ButtonVariant = 'primary' | 'quiet' | 'danger';

/** A smaller target for a dense toolbar or a table row. */
export type ControlSize = 'small';

/**
 * Give a network state, and Signal selects the tone. Give a tone for a message that is not a
 * network state. The two together can disagree, so the types accept only one.
 */
export type StateOrTone =
  | {
    /** The network state. It selects the color and the sign. */
    state: NetworkState;
    tone?: never;
  }
  | {
    state?: never;
    /** The color of a message that is not a network state. */
    tone?: Tone;
  };
