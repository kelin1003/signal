// url=signal:Icon Button
// component=IconButton
import figma from 'figma'

const instance = figma.selectedInstance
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
  id: 'signal-react-iconbutton',
  imports: ["import { IconButton } from '@signal/react'"],
  example: figma.code`<IconButton label="Refresh readings"${variant}${size}${interaction}>{/* icon */}</IconButton>`,
  metadata: { nestable: true },
}
