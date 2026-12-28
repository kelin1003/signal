import { snapshot } from '@signal/incident-model'
import { example } from './guide'
import { playground } from './recipe'

/** Explain what changed and what the reader can do. Announce meaningful transitions once using one application-level live region. */
export default { title: 'Components/Notice' }

const guide = {
  name: 'Notice' as const,
  inputs: '.sg-notice · data-state with a network state · data-tone="info" | "success" | "warning" | "danger" | "neutral" for other messages',
  guidance: 'Keep a message near the affected data until the issue resolves. Use a short status label for a state that needs no explanation.',
  keyboard: 'Announce transitions once using a shared status region. Preserve focus on retry. Never make the entire dashboard a live region.',
  failure: 'The feed request failed. Preserve the last known reading and offer a retry without claiming current health.',
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="stack">
      <p class="sg-notice" data-state="stale"></p>
      <div><button type="button" class="sg-button">Retry feed</button></div>
      <output class="sg-visually-hidden"></output>
    </div>`
    const notice = root.querySelector('p')!
    const retry = root.querySelector('button')!
    const stale = snapshot(8).north
    notice.textContent = failed ? 'Feed request failed. Last reading 88 ms at 10:05 UTC.' : stale.summary + ' ' + stale.recommendation
    retry.onclick = () => {
      const restored = snapshot(9).north
      notice.dataset.state = restored.status.toLowerCase()
      notice.textContent = 'Feed restored. ' + restored.summary
      root.querySelector('output')!.textContent = notice.textContent
      retry.setAttribute('aria-disabled', 'true')
      retry.onclick = null
    }
  },
}

/** <p class="sg-notice" data-state="stale">Feed unavailable. Check the connection.</p> */
export const Overview = { render: () => example(guide) }
/** The feed request failed. Preserve the last known reading and offer a retry without claiming current health. */
export const Failure = { render: () => example(guide, true) }
/** Try each public attribute. */
export const Playground = playground('Notice')
