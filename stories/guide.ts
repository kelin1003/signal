export const components = {
  Action: 'Trigger a command or take someone to another page.',
  Filter: 'Narrow a set of sites and show how many remain.',
  Status: 'Pair a short state label with a shape and a tone.',
  Metric: 'Present a measurement, its unit and its timestamp.',
  Table: 'Compare sites and sort their readings without losing context.',
  Trend: 'Inspect one series against a threshold, including gaps.',
  Dialog: 'Inspect details without leaving the current task.',
  Notice: 'Explain a change in service and what to do next.',
}

export function page(section: string, title: string, description: string) {
  const main = document.createElement('main')
  main.className = 'guide'
  main.innerHTML = `<header>
    <div class="eyebrow"><img src="./signal.svg" width="28" height="28" alt=""> Signal &nbsp;/&nbsp; ${section}</div>
    <h1>${title}</h1><p class="lead">${description}</p>
  </header>`
  return main
}

export function codeExample(title: string, code: string, open = false) {
  const details = document.createElement('details')
  details.className = 'source'
  details.open = open
  const summary = document.createElement('summary')
  summary.textContent = title
  const pre = document.createElement('pre')
  pre.dir = 'ltr'
  pre.textContent = code
  details.append(summary, pre)
  return details
}

type Guide = {
  name: keyof typeof components
  inputs: string
  guidance: string
  keyboard: string
  html: string
  react: string
  failure: string
  demo: (root: HTMLElement, failed: boolean) => void
}

export function example(guide: Guide, failed = false) {
  const { name, inputs, guidance, keyboard, html, react, failure, demo } = guide
  const main = page('Components', name, components[name])
  const target = failed ? 'overview' : 'failure'
  const id = 'components-' + name.toLowerCase() + '--' + target
  main.insertAdjacentHTML('beforeend', `
    <section class="example">
      <header>
        <strong>${failed ? 'Failure case' : 'Live example'}</strong>
        <a href="./?path=/story/${id}" target="_top">${failed ? 'Return to example' : 'Explore failure case'}</a>
      </header>
      <div class="demo"></div>
    </section>
    ${failed ? '<p>' + failure + '</p>' : ''}
    <h2>When to use it</h2><p>${guidance}</p>
    <h2>Public inputs</h2><p class="inputs"></p>
    <h2>Accessibility</h2><p>${keyboard}</p>
    <h2>Integration</h2>
    <p>Load <code>@signal/ui/styles.css</code> once in the host application.</p>`)
  main.querySelector('.inputs')!.textContent = inputs
  demo(main.querySelector<HTMLElement>('.demo')!, failed)
  main.append(codeExample('HTML and JavaScript', html, true), codeExample('React 19', react))
  main.insertAdjacentHTML('beforeend', '<p class="note">Experimental · Signal UI 0.1 · Initial interface</p>')
  return main
}
