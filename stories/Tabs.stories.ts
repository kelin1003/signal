import { bindTabs } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Tabs' }

const render = recipe('Tabs', {
  inputs: 'bindTabs(root) → dispose · tablist · tab · tabpanel · aria-controls · aria-labelledby',
  keyboard: 'Tab enters the selected tab. Use Left and Right to activate adjacent tabs, Home and End for the first and last. Tab again to read the panel.',
  failure: 'The Events tab is disabled because history is unavailable. Arrow keys skip disabled tabs.',
  react: `import { useEffect, useRef } from 'react'
import { bindTabs } from '@signal/ui'

function Views() {
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => bindTabs(tabs.current!), [])
  return <div className="sg-tabs" ref={tabs}>
    <div role="tablist" aria-label="Site">
      <button role="tab" id="summary" aria-controls="a">Summary</button>
      <button role="tab" id="history" aria-controls="b">History</button>
    </div>
    <div role="tabpanel" id="a" aria-labelledby="summary" tabIndex={0}>Latency elevated</div>
    <div role="tabpanel" id="b" aria-labelledby="history" tabIndex={0} hidden>10:04 UTC</div>
  </div>
}`,
  script: `<script type="module">
  import { bindTabs } from '@signal/ui'
  const dispose = bindTabs(document.querySelector('.sg-tabs'))
  // Call dispose() before replacing the tab set.
</script>`,
  setup(root, failed) {
    root.querySelectorAll('button')[1].disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>Event history unavailable.</p>')
    bindTabs(root.querySelector<HTMLElement>('.sg-tabs')!)
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
