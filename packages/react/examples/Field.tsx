import { Field, SelectField } from '@signal/react';
import { useState } from 'react';

const sites = [
  { name: 'North 02', region: 'North' },
  { name: 'North 07', region: 'North' },
  { name: 'West 03', region: 'West' },
];

/** Field gives a name to a native control. This toolbar filters at once, so it needs no search button. */
export default function Example() {
  const [text, setText] = useState('');
  const [region, setRegion] = useState('');
  const found = sites.filter(site =>
    site.name.toLowerCase().includes(text.toLowerCase()) && (!region || site.region === region));
  return (
    <>
      <div className="sg-button-group">
        <Field label="Filter by name" hideLabel>
          {control => (
            <input {...control} className="sg-input" type="search" placeholder="Site name" value={text}
              onChange={event => setText(event.target.value)} />
          )}
        </Field>
        <SelectField label="Filter by region" hideLabel value={region} onChange={event => setRegion(event.target.value)}>
          <option value="">All regions</option>
          <option>North</option>
          <option>West</option>
        </SelectField>
      </div>
      <p role="status">
        {found.length} of {sites.length} sites{found.length ? `: ${found.map(site => site.name).join(', ')}` : '. Change the filter.'}
      </p>
    </>
  );
}
