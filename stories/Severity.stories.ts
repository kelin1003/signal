import { compareSeverity, severities, type AlarmSeverity } from '@signal/ui'
import { playground, recipe } from './recipe'

export default { title: 'Components/Severity' }

const alarms: { name: string; severity: AlarmSeverity }[] = [
  { name: 'West 03 · Clock drift', severity: 'warning' },
  { name: 'North 07 · Link down', severity: 'critical' },
  { name: 'East 12 · Cooling advisory', severity: 'minor' },
  { name: 'South 04 · Backup link down', severity: 'major' },
  { name: 'South 11 · Door contact', severity: 'cleared' },
  { name: 'West 09 · Vendor code 731', severity: 'indeterminate' },
]
const title = (word: string) => word[0].toUpperCase() + word.slice(1)

const render = recipe('Severity', {
  inputs: '.sg-severity · data-severity="critical | major | minor | warning | indeterminate | cleared" · compareSeverity(a, b)',
  keyboard: 'The label takes no focus. A screen reader reads the word.',
  failure: 'A vendor sends a code that Signal does not know. The label has no rank and the original code stays visible.',
  setup(root, failed) {
    const list = document.createElement('table')
    list.className = 'sg-table'
    list.createCaption().textContent = 'Alarms, the highest severity first'
    const body = list.createTBody()
    const rows = failed
      ? [{ name: 'West 09 · Vendor code 731', severity: undefined }]
      : [...alarms].sort((a, b) => compareSeverity(a.severity, b.severity))
    for (const { name, severity } of rows) {
      const row = body.insertRow()
      const mark = document.createElement('span')
      mark.className = 'sg-severity'
      if (severity) mark.dataset.severity = severity
      mark.textContent = severity ? title(severity) : 'Severity unknown'
      row.insertCell().append(mark)
      row.insertCell().textContent = name
    }
    root.replaceChildren(list)
    if (!failed && rows.length !== severities.length) throw new Error('Show each severity once.')
  },
})

export const Overview = { render: () => render() }
export const Failure = { render: () => render(true) }
export const Playground = playground('Severity')
