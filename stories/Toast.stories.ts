import { recipe } from './recipe'

export default { title: 'Components/Toast' }

const render = recipe('Toast', {
  inputs: 'div.sg-toast · role=status · dismiss button',
  keyboard: 'Focus stays on Save. Tab to dismiss the toast and return to the original control.',
  failure: 'A failed save gets a persistent notice with a retry action.',
  setup(root, failed) {
    const toast = root.querySelector<HTMLElement>('.sg-toast')!
    const status = toast.querySelector('span')!
    const dismiss = toast.querySelector('button')!
    const save = document.createElement('button')
    save.className = 'sg-button'
    save.textContent = 'Save report'
    root.prepend(save)
    const error = document.createElement('p')
    error.className = 'sg-notice'
    error.dataset.tone = 'danger'
    error.textContent = 'Save failed. Reconnect and try again.'
    root.append(error)
    if (failed) status.textContent = ''
    error.hidden = !failed
    if (failed) save.textContent = 'Retry save'
    save.onclick = () => {
      error.hidden = true
      save.textContent = 'Save report'
      status.textContent = 'Latest report saved.'
    }
    dismiss.onclick = () => { status.textContent = ''; save.focus() }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
