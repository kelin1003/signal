import { Button, Popover } from '@signal/react';

export default function Example() {
  return (
    <Popover trigger={<Button>Sampling details</Button>}>
      <p>One reading per minute. A minute without a reading is missing, not zero.</p>
    </Popover>
  );
}
