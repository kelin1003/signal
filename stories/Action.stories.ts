import { example } from './guide'
import { playground } from './recipe'

/** Use a button for an action or an anchor with href for navigation. Preserve the accessible name, including for icon-only buttons. Use disabled for an action that is not available, and aria-busy with aria-disabled for an action in progress. */
export default { title: 'Components/Action' }

const guide = {
  name: 'Action' as const,
  inputs: '.sg-button · data-variant="primary" | "quiet" | "danger" | omitted · data-size="small" · disabled · aria-busy · aria-disabled',
  guidance: 'Use a button for a command and an anchor with an href for navigation. Reserve primary emphasis for the main action in a group.',
  keyboard: 'Use Tab to reach the button. Enter and Space activate it. Name the action visibly and keep asynchronous feedback outside the button.',
  failure: 'A pending export prevents duplicate requests. The button keeps the focus and ignores clicks until the operation finishes. The page explains the wait.',
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="row">
      <button class="sg-button" data-variant="primary" type="button">Save report</button>
      <button class="sg-button" type="button">Reset</button>
      <button class="sg-button" data-variant="danger" type="button">Remove site</button>
      <button class="sg-button" data-variant="quiet" type="button">Cancel</button>
      <button class="sg-button" data-size="small" type="button">Assign</button>
      <output></output>
    </div>`
    const [save, reset] = root.querySelectorAll('button')
    const output = root.querySelector('output')!
    function pending(value: boolean) {
      save.setAttribute('aria-disabled', String(value))
      save.setAttribute('aria-busy', String(value))
      save.textContent = value ? 'Saving…' : 'Save report'
      output.textContent = value ? 'Export pending.' : ''
    }
    pending(failed)
    save.onclick = () => {
      if (save.getAttribute('aria-disabled') !== 'true') output.textContent = 'Report saved in this example.'
    }
    reset.onclick = () => pending(false)
  },
}

/** <button class="sg-button" type="button">Reset</button> */
export const Overview = { render: () => example(guide) }
/** A pending export prevents duplicate requests. The button keeps the focus and ignores clicks until the operation finishes. */
export const Failure = { render: () => example(guide, true) }
/** Try each public attribute. */
export const Playground = playground('Action')
