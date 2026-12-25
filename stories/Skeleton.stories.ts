import { recipe } from './recipe'

export default { title: 'Components/Skeleton' }

const render = recipe('Skeleton', {
  inputs: 'span.sg-skeleton · aria-hidden · aria-busy · role=status',
  keyboard: 'Keep placeholders out of the tab order. Resume with real content and a concise message.',
  failure: 'A stalled request replaces the placeholders with a retry action.',
  react: `<section aria-busy={loading}>
  {loading ? <span className="sg-skeleton" aria-hidden="true" /> : summary}
</section>`,
  setup(root, failed) {
    const status = root.querySelector('p')!
    const content = root.querySelector<HTMLElement>('[aria-busy]')!
    const button = document.createElement('button')
    button.className = 'sg-button'
    button.textContent = failed ? 'Retry' : 'Complete loading'
    root.append(button)
    if (failed) {
      status.textContent = 'Summary unavailable. Try again.'
      content.replaceChildren()
      content.setAttribute('aria-busy', 'false')
    }
    button.onclick = () => {
      content.textContent = 'North 07 · 88 ms at 10:05 UTC'
      content.setAttribute('aria-busy', 'false')
      status.textContent = 'Summary loaded.'
      button.disabled = true
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
