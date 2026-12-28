import { Card, Status } from '@signal/react';

export default function Example() {
  return (
    <Card href="#north-07">
      <strong>North 07</strong> <Status state="stale">Stale</Status>
      <br />Last reading 88 ms at 10:05 UTC
    </Card>
  );
}
