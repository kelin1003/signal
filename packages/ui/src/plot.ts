import { formatValue, type TrendModel } from './index.js';

const svgNS = 'http://www.w3.org/2000/svg';
const validTime = (value: number) =>
  Number.isSafeInteger(value) && Number.isFinite(new Date(value).getTime());

export function getInterval({ samples, interval, threshold, unit, label }: TrendModel) {
  const start = interval ? interval.startMs : samples[0]?.atMs;
  const end = interval ? interval.endMs : samples.at(-1)?.atMs ?? NaN;
  if (!Array.isArray(samples) || !Number.isFinite(threshold) || !unit?.trim() || !label?.trim()
    || !validTime(start) || !validTime(end) || start > end) {
    throw new TypeError('Invalid trend model or interval');
  }
  let previous = -Infinity;
  for (const { atMs, value } of samples) {
    if (!validTime(atMs) || atMs <= previous || atMs < start || atMs > end
      || (value !== null && !Number.isFinite(value))) {
      throw new TypeError('Expected ordered, unique readings inside the interval');
    }
    previous = atMs;
  }
  return { start, end };
}

/** Create the graph using SVG primitives. Time always progresses left to right. */
export function drawPlot(
  model: TrendModel,
  width: number,
  time: Intl.DateTimeFormat,
) {
  const { start, end } = getInterval(model);
  const { samples, threshold, locale } = model;
  const left = 38;
  const right = width - 25;
  const top = 14;
  const bottom = 156;
  const height = 184;
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('dir', 'ltr');

  function add(tag: string, attrs: Record<string, number | string>, text = '') {
    const element = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
    element.textContent = text;
    svg.append(element);
    return element;
  }

  let low = Math.min(0, threshold);
  let high = Math.max(0, threshold);
  for (const sample of samples) {
    if (sample.value === null) continue;
    low = Math.min(low, sample.value);
    high = Math.max(high, sample.value);
  }
  const step = 10 ** Math.floor(Math.log10((high - low || 1) / 4));
  high = Math.ceil(high / step) * step;
  low = Math.floor(low / step) * step;
  if (high === low) high = 1;
  const x = (at: number) => left + (right - left) * (end === start ? .5 : (at - start) / (end - start));
  const y = (v: number) => bottom - (bottom - top) * (v - low) / (high - low);
  const axis = new Intl.NumberFormat(locale, { notation: 'compact', maximumSignificantDigits: 3 });
  for (let i = 0; i <= 4; i++) {
    const tick = low + i * (high - low) / 4;
    add('line', { x1: left, x2: right, y1: y(tick), y2: y(tick), class: 'sg-trend-grid' });
    add('text', { x: left - 8, y: y(tick) + 4, 'text-anchor': 'end' }, axis.format(tick));
  }

  const times = new Set([start, ...samples.map(s => s.atMs), end]);
  let last = -Infinity;
  for (const at of times) {
    const position = x(at);
    if (at !== end && (position - last < 58 || right - position < 58)) continue;
    add('text', { x: position, y: height - 6, 'text-anchor': 'middle' }, time.format(at));
    last = position;
  }

  add('line', {
    x1: left, x2: right, y1: y(threshold), y2: y(threshold),
    'data-threshold': formatValue(threshold, locale),
  });
  const cursor = add('line', { y1: top, y2: bottom, class: 'sg-trend-cursor' });

  // Split at every gap. Isolated readings get a marker, never an invented line.
  let run: string[] = [];
  function finishRun() {
    if (run.length > 1) add('path', { d: 'M' + run.join(' L'), 'data-series': '' });
    run = [];
  }
  for (const { atMs, value } of samples) {
    if (value === null) finishRun();
    else run.push(`${x(atMs)} ${y(value)}`);
  }
  finishRun();

  const markers = samples.map(({ atMs, value }, index) => value === null ? null :
    add('circle', { cx: x(atMs), cy: y(value), r: 4, 'data-point': index }));

  function select(index: number) {
    const position = String(x(samples[index].atMs));
    cursor.setAttribute('x1', position);
    cursor.setAttribute('x2', position);
    markers.forEach((dot, i) => dot?.toggleAttribute('data-selected', i === index));
  }

  function closest(clientX: number) {
    const bounds = svg.getBoundingClientRect();
    const target = (clientX - bounds.left) / bounds.width * width;
    const distance = (index: number) => Math.abs(x(samples[index].atMs) - target);
    return samples.reduce((best, _, i) => distance(i) < distance(best) ? i : best, 0);
  }

  return { svg, select, closest };
}
