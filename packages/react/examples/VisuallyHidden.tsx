import { Button, VisuallyHidden } from '@signal/react';

/** Three buttons with the text "Open" are equal for a screen reader. The hidden text names the site. */
export default function Example() {
  return (
    <ul>
      {['North 02', 'North 07', 'West 03'].map(site => (
        <li key={site}>{site} <Button size="small">Open<VisuallyHidden> {site}</VisuallyHidden></Button></li>
      ))}
    </ul>
  );
}
