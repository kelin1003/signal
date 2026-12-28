import { formatValue } from './values.js';
import type { TrendModel } from './trend-model.js';
import { decimate, type TrendData } from './trend-data.js';
import { roundTimes, spacedTimes, valueAxis, valueLabels, zoneOffset } from './trend-scale.js';

const svgNS = 'http://www.w3.org/2000/svg';
const markerRoom = 10;
const labelRoom = 58;
let clipCount = 0;

type Plot = Readonly<{
  /** Move the cursor and the selected markers. The values follow the order of the series. */
  select(atMs: number, values: readonly (number | null)[]): void;
  /** The time at a horizontal position in the window. */
  timeAt(clientX: number): number;
}>;

const round = (value: number) => Math.round(value * 100) / 100;

/** Draw into a connected SVG element. Time always progresses left to right. */
export function drawPlot(
  svg: SVGSVGElement,
  data: TrendData,
  model: TrendModel,
  size: Readonly<{ width: number; fontSize: number }>,
  time: Intl.DateTimeFormat,
): Plot {
  const { series, times, start, end } = data;
  const { width, fontSize } = size;
  const { threshold, locale } = model;

  function add(parent: Element, tag: string, attrs: Record<string, number | string>, text = '') {
    const element = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attrs)) {
      element.setAttribute(name, String(typeof value === 'number' ? round(value) : value));
    }
    element.textContent = text;
    parent.append(element);
    return element;
  }

  svg.replaceChildren();
  // The longest label gives the space for all labels. The estimate is for a chart that is not displayed.
  const probe = add(svg, 'text', {}) as SVGTextElement;
  function widest(labels: readonly string[]) {
    probe.textContent = labels.reduce((longest, label) => label.length > longest.length ? label : longest, '');
    return probe.getComputedTextLength() || probe.textContent.length * fontSize * .6;
  }

  const axis = valueAxis(data, model);
  const labels = valueLabels(axis, locale);
  const timeRoom = widest([time.format(start), time.format(end)]);
  const left = Math.max(38, widest(labels) + 12, timeRoom / 2);
  const right = Math.max(left + 40, width - Math.max(25, timeRoom / 2 + 2));
  const top = Math.max(14, fontSize);
  const bottom = top + 142;
  const height = bottom + fontSize + 17;
  svg.setAttribute('viewBox', `0 0 ${width} ${round(height)}`);

  const x = (at: number) => left + (right - left) * (end === start ? .5 : (at - start) / (end - start));
  const y = (value: number) => bottom - (bottom - top) * (value - axis.low) / (axis.high - axis.low);

  axis.ticks.forEach((tick, index) => {
    add(svg, 'line', { x1: left, x2: right, y1: y(tick), y2: y(tick), class: 'sg-trend-grid' });
    add(svg, 'text', { x: left - 8, y: y(tick) + Math.round(fontSize * .36), 'text-anchor': 'end' }, labels[index]);
  });

  const hasRoom = (count: number, from: number, to: number) => count < 2 || (x(to) - x(from)) / (count - 1) >= markerRoom;
  function timeTicks() {
    if (hasRoom(times.length, times[0], times[times.length - 1])) {
      const all = [...new Set([start, ...times, end])];
      return spacedTimes(all, x, Math.max(labelRoom, widest(all.map(at => time.format(at))) + 16));
    }
    const offset = zoneOffset(start, model.timeZone);
    const perPixel = (end - start) / (right - left);
    const step = perPixel * Math.max(labelRoom, timeRoom + 16);
    const ticks = roundTimes(start, end, step, offset);
    // A month name can be longer than the names at the two ends of the interval.
    const needed = perPixel * (widest(ticks.map(at => time.format(at))) + 16);
    const result = needed > step ? roundTimes(start, end, needed, offset) : ticks;
    return result.length > 1 ? result : spacedTimes([start, end], x, timeRoom + 16);
  }
  for (const at of timeTicks()) {
    add(svg, 'text', { x: x(at), y: height - 6, 'text-anchor': 'middle' }, time.format(at));
  }

  const cursor = add(svg, 'line', { y1: top, y2: bottom, class: 'sg-trend-cursor' });
  const body = add(svg, 'g', {});
  if (Array.isArray(model.domain)) {
    // A fixed axis can leave readings outside. The line then stops at the edge of the plot.
    const id = `sg-trend-clip-${++clipCount}`;
    add(add(svg, 'clipPath', { id }), 'rect', { x: 0, width, y: top - 6, height: bottom - top + 12 });
    body.setAttribute('clip-path', `url(#${id})`);
  }
  if (threshold !== undefined) {
    add(body, 'line', {
      x1: left, x2: right, y1: y(threshold), y2: y(threshold), 'data-threshold': formatValue(threshold, locale),
    });
  }

  series.forEach(({ samples }, index) => {
    const name = index + 1;
    const point = (i: number) => `${round(x(samples[i].atMs))} ${round(y(samples[i].value!))}`;
    // Split at every gap. A gap never gets a line.
    const runs = decimate(samples, x);
    const lines = runs.filter(run => run.length > 1).map(run => 'M' + run.map(point).join(' L'));
    if (hasRoom(samples.length, samples[0]?.atMs, samples[samples.length - 1]?.atMs)) {
      for (const d of lines) add(body, 'path', { d, 'data-series': name });
      samples.forEach(({ atMs, value }, i) => {
        if (value !== null) add(body, 'circle', { cx: x(atMs), cy: y(value), r: 4, 'data-point': i, 'data-line': name });
      });
    } else {
      if (lines.length) add(body, 'path', { d: lines.join(' '), 'data-series': name });
      // A run of less than two pixels is not visible as a line.
      const dots = runs.filter(run => x(samples[run[run.length - 1]].atMs) - x(samples[run[0]].atMs) < 2);
      if (dots.length) add(body, 'path', { d: dots.map(run => `M${point(run[0])}h0`).join(' '), 'data-isolated': name });
    }
  });
  const markers = series.map((_, index) => add(body, 'circle', { r: 4, 'data-selected': '', 'data-line': index + 1 }));
  probe.remove();

  function select(atMs: number, values: readonly (number | null)[]) {
    const position = String(round(x(atMs)));
    cursor.setAttribute('x1', position);
    cursor.setAttribute('x2', position);
    markers.forEach((marker, index) => {
      const value = values[index];
      marker.setAttribute('display', value === null ? 'none' : 'inline');
      if (value === null) return;
      marker.setAttribute('cx', position);
      marker.setAttribute('cy', String(round(y(value))));
    });
  }

  function timeAt(clientX: number) {
    const bounds = svg.getBoundingClientRect();
    const position = (clientX - bounds.left) / bounds.width * width;
    return start + (end - start) * Math.min(1, Math.max(0, (position - left) / (right - left)));
  }

  return { select, timeAt };
}
