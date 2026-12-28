// url=signal:Text Input
// component=sg-text-input
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const interaction = instance.getEnum('interaction', {
  rest: '',
  focus: '',
  disabled: ' disabled',
})
const invalid = instance.getEnum('invalid', {
  false: '',
  true: ' aria-invalid="true"',
})

export default {
  id: 'signal-html-textfield',
  example: figma.code`<label class="sg-field">${label}
  <input class="sg-input sg-text-input" type="text"${invalid}${interaction}>
</label>`,
  metadata: { nestable: true },
}
