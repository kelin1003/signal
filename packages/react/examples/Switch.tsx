import { Switch } from '@signal/react';
import { useState } from 'react';

export default function Example() {
  const [sound, setSound] = useState(false);
  return (
    <Switch
      label="Sound for critical alarms"
      checked={sound}
      onChange={event => setSound(event.target.checked)}
      help="The sound repeats until an operator acknowledges the alarm."
    />
  );
}
