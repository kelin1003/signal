import { example } from './guide'

/** Always supply explicit text. Use the neutral tone for unknown states. Keep announcements separate from repeated labels. */
export default { title: 'Components/Status' }

const guide = {
  name: 'Status' as const,
  inputs: '.sg-status · data-tone="success" | "warning" | "danger" | "info" | "neutral"',
  guidance: 'Mark one discrete state beside its subject. Use a notice when the user needs an explanation or an action.',
  keyboard: 'Keep the label as ordinary readable text outside the tab sequence. Retain the words when color or the decorative shape disappears.',
  failure: 'An unknown state has a neutral label. Never infer normal service from an absent or unrecognized code.',
  html: '<span class="sg-status" data-tone="warning">High latency</span>',
  react: '<span className="sg-status" data-tone={tone ?? "neutral"}>{label ?? "Unknown"}</span>',
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = failed
      ? '<span class="sg-status" data-tone="neutral">Unknown</span>'
      : `<div class="row">
          <span class="sg-status" data-tone="success">Normal</span>
          <span class="sg-status" data-tone="warning">High latency</span>
          <span class="sg-status" data-tone="danger">Unavailable</span>
          <span class="sg-status" data-tone="info">Inspecting</span>
          <span class="sg-status">Stale</span>
        </div>`
  },
}

/** <span class="sg-status" data-tone="warning">Warning</span> */
export const Overview = { render: () => example(guide) }
/** An unknown state has a neutral label. Never infer normal service from an absent or unrecognized code. */
export const Failure = { render: () => example(guide, true) }
