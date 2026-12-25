import { recipe } from './recipe'

export default { title: 'Components/Progress' }

const render = recipe('Progress', {
  inputs: 'label.sg-progress · progress[value][max]',
  keyboard: 'Expose the progress name and visible percentage. Avoid announcing every incremental change.',
  failure: 'When the size is unknown, omit value to show indeterminate progress.',
  react: `<label className="sg-progress">Preparing report
  <progress value={completed} max={total} />
</label>`,
  setup(root, failed) {
    const progress = root.querySelector('progress')!
    const label = root.querySelector('label')!.firstChild!
    if (failed) {
      progress.removeAttribute('value')
      progress.textContent = 'Preparing…'
      label.textContent = 'Preparing report · size unknown'
    } else {
      const advance = document.createElement('button')
      advance.className = 'sg-button'
      advance.textContent = 'Advance export'
      root.append(advance)
      advance.onclick = () => {
        progress.value = progress.value === 100 ? 0 : progress.value + 20
        progress.textContent = progress.value + '%'
        label.textContent = 'Preparing report · ' + progress.value + '%'
        advance.textContent = progress.value === 100 ? 'Restart export' : 'Advance export'
      }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
