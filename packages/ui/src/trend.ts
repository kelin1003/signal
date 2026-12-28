import { formatValue } from './values.js';
import { activeIn } from './binding.js';
import { defineElement, ElementBase } from './define-element.js';
import { drawPlot } from './plot.js';
import { nearest, readModel, valueAt, type TrendData } from './trend-data.js';
import { timeFormat } from './trend-scale.js';
import type { TrendMessages, TrendModel, TrendSelection } from './trend-model.js';

export type { TrendMessages, TrendModel, TrendSelection, TrendSeries } from './trend-model.js';

const english: TrendMessages = {
  missing: 'Missing',
  threshold: 'Threshold',
  previous: 'Previous reading',
  next: 'Next reading',
  inspect: label => `Inspect ${label}`,
  empty: period => `No readings for this period (${period})`,
  invalid: 'Chart unavailable. Check the readings and time range.',
};

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const result = document.createElement(tag);
  if (className) result.className = className;
  result.textContent = text;
  return result;
}

function button(icon: string) {
  const control = node('button', 'sg-button', icon);
  control.type = 'button';
  return control;
}

/** What a valid model with readings shows. */
type View = Readonly<{
  model: TrendModel;
  data: TrendData;
  text: TrendMessages;
  time: Intl.DateTimeFormat;
}>;

/**
 * Inspect one to four series over time. Supply a visible caption and an equivalent HTML
 * table outside this element, so that the evidence stays available without scripts.
 * @customElement sg-trend
 * @fires {CustomEvent<TrendSelection>} sg-trend-select - The operator selected a reading. An update of the model or of selectedAt does not send this event.
 * @fires {CustomEvent<Error>} sg-trend-error - The model or selectedAt is not valid. The detail is the Error with the cause and the correction. The console shows it too.
 */
export class SignalTrend extends ElementBase {
  #model?: TrendModel;
  #selectedAt: number | null = null;
  #view?: View;
  #index = 0;
  #plot?: ReturnType<typeof drawPlot>;
  #plotSize = '';
  #resizeFrame = 0;
  #drag?: { x: number; y: number; active: boolean };

  #legend = node('div', 'sg-trend-legend');
  #graph = node('div', 'sg-trend-graph');
  #range = node('input', 'sg-trend-range');
  #svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  #controls = node('div', 'sg-trend-controls');
  #previous = button('←');
  #reading = node('span', 'sg-trend-reading');
  #next = button('→');
  #live = node('span', 'sg-trend-live');
  #message = node('p');

