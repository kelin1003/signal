import {
  Badge, Button, Card, Checkbox, Combobox, Dialog, Field, IconButton, MenuItem, Metric, Notice, Pagination, Progress, RadioGroup,
  SortHeader, Status, Switch, Table, Tabs, TextField, TimeRangeField, useTableSelection,
} from '@signal/react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

const html = (node: ReactNode) => renderToStaticMarkup(node);

describe('native elements', () => {
  it('gives a button a safe type, and joins its class', () => {
    expect(html(<Button className="save" data-test="1">Save</Button>))
      .toBe('<button data-test="1" type="button" class="sg-button save">Save</button>');
    expect(html(<Button type="submit" variant="primary" size="small">Save</Button>))
      .toBe('<button type="submit" class="sg-button" data-variant="primary" data-size="small">Save</button>');
  });

  it('keeps a busy button in the tab order', () => {
    const busy = html(<Button busy>Save</Button>);
    expect(busy).toContain('aria-busy="true"');
    expect(busy).toContain('aria-disabled="true"');
    expect(busy).not.toMatch(/ disabled/);
  });

  it('leaves out the group of a time range without presets', () => {
    expect(html(<TimeRangeField label="Period" nowMs={0} />)).toContain('role="group"');
    expect(html(<TimeRangeField label="Period" nowMs={0} presets={[]} />)).not.toContain('role="group"');
  });

  it('names an icon button', () => {
    expect(html(<IconButton label="Refresh">x</IconButton>))
      .toBe('<button aria-label="Refresh" type="button" class="sg-button sg-icon-button">x</button>');
  });

  it('chooses the element from href', () => {
    expect(html(<Card>North 07</Card>)).toBe('<div class="sg-card">North 07</div>');
    expect(html(<Card href="#north" inset="none">North 07</Card>)).toBe('<a href="#north" class="sg-card" data-inset="none">North 07</a>');
    expect(html(<MenuItem href="#north">Open</MenuItem>)).toBe('<a href="#north" role="menuitem">Open</a>');
    expect(html(<MenuItem>Open</MenuItem>)).toBe('<button type="button" role="menuitem">Open</button>');
  });
});

describe('fields', () => {
  it('connects the label and keeps the description of the caller', () => {
    expect(html(<TextField id="name" label="Name" help="Short" aria-describedby="note" />)).toBe(
      '<div class="sg-field"><label for="name">Name</label>'
      + '<input id="name" aria-describedby="name-text note" type="text" class="sg-input sg-text-input"/>'
      + '<small id="name-text">Short</small></div>');
  });

  it('replaces the help with the error', () => {
    const field = html(<TextField label="Name" help="Short" error="Enter a name." />);
    expect(field).toContain('aria-invalid="true"');
    expect(field).toContain('>Enter a name.</small>');
    expect(field).not.toContain('Short');
  });

  it('has no description without text', () => {
    expect(html(<Field label="Limit" controlId="limit">{control => <input {...control} />}</Field>))
      .toBe('<div class="sg-field"><label for="limit">Limit</label><input id="limit"/></div>');
  });

  it('hides the label element and keeps the name', () => {
    expect(html(<TextField id="site" label="Site" hideLabel />)).toContain('<label for="site" class="sg-visually-hidden">Site</label>');
    expect(html(<Combobox id="site" label="Site" hideLabel options={[]} />)).toContain('<label for="site" class="sg-visually-hidden">Site</label>');
  });

  it('gives one name to each field of a time range, and only when the caller supplies it', () => {
    expect(html(<TimeRangeField label="Period" nowMs={0} />)).not.toMatch(/ name=/);
    const named = html(<TimeRangeField label="Period" nowMs={0} startName="from" endName="to" required />);
    expect([...named.matchAll(/ name="([^"]+)"/g)].map(match => match[1])).toEqual(['from', 'to']);
    expect(named.match(/ required=""/g)).toHaveLength(2);
  });

  it('gives the help of a time range to the group, and the error to its two fields', () => {
    const help = html(<TimeRangeField id="period" label="Period" nowMs={0} help="In UTC" aria-describedby="note" />);
    expect(help).toMatch(/^<fieldset id="period" aria-describedby="period-text note" /);
    expect(help).toContain('<small id="period-text">In UTC</small></fieldset>');
    expect(help).not.toContain('aria-invalid');
    const error = html(<TimeRangeField id="period" label="Period" nowMs={0} help="In UTC" error="Select a shorter period." />);
    expect(error.match(/<input [^>]*aria-describedby="period-text" aria-invalid="true"/g)).toHaveLength(2);
    expect(error).toContain('<small id="period-text">Select a shorter period.</small></fieldset>');
    expect(error).not.toMatch(/<fieldset [^>]*aria-describedby/);
  });

  it('connects each input of a group to a form with an id', () => {
    const inputs = (text: string) => text.match(/<input [^>]*form="report"/g);
    expect(inputs(html(<TimeRangeField label="Period" nowMs={0} form="report" />))).toHaveLength(2);
    expect(inputs(html(<RadioGroup label="Interval" form="report" options={[{ value: 'hour', label: 'Hour' }]} />))).toHaveLength(1);
  });

  it('puts the first value of a combobox in the form', () => {
    const options = [{ value: 'north', label: 'North 07' }];
    expect(html(<Combobox label="Site" name="site" options={options} />)).toContain('type="hidden" name="site" value=""');
    expect(html(<Combobox label="Site" name="site" options={options} defaultValue="north" />)).toContain('name="site" value="north"');
    expect(html(<Combobox label="Site" name="site" options={options} value="north" />)).toContain('name="site" value="north"');
  });

  it('checks the default option', () => {
    const group = html(<RadioGroup label="Interval" name="interval" defaultValue="shift"
      options={[{ value: 'hour', label: 'Hour' }, { value: 'shift', label: 'Shift' }]} />);
    expect(group.match(/checked=""/g)).toHaveLength(1);
    expect(group).toMatch(/checked="" value="shift"/);
  });
});

describe('choices', () => {
  it('connects the help to the input', () => {
    expect(html(<Checkbox id="raw" label="Raw readings" help="From 10:00 UTC" aria-describedby="note" />)).toBe(
      '<div class="sg-choice"><label class="sg-checkbox"><input id="raw" aria-describedby="raw-text note" type="checkbox"/> Raw readings</label>'
      + '<small id="raw-text">From 10:00 UTC</small></div>');
  });

  it('replaces the help with the error', () => {
    const toggle = html(<Switch label="Sound" help="For critical alarms" error="The setting was not saved." />);
    expect(toggle).toMatch(/<input [^>]*aria-describedby="([^"]+)" aria-invalid="true"[^>]*>.*<small id="\1">The setting was not saved\.</);
    expect(toggle).not.toContain('For critical alarms');
  });

  it('gives the error of a set to the group and not to each option', () => {
    const group = html(<RadioGroup id="interval" label="Interval" error="Select an interval." className="wide"
      options={[{ value: 'hour', label: 'Hour' }]} />);
    expect(group).toMatch(/^<fieldset id="interval" aria-describedby="interval-text" aria-invalid="true" role="radiogroup" class="sg-choice wide"><legend>/);
    expect(group).toContain('<small id="interval-text">Select an interval.</small></fieldset>');
    expect(group.match(/aria-invalid/g)).toHaveLength(1);
  });
});

