import { Badge } from '@signal/react';

/** No alarms and no answer from the alarm service are different facts. */
export default function Example() {
  return (
    <ul>
      <li>Open alarms, North <Badge value={3} /></li>
      <li>Open alarms, West <Badge value={0} /></li>
      <li>Open alarms, East <Badge value={null} missing="Not known" /></li>
    </ul>
  );
}
