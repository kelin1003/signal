import { bindEventLog, severities, type LogEntry } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Event Log' }

const messages = [
  'Two probes report latency above 80 ms.',
  'Probe did not answer. Latency is missing, not zero.',
  'Link 9f8c4d2e-77b1-4a3e-9f0d-2c6b1e5a8d47:xe-0/0/1.4094 changed state to up.',
  'Configuration backup finished.',
]

function event(index: number): LogEntry {
  return {
    id: 'event-' + index,
    atMs: Date.UTC(2026, 0, 15, 10, 0, index * 7),
    source: ['north-07', 'west-12', 'core-01'][index % 3],
    message: messages[index % messages.length],
    // Some sources send no severity. The log then shows none.
    ...(index % 4 === 3 ? {} : { severity: severities[index % severities.length] }),
  }
}

const render = recipe('Event Log', {
  inputs: 'bindEventLog(root, { limit, locale, timeZone, messages }) → { append, follow, clear, dispose }',
  keyboard: 'Tab to the log and use the arrow keys to read back. New events then wait. Press End, or press the button, to follow them again.',
  failure: 'A burst of 400 events arrives while the operator reads back. The entry in view stays in its place, and the button gives the number.',
  setup(root, failed) {
    const log = bindEventLog(root.querySelector<HTMLElement>('.sg-log')!)
    let next = 0
    const add = (size: number) => log.append(Array.from({ length: size }, () => event(next++)))
    add(40)
    const actions = document.createElement('div')
    actions.className = 'sg-button-group'
    for (const [label, size] of [['Add 1 event', 1], ['Add 1,000 events', 1000]] as const) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'sg-button'
      button.textContent = label
      button.onclick = () => add(size)
      actions.append(button)
    }
    root.append(actions)
    if (!failed) return
    const region = root.querySelector<HTMLElement>('[role="log"]')!
    requestAnimationFrame(() => requestAnimationFrame(() => {
      region.scrollTop = 200
      region.addEventListener('scroll', () => add(400), { once: true })
    }))
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
