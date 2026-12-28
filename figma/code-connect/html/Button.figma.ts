// url=signal:Action
// component=sg-button
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const variant = instance.getEnum('variant', {
  default: '',
  primary: ' data-variant="primary"',
  quiet: ' data-variant="quiet"',
  danger: ' data-variant="danger"',
})
const size = instance.getEnum('size', {
  default: '',
  small: ' data-size="small"',
})
const interaction = instance.getEnum('interaction', {
  rest: '',
  hover: '',
  focus: '',
  disabled: ' disabled',
  busy: ' aria-busy="true" aria-disabled="true"',
})

export default {
  id: 'signal-html-button',
  example: figma.code`<button class="sg-button" type="button"${variant}${size}${interaction}>${label}</button>`,
  metadata: { nestable: true },
}
