import {
  Button, Card, Checkbox, Combobox, Dialog, Drawer, Field, IconButton, LinkButton, Menu, MenuItem, Pagination, RadioGroup, SearchField,
  SelectField, Status, Switch, Table, Tabs, TextArea, TextField, TimeRangeField, Toast, Tooltip, useTableSelection,
} from '@signal/react';
import { Trend } from '@signal/react/trend';
import type { ComboboxOption, TimeRange } from '@signal/ui';
import { Activity, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';

function Refs() {
  const elements = useRef<Record<string, Element | null>>({});
  const [found, setFound] = useState('');
  const [cleaned, setCleaned] = useState(0);
  const [shown, setShown] = useState(true);
  const countCleanup = useCallback(() => () => setCleaned(count => count + 1), []);
  const keep = (name: string) => (element: Element | null) => { elements.current[name] = element; };
  const object = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const names = Object.entries(elements.current).map(([name, element]) => `${name}=${element?.localName}`);
    setFound([...names, `object=${object.current?.localName}`].join(' '));
  }, []);
  return (
    <section aria-label="Refs">
      <Button ref={keep('Button')}>One</Button>
      <IconButton ref={keep('IconButton')} label="Two">2</IconButton>
      <LinkButton ref={keep('LinkButton')} href="#three">Three</LinkButton>
      <Status ref={keep('Status')}>Four</Status>
      <Card ref={keep('Card')}>Five</Card>
      <Field ref={keep('Field')} label="Six">{control => <input {...control} />}</Field>
      <TextArea ref={keep('TextArea')} label="Seven" />
      <SelectField ref={keep('SelectField')} label="Eight"><option>North</option></SelectField>
      <Checkbox ref={object} label="Nine" indeterminate />
      <SearchField ref={keep('SearchField')} label="Ten" landmark="Ten" onSearch={() => {}} />
      <Table ref={keep('Table')} caption="Eleven"><tbody><tr><td>North</td></tr></tbody></Table>
      <Tabs ref={keep('Tabs')} label="Twelve" items={[{ value: 'a', label: 'A', content: 'A' }]} />
      {shown && <Checkbox label="Cleanup" ref={countCleanup} />}
      <Button onClick={() => setShown(false)}>Remove</Button>
      <output data-refs>{found}</output>
      <output data-cleaned>{cleaned}</output>
    </section>
  );
}

function Report() {
  const [data, setData] = useState('');
  const [busy, setBusy] = useState(false);
  const [presses, setPresses] = useState(0);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setData(new URLSearchParams([...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value)])).toString());
  }
  return (
    <form aria-label="Report" onSubmit={submit}>
      <TextField label="Name" name="name" defaultValue="North" />
      <TextArea label="Note" name="note" defaultValue="Check" />
      <SelectField label="Region" name="region" defaultValue="west"><option value="north">North</option><option value="west">West</option></SelectField>
      <Checkbox label="History" name="history" value="yes" defaultChecked />
      <Switch label="Compact" name="compact" />
      <RadioGroup label="Interval" name="interval" defaultValue="hour"
        options={[{ value: 'hour', label: 'Hour' }, { value: 'shift', label: 'Shift' }]} />
      <Button type="submit" busy={busy} onClick={() => setPresses(presses + 1)}>Send</Button>
      <Button onClick={() => setBusy(!busy)}>Toggle busy</Button>
      <Button type="reset">Reset</Button>
      <output data-form>{data}</output>
      <output data-presses>{presses}</output>
    </form>
  );
}

function Controlled() {
  const [name, setName] = useState('NORTH');
  const [interval, setInterval] = useState<'hour' | 'shift'>('hour');
  const [tab, setTab] = useState<'one' | 'two' | 'three' | 'four'>('one');
  const [page, setPage] = useState(1);
  return (
    <section aria-label="Controlled">
      <TextField label="Upper case" value={name} onChange={event => setName(event.target.value.toUpperCase())} />
      <Checkbox label="Locked" checked={false} onChange={() => {}} />
      <RadioGroup label="Period" value={interval} onValueChange={setInterval}
        options={[{ value: 'hour', label: 'One hour' }, { value: 'shift', label: 'One shift' }]} />
      <Tabs label="Steps" value={tab} onValueChange={setTab} items={[
        { value: 'one', label: 'One', content: 'Panel one' },
        { value: 'two', label: 'Two', content: 'Panel two', disabled: true },
        { value: 'three', label: 'Three', content: 'Panel three' },
        { value: 'four', label: 'Four', content: 'Panel four' },
      ]} />
      <Pagination label="Pages" page={page} pageCount={3} onPageChange={setPage} />
      <output data-controlled>{name} {interval} {tab} {page}</output>
    </section>
  );
}

