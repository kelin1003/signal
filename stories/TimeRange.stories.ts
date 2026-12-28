import { bindTimeRange } from '@signal/ui'
import { snapshot } from '@signal/incident-model'
import { recipe } from './recipe'

export default { title: 'Components/Time Range' }

const render = recipe('Time Range', {
  inputs: 'bindTimeRange(root, { nowMs, maxMs, value, keepOnReset, messages, onChange }) → { value, update, dispose } · checkTimeRange · toUtcInput · fromUtcInput',
  keyboard: 'Press Enter or Space on a preset to apply it. In a field, use the arrow keys to change a part of the time and Enter to apply the range.',
  failure: 'The end is after the newest evidence. The control keeps the last valid range, marks the field and gives the latest possible time.',
  setup(root, failed) {
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    root.append(status)
    const samples = snapshot().north.samples
    const nowMs = samples[samples.length - 1].atMs
    const iso = (atMs: number) => new Date(atMs).toISOString().slice(0, 16).replace('T', ' ')
    const control = bindTimeRange(root.querySelector<HTMLElement>('.sg-time-range')!, {
      nowMs,
      maxMs: 7 * 24 * 60 * 60 * 1000,
      onChange: show,
    })
    function show() {
      const { startMs, endMs } = control.value()!
      status.textContent = `Evidence from ${iso(startMs)} to ${iso(endMs)} UTC.`
    }
    show()
    if (!failed) return
    const end = root.querySelectorAll('input')[1]
    end.value = '2026-12-31T23:59'
    end.dispatchEvent(new Event('input'))
    root.querySelector<HTMLButtonElement>('[data-apply]')!.click()
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
