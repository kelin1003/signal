import { Button, Toast } from '@signal/react';
import { useRef, useState } from 'react';

export default function Example() {
  const [message, setMessage] = useState<string | null>(null);
  const save = useRef<HTMLButtonElement>(null);

  function dismiss() {
    setMessage(null);
    save.current?.focus();
  }

  return (
    <>
      <Button ref={save} onClick={() => setMessage('Shift report saved.')}>Save report</Button>
      <Toast message={message} onDismiss={dismiss} />
    </>
  );
}
