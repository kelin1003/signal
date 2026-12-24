# Signal UI

Experimental native patterns and a single-series SVG trend for operational interfaces. Install the local package archive into an ESM project and import the styles once.

```js
import '@signal/ui/styles.css'
import { formatValue, openDialog, sortRows } from '@signal/ui'
```

The root entry is safe in Node. Only import `@signal/ui/trend` in a browser. The styles include the Inter Latin variable font and its license. Set `data-theme="dark"`, `data-density="compact"` and `dir="rtl"` independently on the document to change presentation.

## Render a trend

Start with a labelled figure and complete HTML evidence. JavaScript enhances the figure in place.

```html
<figure>
  <figcaption>Delay rose from 32 to 84 ms. No reading at 10:01 UTC. Threshold 80 ms.</figcaption>
  <sg-trend></sg-trend>
  <table class="sg-table">
    <caption>Minute observations</caption>
    <thead><tr><th scope="col">Time (UTC)</th><th scope="col">Delay (ms)</th></tr></thead>
    <tbody>
      <tr><th scope="row">10:00</th><td>32</td></tr>
      <tr><th scope="row">10:01</th><td>Missing</td></tr>
      <tr><th scope="row">10:02</th><td>84</td></tr>
    </tbody>
  </table>
</figure>
```

```js
import '@signal/ui/trend'

document.querySelector('sg-trend').model = {
  label: 'Delay',
  unit: 'ms',
  threshold: 80,
  samples: [32, null, 84].map((value, i) => ({
    atMs: Date.UTC(2026, 0, 1, 10, i),
    value,
  })),
}
```

Supply strictly increasing epoch milliseconds and explicit nulls for missing observations. The default time zone is UTC. Supply `interval: { startMs, endMs }` to extend the time axis or represent an empty period. Labels are minute-resolution, suitable for a single shift. The time axis runs left to right in either document direction. Use the previous and next buttons or select a point on the graph to inspect readings.

Assign a new `TrendModel` object when data changes. The host owns time normalization, interpretation, captions and tabular evidence. For React 19, register the element before rendering and pass the object to the JSX `model` property.

## Discover patterns

Use `@signal/ui/catalogue.json` for native markup, usage guidance and story IDs. The generated `@signal/ui/custom-elements.json` describes the custom element. Treat the classes in the catalogue and documented data attributes as the styling interface. The chart's internal DOM and selectors can change.
