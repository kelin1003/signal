import { SortHeader, Table } from '@signal/react';
import { formatValue, sortRows, type SortDirection } from '@signal/ui';
import { useState } from 'react';

const sites = [
  { name: 'North 02', latency: 25 },
  { name: 'North 07', latency: null },
  { name: 'West 03', latency: 91 },
];

/** Sort the raw values. A missing reading stays last in both directions. */
export default function Example() {
  const [sort, setSort] = useState<{ key: 'name' | 'latency'; direction: SortDirection }>({ key: 'latency', direction: 'descending' });
  const direction = (key: typeof sort.key) => sort.key === key ? sort.direction : null;
  return (
    <Table caption="Site latency at 10:05 UTC">
      <thead>
        <tr>
          <SortHeader direction={direction('name')} onSort={next => setSort({ key: 'name', direction: next })}>Site</SortHeader>
          <SortHeader data-numeric direction={direction('latency')} onSort={next => setSort({ key: 'latency', direction: next })}>Latency (ms)</SortHeader>
        </tr>
      </thead>
      <tbody>
        {sortRows(sites, site => site[sort.key], sort.direction, 'en').map(site => (
          <tr key={site.name}><th scope="row">{site.name}</th><td data-numeric>{formatValue(site.latency)}</td></tr>
        ))}
      </tbody>
    </Table>
  );
}
