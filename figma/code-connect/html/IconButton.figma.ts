// url=signal:Icon Button
// component=sg-icon-button
import figma from 'figma'

const instance = figma.selectedInstance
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
  id: 'signal-html-iconbutton',
  example: figma.code`<button class="sg-button sg-icon-button" type="button" aria-label="Refresh readings"${variant}${size}${interaction}><!-- icon with aria-hidden="true" --></button>`,
  metadata: { nestable: true },
}
