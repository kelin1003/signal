import { Tabs } from '@signal/react';

export default function Example() {
  return (
    <Tabs
      label="Incident of North 07"
      defaultValue="events"
      items={[
        { value: 'summary', label: 'Summary', content: 'Latency was above 80 ms from 10:03 UTC. No reading since 10:05 UTC.' },
        { value: 'events', label: 'Events', content: 'Warning opened at 10:04 UTC.' },
        { value: 'changes', label: 'Changes', content: 'You have no permission to read changes.', disabled: true },
      ]}
    />
  );
}
