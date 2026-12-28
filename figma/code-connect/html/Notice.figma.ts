// url=signal:Notice
// component=sg-notice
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
const label = instance.getString('label')
const message = instance.getString('message')

export default {
  id: 'signal-html-notice',
  example: figma.code`<div class="sg-notice"${state}${tone}>
  <strong>${label}</strong>
  <p>${message}</p>
</div>`,
  metadata: { nestable: true },
}
