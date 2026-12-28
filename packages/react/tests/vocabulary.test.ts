import catalogue from '@signal/ui/catalogue.json' with { type: 'json' };
import {
  networkStates, severities, type AlarmSeverity, type NetworkState, type Tone,
} from '@signal/ui';
import type {
  ButtonGroupProps, ButtonVariant, CardProps, ControlSize, MetricProps, SideNavigationProps,
} from '@signal/react';
import { expect, it } from 'vitest';

// The compiler makes each record complete and exact, so its keys are the values that the types accept.
const variants = { primary: true, quiet: true, danger: true } satisfies Record<ButtonVariant, true>;
const sizes = { small: true } satisfies Record<ControlSize, true>;
const layouts = { segmented: true } satisfies Record<NonNullable<ButtonGroupProps['layout']>, true>;
const densities = { compact: true } satisfies Record<NonNullable<SideNavigationProps['density']>, true>;
const insets = { none: true } satisfies Record<NonNullable<CardProps['inset']>, true>;
const ages = { stale: true, unknown: true } satisfies Record<NonNullable<MetricProps['state']>, true>;
const tones = { neutral: true, warning: true, success: true, info: true, danger: true } satisfies Record<Tone, true>;
const states = {
  normal: true, warning: true, critical: true, stale: true, unknown: true,
  maintenance: true, acknowledged: true, suppressed: true, cleared: true,
} satisfies Record<NetworkState, true>;
const ranks = {
  critical: true, major: true, minor: true, warning: true, indeterminate: true, cleared: true,
} satisfies Record<AlarmSeverity, true>;

type Entry = { react?: string; attributes?: { name: string; on?: string; values?: string[] }[] };

const accepted: [component: string, attribute: string, values: object][] = [
  ['Button', 'data-variant', variants],
  ['Button', 'data-size', sizes],
  ['IconButton', 'data-variant', variants],
  ['IconButton', 'data-size', sizes],
  ['ButtonGroup', 'data-layout', layouts],
  ['SideNavigation', 'data-density', densities],
  ['Card', 'data-inset', insets],
  ['Metric', 'data-state', ages],
  ['Status', 'data-state', states],
  ['Status', 'data-tone', tones],
  ['Notice', 'data-state', states],
  ['Notice', 'data-tone', tones],
  ['Severity', 'data-severity', ranks],
];

it.each(accepted)('%s accepts the %s values of the catalogue', (component, attribute, values) => {
  const entry = (catalogue as Entry[]).find(item => item.react === component);
  const listed = entry?.attributes?.find(item => item.name === attribute)?.values ?? [];
  expect([...listed].sort()).toEqual(Object.keys(values).sort());
});

it('covers each styling attribute of a main element in the catalogue', () => {
  const listed = (catalogue as Entry[]).flatMap(({ react, attributes = [] }) => react
    ? attributes.filter(item => item.name.startsWith('data-') && item.values && !item.on).map(item => `${react} ${item.name}`) : []);
  expect(accepted.map(([component, attribute]) => `${component} ${attribute}`)).toEqual(expect.arrayContaining(listed));
});

it('uses the states and severities of @signal/ui', () => {
  expect(Object.keys(states).sort()).toEqual(Object.keys(networkStates).sort());
  expect(Object.keys(ranks).sort()).toEqual([...severities].sort());
});
