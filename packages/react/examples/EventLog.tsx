import { Button, EventLog } from '@signal/react';
import type { LogEntry } from '@signal/ui';
import { useState } from 'react';

const start = Date.UTC(2026, 0, 15, 10, 4);
const first: LogEntry[] = [
  { id: 'e-1', atMs: start, source: 'North 07', severity: 'warning', message: 'Latency above 80 ms' },
  { id: 'e-2', atMs: start + 120_000, source: 'North 07', severity: 'major', message: 'No readings' },
];

export default function Example() {
  const [entries, setEntries] = useState(first);

  function add() {
    const number = entries.length + 1;
    setEntries([...entries, {
      id: `e-${number}`, atMs: start + number * 60_000, source: 'North 07', message: 'The feed does not answer',
    }]);
  }

  return (
    <>
      <EventLog label="Events of North 07" entries={entries} />
      <Button onClick={add}>Simulate an event</Button>
    </>
  );
}