function Overlays() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [row, setRow] = useState(true);
  const [closed, setClosed] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const opener = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <section aria-label="Overlays">
      <h2 ref={heading} tabIndex={-1}>Results</h2>
      {row && <Button onClick={event => { opener.current = event.currentTarget; setOpen(true); }}>Inspect</Button>}
      <Dialog title="Site" open={open} opener={opener} fallback={heading}
        onClose={() => { setOpen(false); setClosed(closed + 1); }}
        actions={<><Button onClick={() => setRow(false)}>Remove row</Button><Button onClick={() => setOpen(false)}>Save</Button></>}>
        <Tooltip text="Nested help"><Button>Help</Button></Tooltip>
      </Dialog>
      <Button onClick={event => { opener.current = event.currentTarget; setMounted(true); }}>Mount</Button>
      {mounted && <Dialog title="Mounted" open opener={opener} onClose={() => setMounted(false)}
        actions={<Button onClick={() => setMounted(false)}>Unmount</Button>} />}
      <Tooltip text={`Rendered ${count}`}><Button onClick={() => setCount(count + 1)}>Count</Button></Tooltip>
      <Button onClick={() => setMessage('Saved.')}>Notify</Button>
      <Toast message={message} onDismiss={() => setMessage(null)} />
      <output data-closed>{closed}</output>
    </section>
  );
}

const rows = ['a', 'b', 'c', 'd'];
function Selection() {
  const [shown, setShown] = useState(rows);
  const selection = useTableSelection(shown);
  return (
    <section aria-label="Selection">
      <Checkbox label="All rows" {...selection.all} />
      {shown.map(id => <Checkbox key={id} label={`Row ${id}`} {...selection.row(id)} />)}
      <Button onClick={() => setShown(rows.slice(1))}>Remove row a</Button>
      <output data-selected>{selection.selected.join()}</output>
    </section>
  );
}

/** A server that answers slowly and does not stop an old request. */
function ServerSearch() {
  const [options, setOptions] = useState<ComboboxOption[]>([]);
  const [status, setStatus] = useState<'ready' | 'loading' | 'error'>('ready');
  const [value, setValue] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  function search(query: string, signal: AbortSignal) {
    setStatus('loading');
    setTimeout(() => {
      setLog(log => [...log, `${query}:${signal.aborted ? 'aborted' : 'used'}`]);
      if (signal.aborted) return;
      setStatus(query === 'fail' ? 'error' : 'ready');
      setOptions(query === 'fail' ? [] : ['07', '08'].map(number => ({ value: `${query}-${number}`, label: `${query} ${number}` })));
    }, 200);
  }
  return (
    <section aria-label="Server search">
      <Combobox label="Site on the server" options={options} status={status} value={value} onQuery={search}
        onValueChange={option => { if (!option?.value.endsWith('08')) setValue(option?.value ?? null); }} />
      <output data-search>{String(value)} {log.join(' ')}</output>
    </section>
  );
}

const start = Date.UTC(2026, 0, 15, 10);
const samples = [32, 84, 91].map((value, minute) => ({ atMs: start + minute * 60_000, value }));
const charts = {
  complete: { label: 'Delay', unit: 'ms', samples },
  reversed: { label: 'Delay', unit: 'ms', samples: [...samples].reverse() },
};

function Chart() {
  const [selectedAt, setSelectedAt] = useState<number | null>(null);
  const [model, setModel] = useState<keyof typeof charts>('complete');
  const [error, setError] = useState('');
  return (
    <section aria-label="Chart">
      {/* The owner does not accept the first reading. */}
      <Trend model={charts[model]} selectedAt={selectedAt} onError={error => setError(error.message)}
        onSelect={({ atMs }) => { if (atMs !== start) setSelectedAt(atMs); }} />
      <Button onClick={() => setSelectedAt(null)}>Follow the newest</Button>
      <Button onClick={() => setModel('reversed')}>Reverse the samples</Button>
      <output data-chart>{selectedAt === null ? 'newest' : (selectedAt - start) / 60_000} {error}</output>
    </section>
  );
}

const minute = 60_000;
const time = (range: TimeRange | null) => range
  ? [range.startMs, range.endMs].map(atMs => new Date(atMs).toISOString().slice(11, 16)).join('-') : 'none';

