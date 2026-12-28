import { expect, it } from 'vitest';
import {
  checkTopology, findNeighbor, layoutTopology, placeSign, routeLink, type Point,
} from '../src/topology-layout.js';
import type { TopologyModel, TopologyNode } from '../src/topology-model.js';

const node = (id: string, more: Partial<TopologyNode> = {}): TopologyNode => ({ id, label: id, state: 'normal', ...more });
const model = (nodes: TopologyNode[], pairs: string[] = []): TopologyModel => ({
  label: 'Network', nodes, links: pairs.map(pair => ({ source: pair[0], target: pair[1], state: 'normal' })),
});
const site = (index: number) => String.fromCharCode(97 + index);

it('can be imported without a browser', async () => {
  const { SignalTopology } = await import('../src/topology.js');
  expect(SignalTopology).toBeTypeOf('function');
});

it('puts tiers in rows, and counts links when no tier is given', () => {
  const pairs = ['ab', 'ac', 'bd'];
  const { points } = layoutTopology(model([node('d'), node('b'), node('a'), node('c')].reverse(), pairs));
  const y = (id: string) => points.get(id)!.y;
  // The first node is c, so the rows are c, a, b, d.
  expect(y('c')).toBeLessThan(y('a'));
  expect(y('a')).toBeLessThan(y('b'));
  expect(y('b')).toBeLessThan(y('d'));

  const tiers = layoutTopology(model([node('d', { tier: 9 }), node('a', { tier: 0 }), node('b')], ['ab'])).points;
  expect(tiers.get('a')!.y).toBeLessThan(tiers.get('b')!.y);
  expect(tiers.get('b')!.y).toBeLessThan(tiers.get('d')!.y);
});

it('gives the same picture for each state and never moves a node', () => {
  const nodes = Array.from({ length: 14 }, (_, index) => node(site(index), { tier: index < 2 ? 0 : 1 }));
  const pairs = nodes.slice(2).flatMap(({ id }, index) => [`a${id}`, ...(index % 2 ? [`b${id}`] : [])]);
  const before = layoutTopology(model(nodes, pairs));
  const changed = model(nodes.map(item => ({ ...item, state: 'critical', detail: 'Down' })), pairs);
  const after = layoutTopology({ ...changed, links: changed.links.map(link => ({ ...link, state: 'unknown' })) });
  expect([...after.points]).toEqual([...before.points]);
});

it('reorders a tier to remove a crossing', () => {
  const { points } = layoutTopology(model([
    node('a', { tier: 0 }), node('b', { tier: 0 }), node('c', { tier: 1 }), node('d', { tier: 1 }),
  ], ['ad', 'bc']));
  const x = (id: string) => points.get(id)!.x;
  expect((x('a') - x('b')) * (x('d') - x('c'))).toBeGreaterThan(0);
});

it('keeps one cell for each node, also in a large tier and with a disconnected node', () => {
  for (const count of [1, 2, 7, 8, 9, 10, 15, 16, 50, 58]) {
    const nodes = Array.from({ length: count }, (_, index) => node(`n${index}`, { tier: 1 }));
    const { points, columns, rows } = layoutTopology(model([...nodes, node('core', { tier: 0 })]));
    expect(points.size).toBe(count + 1);
    expect(columns).toBeLessThanOrEqual(8);
    const list = [...points.values()];
    list.forEach((a, index) => {
      expect(a.x * columns).toBeGreaterThan(.499);
      expect((1 - a.x) * columns).toBeGreaterThan(.499);
      for (const b of list.slice(index + 1)) {
        const free = Math.abs(a.y - b.y) * rows > .74 || Math.abs(a.x - b.x) * columns > .999;
        expect(free, `${count} nodes`).toBe(true);
      }
    });
  }
});

it('uses an explicit position and does not move the other nodes to the side', () => {
  const { points } = layoutTopology(model([
    node('a', { position: { x: 0, y: 1 } }), node('b', { position: { x: 1, y: 0 } }), node('c', { position: { x: .5, y: .5 } }),
  ]));
  const [a, b, c] = ['a', 'b', 'c'].map(id => points.get(id)!);
  expect(a.x).toBeGreaterThan(0);
  expect(a.x + b.x).toBeCloseTo(1);
  expect(a.y).toBeGreaterThan(b.y);
  expect(c).toEqual({ x: .5, y: .5 });
});

it('accepts an empty model', () => {
  expect(layoutTopology(model([])).points.size).toBe(0);
  expect(() => checkTopology(model([]))).not.toThrow();
});

it('gives the cause and the correction for an incorrect model', () => {
  const messages: [TopologyModel, RegExp][] = [
    [model([node('a'), node('a')]), /two nodes have the id "a"\. Give each/],
    [model([node('a')], ['ab']), /unknown node "b"\. Add the node or remove the link/],
    [model([node('a')], ['aa']), /to itself\. Remove/],
    [model([node('a', { position: { x: 2, y: 0 } })]), /outside 0 to 1\. Divide/],
    [model([node('a', { position: { x: NaN, y: 0 } })]), /outside 0 to 1/],
    [model([node('a', { tier: NaN })]), /not a number\. Use 0/],
    [model([node('')]), /no id\. Give/],
    [model([node('a', { label: ' ' })]), /no label\. Add/],
    [{ ...model([]), label: '' }, /no label\. Add/],
    [{ label: 'Network' } as TopologyModel, /not an array\. Supply/],
  ];
  for (const [input, text] of messages) expect(() => checkTopology(input)).toThrow(text);
});

it('moves to the nearest node and reaches each node with the arrow keys', () => {
  const nodes = Array.from({ length: 30 }, (_, index) => node(`n${index}`, { tier: Math.min(2, Math.floor(index / 3)) }));
  const { points, columns, rows } = layoutTopology(model(nodes));
  const pixels = new Map([...points].map(([id, { x, y }]): [string, Point] => [id, { x: x * columns * 92, y: y * rows * 84 }]));
  const reached = new Set(['n0']);
  for (const id of reached) {
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      const next = findNeighbor(pixels, id, key);
      if (next) reached.add(next);
    }
  }
  expect(reached.size).toBe(30);

  const square = new Map(Object.entries({ a: { x: 0, y: 0 }, b: { x: 300, y: 0 }, c: { x: 80, y: 90 }, d: { x: 0, y: 180 } }));
  expect(findNeighbor(square, 'a', 'ArrowRight')).toBe('b');
  expect(findNeighbor(square, 'a', 'ArrowDown')).toBe('c');
  expect(findNeighbor(square, 'd', 'ArrowUp')).toBe('c');
  expect(findNeighbor(square, 'a', 'ArrowLeft')).toBeUndefined();
});

it('leads a link around a node and separates two links between the same nodes', () => {
  const [from, to] = [{ x: 0, y: 50 }, { x: 300, y: 50 }];
  const middle = { x: 150, y: 50, width: 60, height: 30 };
  expect(routeLink(from, to, [], 0).control).toEqual({ x: 150, y: 50 });
  expect(routeLink(from, to, [middle], 0).dots.some(dot => Math.abs(dot.y - 50) < 15 && Math.abs(dot.x - 150) < 30)).toBe(false);
  expect(routeLink(from, to, [], 1).control.y).not.toBe(50);
});

it('moves a sign away from a node', () => {
  const at = (t: number) => ({ x: t * 100, y: 0 });
  const size = { width: 10, height: 10 };
  expect(placeSign(at, size, []).x).toBe(50);
  expect(placeSign(at, size, [{ x: 50, y: 0, width: 20, height: 20 }]).x).not.toBe(50);
});
