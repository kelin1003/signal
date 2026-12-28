import { Combobox } from '@signal/react';
import { useState } from 'react';

const sites = [
  { value: 'north-02', label: 'North 02', detail: 'North region' },
  { value: 'north-07', label: 'North 07', detail: 'North region' },
  { value: 'west-03', label: 'West 03', detail: 'West region' },
  { value: 'west-09', label: 'West 09', detail: 'In maintenance', disabled: true },
];

export default function Example() {
  const [site, setSite] = useState<string | null>('north-07');
  return (
    <Combobox
      label="Site"
      name="site"
      options={sites}
      value={site}
      onValueChange={option => setSite(option?.value ?? null)}
      help="Type a name or a region."
      error={site === null && 'Select a site from the list.'}
    />
  );
}
