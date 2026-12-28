import { example } from './guide'
import { playground } from './recipe'

/** Always supply explicit text. Use data-state for a network state and data-tone for other labels. Keep announcements separate from repeated labels. */
export default { title: 'Components/Status' }

const guide = {
  name: 'Status' as const,
  inputs: '.sg-status · data-state with a network state · data-tone="success" | "warning" | "danger" | "info" | "neutral" for other labels',
  guidance: 'Mark one discrete state beside its subject. Use a notice when the user needs an explanation or an action.',
  keyboard: 'Keep the label as ordinary readable text outside the tab sequence. Retain the words when color or the decorative shape disappears.',
  failure: 'An unknown state has a neutral label. Never infer normal service from an absent or unrecognized code.',
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = failed
      ? '<span class="sg-status" data-state="unknown">Unknown</span>'
      : `<div class="row">
          <span class="sg-status" data-state="normal">Normal</span>
          <span class="sg-status" data-state="warning">High latency</span>
          <span class="sg-status" data-state="critical">Unavailable</span>
          <span class="sg-status" data-state="maintenance">Maintenance</span>
          <span class="sg-status" data-state="stale">Stale</span>
          <span class="sg-status" data-tone="info">Shift handover</span>
        </div>`
  },
}

/** <span class="sg-status" data-state="warning">Warning</span> */
export const Overview = { render: () => example(guide) }
/** An unknown state has a neutral label. Never infer normal service from an absent or unrecognized code. */
export const Failure = { render: () => example(guide, true) }
/** Try each public attribute. */
export const Playground = playground('Status')
