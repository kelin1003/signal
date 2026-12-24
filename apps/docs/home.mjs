const components = [
  ['Action', 'Run a command or open a destination.', 'M6 3l14 9-6 1 4 6-3 2-4-6-3 5z'],
  ['Filter', 'Narrow a set of results.', 'M3 5h18M6 12h12M9 19h6'],
  ['Status', 'Pair a state with text and shape.', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'],
  ['Metric', 'Show a value, unit and timestamp.', 'M4 20v-7m8 7V4m8 16V9'],
  ['Table', 'Compare sites and sort readings.', 'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11'],
  ['Trend', 'Inspect time series and missing data.', 'M3 18l5-7 5 3 8-10M3 21h18'],
  ['Dialog', 'Inspect details without losing your place.', 'M3 5h18v14H3zM3 10h18M16 7.5h1'],
  ['Notice', 'Explain a change and the next step.', 'M12 3L2 20h20zM12 10v4m0 3v.1'],
];

// A decorative field of offset waves, separate from the measured data in the demos.
function wave() {
  const paths = Array.from({length:48}, (_, i) => {
    const d = Array.from({length:161}, (_, j) => {
      const x = j * 5;
      const z = (i - 23.5) / 23.5;
      const y = 198 + z * 72 + 107 * Math.sin(x / 77 + z * 1.48) *
        Math.exp(-(((x - 425) / 278) ** 2)) + 24 * Math.sin(x / 46 - z);
      return (j ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }).join('');
    return `<path d="${d}" stroke-opacity="${(.48 + i / 100).toFixed(2)}"/>`;
  }).join('');
  return `<svg aria-hidden="true" class="wave" viewBox="0 0 800 400" fill="none" stroke="url(#ink)">
    <defs><linearGradient id="ink"><stop stop-color="#43e2ca" stop-opacity="0"/><stop offset=".37" stop-color="#52ead2"/><stop offset="1" stop-color="#73aafa"/></linearGradient></defs>${paths}</svg>`;
}

export const home = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Signal — Design system for network operations</title>
<link rel="icon" href="signal.svg"><link rel="stylesheet" href="ui/styles.css"><link rel="stylesheet" href="home.css">
</head>
<body>
<header class="wrap">
  <a class="logo" href="./"><img width="32" height="32" src="signal.svg" alt="">Signal</a>
  <nav aria-label="Main"><a href="#components">Components</a><a href="./storybook/?path=/story/foundations--tokens">Foundations</a><a href="./storybook/">Storybook ↗</a></nav>
</header>
<main>
  <section class="hero" data-theme="dark">
    ${wave()}
    <div class="wrap">
      <div class="tag">Design system <span>v0.1.0</span></div>
      <h1>Signal</h1>
      <p>Accessible components for network operations, built on native HTML and Web Components.</p>
      <div class="links">
        <a class="sg-button" data-variant="primary" href="./console/">Open console <span aria-hidden="true">↗</span></a>
        <a class="sg-button" href="./report/5.html">View handover report</a>
      </div>
    </div>
  </section>
  <section class="wrap catalog" id="components">
    <div class="heading"><h2>Components</h2><a href="./storybook/">Explore Storybook →</a></div>
    <div class="grid">${components.map(([title, description, path])=>`
      <a href="./storybook/?path=/story/components-${title.toLowerCase()}--overview">
        <svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>
        <h3>${title}</h3><p>${description}</p>
      </a>`).join('')}
    </div>
  </section>
  <section class="wrap guide">
    <h2>Investigate a latency warning</h2>
    <p>Open North 07 in the React console. Advance the simulation from 10:05 to 10:08 UTC and watch what changes when the monitoring feed falls silent. Compare the same observations in a static HTML report.</p>
    <div class="links"><a href="./console/?minute=8">Inspect the stale feed →</a><a href="./report/8.html">Read the snapshot →</a><a href="./maintenance/">View maintenance handover →</a></div>
  </section>
</main>
<footer class="wrap">Signal · Independent design system · Synthetic network data</footer>
</body></html>`;
