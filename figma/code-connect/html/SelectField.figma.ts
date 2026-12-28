// url=signal:Select
// component=sg-select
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
  id: 'signal-html-selectfield',
  example: figma.code`<label class="sg-field">${label}
  <select class="sg-input sg-select"${invalid}${interaction}>
    <option value="north">North</option>
  </select>
</label>`,
  metadata: { nestable: true },
}
