// url=signal:Notice
// component=Notice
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
const label = instance.getString('label')
const message = instance.getString('message')

export default {
  id: 'signal-react-notice',
  imports: ["import { Notice } from '@signal/react'"],
  example: figma.code`<Notice${state}${tone}>
  <strong>${label}</strong>
  <p>${message}</p>
</Notice>`,
  metadata: { nestable: true },
}
