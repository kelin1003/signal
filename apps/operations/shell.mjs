import { replayMinutes, snapshot } from '@signal/incident-model';

// Only static, build-owned data is interpolated here. Query state is applied in the browser.
const screens = {
  console: ['Overview', 'React 19 · TypeScript', 'apps/console/src/main.tsx', 'monitoring-dashboards', ['metric','table','trend','dialog','topology','combobox','time-range','event-log']],
  alarms: ['Alarms', 'JavaScript · HTML', 'apps/alarms/workspace.js', 'alarm-management', ['search','status','table','dialog']],
  report: ['Shift report', 'Static HTML · Optional JavaScript', 'apps/report/render.mjs', 'missing-and-stale-data', ['metric','trend','table','notice']],
  maintenance: ['Maintenance handover', 'HTML · JavaScript', 'examples/maintenance/index.html', 'shift-handovers', ['notice','table','checkbox']],
  planner: ['Window planner', 'JavaScript · Vite starter', 'examples/planner/app.js', 'shift-handovers', ['select','radio','checkbox','notice']],
};

export const tourScreens = Object.keys(screens);
// Folio and base are in the package. The others are the files in examples/themes.
const looks = { folio: 'Folio', base: 'Base', precision: 'Precision', relay: 'Relay' };
const arrow = '<span class="ops-arrow" aria-hidden="true">→</span>';
const frames = replayMinutes.map(minute => {
  const { time, north } = snapshot(minute);
  return { minute, time, summary: north.summary, cleared: north.closedAtMs !== null };
});

export function shell(screen, minute = replayMinutes[0]) {
  const position = tourScreens.indexOf(screen);
  const next = tourScreens[position + 1] ?? tourScreens[0];
  const action = position + 1 === tourScreens.length ? 'Back to overview' : 'Next · ' + screens[next][0];
  const [name, stack, source, pattern, components] = screens[screen];
  const pages = Object.entries(screens).map(([key, [label]]) => {
    const href = key === 'report' ? 'report/' + minute + '.html' : key + '/?minute=' + minute;
    return `<a data-screen="${key}" href="../${href}"${key === screen ? ' aria-current="page"' : ''}>${label}</a>`;
  }).join('');
  const tool = (key, title, label) => `<button hidden class="sg-button" data-variant="quiet" data-setting="${key}" title="${title}" aria-label="${title}" aria-pressed="false">${label}</button>`;
  return `<link rel="stylesheet" href="../themes/precision.css"><link rel="stylesheet" href="../themes/relay.css">
  <header class="sg-app-shell" data-app="${screen}" data-minute="${minute}">
    <a class="sg-button sg-app-skip" href="#overview">Skip to content</a>
    <div class="sg-app-bar">
      <a class="ops-logo" href="../#investigation"><span class="sg-mark" aria-hidden="true"></span>Signal</a>
      <span class="ops-name">Operations</span>
      <span class="ops-demo">Demo</span>
      <div class="ops-tools">
        <button class="sg-button" data-variant="quiet" popovertarget="implementation">Built with Signal</button>
        <a href="../">Docs ↗</a>
        <a href="../storybook/?path=/story/introduction--start-here">Storybook ↗</a>
        ${tool('density','Compact density','Compact')}
        ${tool('dir','RTL layout','RTL')}
        ${tool('theme','Dark theme','Dark')}
      </div>
    </div>
    <button hidden class="sg-button sg-app-toggle" aria-controls="destinations" aria-expanded="false">☰ &nbsp; ${name}</button>
    <nav class="sg-app-nav" id="destinations" aria-label="Operations">${pages}</nav>
    <div id="implementation" class="about-panel" popover="auto" role="region" aria-label="Built with Signal">
      <button class="sg-button" popovertarget="implementation" popovertargetaction="hide">Close</button>
      <strong>${name}</strong>
      <p>${stack}</p>
      <label hidden class="sg-field">Theme<select class="sg-select">${Object.entries(looks).map(([look, label]) => `<option value="${look}">${label}</option>`).join('')}</select></label>
      <a href="../theming.html#themes">Make a theme ${arrow}</a>
      <p>Components</p>
      ${components.map(id => `<a href="../component-${id}.html">${id[0].toUpperCase()+id.slice(1).replaceAll('-', ' ')} ${arrow}</a>`).join('')}
      <p>Patterns</p>
      <a href="../application-shell.html">Application shell ${arrow}</a>
      <a href="../${pattern}.html">${pattern.replaceAll('-',' ')} ${arrow}</a>
      <a href="https://github.com/kelin1003/signal/blob/main/${source}">View implementation ↗</a>
      <p>Synthetic data. Actions affect this demo only.</p>
    </div>
    <script type="application/json" id="tour-frames">${JSON.stringify(frames).replaceAll('<','\\u003c')}</script>
    <div id="journey" role="region" aria-label="Guided investigation" hidden>
      <div class="ops-guide">
        <span class="ops-step">Tour · ${position + 1} of ${tourScreens.length}</span>
        <div aria-live="polite"><strong></strong><p></p></div>
        <a class="sg-button" data-next="${next}">${action} ${arrow}</a>
        <button class="sg-button" data-variant="quiet">End tour</button>
      </div>
    </div>
  </header>`;
}
