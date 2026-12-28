import type { TopologyLink, TopologyModel, TopologyNode } from './topology-model.js';

export type Point = Readonly<{ x: number; y: number }>;
export type Box = Point & Readonly<{ width: number; height: number }>;
/** Points are fractions of the canvas. The columns and rows give its smallest useful size. */
export type Layout = Readonly<{ points: ReadonlyMap<string, Point>; columns: number; rows: number }>;

/** More columns leave no space for a readable label, so a larger tier uses more rows. */
const maxColumns = 8;
/** Rows of one tier have no links between them and can be nearer than two tiers. */
const innerRow = .75;

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** Throw a TypeError with the cause and the correction for a model that has no clear picture. */
export function checkTopology({ label, nodes, links }: TopologyModel) {
  const fail = (text: string) => { throw new TypeError(`sg-topology: ${text}`); };
  if (typeof label !== 'string' || !label.trim()) fail('the model has no label. Add a label that names the network.');
  if (!Array.isArray(nodes) || !Array.isArray(links)) fail('nodes or links is not an array. Supply two arrays. They can be empty.');
  const ids = new Set<string>();
  for (const { id, label: name, tier, position } of nodes) {
    if (typeof id !== 'string' || !id) fail(`the node "${name}" has no id. Give each node a text id that does not change.`);
    if (ids.has(id)) fail(`two nodes have the id "${id}". Give each node its own id.`);
    ids.add(id);
    if (typeof name !== 'string' || !name.trim()) fail(`the node "${id}" has no label. Add a label that the operator knows.`);
    if (tier !== undefined && !Number.isFinite(tier)) fail(`the tier of the node "${id}" is not a number. Use 0 for the core, or remove the tier.`);
    if (position && ![position.x, position.y].every(value => value >= 0 && value <= 1)) {
      fail(`the position of the node "${id}" is outside 0 to 1. Divide x and y by the size of your map.`);
    }
  }
  for (const { source, target } of links) {
    for (const end of [source, target]) {
      if (!ids.has(end)) fail(`the link from "${source}" to "${target}" uses the unknown node "${end}". Add the node or remove the link.`);
    }
    if (source === target) fail(`a link connects the node "${source}" to itself. Remove the link.`);
  }
}

/** The row number of each node. A node without a tier follows its nearest neighbor that has one. */
function findTiers(nodes: readonly TopologyNode[], near: ReadonlyMap<string, string[]>) {
  const tiers = new Map<string, number>();
  for (const { id, tier } of nodes) if (tier !== undefined) tiers.set(id, tier);
  if (!tiers.size) tiers.set(nodes[0].id, 0);
  // A Map also visits the entries that the loop adds, so this is a breadth-first search.
  for (const [id, tier] of tiers) {
    for (const next of near.get(id) ?? []) if (!tiers.has(next)) tiers.set(next, tier + 1);
  }
  const last = Math.max(...tiers.values()) + 1;
  for (const { id } of nodes) if (!tiers.has(id)) tiers.set(id, last);
  return tiers;
}

function countCrossings(links: readonly TopologyLink[], order: ReadonlyMap<string, number>, tiers: ReadonlyMap<string, number>) {
  const ends = links.map(({ source, target }) => {
    const [top, bottom] = tiers.get(source)! <= tiers.get(target)! ? [source, target] : [target, source];
    return { from: tiers.get(top)!, to: tiers.get(bottom)!, a: order.get(top)!, b: order.get(bottom)! };
  });
  let count = 0;
  ends.forEach((one, index) => {
    for (const two of ends.slice(index + 1)) {
      if (one.from === two.from && one.to === two.to && one.from !== one.to && (one.a - two.a) * (one.b - two.b) < 0) count++;
    }
  });
  return count;
}

/**
 * Place the nodes in rows. The result depends on the ids, tiers, positions and links only, so a change
 * of state never moves a node. It uses no random value and no measurement of the page.
 */
export function layoutTopology({ nodes, links }: TopologyModel): Layout {
  if (!nodes.length) return { points: new Map(), columns: 1, rows: 1 };
  const near = new Map<string, string[]>();
  for (const { source, target } of links) {
    push(near, source, target);
    push(near, target, source);
  }
  const tiers = findTiers(nodes, near);
  const groups = new Map<number, string[]>();
  for (const { id } of nodes) push(groups, tiers.get(id)!, id);
  let rows = [...groups].sort(([a], [b]) => a - b).map(([, ids]) => ids);

  // The order inside a tier, as a fraction. Barycenter passes move each node below its neighbors.
  const order = new Map<string, number>();
  const number = (row: string[]) => row.forEach((id, index) => order.set(id, (index + .5) / row.length));
  rows.forEach(number);
  let best = rows;
  let fewest = countCrossings(links, order, tiers);
  for (let pass = 0; pass < 6 && fewest; pass++) {
    const next = rows.map(row => [...row]);
    for (const row of pass % 2 ? [...next].reverse() : next) {
      const center = new Map(row.map(id => {
        const others = (near.get(id) ?? []).filter(other => tiers.get(other) !== tiers.get(id));
        return [id, others.length ? mean(others.map(other => order.get(other)!)) : order.get(id)!];
      }));
      row.sort((a, b) => center.get(a)! - center.get(b)! || order.get(a)! - order.get(b)!);
      number(row);
    }
    rows = next;
    const crossings = countCrossings(links, order, tiers);
    if (crossings < fewest) [best, fewest] = [rows, crossings];
  }

  // A large tier zigzags over more rows. The order stays, and a link passes between the nodes above.
  const lines = best.map(row => Math.max(1, Math.ceil((row.length - 1) / (maxColumns - 1))));
  const height = lines.reduce((sum, count) => sum + 1 + (count - 1) * innerRow, 0);
  const columns = Math.max(...best.map((row, index) => Math.ceil((row.length - 1) / lines[index]) + 1));
  const points = new Map<string, Point>();
  let top = .5;
  best.forEach((row, index) => {
    const edge = .5 / Math.min(columns, row.length);
    row.forEach((id, place) => points.set(id, {
      x: edge + (1 - 2 * edge) * place / Math.max(1, row.length - 1),
      y: (top + place % lines[index] * innerRow) / height,
    }));
    top += 1 + (lines[index] - 1) * innerRow;
  });

  const fixed = nodes.filter(node => node.position);
  if (!fixed.length) return { points, columns, rows: height };
  // Explicit positions need free space around each node, also at the edges.
  const side = Math.min(maxColumns, Math.max(4, Math.ceil(Math.sqrt(nodes.length) * 1.5)));
  const size = { points, columns: Math.max(columns, side), rows: Math.max(height, side * .75) };
  for (const { id, position } of fixed) {
    points.set(id, {
      x: (.5 + position!.x * (size.columns - 1)) / size.columns,
      y: (.5 + position!.y * (size.rows - 1)) / size.rows,
    });
  }
  return size;
}

