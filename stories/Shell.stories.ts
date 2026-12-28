import { recipe } from './recipe'

export default { title: 'Components/Application Shell' }

const render = recipe('Application Shell', {
  inputs: '.sg-app-shell · .sg-app-skip · .sg-app-bar · .sg-app-toggle · .sg-app-nav · data-layout="inline" · aria-current="page"',
  keyboard: 'The first Tab shows the skip link. Escape closes the navigation on a narrow screen and returns to the button.',
  failure: 'The script did not load. The button stays hidden and the navigation stays open, so each destination is available.',
  setup(root, failed) {
    root.insertAdjacentHTML('beforeend', '<h2 id="content" tabindex="-1">Overview</h2>')
    const toggle = root.querySelector<HTMLButtonElement>('.sg-app-toggle')!
    const heading = root.querySelector('h2')!
    if (failed) return
    toggle.hidden = false
    const open = (value: boolean) => toggle.setAttribute('aria-expanded', String(value))
    toggle.onclick = () => open(toggle.getAttribute('aria-expanded') !== 'true')
    root.onkeydown = event => {
      if (event.key !== 'Escape' || !toggle.offsetWidth || toggle.getAttribute('aria-expanded') !== 'true') return
      open(false)
      toggle.focus()
    }
    for (const link of root.querySelectorAll<HTMLAnchorElement>('nav a')) {
      link.onclick = event => {
        event.preventDefault()
        root.querySelector('nav [aria-current]')?.removeAttribute('aria-current')
        link.setAttribute('aria-current', 'page')
        heading.textContent = link.textContent
        open(false)
        heading.focus()
      }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
