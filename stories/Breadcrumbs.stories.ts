import { recipe } from './recipe'

export default { title: 'Components/Breadcrumbs' }

const render = recipe('Breadcrumbs', {
  inputs: 'nav.sg-breadcrumbs · ol · aria-label · aria-current=page',
  keyboard: 'Tab to a parent link and press Enter. The current page is plain text.',
  failure: 'The breadcrumb stops at Sites when the site is no longer accessible.',
  setup(root, failed) {
    const list = root.querySelector('ol')!
    const parent = root.querySelector('a')!
    function showParent() {
      list.innerHTML = '<li aria-current="page">Sites</li>'
      const title = document.createElement('strong')
      title.tabIndex = -1
      title.textContent = failed ? 'The requested site is unavailable.' : 'All sites'
      root.append(title)
      if (!failed) title.focus()
    }
    parent.onclick = event => { event.preventDefault(); showParent() }
    if (failed) showParent()
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
