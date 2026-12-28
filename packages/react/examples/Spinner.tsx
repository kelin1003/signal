import { Button, Spinner } from '@signal/react';
import { useState } from 'react';

/** The status element exists before the work starts, so a screen reader announces the change. */
export default function Example() {
  const [reading, setReading] = useState(true);
  return (
    <>
      <div role="status">{reading ? <Spinner label="Reading alarms…" /> : 'The alarm service does not answer.'}</div>
      <Button onClick={() => setReading(!reading)}>{reading ? 'Stop' : 'Try again'}</Button>
    </>
  );
}
