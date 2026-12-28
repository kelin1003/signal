// url=signal:Status
// component=sg-status
import figma from 'figma'

const instance = figma.selectedInstance
const state = instance.getEnum('state', {
  default: '',
  normal: ' data-state="normal"',
  warning: ' data-state="warning"',
  critical: ' data-state="critical"',
  stale: ' data-state="stale"',
  unknown: ' data-state="unknown"',
  maintenance: ' data-state="maintenance"',
  acknowledged: ' data-state="acknowledged"',
  suppressed: ' data-state="suppressed"',
  cleared: ' data-state="cleared"',
})
const tone = instance.getEnum('tone', {
  neutral: '',
  warning: ' data-tone="warning"',
  success: ' data-tone="success"',
  info: ' data-tone="info"',
  danger: ' data-tone="danger"',
})
// The text follows the state, so it is a layer and not a property.
const text = instance.findText('label').textContent

export default {
  id: 'signal-html-status',
  example: figma.code`<span class="sg-status"${state}${tone}>${text}</span>`,
  metadata: { nestable: true },
}
