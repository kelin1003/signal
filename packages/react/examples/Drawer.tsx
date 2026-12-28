import { Button, Drawer } from '@signal/react';
import { useRef, useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button ref={opener} aria-haspopup="dialog" onClick={() => setOpen(true)}>Show history</Button>
      <Drawer title="History of North 07" open={open} onClose={() => setOpen(false)} opener={opener}>
        <ul>
          <li>10:04 UTC: warning, latency above 80 ms</li>
          <li>10:06 UTC: stale, no readings</li>
        </ul>
      </Drawer>
    </>
  );
}
