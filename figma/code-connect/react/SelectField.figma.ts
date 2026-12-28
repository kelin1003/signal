// url=signal:Select
// component=SelectField
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const interaction = instance.getEnum('interaction', {
  rest: '',
  focus: '',
  disabled: ' disabled',
})

export default {
  id: 'signal-react-selectfield',
  imports: ["import { SelectField } from '@signal/react'"],
  example: figma.code`<SelectField label="${label}"${interaction}>
  <option value="north">North</option>
</SelectField>`,
  metadata: { nestable: true },
}
