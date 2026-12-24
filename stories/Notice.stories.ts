import { snapshot } from '@signal/incident-model'
import { example } from './guide'

/** Explain what changed and what the reader can do. Announce meaningful transitions once using one application-level live region. */
export default { title: 'Components/Notice' }

const guide = {
  name: 'Notice' as const,
  inputs: '.sg-notice · data-tone="info" | "success" | "warning" | "danger" | "neutral"',
  guidance: 'Keep a message near the affected data until the issue resolves. Use a short status label for a state that needs no explanation.',
  keyboard: 'Announce transitions once using a shared status region. Preserve focus on retry. Never make the entire dashboard a live region.',
  failure: 'The feed request failed. Preserve the last known reading and offer a retry without claiming current health.',
  html: `<p class="sg-notice" data-tone="warning">
  Stale. Last reading 88 ms at 10:05 UTC. Check the monitoring feed.
</p>`,
  react: `<p className="sg-notice" data-tone={stale ? 'warning' : 'info'}>
  {message}
</p>
<output className="sg-visually-hidden">{announcement}</output>`,
  demo(root: HTMLElement, failed: boolean) {
    root.innerHTML = `<div class="stack">
      <p class="sg-notice" data-tone="warning"></p>
      <div><button type="button" class="sg-button">Retry feed</button></div>
      <output class="sg-visually-hidden"></output>
    </div>`
    const notice = root.querySelector('p')!
    const retry = root.querySelector('button')!
    const stale = snapshot(8).north
    notice.textContent = failed ? 'Feed request failed. Last reading 88 ms at 10:05 UTC.' : stale.summary + ' ' + stale.recommendation
    retry.onclick = () => {
      notice.dataset.tone = 'info'
      notice.textContent = 'Feed restored. ' + snapshot(9).north.summary
      root.querySelector('output')!.textContent = notice.textContent
      retry.setAttribute('aria-disabled', 'true')
      retry.onclick = null
    }
  },
}

/** <p class="sg-notice" data-tone="warning">Feed unavailable. Check the connection.</p> */
export const Overview = { render: () => example(guide) }
/** The feed request failed. Preserve the last known reading and offer a retry without claiming current health. */
export const Failure = { render: () => example(guide, true) }
