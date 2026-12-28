import { Button, Table, useTableSelection } from '@signal/react';

const alarms = [
  { id: 'a-18', text: 'North 07: one fan stopped' },
  { id: 'a-21', text: 'West 03: no path to the core' },
  { id: 'a-22', text: 'South 04: unknown trap' },
];

export default function Example() {
  const selection = useTableSelection(alarms.map(alarm => alarm.id), { defaultSelected: ['a-21'] });
  return (
    <>
      <Table caption="Open alarms">
        <thead>
          <tr>
            <th scope="col"><input aria-label="Select all alarms" {...selection.all} /></th>
            <th scope="col">Alarm</th>
          </tr>
        </thead>
        <tbody>
          {alarms.map(alarm => (
            <tr key={alarm.id}>
              <td><input aria-label={`Select ${alarm.text}`} {...selection.row(alarm.id)} /></td>
              <th scope="row">{alarm.text}</th>
            </tr>
          ))}
        </tbody>
      </Table>
      <p role="status">{selection.selected.length} of {alarms.length} selected</p>
      <Button disabled={!selection.selected.length}>Acknowledge</Button>
    </>
  );
}
