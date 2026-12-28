import { Breadcrumbs } from '@signal/react';

export default function Example() {
  return (
    <Breadcrumbs
      items={[{ label: 'Sites', href: '#sites' }, { label: 'North region', href: '#north' }]}
      current="North 07"
    />
  );
}
