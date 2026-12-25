import { recipe } from './recipe'

export default { title: 'Components/Radio' }

const render = recipe('Radio', {
  inputs: 'label.sg-radio · input[type=radio] · name · value · checked',
  keyboard: 'Tab into the group. Arrow keys move the selection among available options.',
  failure: 'A partial shift cannot be exported. The last hour remains available.',
  react: `<fieldset>
  <legend>Report interval</legend>
  <label className="sg-radio"><input type="radio" name="interval" value="hour" defaultChecked />Last hour</label>
  <label className="sg-radio"><input type="radio" name="interval" value="shift" />Full shift</label>
</fieldset>`,
  setup(root, failed) {
    root.querySelectorAll('input')[1].disabled = failed
    if (failed) root.insertAdjacentHTML('beforeend', '<p>Full shift records are incomplete.</p>')
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
