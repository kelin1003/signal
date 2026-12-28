import type { NetworkState } from './vocabulary.js';

export type TopologyNode = Readonly<{
  /** The identity of the node. It is unique in the map. */
  id: string;
  /** The visible name, such as "North 07". */
  label: string;
  /** The health of the node. Use stale for old evidence, and unknown when there is none. */
  state: NetworkState;
  /** Extra text for the list and the selection, such as a role or the time of the last reading. */
  detail?: string;
  /** The row in the automatic layout. The core is 0. Without it, Signal counts the links from the first node. */
  tier?: number;
  /** An explicit position, from 0 to 1 on each axis. It replaces the automatic layout for this node. */
  position?: Readonly<{ x: number; y: number }>;
}>;

export type TopologyLink = Readonly<{
  /** The id of the node at one end. */
  source: string;
  /** The id of the node at the other end. */
  target: string;
  /** The health of the link, not of its two nodes. */
  state: NetworkState;
  /** A short measurement or name on the line, such as "82%". */
  label?: string;
}>;

/** A link as the selected node sees it, with the label of the node at the other end. */
export type TopologyNeighbor = Readonly<{ node: string; state: NetworkState; label?: string }>;

export type TopologyMessages = Readonly<{
  /** The name of a state, for a page that is not in English. */
  state(state: NetworkState): string;
  /** The accessible name of a node in the map. */
  node(node: TopologyNode, links: number): string;
  /** The text below the map that describes the selected node. A screen reader announces it. */
  selection(node: TopologyNode, links: readonly TopologyNeighbor[]): string;
  /** The text below the map when no node is selected. */
  hint: string;
  /** Shown when the model has no nodes. */
  empty: string;
  /** Shown instead of the map for an incorrect model. The console and sg-topology-error give the cause. */
  invalid: string;
}>;

export type TopologyModel = Readonly<{
  /** The accessible name of the map. */
  label: string;
  /** Without a tier, the first node is the core of the layout. The keyboard follows the picture, not this order. */
  nodes: readonly TopologyNode[];
  links: readonly TopologyLink[];
  /** The texts for a page that is not in English. */
  messages?: Partial<TopologyMessages>;
}>;

export type TopologySelection = Readonly<{ id: string }>;
