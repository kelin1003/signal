import { SideNavigation } from '@signal/react';

export default function Example() {
  return (
    <SideNavigation
      label="Operations"
      current="#alarms"
      items={[
        { label: 'Sites', href: '#sites' },
        { label: 'Alarms', href: '#alarms' },
        { label: 'Reports', href: '#reports' },
      ]}
    />
  );
}
