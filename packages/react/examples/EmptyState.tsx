import { Button, EmptyState } from '@signal/react';

export default function Example() {
  return (
    <EmptyState title="No sites match the filter" action={<Button>Clear filters</Button>}>
      The filter shows sites in the West region with a critical alarm.
    </EmptyState>
  );
}