/**
 * The next node for an arrow key. Up and Down go to the nearest row, Left and Right prefer the same row,
 * so the four keys can reach each node. Use pixels, because the tolerance is about half a node.
 */
export function findNeighbor(points: ReadonlyMap<string, Point>, id: string, key: string): string | undefined {
  const from = points.get(id);
  if (!from) return;
  const tolerance = 20;
  const sideways = key === 'ArrowLeft' || key === 'ArrowRight';
  const sign = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
  const others = [...points].map(([other, { x, y }]) => ({ other, dx: x - from.x, dy: y - from.y }));
  const ahead = others.filter(({ dx, dy }) => sideways ? dx * sign > 0 : dy * sign > tolerance);
  const row = Math.min(...ahead.map(({ dy }) => Math.abs(dy)));
  const cost = ({ dx, dy }: { dx: number; dy: number }) => sideways
    ? Math.abs(dx) + (Math.abs(dy) > tolerance ? 1e6 + 2 * Math.abs(dy) : 0)
    : Math.abs(dx) + (Math.abs(dy) > row + tolerance ? 1e6 : 0);
  return ahead.sort((a, b) => cost(a) - cost(b))[0]?.other;
}

/** The area that two boxes share. The x and y of a box are its center. */
function overlap(a: Box, b: Box) {
  const width = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
  if (width <= 0) return 0;
  const height = (a.height + b.height) / 2 - Math.abs(a.y - b.y);
  return height > 0 ? width * height : 0;
}

/** The point at a fraction of a link. The control point bends a link around another one. */
export function pointAt(from: Point, control: Point, to: Point, t: number): Point {
  const along = (axis: 'x' | 'y') => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * control[axis] + t ** 2 * to[axis];
  return { x: along('x'), y: along('y') };
}

/**
 * Bend a link around the nodes that it does not connect, and around the other links between its two nodes.
 * When each path meets a node, the link passes behind the fewest nodes.
 */
export function routeLink(from: Point, to: Point, others: readonly Box[], order: number) {
  const base = Math.ceil(order / 2) * (order % 2 ? 22 : -22);
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  // A long link needs more samples, or a node fits between two of them.
  const steps = Math.min(24, Math.max(10, Math.ceil(length / 24)));
  let best: { control: Point; dots: Box[] } | undefined;
  let fewest = Infinity;
  // The space above a line is usually free, because a node has its links to the next tier below it.
  const up = to.x > from.x ? -1 : 1;
  for (const step of [0, 24, -24, 44, -44, 64, -64]) {
    const offset = 2 * (base + step * up) / length;
    const control = {
      x: (from.x + to.x) / 2 - offset * (to.y - from.y),
      y: (from.y + to.y) / 2 + offset * (to.x - from.x),
    };
    const dots = Array.from({ length: steps - 1 }, (_, index) =>
      ({ ...pointAt(from, control, to, (index + 1) / steps), width: 8, height: 8 }));
    const met = others.filter(box => dots.some(dot => overlap(dot, box))).length;
    if (met < fewest) [best, fewest] = [{ control, dots }, met];
    if (!met) break;
  }
  return best!;
}

/** Put a sign as near as possible to the middle of its link, without a collision when there is space. */
export function placeSign(at: (t: number) => Point, size: { width: number; height: number }, taken: readonly Box[]): Box {
  const places = [.5, .44, .56, .38, .62, .32, .68, .26, .74].map(t => ({ ...at(t), ...size }));
  // Most boxes are far away. The last two places are the ends of the area that the sign can use.
  const [a, b] = places.slice(-2);
  const reach = { x: Math.abs(a.x - b.x) + size.width, y: Math.abs(a.y - b.y) + size.height };
  const near = taken.filter(box => Math.abs(box.x - places[0].x) < reach.x + box.width && Math.abs(box.y - places[0].y) < reach.y + box.height);
  let best = places[0];
  let least = Infinity;
  for (const place of places) {
    const shared = near.reduce((sum, other) => sum + overlap(place, other), 0);
    if (shared < least) [best, least] = [place, shared];
    if (!shared) break;
  }
  return best;
}
