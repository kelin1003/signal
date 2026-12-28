import { Severity } from '@signal/react';
import { compareSeverity, type AlarmSeverity } from '@signal/ui';

const alarms: { id: string; severity: AlarmSeverity; text: string }[] = [
  { id: 'a-18', severity: 'minor', text: 'North 07: one fan stopped' },
  { id: 'a-21', severity: 'critical', text: 'West 03: no path to the core' },
  { id: 'a-22', severity: 'indeterminate', text: 'South 04: unknown trap' },
];

export default function Example() {
  return (
    <ol>
      {[...alarms].sort((a, b) => compareSeverity(a.severity, b.severity)).map(alarm => (
        <li key={alarm.id}><Severity severity={alarm.severity} /> {alarm.text}</li>
      ))}
    </ol>
  );
}
