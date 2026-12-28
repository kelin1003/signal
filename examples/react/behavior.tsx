import {
  Button, Checkbox, Combobox, RadioGroup, SelectField, Switch, Table, TableScroll, Tabs, TextArea, TextField, TimeRangeField,
  useTableSelection, type ReactTableSelection,
} from '@signal/react';
import type { TimeRange } from '@signal/ui';
import { useReducer, useRef, useState, type FormEvent, type ReactNode } from 'react';

const sites = ['North', 'South', 'West', 'East'].map(label => ({ value: label.toLowerCase(), label }));
const minute = 60_000;
const hour = 60 * minute;
const now = Date.UTC(2026, 0, 15, 10, 5);

const read = (form: HTMLFormElement) => [...new FormData(form)].map(entry => entry.join('=')).join('&');

/** A form that shows the data that it sends. The output is after the form, because a form reset also changes an output. */
function DataForm({ label, onReset, children }: { label: string; onReset?: (event: FormEvent) => void; children: ReactNode }) {
  const [data, setData] = useState('');
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setData(read(event.currentTarget));
  }
  return (
    <>
      <form aria-label={label} onSubmit={send} onReset={onReset}>
        {children}
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </form>
      <output>{data}</output>
    </>
  );
}

function SiteTable({ label, shown, selection }: { label: string; shown: typeof sites; selection: ReactTableSelection }) {
  return (
    <TableScroll label={`Sites, ${label}`}>
      <Table caption="Sites">
        <thead><tr><th scope="col"><input {...selection.all} aria-label="Select all" /></th><th scope="col">Site</th></tr></thead>
        <tbody>
          {shown.map(({ value, label }) => (
            <tr key={value}><td><input {...selection.row(value)} aria-label={`Select ${label}`} /></td><th scope="row">{label}</th></tr>
          ))}
        </tbody>
      </Table>
    </TableScroll>
  );
}

/** With a first selection, the page holds the selected ids. Without it, the hook holds them. */
function Rows({ label, first }: { label: string; first?: readonly string[] }) {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(first);
  const shown = sites.filter(site => site.label.includes(filter));
  const selection = useTableSelection(shown.map(site => site.value), first && { selected, onSelectedChange: setSelected });
  return (
    <section aria-label={label}>
      <TextField label="Filter" value={filter} onChange={event => setFilter(event.target.value)} />
      <form onReset={() => setSelected(first)}>
        <SiteTable label={label} shown={shown} selection={selection} />
        <Button type="reset">Reset</Button>
      </form>
      <output>{selection.selected.join(' ')}</output>
    </section>
  );
}

function Choices() {
  const [third, setThird] = useState<string | null>(null);
  const [long, change] = useReducer((long: boolean) => !long, false);
  const options = long ? sites.map(site => ({ ...site, label: site.label + ' 07' })) : sites;
  return (
    <DataForm label="Choices" onReset={event => { if (!event.defaultPrevented) setThird('south'); }}>
      <Combobox label="First site" name="first" options={options} />
      <Combobox label="Second site" name="second" options={options} defaultValue="north" />
      <Combobox label="Third site" name="third" options={options} value={third} onValueChange={option => setThird(option?.value ?? null)} />
      <Button onClick={change}>Change the names</Button>
    </DataForm>
  );
}

function Owners() {
  const [error, setError] = useState('');
  return (
    <section aria-label="Owners">
      <Combobox label="Checked site" options={sites} help="Type a part of the name." error={error} />
      <Button onClick={() => setError(error ? '' : 'This site is closed.')}>Change the error of the page</Button>
    </section>
  );
}

const presets = [{ minutes: 15, label: '15 min' }, { minutes: 1440, label: '24 h' }];

function Periods() {
  const [needed, setNeeded] = useState(true);
  const [more, setMore] = useState(false);
  const [newest, setNewest] = useState(now);
  return (
    <DataForm label="Periods">
      <TimeRangeField label="Period" startName="from" endName="to" required={needed} nowMs={newest} presets={presets} />
      <TimeRangeField label="Comparison" startName="baseFrom" endName="baseTo" nowMs={newest}
        presets={more ? [{ minutes: 60, label: '1 h' }] : presets} defaultValue={{ startMs: now - 2 * hour, endMs: now - hour }} />
      <Button onClick={() => setNeeded(!needed)}>Change what the form needs</Button>
      <Button onClick={() => setMore(!more)}>Change the presets</Button>
      <Button onClick={() => setNewest(newest + 5 * minute)}>New reading</Button>
    </DataForm>
  );
}

