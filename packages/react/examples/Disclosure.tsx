import { Disclosure } from '@signal/react';

export default function Example() {
  return (
    <Disclosure label="Minute readings">
      <p>10:03 UTC 84 ms, 10:04 UTC 91 ms, 10:05 UTC 88 ms, 10:06 UTC missing</p>
    </Disclosure>
  );
}
