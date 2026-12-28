// url=signal:Checkbox
// component=Checkbox
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const checked = instance.getEnum('checked', {
  false: '',
  true: ' defaultChecked',
})
const interaction = instance.getEnum('interaction', {
  rest: '',
  focus: '',
  disabled: ' disabled',
})

export default {
  id: 'signal-react-checkbox',
  imports: ["import { Checkbox } from '@signal/react'"],
  example: figma.code`<Checkbox label="${label}"${checked}${interaction} />`,
  metadata: { nestable: true },
}
