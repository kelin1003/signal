import { recipe } from './recipe'

export default { title: 'Components/Spinner' }

const render = recipe('Spinner', {
  inputs: '.sg-spinner · text content · role="status" on the container',
  keyboard: 'The indicator takes no focus. Focus stays on the control that started the request.',
  failure: 'After ten seconds the indicator gives way to an explanation and an action. An endless ring gives no information.',
  setup(root, failed) {
    const status = root.querySelector('[role="status"]')!
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'sg-button'
    button.textContent = failed ? 'Read again' : 'Complete the request'
    root.append(button)
    const spinner = status.firstElementChild!
    if (failed) status.textContent = 'The alarm source did not answer in 10 seconds. The list shows the state of 10:05 UTC.'
    button.onclick = () => {
      if (status.contains(spinner)) {
        status.textContent = '4 alarms at 10:08 UTC.'
        button.textContent = 'Read again'
      } else {
        status.replaceChildren(spinner)
        button.textContent = 'Complete the request'
      }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
