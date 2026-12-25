import { bindTooltip } from '@signal/ui'
import { recipe } from './recipe'

export default { title: 'Components/Tooltip' }

const render = recipe('Tooltip', {
  inputs: 'bindTooltip(trigger) → dispose · aria-describedby · adjacent role=tooltip',
  keyboard: 'Focus or hover to show the description. Escape hides it without moving focus. Pointer users can move over the description.',
  failure: 'An unavailable export is explained inline. A disabled button cannot receive keyboard focus.',
  react: `const button = useRef<HTMLButtonElement>(null)
useEffect(() => bindTooltip(button.current!), [])
return <span className="sg-tooltip-anchor">
  <button className="sg-button" ref={button} aria-describedby="help">Export</button>
  <span className="sg-tooltip" role="tooltip" id="help" hidden>Includes visible sites.</span>
</span>`,
  script: `<script type="module">
  import { bindTooltip } from '@signal/ui'
  const dispose = bindTooltip(document.querySelector('.sg-tooltip-anchor button'))
</script>`,
  setup(root, failed) {
    const trigger = root.querySelector('button')!
    if (failed) {
      trigger.disabled = true
      trigger.nextElementSibling!.remove()
      trigger.setAttribute('aria-describedby', 'why')
      root.insertAdjacentHTML('beforeend', '<p id="why">Export requires at least one site.</p>')
    } else {
      bindTooltip(trigger)
      const status = document.createElement('output')
      root.append(status)
      trigger.onclick = () => { status.textContent = 'Example export prepared.' }
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
