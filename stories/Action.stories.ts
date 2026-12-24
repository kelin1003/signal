import { example } from './guide'

/** Use a button for an action or an anchor with href for navigation. Preserve the accessible name, including for icon-only buttons. Use native disabled to block actions. */
export default { title: 'Components/Action' }

const guide = {
  name: 'Action' as const,
  inputs: '.sg-button · data-variant="primary" | "quiet" | omitted · disabled · aria-busy',
  guidance: 'Use a button for a command and an anchor with an href for navigation. Reserve primary emphasis for the main action in a group.',
  keyboard: 'Use Tab to reach the button. Enter and Space activate it. Name the action visibly and keep asynchronous feedback outside the disabled control.',
  failure: 'A pending export prevents duplicate requests. Disable the native button until the operation finishes and explain the wait.',
  html: `<button class="sg-button" type="button" data-variant="primary">
  Save report
</button>`,
  react: `<button type="button" className="sg-button" data-variant="primary"
  disabled={pending} aria-busy={pending} onClick={save}>
  {pending ? 'Saving…' : 'Save report'}
</button>`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="row">
      <button class="sg-button" data-variant="primary" type="button">Save report</button>
      <button class="sg-button" type="button">Reset</button>
      <output></output>
    </div>`
    const [save, reset] = root.querySelectorAll('button')
    const output = root.querySelector('output')!
    function pending(value: boolean) {
      save.disabled = value
      save.setAttribute('aria-busy', String(value))
      save.textContent = value ? 'Saving…' : 'Save report'
      output.textContent = value ? 'Export pending.' : ''
    }
    pending(failed)
    save.onclick = () => { output.textContent = 'Report saved in this example.' }
    reset.onclick = () => pending(false)
  },
}

/** <button class="sg-button" type="button">Reset</button> */
export const Overview = { render: () => example(guide) }
/** A pending export prevents duplicate requests. Disable the native button until the operation finishes and explain the wait. */
export const Failure = { render: () => example(guide, true) }
