import { recipe } from './recipe'

export default { title: 'Components/Side Navigation' }

const render = recipe('Side Navigation', {
  inputs: 'nav.sg-side-navigation · aria-label · a[href] · aria-current=page',
  keyboard: 'Tab between links and press Enter to navigate. Expose the current destination visually and to assistive technology.',
  failure: 'A restricted reports area is omitted. Only accessible destinations are linked.',
  react: `<nav className="sg-side-navigation" aria-label="Operations">
  <ul><li><a href="/sites" aria-current="page">Sites</a></li>
    <li><a href="/reports">Reports</a></li></ul>
</nav>`,
  setup(root, failed) {
    if (failed) root.querySelector('li:last-child')!.remove()
    const destination = document.createElement('strong')
    destination.tabIndex = -1
    destination.textContent = failed ? 'Site list · reports restricted' : 'Site list'
    root.append(destination)
    for (const link of root.querySelectorAll('a')) {
      link.onclick = event => {
        event.preventDefault()
        root.querySelector('[aria-current]')!.removeAttribute('aria-current')
        link.setAttribute('aria-current', 'page')
        destination.textContent = link.textContent === 'Sites' ? 'Site list' : 'Handover reports'
        destination.focus()
      }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
