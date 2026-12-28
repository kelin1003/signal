import { Table, TableScroll, useRowWindow } from '@signal/react';

const rowHeight = 52;
const events = Array.from({ length: 10_000 }, (_, index) => ({ id: index + 1, site: `North ${String(index % 12 + 1).padStart(2, '0')}` }));

/** Render only the rows in view. Choose a row height that is not less than the content needs. The two empty rows keep the height of the scroll area. */
export default function Example() {
  const { ref, start, end, before, after } = useRowWindow({ count: events.length, rowHeight });
  return (
    <TableScroll label="Events of this week" ref={ref} style={{ blockSize: 320, overflow: 'auto' }}>
      <Table caption="Events of this week" aria-rowcount={events.length + 1}>
        <thead><tr aria-rowindex={1}><th scope="col">Event</th><th scope="col">Site</th></tr></thead>
        <tbody>
          {before > 0 && <tr aria-hidden="true" style={{ blockSize: before }} />}
          {events.slice(start, end).map((event, index) => (
            <tr key={event.id} aria-rowindex={start + index + 2} style={{ blockSize: rowHeight }}>
              <th scope="row">{event.id}</th><td>{event.site}</td>
            </tr>
          ))}
          {after > 0 && <tr aria-hidden="true" style={{ blockSize: after }} />}
        </tbody>
      </Table>
    </TableScroll>
  );
}
