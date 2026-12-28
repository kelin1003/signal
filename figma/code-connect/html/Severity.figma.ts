// url=signal:Severity
// component=sg-severity
import figma from 'figma'

const instance = figma.selectedInstance
const severity = instance.getEnum('severity', {
  default: '',
  critical: ' data-severity="critical"',
  major: ' data-severity="major"',
  minor: ' data-severity="minor"',
  warning: ' data-severity="warning"',
  indeterminate: ' data-severity="indeterminate"',
  cleared: ' data-severity="cleared"',
})
// The text follows the severity, so it is a layer and not a property.
const text = instance.findText('label').textContent

export default {
  id: 'signal-html-severity',
  example: figma.code`<span class="sg-severity"${severity}>${text}</span>`,
  metadata: { nestable: true },
}
