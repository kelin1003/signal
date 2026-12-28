import { SortHeader, Status, Table, TableScroll } from '@signal/react';
import { formatValue, sortRows, type NetworkState, type SortDirection } from '@signal/ui';
import { useState } from 'react';

const sites: { name: string; state: NetworkState; text: string; latency: number | null }[] = [
  { name: 'North 02', state: 'normal', text: 'Normal', latency: 25 },
  { name: 'West 03', state: 'warning', text: 'Above limit', latency: 91 },
  { name: 'North 07', state: 'unknown', text: 'No readings', latency: null },
];

/** Sort the raw values. A missing reading is null, and stays last in both directions. */
export default function Example() {
  const [direction, setDirection] = useState<SortDirection>('descending');
  return (
    <TableScroll label="Site latency">
      <Table caption="Site latency at 10:05 UTC">
        <thead>
          <tr>
            <th scope="col">Site</th>
            <th scope="col">State</th>
            <SortHeader data-numeric direction={direction} onSort={setDirection}>Latency (ms)</SortHeader>
          </tr>
        </thead>
        <tbody>
          {sortRows(sites, site => site.latency, direction).map(site => (
            <tr key={site.name}>
              <th scope="row">{site.name}</th>
              <td><Status state={site.state}>{site.text}</Status></td>
              <td data-numeric>{formatValue(site.latency)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableScroll>
  );
}
