import { Button, Menu, MenuItem } from '@signal/react';
import { useState } from 'react';

export default function Example() {
  const [result, setResult] = useState('');
  return (
    <>
      <Menu trigger={<Button>Actions for North 07</Button>}>
        <MenuItem onClick={() => setResult('Alarm acknowledged.')}>Acknowledge alarm</MenuItem>
        <MenuItem disabled>Close incident (no fresh readings)</MenuItem>
        <hr />
        <MenuItem href="#north-07">Open site page</MenuItem>
      </Menu>
      <p role="status">{result}</p>
    </>
  );
}
