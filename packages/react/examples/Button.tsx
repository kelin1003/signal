import { Button } from '@signal/react';
import { useState } from 'react';

export default function Example() {
  const [busy, setBusy] = useState(false);

  function restart() {
    setBusy(true);
    setTimeout(() => setBusy(false), 2000);
  }

  return (
    <>
      <Button variant="danger" busy={busy} onClick={restart}>
        {busy ? 'Restarting feed…' : 'Restart feed'}
      </Button>
      <p role="status">{busy && 'The feed of North 07 restarts. Readings are missing until it returns.'}</p>
    </>
  );
}
