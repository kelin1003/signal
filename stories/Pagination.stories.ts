import { recipe } from './recipe'

export default { title: 'Components/Pagination' }

const render = recipe('Pagination', {
  inputs: 'nav.sg-pagination · aria-label · aria-current=page · disabled',
  keyboard: 'Use Tab to reach each available page and Enter to activate. Maintain focus when a direction becomes disabled.',
  failure: 'Beyond the last page, Next is disabled. Previous remains available.',
  react: `<nav className="sg-pagination" aria-label="Site pages">
  {[1, 2].map(page => <button key={page} aria-current={page === current ? 'page' : undefined}
    aria-label={'Page ' + page} onClick={() => setPage(page)}>{page}</button>)}
</nav>`,
  setup(root, failed) {
    const [previous, first, last, next] = root.querySelectorAll('button')
    const output = document.createElement('output')
    root.append(output)
    function change(page: number) {
      const current = page === 1 ? first : last
      first.removeAttribute('aria-current')
      last.removeAttribute('aria-current')
      current.setAttribute('aria-current', 'page')
      const focused = document.activeElement
      previous.disabled = page === 1
      next.disabled = page === 2
      if (focused === previous || focused === next) current.focus()
      output.textContent = page === 1 ? 'Sites 1–10 of 18' : 'Sites 11–18 of 18'
    }
    previous.onclick = first.onclick = () => change(1)
    next.onclick = last.onclick = () => change(2)
    change(failed ? 2 : 1)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
