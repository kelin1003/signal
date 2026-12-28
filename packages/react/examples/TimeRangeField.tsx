import { TimeRangeField } from '@signal/react';
import type { TimeRange } from '@signal/ui';
import { useState } from 'react';

const hour = 3_600_000;
const newestReading = Date.UTC(2026, 0, 15, 10, 5);

export default function Example() {
  const [range, setRange] = useState<TimeRange | null>({ startMs: newestReading - hour, endMs: newestReading });
  return (
    <>
      <TimeRangeField
        label="Period of the report"
        nowMs={newestReading}
        maxMs={24 * hour}
        value={range}
        onValueChange={setRange}
      />
      <p role="status">{range ? `Readings for ${(range.endMs - range.startMs) / 60_000} minutes` : 'No period'}</p>
    </>
  );
}