  #observer = new ResizeObserver(() => {
    // A new plot can change the observed height during layout.
    cancelAnimationFrame(this.#resizeFrame);
    this.#resizeFrame = requestAnimationFrame(() => this.#draw());
  });

  constructor() {
    super();
    this.#range.type = 'range';
    this.#range.step = '1';
    this.#range.min = '0';
    // A reset of a form around the chart would move the slider and not the reading.
    this.#range.setAttribute('form', '');
    // Time runs left to right on each page, so the labels and the arrow keys must do the same.
    this.#graph.dir = 'ltr';
    this.#svg.setAttribute('aria-hidden', 'true');
    this.#graph.append(this.#range, this.#svg);
    this.#controls.setAttribute('role', 'group');
    this.#controls.dir = 'ltr';
    this.#reading.dir = 'auto';
    // The range input announces its own changes. This text is for the buttons and the pointer.
    this.#live.setAttribute('aria-live', 'polite');
    this.#controls.append(this.#previous, this.#reading, this.#next, this.#live);
    this.#message.tabIndex = -1;

    this.#range.oninput = () => this.#choose(Number(this.#range.value));
    this.#previous.onclick = () => this.#choose(this.#index - 1, true);
    this.#next.onclick = () => this.#choose(this.#index + 1, true);
    this.#listenToPointer();

    // An assignment made before upgrade hides the prototype setter.
    const { model, selectedAt } = this;
    if (Reflect.deleteProperty(this, 'model') && model) this.#model = model;
    if (Reflect.deleteProperty(this, 'selectedAt') && selectedAt) this.selectedAt = selectedAt;
  }

  /**
   * Replace the model as a DOM property. Never put arrays in attributes.
   * The selected time and the keyboard focus stay when a new model arrives.
   * @type {TrendModel | undefined}
   */
  set model(value: TrendModel | undefined) {
    this.#model = value;
    if (this.isConnected) this.#render();
  }

  get model(): TrendModel | undefined { return this.#model; }

  /**
   * The selected time in epoch milliseconds, or null to follow the latest reading. The element moves a time
   * without a sample to the nearest sample of any series. Set it to select a reading without an event.
   * @type {number | null}
   */
  set selectedAt(value: number | null) {
    const next = value ?? null;
    if (next !== null && !Number.isFinite(next)) {
      this.#report(new TypeError(`sg-trend: selectedAt is ${String(next)}. Use UTC epoch milliseconds, or null for the latest reading.`));
      return;
    }
    this.#selectedAt = next;
    if (this.#view) this.#showSelection();
  }

  get selectedAt(): number | null { return this.#selectedAt; }

  connectedCallback() {
    this.#render();
    this.#observer.observe(this);
  }

  disconnectedCallback() {
    this.#observer.disconnect();
    cancelAnimationFrame(this.#resizeFrame);
  }

  #render() {
    const model = this.#model;
    this.#view = undefined;
    this.#plotSize = '';
    if (!model) {
      this.replaceChildren();
      return;
    }
    const text = { ...english, ...model.messages };
    try {
      const data = readModel(model);
      const time = timeFormat(data, model);
      if (data.series.every(({ samples }) => samples.every(sample => sample.value === null))) {
        const period = `${time.format(data.start)}–${time.format(data.end)} ${model.timeZone ?? 'UTC'}`;
        this.#showMessage(text.empty(period));
        return;
      }
      this.#view = { model, data, text, time };
      this.#label(this.#view);
      this.#showContent(this.#legend, this.#graph, this.#controls);
      this.#draw();
      this.#showSelection();
      // Text from an earlier model must not stay for a reader who moves through the page.
      if (this.#live.textContent !== this.#reading.textContent) this.#live.textContent = '';
    } catch (error) {
      this.#view = undefined;
      this.#showMessage(text.invalid);
      this.#report(error as Error);
    }
  }

  /** Change the content only when the kind of content changes, so that the controls keep the focus. */
  #showContent(...content: HTMLElement[]) {
    if (content.length === this.childNodes.length && content.every((item, index) => item === this.childNodes[index])) return;
    const active = activeIn(this);
    const focused = active !== this && this.contains(active);
    this.replaceChildren(...content);
    if (focused) (this.#view ? this.#range : this.#message).focus({ preventScroll: true });
  }

  #showMessage(text: string) {
    this.#message.textContent = text;
    this.#showContent(this.#message);
  }

  #report(error: Error) {
    console.error(error);
    this.dispatchEvent(new CustomEvent('sg-trend-error', { detail: error, bubbles: true }));
  }

  #label({ model, data, text }: View) {
    const { label, unit, threshold, locale } = model;
    function name(content: string) {
      const item = node('span');
      // The text can have another direction than the page.
      item.append(node('bdi', '', content));
      return item;
    }
    const names = [name(`${label} (${unit})`)];
    if (model.series) {
      names[0].className = 'sg-trend-title';
      data.series.forEach((series, index) => {
        const item = name(series.label);
        item.dataset.line = String(index + 1);
        names.push(item);
      });
    }
    if (threshold !== undefined) names.push(name(`${text.threshold} ${formatValue(threshold, locale)} ${unit}`));
    this.#legend.replaceChildren(...names);
    this.#controls.setAttribute('aria-label', text.inspect(label));
    this.#range.setAttribute('aria-label', text.inspect(label));
    this.#previous.setAttribute('aria-label', text.previous);
    this.#next.setAttribute('aria-label', text.next);
    this.#range.max = String(data.times.length - 1);
  }

  #draw() {
    const view = this.#view;
    if (!this.isConnected || !view) return;
    const width = Math.max(200, this.#graph.clientWidth);
    const fontSize = parseFloat(getComputedStyle(this.#svg).fontSize) || 11;
    const size = `${width} ${fontSize}`;
    if (this.#plotSize === size) return;
    this.#plot = drawPlot(this.#svg, view.data, view.model, { width, fontSize }, view.time);
    this.#plotSize = size;
    this.#mark(view);
  }

  #values({ data }: View) {
    return data.series.map(({ samples }) => valueAt(samples, data.times[this.#index]));
  }

  #mark(view: View) {
    this.#plot?.select(view.data.times[this.#index], this.#values(view));
  }

  /** Find the selected time in the present data and show its reading. */
  #showSelection() {
    const view = this.#view!;
    const { model, data, text, time } = view;
    const last = data.times.length - 1;
    this.#index = this.#selectedAt === null ? last : nearest(data.times, this.#selectedAt);
    if (this.#selectedAt !== null) this.#selectedAt = data.times[this.#index];
    this.#mark(view);

    const readings = this.#values(view).map((value, index) => {
      const reading = value === null ? text.missing : `${formatValue(value, model.locale)} ${model.unit}`;
      return model.series ? `${data.series[index].label} ${reading}` : reading;
    });
    const reading = [`${time.format(data.times[this.#index])} ${model.timeZone ?? 'UTC'}`, ...readings].join(' · ');
    this.#reading.textContent = reading;
    this.#range.value = String(this.#index);
    this.#range.setAttribute('aria-valuetext', reading);
    // A disabled button would lose the keyboard focus at the two ends.
    this.#previous.setAttribute('aria-disabled', String(this.#index === 0));
    this.#next.setAttribute('aria-disabled', String(this.#index === last));
  }

  /** An action of the operator. The latest reading means: continue to follow the latest. */
  #choose(index: number, announce = false) {
    const view = this.#view;
    if (!view || index < 0 || index >= view.data.times.length) return;
    if (index !== this.#index) {
      const atMs = view.data.times[index];
      this.#selectedAt = index === view.data.times.length - 1 ? null : atMs;
      this.#showSelection();
      const detail: TrendSelection = { atMs, values: this.#values(view) };
      this.dispatchEvent(new CustomEvent('sg-trend-select', { detail, bubbles: true }));
    }
    if (announce) this.#announce();
  }

  #announce() {
    const { textContent } = this.#reading;
    if (this.#live.textContent !== textContent) this.#live.textContent = textContent;
  }

  #chooseAt(clientX: number, announce = false) {
    if (this.#view && this.#plot) this.#choose(nearest(this.#view.data.times, this.#plot.timeAt(clientX)), announce);
  }

  #listenToPointer() {
    const graph = this.#graph;
    graph.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      const active = event.pointerType !== 'touch';
      this.#drag = { x: event.clientX, y: event.clientY, active };
      if (active) this.#chooseAt(event.clientX);
      graph.setPointerCapture(event.pointerId);
    };
    graph.onpointermove = event => {
      const drag = this.#drag;
      if (!drag || !event.isPrimary) return;
      const across = Math.abs(event.clientX - drag.x);
      // A finger that moves down scrolls the page. It must not change the selection.
      drag.active ||= across > 6 && across > Math.abs(event.clientY - drag.y);
      if (drag.active) this.#chooseAt(event.clientX);
    };
    graph.onpointerup = () => {
      if (this.#drag?.active) this.#announce();
      this.#drag = undefined;
    };
    graph.onpointercancel = () => { this.#drag = undefined; };
    graph.onclick = event => {
      this.#chooseAt(event.clientX, true);
      this.#range.focus({ preventScroll: true });
    };
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sg-trend': SignalTrend;
  }
  interface HTMLElementEventMap {
    'sg-trend-select': CustomEvent<TrendSelection>;
    'sg-trend-error': CustomEvent<Error>;
  }
}

defineElement('sg-trend', SignalTrend);
