import { TextField } from '@signal/react';
import { useState } from 'react';

export default function Example() {
  const [name, setName] = useState('North 07 / night');
  return (
    <TextField
      label="Report name"
      name="report"
      required
      value={name}
      onChange={event => setName(event.target.value)}
      help="The name appears in the list of handovers."
      error={name.includes('/') && 'A file name cannot contain "/". Use a hyphen.'}
    />
  );
}