/** Evidence arrives while the operator looks at the page. */
function Clock() {
  const [now, setNow] = useState(start);
  const [range, setRange] = useState<TimeRange | null>({ startMs: start - 60 * minute, endMs: start });
  const [calls, setCalls] = useState<string[]>([]);
  const [, render] = useState(0);
  const hear = (name: string) => (range: TimeRange | null) => setCalls(calls => [...calls, `${name}:${time(range)}`]);
  const fixed = { startMs: start - 60 * minute, endMs: start };
  return (
    <section aria-label="Clock">
      <TimeRangeField label="Accepts" nowMs={now} value={range} onValueChange={range => { setRange(range); hear('accepts')(range); }} />
      <TimeRangeField label="Refuses" nowMs={now} value={fixed} onValueChange={hear('refuses')} />
      <TimeRangeField label="Free" nowMs={now} defaultValue={fixed} onValueChange={hear('free')} messages={{ apply: 'Apply' }} />
      <Button onClick={() => setNow(now + 5 * minute)}>New reading</Button>
      <Button onClick={() => { setNow(now + 5 * minute); setRange({ startMs: start - 30 * minute, endMs: start }); }}>New reading and range</Button>
      <Button onClick={() => render(count => count + 1)}>Render</Button>
      <output data-owner>{time(range)}</output>
      <output data-calls>{calls.join(' ')}</output>
    </section>
  );
}

function Searches() {
  const [text, setText] = useState('west');
  const [found, setFound] = useState<string[]>([]);
  return (
    <section aria-label="Searches">
      <SearchField label="Default" landmark="Default" defaultValue="west" onSearch={query => setFound([...found, `default:${query}`])} />
      <SearchField label="Owned" landmark="Owned" value={text} onChange={event => setText(event.target.value)}
        onSearch={query => setFound([...found, `owned:${query}`])} />
      <output data-text>{text}</output>
      <output data-found>{found.join(' ')}</output>
    </section>
  );
}

const sites = [{ value: 'north', label: 'North' }, { value: 'west', label: 'West' }, { value: 'east', label: 'East' }];

/** A live page renders many times, and its objects are new each time. */
function Live() {
  const [ticks, setTicks] = useState(0);
  const [site, setSite] = useState('none');
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTicks(ticks => ticks + 1), 50);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <section aria-label="Live">
      <Combobox label="Live options" options={sites.map(site => ({ ...site }))} onValueChange={option => setSite(option?.value ?? 'none')} />
      <Combobox label="Live messages" options={sites} messages={{ empty: 'None' }} onValueChange={option => setSite(option?.value ?? 'none')} />
      <Button onClick={() => setRunning(!running)}>Toggle live</Button>
      <output data-ticks>{ticks}</output>
      <output data-site>{site}</output>
    </section>
  );
}

function Triggers() {
  const [result, setResult] = useState('');
  return (
    <section aria-label="Triggers">
      <Menu trigger={<Tooltip text="Commands for this site"><IconButton label="Actions">…</IconButton></Tooltip>}>
        <MenuItem onClick={() => setResult('Acknowledged')}>Acknowledge</MenuItem>
      </Menu>
      <output data-result>{result}</output>
    </section>
  );
}

function Parts() {
  const [data, setData] = useState('');
  return (
    <section aria-label="Parts">
      <form id="parts" onSubmit={event => { event.preventDefault(); setData([...new FormData(event.currentTarget)].map(entry => entry.join('=')).join('&')); }}>
        <Combobox label="Disabled site" name="disabled" options={sites} defaultValue="north" disabled />
        <Button type="submit">Send parts</Button>
        <Button type="reset">Reset parts</Button>
      </form>
      <Combobox label="Outside site" name="outside" form="parts" options={sites} defaultValue="west" />
      <output data-parts>{data}</output>
    </section>
  );
}

