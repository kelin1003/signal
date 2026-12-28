import { Table, TableScroll } from '@signal/react';
import { formatValue } from '@signal/ui';

const minutes = Array.from({ length: 12 }, (_, minute) => `10:${String(minute).padStart(2, '0')}`);
const readings = [32, 36, null, 84, 91, 88, null, null, null, 52, 47, 45];

export default function Example() {
  return (
    <TableScroll label="Minute readings of North 07">
      <Table caption="Latency of North 07 in ms, 15 January 2026, UTC">
        <thead><tr>{minutes.map(minute => <th scope="col" key={minute}>{minute}</th>)}</tr></thead>
        <tbody><tr>{readings.map((value, index) => <td key={minutes[index]}>{formatValue(value)}</td>)}</tr></tbody>
      </Table>
    </TableScroll>
  );
}
