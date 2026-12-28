// url=signal:Action
// component=Button
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const variant = instance.getEnum('variant', {
  default: '',
  primary: ' variant="primary"',
  quiet: ' variant="quiet"',
  danger: ' variant="danger"',
})
const size = instance.getEnum('size', {
  default: '',
  small: ' size="small"',
})
const interaction = instance.getEnum('interaction', {
  rest: '',
  hover: '',
  focus: '',
  disabled: ' disabled',
  busy: ' busy',
})

export default {
  id: 'signal-react-button',
  imports: ["import { Button } from '@signal/react'"],
  example: figma.code`<Button${variant}${size}${interaction}>${label}</Button>`,
  metadata: { nestable: true },
}
