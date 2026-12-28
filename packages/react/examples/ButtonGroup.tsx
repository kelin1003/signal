import { Button, ButtonGroup } from '@signal/react';
import { useState } from 'react';

const views = ['Chart', 'Table'] as const;

export default function Example() {
  const [view, setView] = useState<(typeof views)[number]>('Chart');
  return (
    <ButtonGroup label="View of the readings" layout="segmented">
      {views.map(name => (
        <Button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</Button>
      ))}
    </ButtonGroup>
  );
}
