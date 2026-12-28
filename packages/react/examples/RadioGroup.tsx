import { RadioGroup } from '@signal/react';

export default function Example() {
  return (
    <RadioGroup
      label="Report interval"
      name="interval"
      defaultValue="shift"
      help="A full shift has 8 hours."
      options={[
        { value: 'hour', label: 'Last hour' },
        { value: 'shift', label: 'Full shift' },
        { value: 'week', label: 'Last week (the archive is not available)', disabled: true },
      ]}
    />
  );
}
