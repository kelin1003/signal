import { recipe } from './recipe'

export default { title: 'Components/Button Group' }

const render = recipe('Button Group', {
  inputs: 'role=group · aria-label · aria-pressed',
  keyboard: 'Tab between buttons. Space or Enter toggles one overlay independently.',
  failure: 'Event records are unavailable. The threshold control still works.',
  react: `<div className="sg-button-group" role="group" aria-label="Chart overlays">
  <button className="sg-button" type="button" aria-pressed={showLimit}
    onClick={() => setShowLimit(!showLimit)}>Threshold</button>
  <button className="sg-button" type="button" aria-pressed={showEvents}
    onClick={() => setShowEvents(!showEvents)}>Events</button>
</div>`,
  script: `<script>
  for (const button of document.querySelectorAll('.sg-button-group button')) {
    button.onclick = () => button.setAttribute('aria-pressed',
      String(button.getAttribute('aria-pressed') !== 'true'))
  }
</script>`,
  setup(root, failed) {
    const buttons = root.querySelectorAll('button')
    buttons[1].disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>No event records available.</p>')
    for (const button of buttons) {
      button.onclick = () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
    }
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
