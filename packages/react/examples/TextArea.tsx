import { TextArea } from '@signal/react';

export default function Example() {
  return (
    <TextArea
      label="Handover note"
      name="note"
      rows={4}
      maxLength={500}
      defaultValue="North 07: no reading since 10:05 UTC. The field team arrives at 11:30 UTC."
      help="The next shift reads this note. Use up to 500 characters."
    />
  );
}
