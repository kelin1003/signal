import { Metric } from '@signal/react';

export default function Example() {
  return (
    <>
      <Metric label="Latency, North 02" value={25} unit="ms" time="10:08 UTC" />
      <Metric label="Last known latency, North 07" value={88} unit="ms" time="Last reading 10:05 UTC" state="stale" />
      <Metric label="Latency, East 12" value={null} unit="ms" time="No reading since 09:00 UTC" state="unknown" />
    </>
  );
}
