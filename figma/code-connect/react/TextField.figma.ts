// url=signal:Text Input
// component=TextField
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('label')
const interaction = instance.getEnum('interaction', {
  rest: '',
  focus: '',
  disabled: ' disabled',
})

export default {
  id: 'signal-react-textfield',
  imports: ["import { TextField } from '@signal/react'"],
  example: figma.code`<TextField label="${label}"${interaction} />`,
  metadata: { nestable: true },
}
