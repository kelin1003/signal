import { Button, Dialog } from '@signal/react';
import { useRef, useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  return (
    <>
      <Button ref={opener} aria-haspopup="dialog" onClick={() => setOpen(true)}>Close incident…</Button>
      <Dialog
        title="Close the incident of North 07?"
        open={open}
        onClose={close}
        opener={opener}
        actions={<Button variant="danger" onClick={close}>Close incident</Button>}
        closeLabel="Keep open"
      >
        <p>Only one reading is below 80 ms. One good reading does not show a recovery.</p>
      </Dialog>
    </>
  );
}
