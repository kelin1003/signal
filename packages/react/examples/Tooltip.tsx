import { Button, Tooltip } from '@signal/react';

export default function Example() {
  return (
    <Tooltip text="The file contains all sites that the filter shows.">
      <Button>Export</Button>
    </Tooltip>
  );
}
