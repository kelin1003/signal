import { copyText } from '@signal/ui'

export default { title: 'Patterns/Documentation' }

function example(enhance: boolean) {
  const root = document.createElement('div')
  root.className = 'sg-card'
  root.innerHTML = `<details class="sg-disclosure" open>
    <summary>Install the local package</summary>
    <div class="sg-code-block">
      <pre><code>pnpm add ./signal-ui.tgz</code></pre>
      <button type="button" class="sg-button" hidden>Copy</button>
      <span role="status"></span>
    </div>
  </details>`
  if (enhance) {
    const button = root.querySelector('button')!
    button.hidden = false
    button.onclick = async () => {
      const result = await copyText(root.querySelector('code')!)
      root.querySelector('[role="status"]')!.textContent =
        result === 'copied' ? 'Copied.' : 'Clipboard unavailable. Copy the code manually.'
    }
  }
  return root
}

export const Overview = { render: () => example(true) }
export const WithoutScript = { render: () => example(false) }
