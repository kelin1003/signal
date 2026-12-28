// url=signal:Status
// component=Status
import figma from 'figma'

const instance = figma.selectedInstance
const state = instance.getEnum('state', {
  default: '',
  normal: ' state="normal"',
  warning: ' state="warning"',
  critical: ' state="critical"',
  stale: ' state="stale"',
  unknown: ' state="unknown"',
  maintenance: ' state="maintenance"',
  acknowledged: ' state="acknowledged"',
  suppressed: ' state="suppressed"',
  cleared: ' state="cleared"',
})
const tone = instance.getEnum('tone', {
  neutral: '',
  warning: ' tone="warning"',
  success: ' tone="success"',
  info: ' tone="info"',
  danger: ' tone="danger"',
})
// The text follows the state, so it is a layer and not a property.
const text = instance.findText('label').textContent

export default {
  id: 'signal-react-status',
  imports: ["import { Status } from '@signal/react'"],
  example: figma.code`<Status${state}${tone}>${text}</Status>`,
  metadata: { nestable: true },
}
