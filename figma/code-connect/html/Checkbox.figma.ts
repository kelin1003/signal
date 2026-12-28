// url=signal:Checkbox
// component=sg-checkbox
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const checked = instance.getEnum('checked', {
  false: '',
  true: ' checked',
})
const interaction = instance.getEnum('interaction', {
  rest: '',
  focus: '',
  disabled: ' disabled',
})

export default {
  id: 'signal-html-checkbox',
  example: figma.code`<label class="sg-checkbox"><input type="checkbox"${checked}${interaction}>${label}</label>`,
  metadata: { nestable: true },
}
