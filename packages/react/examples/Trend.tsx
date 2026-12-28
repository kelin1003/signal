import { Trend } from '@signal/react/trend';
import { Disclosure, Table } from '@signal/react';
import { formatValue, type TrendModel, type TrendSelection } from '@signal/ui';
import { useState } from 'react';

const start = Date.UTC(2026, 0, 15, 10);
const samples = [32, 36, null, 84, 91, 88].map((value, minute) => ({ atMs: start + minute * 60_000, value }));
const model: TrendModel = { label: 'Latency, North 07', unit: 'ms', threshold: 80, samples };
const time = (atMs: number) => new Date(atMs).toISOString().slice(11, 16);

export default function Example() {
  const [reading, setReading] = useState<TrendSelection | null>(null);
  return (
    <figure>
      <figcaption>Latency rose from 32 ms to 88 ms. There is no reading at 10:02 UTC. The limit is 80 ms.</figcaption>
      <Trend model={model} onSelect={setReading} />
      {reading && <p>Selected: {time(reading.atMs)} UTC, {formatValue(reading.values[0])}</p>}
      <Disclosure label="Table of readings">
        <Table caption="Latency of North 07">
          <thead><tr><th scope="col">Time (UTC)</th><th scope="col">Latency (ms)</th></tr></thead>
          <tbody>
            {samples.map(({ atMs, value }) => (
              <tr key={atMs}><th scope="row">{time(atMs)}</th><td>{formatValue(value)}</td></tr>
            ))}
          </tbody>
        </Table>
      </Disclosure>
    </figure>
  );
}