describe('evidence', () => {
  it('never shows a missing value as zero', () => {
    expect(html(<Badge value={null} />)).toBe('<span class="sg-badge">Missing</span>');
    expect(html(<Badge value={0} />)).toBe('<span class="sg-badge">0</span>');
    expect(html(<Metric label="Latency" value={null} unit="ms" time="10:05 UTC" />)).toContain('<bdi>Missing</bdi>');
    expect(html(<Metric label="Latency" value={0} unit="ms" time="10:05 UTC" />)).toContain('<bdi>0 ms</bdi>');
    expect(html(<Metric label="Latency" value={NaN} unit="ms" time="10:05 UTC" />)).toContain('<bdi>Missing</bdi>');
    expect(html(<Progress label="Report" value={0} />)).toContain('<progress value="0" max="100">0%</progress>');
  });

  it('gives an indeterminate progress element for an unknown value', () => {
    const progress = html(<Progress label="Report" value={null} missing="Not known" />);
    expect(progress).toBe('<label class="sg-progress">Report · Not known<progress max="100">Not known</progress></label>');
  });

  it('uses the locale', () => {
    expect(html(<Badge value={1234.5} locale="de-DE" />)).toContain('1.234,5');
  });

  it('passes the state and does not calculate one', () => {
    expect(html(<Status state="stale">Stale</Status>)).toBe('<span class="sg-status" data-state="stale">Stale</span>');
    expect(html(<Status>New</Status>)).toBe('<span class="sg-status">New</span>');
    expect(html(<Notice tone="warning">Check</Notice>)).toBe('<div class="sg-notice" data-tone="warning">Check</div>');
  });
});

describe('structure', () => {
  it('sets aria-sort only on the sorted column', () => {
    const table = html(<Table caption="Sites"><thead><tr>
      <SortHeader direction="ascending" onSort={() => {}}>Site</SortHeader><SortHeader onSort={() => {}}>Latency</SortHeader>
    </tr></thead></Table>);
    expect(table.match(/aria-sort/g)).toHaveLength(1);
    expect(table).toContain('<caption>Sites</caption>');
  });

  it('selects the first available tab when the wanted tab is disabled', () => {
    const tabs = html(<Tabs label="Incident" defaultValue="changes" items={[
      { value: 'events', label: 'Events', content: 'One' }, { value: 'changes', label: 'Changes', content: 'Two', disabled: true },
    ]} />);
    expect(tabs).toMatch(/aria-selected="true" tabindex="0"[^>]*>Events/);
    expect(tabs).toMatch(/hidden="">Two/);
  });

  it('shows the neighbors of the current page in a long list', () => {
    const pages = html(<Pagination label="Events" page={10} pageCount={20} onPageChange={() => {}} />);
    expect([...pages.matchAll(/Page (\d+)/g)].map(match => Number(match[1]))).toEqual([1, 9, 10, 11, 20]);
    expect(pages.match(/…/g)).toHaveLength(2);
  });

  it('renders a closed dialog, because only a script can make it modal', () => {
    const dialog = html(<Dialog title="Details" open onClose={() => {}} opener={{ current: null }}>Text</Dialog>);
    expect(dialog).not.toMatch(/<dialog[^>]* open/);
    expect(dialog).toMatch(/class="sg-dialog" aria-labelledby="([^"]+)"><h2 id="\1" tabindex="-1">Details/);
  });

  it('leaves a selected row that is not in the table out of the list', () => {
    function Rows() {
      const { selected, all } = useTableSelection(['a', 'b'], { defaultSelected: ['b', 'hidden'] });
      return <>{selected.join()} {String(all.checked)}</>;
    }
    expect(html(<Rows />)).toBe('b false');
  });
});
