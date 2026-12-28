import { Topology } from '@signal/react/topology';
import { Status } from '@signal/react';
import type { TopologyModel } from '@signal/ui';
import { useState } from 'react';

const model: TopologyModel = {
  label: 'North region',
  nodes: [
    { id: 'core', label: 'Core 01', state: 'normal' },
    { id: 'north-02', label: 'North 02', state: 'normal' },
    { id: 'north-07', label: 'North 07', state: 'stale', detail: 'Last reading 10:05 UTC' },
  ],
  links: [
    { source: 'core', target: 'north-02', state: 'normal' },
    { source: 'core', target: 'north-07', state: 'unknown' },
  ],
};

export default function Example() {
  const [selected, setSelected] = useState<string | null>('north-07');
  return (
    <figure>
      <figcaption>Two sites depend on Core 01. The state of the link to North 07 is not known.</figcaption>
      <Topology model={model} selected={selected} onSelect={({ id }) => setSelected(id)} />
      <ul>
        {model.nodes.map(node => (
          <li key={node.id} aria-current={node.id === selected || undefined}>
            {node.label} <Status state={node.state}>{node.detail ?? node.state}</Status>
          </li>
        ))}
      </ul>
    </figure>
  );
}
