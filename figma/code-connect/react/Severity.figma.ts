// url=signal:Severity
// component=Severity
import figma from 'figma'

const instance = figma.selectedInstance
const severity = instance.getEnum('severity', {
  default: '',
  critical: ' severity="critical"',
  major: ' severity="major"',
  minor: ' severity="minor"',
  warning: ' severity="warning"',
  indeterminate: ' severity="indeterminate"',
  cleared: ' severity="cleared"',
})
// The text follows the severity, so it is a layer and not a property.
const text = instance.findText('label').textContent

export default {
  id: 'signal-react-severity',
  imports: ["import { Severity } from '@signal/react'"],
  example: figma.code`<Severity${severity}>${text}</Severity>`,
  metadata: { nestable: true },
}
