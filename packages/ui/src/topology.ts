import { activeIn, arrange } from './binding.js';
import { defineElement, ElementBase } from './define-element.js';
import type {
  TopologyLink, TopologyMessages, TopologyModel, TopologyNode, TopologySelection,
} from './topology-model.js';
import {
  checkTopology, findNeighbor, layoutTopology, placeSign, pointAt, routeLink, type Box, type Layout, type Point,
} from './topology-layout.js';
import { knownState, type NetworkState } from './vocabulary.js';

export type {
  TopologyLink, TopologyMessages, TopologyModel, TopologyNeighbor, TopologyNode, TopologySelection,
} from './topology-model.js';

const svgNS = 'http://www.w3.org/2000/svg';
/** These states have a sign on the link. Stale and unknown links have their own line, so a lost feed stays readable. */
const signed: readonly NetworkState[] = ['critical', 'warning', 'maintenance', 'acknowledged', 'suppressed'];

const stateName = (state: NetworkState) => state[0].toUpperCase() + state.slice(1);

function getMessages(custom: Partial<TopologyMessages> = {}): TopologyMessages {
  const state = custom.state ?? stateName;
  return {
    state,
    node: (node, links) => [node.label, state(node.state), node.detail, `${links} ${links === 1 ? 'link' : 'links'}`]
      .filter(Boolean).join(', '),
    selection: (node, links) => {
      const list = links.map(link => `${link.node} (${[state(link.state), link.label].filter(Boolean).join(', ')})`);
      return [node.label, state(node.state), node.detail, list.length ? `Links: ${list.join(', ')}` : 'No links']
        .filter(Boolean).join('. ') + '.';
    },
    hint: 'Select a node to see its links.',
    empty: 'No nodes in this map.',
    invalid: 'Map unavailable. Check the nodes and links.',
    ...custom,
  };
}

