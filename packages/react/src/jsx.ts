import type { TopologyModel, TopologySelection, TrendModel, TrendSelection } from '@signal/ui';
import type { SignalTopology } from '@signal/ui/topology';
import type { SignalTrend } from '@signal/ui/trend';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

export type TrendElementProps = DetailedHTMLProps<HTMLAttributes<SignalTrend>, SignalTrend> & {
  model?: TrendModel;
  selectedAt?: number | null;
  'onsg-trend-select'?: (event: CustomEvent<TrendSelection>) => void;
  'onsg-trend-error'?: (event: CustomEvent<Error>) => void;
};

export type TopologyElementProps = DetailedHTMLProps<HTMLAttributes<SignalTopology>, SignalTopology> & {
  model?: TopologyModel;
  selected?: string | null;
  'onsg-topology-select'?: (event: CustomEvent<TopologySelection>) => void;
  'onsg-topology-error'?: (event: CustomEvent<Error>) => void;
};

declare module 'react' {
  // React reads the element types from this namespace.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'sg-trend': TrendElementProps;
      'sg-topology': TopologyElementProps;
    }
  }
}