/** The page removes its rows during a reset, gives a name later, and changes what the form needs. React also resets a form after its action. */
function Resets() {
  const [shown, setShown] = useState(true);
  const [named, setNamed] = useState(false);
  const [needed, setNeeded] = useState(true);
  const [held, setHeld] = useState<readonly string[]>(['a']);
  const [calls, setCalls] = useState<string[]>([]);
  const form = useRef<HTMLFormElement>(null);
  const hear = (name: string) => setCalls(calls => [...calls, name]);
  const free = useTableSelection(rows, { defaultSelected: ['b'], onSelectedChange: ids => hear(ids.join('')) });
  const owned = useTableSelection(rows, { selected: held, onSelectedChange: setHeld });
  return (
    <section aria-label="Resets">
      <form ref={form} action={() => hear('sent')} onReset={event => { if (!named) event.stopPropagation(); setShown(false); }}>
        {shown && rows.map(id => <Checkbox key={id} label={`Free ${id}`} {...free.row(id)} />)}
        {rows.map(id => <Checkbox key={id} label={`Held ${id}`} {...owned.row(id)} />)}
        <Combobox label="Late site" name={named ? 'site' : undefined} options={sites} />
        <TimeRangeField label="Needed range" nowMs={start} required={needed} />
        <Button type="reset">Reset all</Button>
      </form>
      <Button onClick={() => setShown(!shown)}>Change the rows</Button>
      <Button onClick={() => setNamed(true)}>Give a name</Button>
      <Button onClick={() => { flushSync(() => setNeeded(false)); form.current!.requestSubmit(); }}>Send without a range</Button>
      <output data-resets>{calls.join(' ')}</output>
    </section>
  );
}

/** The owner does not close the dialog, or opens it again immediately. */
function Owners() {
  const [kept, setKept] = useState(false);
  const [again, setAgain] = useState(false);
  const [closes, setCloses] = useState(0);
  const opener = useRef<HTMLElement>(null);
  return (
    <section aria-label="Owners">
      <Button onClick={event => { opener.current = event.currentTarget; setKept(true); }}>Keep open</Button>
      <Button onClick={event => { opener.current = event.currentTarget; setAgain(true); }}>Open again</Button>
      <Dialog title="Kept" open={kept} opener={opener} onClose={() => { setCloses(closes + 1); if (closes > 0) setKept(false); }} />
      <Dialog title="Again" open={again} opener={opener} onClose={() => setAgain(false)}
        actions={<Button onClick={() => { setAgain(false); setTimeout(() => setAgain(true)); }}>Continue</Button>} />
      <output data-closes>{closes}</output>
    </section>
  );
}

/** React keeps the state of a hidden view and disconnects its effects. */
function Views() {
  const [shown, setShown] = useState(true);
  const [open, setOpen] = useState<'dialog' | 'drawer' | null>(null);
  const [closes, setCloses] = useState(0);
  const [now, setNow] = useState(start);
  const opener = useRef<HTMLElement>(null);
  const show = (name: 'dialog' | 'drawer') => (event: { currentTarget: HTMLElement }) => { opener.current = event.currentTarget; setOpen(name); };
  const close = () => { setOpen(null); setCloses(closes + 1); };
  const leave = <Button onClick={() => setShown(false)}>Leave</Button>;
  return (
    <section aria-label="Views">
      <Button onClick={() => { setShown(!shown); setNow(now + 5 * minute); }}>Change view</Button>
      <Activity mode={shown ? 'visible' : 'hidden'}>
        <form aria-label="View">
          {/* The answer of a server search can miss the first site. */}
          <Combobox label="View site" name="view" options={now > start ? sites.slice(1) : sites} defaultValue="north" />
          <TimeRangeField label="View range" nowMs={now} defaultValue={{ startMs: start - 60 * minute, endMs: start }} />
          <Button type="reset">Reset view</Button>
        </form>
        <Button onClick={show('dialog')}>Open dialog</Button>
        <Button onClick={show('drawer')}>Open drawer</Button>
        <Dialog title="View dialog" open={open === 'dialog'} opener={opener} onClose={close} actions={leave} />
        <Drawer title="View drawer" open={open === 'drawer'} opener={opener} onClose={close} actions={leave} />
      </Activity>
      <output data-view-closes>{closes}</output>
    </section>
  );
}

function SlowPages() {
  const [page, setPage] = useState(1);
  return (
    <section aria-label="Slow pages">
      <Pagination label="Slow" nextLabel="Next slow page" page={page} pageCount={2} onPageChange={page => setTimeout(() => setPage(page), 300)} />
      <TextField label="Note for later" />
    </section>
  );
}

/** States that the examples do not show. tests/react.spec.ts uses this page. */
export function Checks() {
  return <><h1>Contract checks</h1><Refs /><Report /><Controlled /><Overlays /><Selection /><ServerSearch /><Chart />
    <Clock /><Searches /><Live /><Triggers /><Parts /><Resets /><Owners /><Views /><SlowPages /></>;
}
