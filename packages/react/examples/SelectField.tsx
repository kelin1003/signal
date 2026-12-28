import { SelectField } from '@signal/react';

export default function Example() {
  return (
    <SelectField label="Region" name="region" required defaultValue="" help="A report covers one region.">
      <option value="">Choose region</option>
      <option value="north">North</option>
      <option value="west">West</option>
    </SelectField>
  );
}
