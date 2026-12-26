export default { title: 'Patterns/Application Shell' }

function example(enhanced: boolean) {
  const root = document.createElement('div')
  root.innerHTML = `<header class="sg-app-shell">
    <a class="sg-button sg-app-skip" href="#content">Skip to content</a>
    <div class="sg-app-bar"><strong>Signal Operations</strong> · Demo</div>
    <button class="sg-button sg-app-toggle" aria-expanded="false" aria-controls="sections" hidden>Navigation</button>
    <nav class="sg-app-nav" id="sections" aria-label="Operations">
      <a href="#content" aria-current="page">Overview</a><a href="#content">Alarms</a><a href="#content">Shift report</a>
    </nav>
  </header>
  <h2 id="content" tabindex="-1">Overview</h2>
  <p>${enhanced ? 'Use Tab and Enter. At narrow widths, press Escape to close navigation.' : 'Without enhancement, navigation stays expanded.'}</p>`
  const toggle = root.querySelector('button')!
  toggle.hidden = !enhanced
  toggle.onclick = event => {
    toggle.ariaExpanded = String(toggle.ariaExpanded !== 'true')
    if (!event.detail && toggle.ariaExpanded === 'true') root.querySelector<HTMLAnchorElement>('nav a')?.focus()
  }
  root.onkeydown = event => {
    if (event.key === 'Escape' && toggle.offsetWidth && toggle.ariaExpanded === 'true') {
      toggle.ariaExpanded = 'false'
      toggle.focus()
    }
  }
  for (const link of root.querySelectorAll('nav a')) {
    link.addEventListener('click', () => {
      root.querySelector('[aria-current]')?.removeAttribute('aria-current')
      link.setAttribute('aria-current', 'page')
      root.querySelector('h2')!.textContent = link.textContent
    })
  }
  return root
}

export const Overview = { render: () => example(true) }
export const WithoutEnhancement = { render: () => example(false) }
