import { formatValue, type TrendModel } from './index.js';
import { drawPlot, getInterval } from './plot.js';

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '') {
  const result = document.createElement(tag);
  result.textContent = text;
  return result;
}

function button(label: string, icon: string) {
  const control = node('button', icon);
  control.className = 'sg-button';
  control.type = 'button';
  control.setAttribute('aria-label', label);
  return control;
}

/**
 * Inspect a single series. Supply a visible caption and equivalent HTML table
 * outside this element so the evidence remains available without scripts.
 * @customElement sg-trend
 */
export class SignalTrend extends HTMLElement {
  #model?: TrendModel;
  #index = 0;
  #plot?: ReturnType<typeof drawPlot>;
  #time?: Intl.DateTimeFormat;
  #graph = node('div');
  #reading = node('span');
  #previous = button('Previous reading', '←');
  #next = button('Next reading', '→');
  #plotWidth = 0;
  #resizeFrame = 0;
  #observer = new ResizeObserver(() => {
    // Replacing the SVG can change the observed height during layout.
    cancelAnimationFrame(this.#resizeFrame);
    this.#resizeFrame = requestAnimationFrame(() => this.#draw());
  });

  constructor() {
    super();
    this.#previous.onclick = () => this.#select(this.#index - 1);
    this.#next.onclick = () => this.#select(this.#index + 1);
    this.#graph.onclick = (event) => {
      if (this.#plot) this.#select(this.#plot.closest(event.clientX));
    };
    this.#graph.className = 'sg-trend-graph';
    this.#reading.setAttribute('aria-live', 'polite');
    this.#reading.setAttribute('aria-atomic', 'true');
    // An assignment made before upgrade hides the prototype setter.
    if (Object.hasOwn(this, 'model')) {
      const initial = this.model;
      Reflect.deleteProperty(this, 'model');
      this.#model = initial;
    }
  }

  /**
   * Replace the model as a DOM property. Never put arrays in attributes.
   * @type {TrendModel | undefined}
   */
  set model(value: TrendModel | undefined) {
    this.#model = value;
    if (this.isConnected) this.#render();
  }

  get model(): TrendModel | undefined { return this.#model; }

  connectedCallback() {
    this.#render();
    this.#observer.observe(this);
  }

  disconnectedCallback() {
    this.#observer.disconnect();
    cancelAnimationFrame(this.#resizeFrame);
  }

  #render() {
    this.#plot = undefined;
    this.#time = undefined;
    const model = this.#model;
    if (!model) {
      this.replaceChildren();
      return;
    }

    try {
      const { start, end } = getInterval(model);
      const { label, samples, threshold, unit, locale = 'en-GB', timeZone = 'UTC' } = model;
      const time = new Intl.DateTimeFormat(locale, {
        timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });
      if (samples.every(sample => sample.value === null)) {
        this.replaceChildren(node('p', `No readings for this period (${time.format(start)}–${time.format(end)} ${timeZone})`));
        return;
      }
      const legend = node('div');
      legend.className = 'sg-trend-legend';
      legend.append(
        node('span', `${label} (${unit})`),
        node('span', `Threshold ${formatValue(threshold, locale)} ${unit}`),
      );

      const controls = node('div');
      controls.className = 'sg-trend-controls';
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', `Inspect ${label}`);
      controls.dir = 'ltr';
      controls.append(this.#previous, this.#reading, this.#next);

      this.#time = time;
      this.#index = samples.length - 1;
      this.replaceChildren(legend, this.#graph, controls);
      this.#draw();
      this.#select(this.#index);
    } catch {
      this.replaceChildren(node('p', 'Chart unavailable. Check the readings and time range.'));
    }
  }

  #draw() {
    if (!this.isConnected || !this.#time || !this.#model) return;
    const width = Math.max(200, this.#graph.clientWidth);
    if (this.#plot && this.#plotWidth === width) return;
    this.#plot = drawPlot(this.#model, width, this.#time);
    this.#plotWidth = width;
    this.#graph.replaceChildren(this.#plot.svg);
    this.#plot.select(this.#index);
  }

  #select(index: number) {
    const model = this.#model;
    const sample = model?.samples[index];
    if (!model || !this.#time || !sample) return;
    this.#index = index;
    this.#plot?.select(index);
    const value = sample.value === null ? 'Missing' : `${formatValue(sample.value, model.locale)} ${model.unit}`;
    this.#reading.textContent = `${this.#time.format(sample.atMs)} ${model.timeZone ?? 'UTC'} · ${value}`;
    // Preserve keyboard focus at either end of the series.
    this.#previous.setAttribute('aria-disabled', String(index === 0));
    this.#next.setAttribute('aria-disabled', String(index === model.samples.length - 1));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'sg-trend': SignalTrend;
  }
}

const registered = customElements.get('sg-trend');
if (!registered) customElements.define('sg-trend', SignalTrend);
else if (registered !== SignalTrend) throw new Error('Another definition of sg-trend is already registered.');
