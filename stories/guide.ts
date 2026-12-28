/// <reference types="vite/client" />
import catalogue from '@signal/ui/catalogue.json'

const find = (name: string) => catalogue.find(entry => entry.name === name) as { status: string; since: string; markup: string; script?: string; react?: string }
const status = (name: string) => {
  const { status, since } = find(name)
  return `${status[0].toUpperCase()}${status.slice(1)} · Since version ${since}`
}

/** The markup and the script that the check of the package runs. */
function source(name: string) {
  const { markup, script } = find(name)
  return script ? `${markup}\n<script type="module">\n${script.replace(/^(?=.)/gm, '  ')}\n</script>` : markup
}

/** The files that the tests of the React package render. */
const reactExamples: Record<string, string> = import.meta.glob('../packages/react/examples/*.tsx', { query: '?raw', import: 'default', eager: true })

export const components: Record<string, string> = Object.fromEntries(catalogue.map(entry => [entry.name, entry.description]))

export function page(section: string, title: string, description: string) {
  const main = document.createElement('main')
  main.className = 'guide'
  main.innerHTML = `<header>
    <div class="eyebrow"><span class="sg-mark" aria-hidden="true"></span> Signal &nbsp;/&nbsp; ${section}</div>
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
  failure: string
  demo: (root: HTMLElement, failed: boolean) => void
}

export function example(guide: Guide, failed = false) {
  const { name, inputs, guidance, keyboard, failure, demo } = guide
  const main = page('Components', name, components[name])
  const target = failed ? 'overview' : 'failure'
  const id = 'components-' + name.toLowerCase().replaceAll(' ', '-') + '--' + target
  main.insertAdjacentHTML('beforeend', `
    <section class="example">
      <header>
        <strong>${failed ? 'Failure case' : 'Live example'}</strong>
        <a href="./?path=/story/${id}" target="_top">${failed ? 'Return to example' : 'Explore failure case'}</a>
      </header>
      <div class="demo"></div>
      ${document.documentElement.dataset.embed === 'demo'
        ? `<p class="demo-note"><strong>${failed ? 'Failure case' : 'Keyboard'}</strong> · ${failed ? failure : keyboard}</p>` : ''}
    </section>
    ${failed ? '<p>' + failure + '</p>' : ''}
    <h2>When to use it</h2><p>${guidance}</p>
    <h2>Public inputs</h2><p class="inputs"></p>
    <h2>Accessibility</h2><p>${keyboard}</p>
    <h2>Integration</h2>
    <p>Load <code>@signal/ui/styles.css</code> once in the host application.</p>`)
  main.querySelector('.inputs')!.textContent = inputs
  demo(main.querySelector<HTMLElement>('.demo')!, failed)
  main.append(codeExample(find(name).script ? 'HTML and JavaScript' : 'HTML', source(name), true))
  const react = reactExamples[`../packages/react/examples/${find(name).react}.tsx`]
  if (react) main.append(codeExample('React 19', react.trim()))
  main.insertAdjacentHTML('beforeend', `<p class="note">${status(name)}</p>`)
  return main
}
