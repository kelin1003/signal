import { Checkbox } from '@signal/react';

export default function Example() {
  return (
    <fieldset className="sg-choice">
      <legend>Include in the report</legend>
      <Checkbox label="Incident history" name="include" value="history" defaultChecked />
      <Checkbox label="Raw readings" name="include" value="readings" disabled help="The archive has no readings before 10:00 UTC." />
    </fieldset>
  );
}
