import { Status } from '@signal/react';

/** Give the state that your rules decided. An old reading is stale, not normal. */
export default function Example() {
  return (
    <ul>
      <li>North 02 <Status state="normal">Normal</Status></li>
      <li>West 03 <Status state="warning">Above 80 ms</Status></li>
      <li>North 07 <Status state="stale">Last reading 10:05 UTC</Status></li>
      <li>West 09 <Status state="maintenance">Maintenance</Status></li>
    </ul>
  );
}