/** Change an attribute only when the value is new, so an update without a change costs no layout. */
function set(element: Element, name: string, value: string | null) {
  if (element.getAttribute(name) === value) return;
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

function setText(element: Element, text: string) {
  if (element.textContent !== text) element.textContent = text;
}

type NodeView = { node: TopologyNode; button: HTMLButtonElement; label: HTMLElement };
type LinkView = {
  link: TopologyLink;
  path: SVGPathElement;
  sign: HTMLElement;
  /** The place among the links between the same two nodes. */
  order: number;
  curve: (t: number) => Point;
  /** Small areas on the line, so that the sign of another link stays away from it. */
  dots: readonly Box[];
};

function createNode(node: TopologyNode): NodeView {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sg-topology-node';
  button.dataset.id = node.id;
  const label = document.createElement('span');
  label.dir = 'auto';
  button.append(label);
  return { node, button, label };
}

function createLink(link: TopologyLink): LinkView {
  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('class', 'sg-topology-link');
  const sign = document.createElement('span');
  sign.className = 'sg-topology-sign';
  sign.dir = 'auto';
  return { link, path, sign, order: 0, curve: () => ({ x: 0, y: 0 }), dots: [] };
}

function createMap() {
  const region = document.createElement('div');
  region.className = 'sg-topology-map';
  region.setAttribute('role', 'group');
  // Left stays left on a right-to-left page: a position can come from geography.
  region.dir = 'ltr';
  const canvas = document.createElement('div');
  canvas.className = 'sg-topology-canvas';
  const lines = document.createElementNS(svgNS, 'svg');
  lines.setAttribute('aria-hidden', 'true');
  lines.setAttribute('preserveAspectRatio', 'none');
  const signs = document.createElement('div');
  signs.setAttribute('aria-hidden', 'true');
  const nodes = document.createElement('div');
  canvas.append(lines, signs, nodes);
  region.append(canvas);
  const text = document.createElement('p');
  text.className = 'sg-topology-text';
  text.setAttribute('aria-live', 'polite');
  return { region, canvas, lines, signs, nodes, text };
}

/**
 * Show which sites depend on a failed link or node, for up to about 60 nodes in tiers. It is not a tool
 * for general graphs. Supply an equivalent list or table outside this element, so that the evidence
 * stays available without scripts.
 *
 * The nodes are native buttons in one group with one tab stop. A tree or a grid would promise one parent
 * or fixed columns, and a network has neither. The drawn links are hidden from assistive technology.
 * The text below the map gives the links of the selected node, and a screen reader announces it.
 * @customElement sg-topology
 * @fires {CustomEvent<TopologySelection>} sg-topology-select - The operator selected a node.
 * @fires {CustomEvent<Error>} sg-topology-error - The model is not valid. The detail is the Error with the cause and the correction. The console shows it too.
 */
export class SignalTopology extends ElementBase {
  #model?: TopologyModel;
  #selected: string | null = null;
  /** The node that has the tab stop. */
  #current?: string;
  #messages = getMessages();
  #nodes = new Map<string, NodeView>();
  #links = new Map<string, LinkView>();
  #structure = '';
  #layout: Layout = { points: new Map(), columns: 1, rows: 1 };
  #boxes: readonly Box[] = [];
  /** What the lines and the signs depend on. An equal value means that the drawing is still correct. */
  #shape = '';
  #signs = '';
  #map?: ReturnType<typeof createMap>;
  #frame = 0;
  #observer?: ResizeObserver;

  constructor() {
    super();
    // An assignment made before upgrade hides the prototype setter.
    for (const name of ['model', 'selected'] as const) {
      if (!Object.hasOwn(this, name)) continue;
      const initial = this[name];
      Reflect.deleteProperty(this, name);
      Object.assign(this, { [name]: initial });
    }
  }

  /**
   * Replace the model as a DOM property. Never put arrays in attributes.
   * @type {TopologyModel | undefined}
   */
  set model(value: TopologyModel | undefined) {
    this.#model = value;
    if (this.isConnected) this.#render();
  }

  get model(): TopologyModel | undefined { return this.#model; }

  /**
   * The id of the selected node, or null. Set it to select a node without an event. The id stays
   * when the node leaves the model, so the selection returns with the node.
   * @type {string | null}
   */
  set selected(value: string | null) {
    if (value === this.#selected) return;
    this.#selected = value;
    if (!this.isConnected || !this.#map) return;
    this.#showSelection();
    this.#reveal();
  }

  get selected(): string | null { return this.#selected; }

  connectedCallback() {
    this.#observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.#frame);
      this.#frame = requestAnimationFrame(() => this.#draw());
    });
    if (this.#map) this.#observer.observe(this.#map.canvas);
    this.#render();
  }

  disconnectedCallback() {
    this.#observer?.disconnect();
    cancelAnimationFrame(this.#frame);
  }

  #render() {
    const model = this.#model;
    if (!model) {
      if (this.#map) this.replaceChildren();
      this.#map = undefined;
      this.#nodes.clear();
      this.#links.clear();
      this.#shape = '';
      return;
    }
    const map = this.#map ?? this.#start();
    this.#messages = getMessages(model.messages);
    const active = activeIn(this) as HTMLElement | null;
    const focused = this.contains(active);
    const focusedId = active?.dataset.id;

    try {
      checkTopology(model);
    } catch (error) {
      map.region.hidden = true;
      setText(map.text, this.#messages.invalid);
      if (focused) this.#focusText();
      console.error(error);
      this.dispatchEvent(new CustomEvent('sg-topology-error', { bubbles: true, detail: error }));
      return;
    }

    // Most updates change states only, and then the layout is the same.
    const structure = JSON.stringify([
      model.nodes.map(({ id, tier, position }) => [id, tier, position?.x, position?.y]),
      model.links.map(({ source, target }) => [source, target]),
    ]);
    if (structure !== this.#structure) this.#layout = layoutTopology(model);
    this.#structure = structure;
    const { columns, rows } = this.#layout;
    set(map.region, 'aria-label', model.label);
    map.region.hidden = !model.nodes.length;
    map.canvas.style.setProperty('--_columns', String(columns));
    map.canvas.style.setProperty('--_rows', String(rows));
    this.#updateNodes(model);
    this.#updateLinks(model);
    if (!this.#nodes.has(this.#current ?? '')) {
      this.#setCurrent(this.#nodes.has(this.#selected ?? '') ? this.#selected! : model.nodes[0]?.id);
    }
    this.#showSelection();
    this.#draw();

    // The focused node can leave the model, or move in the document when a node arrives before it.
    if (model.nodes.length) map.text.removeAttribute('tabindex');
    if (!focused) return;
    if (!model.nodes.length) this.#focusText();
    else if (activeIn(this) !== this.#nodes.get(focusedId ?? '')?.button) {
      this.#nodes.get(this.#current!)!.button.focus({ preventScroll: true });
    }
  }

  #start() {
    const map = this.#map = createMap();
    map.nodes.addEventListener('click', event => {
      const id = (event.target as Element).closest('button')?.dataset.id;
      if (id === undefined || id === this.#selected) return;
      this.#selected = id;
      this.#showSelection();
      this.dispatchEvent(new CustomEvent<TopologySelection>('sg-topology-select', { bubbles: true, detail: { id } }));
    });
    map.nodes.addEventListener('focusin', event => this.#setCurrent((event.target as HTMLElement).dataset.id));
    map.nodes.addEventListener('keydown', event => this.#move(event));
    this.replaceChildren(map.region, map.text);
    this.#observer?.observe(map.canvas);
    return map;
  }

  #updateNodes(model: TopologyModel) {
    const counts = new Map<string, number>();
    for (const { source, target } of model.links) {
      for (const id of [source, target]) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const views = model.nodes.map(item => {
      const node = { ...item, state: knownState(item.state) };
      const view = this.#nodes.get(node.id) ?? createNode(node);
      view.node = node;
      const { x, y } = this.#layout.points.get(node.id)!;
      const [left, top] = [`${x * 100}%`, `${y * 100}%`];
      if (view.button.style.left !== left) view.button.style.left = left;
      if (view.button.style.top !== top) view.button.style.top = top;
      set(view.button, 'data-state', node.state);
      set(view.button, 'aria-label', this.#messages.node(node, counts.get(node.id) ?? 0));
      set(view.button, 'tabindex', node.id === this.#current ? '0' : '-1');
      setText(view.label, node.label);
      set(view.label, 'title', node.label);
      return view;
    });
    this.#nodes = new Map(views.map(view => [view.node.id, view]));
    // A screen reader reads the document order, so it follows the picture.
    const place = ({ node }: NodeView) => this.#layout.points.get(node.id)!;
    views.sort((a, b) => place(a).y - place(b).y || place(a).x - place(b).x);
    arrange(this.#map!.nodes, views.map(view => view.button));
  }

  #updateLinks(model: TopologyModel) {
    const seen = new Map<string, number>();
    const views = new Map(model.links.map(item => {
      const link = { ...item, state: knownState(item.state) };
      const pair = JSON.stringify([link.source, link.target].sort());
      const order = seen.get(pair) ?? 0;
      seen.set(pair, order + 1);
      const key = pair + order;
      const view = this.#links.get(key) ?? createLink(link);
      Object.assign(view, { link, order });
      set(view.path, 'data-state', link.state);
      set(view.sign, 'data-state', link.state);
      setText(view.sign, link.label ?? '');
      return [key, view];
    }));
    this.#links = views;
    // A failed link is above the others, and its sign gets the first free place.
    const rank = ({ link }: LinkView) => signed.includes(link.state) ? signed.indexOf(link.state) : signed.length;
    const ranked = [...views.values()].sort((a, b) => rank(a) - rank(b));
    arrange(this.#map!.signs, ranked.filter(({ link }) => link.label || signed.includes(link.state)).map(view => view.sign));
    arrange(this.#map!.lines, ranked.reverse().map(view => view.path));
  }

  /** Mark the selected node and its links, and make the other parts weaker. */
  #showSelection() {
    const model = this.#model;
    const map = this.#map;
    if (!model || !map || map.region.hidden && model.nodes.length) return;
    const chosen = this.#nodes.get(this.#selected ?? '');
    const id = chosen?.node.id;
    const related = new Set([id]);
    const neighbors = [];
    for (const { link, path, sign } of this.#links.values()) {
      const touches = link.source === id || link.target === id;
      const relation = !chosen ? null : touches ? 'near' : 'far';
      set(path, 'data-relation', relation);
      set(sign, 'data-relation', relation);
      if (!touches) continue;
      const other = link.source === id ? link.target : link.source;
      related.add(other);
      neighbors.push({ node: this.#nodes.get(other)!.node.label, state: link.state, label: link.label });
    }
    for (const [key, { button }] of this.#nodes) {
      set(button, 'aria-current', key === id ? 'true' : null);
      set(button, 'data-relation', !chosen || key === id ? null : related.has(key) ? 'near' : 'far');
    }
    const focused = map.nodes.contains(activeIn(this));
    if (chosen && !focused) this.#setCurrent(chosen.node.id);
    setText(map.text, !model.nodes.length ? this.#messages.empty
      : chosen ? this.#messages.selection(chosen.node, neighbors) : this.#messages.hint);
  }

  /** Draw again only what changed. A new state can add or remove a sign and never moves a line. */
  #draw() {
    const map = this.#map;
    if (!this.isConnected || !map) return;
    const { clientWidth: width, clientHeight: height } = map.canvas;
    if (!width || !height) return;
    const links = [...this.#links.values()];
    const shape = JSON.stringify([
      width, height, [...this.#layout.points].map(([id, { x, y }]) => [id, x, y, this.#nodes.get(id)!.node.label]),
      links.map(({ link }) => [link.source, link.target]),
    ]);
    const shown = links.filter(({ sign }) => sign.isConnected);
    const signs = JSON.stringify(shown.map(({ link }) => [links.findIndex(view => view.link === link), link.state, link.label]));
    if (shape !== this.#shape) this.#drawLinks(width, height, links);
    else if (signs === this.#signs) return;
    this.#shape = shape;
    this.#signs = signs;

    // Read all sizes before the first change, so the browser calculates the layout one time.
    const order = [...map.signs.children];
    const sizes = shown.sort((a, b) => order.indexOf(a.sign) - order.indexOf(b.sign))
      .map(({ sign }) => ({ width: sign.offsetWidth, height: sign.offsetHeight }));
    const taken = [...this.#boxes, ...links.flatMap(link => link.dots)];
    shown.forEach((view, index) => {
      const own = new Set(view.dots);
      const box = placeSign(view.curve, sizes[index], taken.filter(other => !own.has(other)));
      taken.push(box);
      view.sign.style.left = `${box.x / width * 100}%`;
      view.sign.style.top = `${box.y / height * 100}%`;
    });
  }

  #drawLinks(width: number, height: number, links: readonly LinkView[]) {
    const boxes = new Map([...this.#nodes].map(([id, { button }]): [string, Box] => {
      const { x, y } = this.#layout.points.get(id)!;
      return [id, { x: x * width, y: y * height, width: button.offsetWidth, height: button.offsetHeight }];
    }));
    this.#boxes = [...boxes.values()];
    set(this.#map!.lines, 'viewBox', `0 0 ${width} ${height}`);
    for (const view of links) {
      const [start, end] = [view.link.source, view.link.target].sort();
      const [from, to] = [boxes.get(start)!, boxes.get(end)!];
      const others = this.#boxes.filter(box => box !== from && box !== to);
      const { control, dots } = routeLink(from, to, others, view.order);
      view.curve = t => pointAt(from, control, to, t);
      view.dots = dots;
      set(view.path, 'd', `M${from.x} ${from.y}Q${control.x} ${control.y} ${to.x} ${to.y}`);
    }
  }

  #setCurrent(id: string | undefined) {
    if (id === this.#current) return;
    const before = this.#nodes.get(this.#current ?? '');
    if (before) before.button.tabIndex = -1;
    this.#current = id;
    const after = this.#nodes.get(id ?? '');
    if (after) after.button.tabIndex = 0;
  }

  #move(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const { canvas, nodes } = this.#map!;
    let next: string | undefined;
    if (event.key === 'Home') next = (nodes.firstElementChild as HTMLElement).dataset.id;
    else if (event.key === 'End') next = (nodes.lastElementChild as HTMLElement).dataset.id;
    else if (/^Arrow(Left|Right|Up|Down)$/.test(event.key)) {
      const { clientWidth, clientHeight } = canvas;
      const pixels = new Map([...this.#layout.points].map(([id, { x, y }]) => [id, { x: x * clientWidth, y: y * clientHeight }]));
      next = findNeighbor(pixels, this.#current!, event.key);
    } else return;
    // The page must not scroll when there is no node in this direction.
    event.preventDefault();
    if (next !== undefined) this.#nodes.get(next)!.button.focus();
  }

  /** Scroll the map, and never the page, to a node that the application selected. */
  #reveal() {
    const button = this.#nodes.get(this.#selected ?? '')?.button;
    if (!button) return;
    const { region } = this.#map!;
    const [view, node] = [region.getBoundingClientRect(), button.getBoundingClientRect()];
    if (node.left < view.left || node.right > view.right) {
      region.scrollLeft += (node.left + node.right - view.left - view.right) / 2;
    }
  }

  #focusText() {
    const { text } = this.#map!;
    text.tabIndex = -1;
    text.focus({ preventScroll: true });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sg-topology': SignalTopology;
  }
  interface HTMLElementEventMap {
    'sg-topology-select': CustomEvent<TopologySelection>;
    'sg-topology-error': CustomEvent<Error>;
  }
}

defineElement('sg-topology', SignalTopology);
