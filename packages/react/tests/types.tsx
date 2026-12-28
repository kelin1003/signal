// Only the compiler reads this file, with "pnpm --filter @signal/react typecheck" and in "pnpm build:site".
// Each @ts-expect-error is an error itself when the wrong use compiles.
import {
  Button, ButtonGroup, Checkbox, Combobox, Dialog, Drawer, IconButton, LinkButton, Metric, Notice, RadioGroup, SelectField,
  Severity, Status, Switch, Table, TableScroll, Tabs, TextArea, TextField, Tooltip,
} from '@signal/react';
import { Topology } from '@signal/react/topology';
import { Trend } from '@signal/react/trend';
import { useRef, type RefObject } from 'react';

const opener: RefObject<HTMLButtonElement | null> = { current: null };

export const rejected = [
  // @ts-expect-error An icon has no name.
  <IconButton><svg aria-hidden="true" /></IconButton>,
  // @ts-expect-error An unknown variant has no style.
  <Button variant="warning">Restart</Button>,
  // @ts-expect-error The small size is the only other size.
  <Button size="large">Restart</Button>,
  // @ts-expect-error A link needs a destination.
  <LinkButton>Report</LinkButton>,
  // @ts-expect-error The group needs a name.
  <ButtonGroup><Button>Chart</Button></ButtonGroup>,
  // @ts-expect-error A placeholder is not a label.
  <TextField placeholder="Report name" />,
  // @ts-expect-error A checkbox has its own component.
  <TextField label="History" type="checkbox" />,
  // @ts-expect-error The control needs a label.
  <TextArea name="note" />,
  // @ts-expect-error The control needs a label.
  <SelectField name="region"><option>North</option></SelectField>,
  // @ts-expect-error The control needs a label.
  <Checkbox name="history" />,
  // @ts-expect-error The control needs a label.
  <Switch name="sound" />,
  // @ts-expect-error The control needs a label.
  <Combobox options={[]} />,
  // @ts-expect-error Only the role of the set makes its error correct.
  <RadioGroup label="Interval" role="group" options={[]} />,
  // @ts-expect-error A state and a tone can disagree.
  <Status state="stale" tone="success">Stale</Status>,
  // @ts-expect-error A state and a tone can disagree.
  <Notice state="stale" tone="success">Stale</Notice>,
  // @ts-expect-error Color alone does not tell the state.
  <Status state="stale" />,
  // @ts-expect-error Signal does not know this state.
  <Status state="healthy">Healthy</Status>,
  // @ts-expect-error "danger" is a tone and not a severity.
  <Severity severity="danger" />,
  // @ts-expect-error A table needs a caption.
  <Table><tbody /></Table>,
  // @ts-expect-error A scroll region needs a name.
  <TableScroll><table /></TableScroll>,
  // @ts-expect-error A dialog needs a title.
  <Dialog open onClose={() => {}} opener={opener}>Details</Dialog>,
  // @ts-expect-error A drawer needs a title.
  <Drawer open onClose={() => {}} opener={opener}>Details</Drawer>,
  // @ts-expect-error Focus must return to the opener.
  <Dialog title="Details" open onClose={() => {}} />,
  // @ts-expect-error A measurement needs its time.
  <Metric label="Latency" value={88} unit="ms" />,
  // @ts-expect-error A reading that is absent is null and not undefined.
  <Metric label="Latency" value={undefined} time="10:05 UTC" />,
  // @ts-expect-error The default is not one of the options.
  <RadioGroup label="Interval" defaultValue="year" options={[{ value: 'hour', label: 'Hour' }]} />,
  // @ts-expect-error The default is not one of the tabs.
  <Tabs label="Incident" defaultValue="alarms" items={[{ value: 'events', label: 'Events', content: 'None' }]} />,
  // @ts-expect-error A tooltip explains one control.
  <Tooltip text="Includes all sites.">Export</Tooltip>,
  // @ts-expect-error The chart needs a model.
  <Trend />,
  // @ts-expect-error The map needs a model.
  <Topology />,
  // @ts-expect-error The model is an object.
  <sg-trend model="readings" />,
];

export function Accepted() {
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button ref={button} form="report" type="submit" data-test="save" onClick={event => event.currentTarget.form}>Save</Button>
      <TextField ref={input} label="Name" inputMode="text" onChange={event => event.target.value} />
      <Status tone="info">New</Status>
      <RadioGroup label="Interval" options={[{ value: 'hour', label: 'Hour' }]}
        onValueChange={value => { const known: 'hour' = value; return known; }} />
      <sg-trend model={{ label: 'Latency', unit: 'ms', samples: [] }} onsg-trend-select={event => event.detail.atMs} />
      <sg-topology model={{ label: 'North', nodes: [], links: [] }} selected={null} onsg-topology-select={event => event.detail.id} />
    </>
  );
}
