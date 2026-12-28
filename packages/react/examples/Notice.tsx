import { Notice } from '@signal/react';

export default function Example() {
  return (
    <Notice state="stale">
      <strong>North 07 sends no readings.</strong>
      <p>The last reading was 88 ms at 10:05 UTC. Check the monitoring feed before you close the incident.</p>
    </Notice>
  );
}