/** The page holds each value, so it also decides about a reset. It can load a record immediately after a reset. */
function RecordForm() {
  const form = useRef<HTMLFormElement>(null);
  const [site, setSite] = useState<string | null>('north');
  const [period, setPeriod] = useState<TimeRange | null>({ startMs: now - 15 * minute, endMs: now });
  const [rows, setRows] = useState<readonly string[]>(['west']);
  const [reports, setReports] = useState('');
  const report = (name: string) => setReports(reports => `${reports}${name} `);
  const selection = useTableSelection(sites.map(site => site.value), {
    selected: rows, onSelectedChange(ids) { report('rows'); setRows(ids); },
  });
  function load(site: string | null, period: TimeRange | null, rows: readonly string[]) {
    setSite(site);
    setPeriod(period);
    setRows(rows);
  }
  return (
    <section aria-label="Record">
      <form ref={form} onReset={() => load(null, null, [])}>
        <Combobox label="Recorded site" name="site" options={sites} value={site}
          onValueChange={option => { report('site'); setSite(option?.value ?? null); }} />
        <TimeRangeField label="Recorded period" startName="from" endName="to" nowMs={now} presets={presets} value={period}
          onValueChange={period => { report('period'); setPeriod(period); }} />
        <SiteTable label="Record" shown={sites} selection={selection} />
        <Button onClick={() => {
          form.current!.reset();
          load('south', { startMs: now - 2 * hour, endMs: now - hour }, ['east']);
        }}>Load a record</Button>
        <Button type="reset">Reset</Button>
      </form>
      <output>{reports}</output>
    </section>
  );
}

/** Each control is outside its form. */
function Outside() {
  const [data, setData] = useState('');
  return (
    <section aria-label="Outside">
      <TextField label="Text" name="text" form="outside" defaultValue="North" />
      <Checkbox label="Check" name="check" form="outside" defaultChecked />
      <Combobox label="Place" name="place" form="outside" options={sites} defaultValue="west" />
      <RadioGroup label="Turn" name="turn" form="outside" defaultValue="day"
        options={[{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }]} />
      <TimeRangeField label="Span" startName="start" endName="end" form="outside" nowMs={now} presets={presets}
        defaultValue={{ startMs: now - 15 * minute, endMs: now }} />
      <form id="outside" onSubmit={event => { event.preventDefault(); setData(read(event.currentTarget)); }}>
        <Button type="submit">Send</Button>
        <Button type="reset">Reset</Button>
      </form>
      <output>{data}</output>
    </section>
  );
}

function Questions() {
  const [error, setError] = useState('');
  const text = { help: 'Help for this answer.', error };
  return (
    <section aria-label="Questions">
      <TextField label="Name" {...text} />
      <TextArea label="Note" {...text} />
      <SelectField label="Region" {...text}><option>North</option></SelectField>
      <Combobox label="Site" options={sites} {...text} />
      <RadioGroup label="Interval" name="interval" options={[{ value: 'hour', label: 'Hour' }, { value: 'shift', label: 'Shift' }]} {...text} />
      <Checkbox label="History" {...text} />
      <Switch label="Compact" {...text} />
      <TimeRangeField label="Window" nowMs={now} presets={presets} {...text} />
      <Button onClick={() => setError(error ? '' : 'Correct this answer.')}>Change all errors</Button>
    </section>
  );
}

/** The React version of the page in tests/behavior.spec.ts. The two versions have the same names and the same behavior. */
export function Behavior() {
  return (
    <>
      <h1>Behavior</h1>
      <Rows label="Rows" /><Rows label="First selection" first={['south']} />
      <Choices /><Owners /><Periods /><RecordForm /><Outside /><Questions />
      <Tabs label="Steps" items={[
        { value: 'one', label: 'One', content: 'Panel one' },
        { value: 'two', label: 'Two', content: 'Panel two', disabled: true },
        { value: 'three', label: 'Three', content: 'Panel three' },
        { value: 'four', label: 'Four', content: 'Panel four' },
      ]} />
    </>
  );
}
