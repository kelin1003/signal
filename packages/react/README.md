# Signal React

Typed React 19 components for the markup that `@signal/ui` documents. The package has no styles and no rules for network data. It renders the classes and attributes of the catalogue, and it calls the helpers of `@signal/ui` for behavior. All components are experimental.

## Install

Install React 19, and the same version of `@signal/react` and `@signal/ui`. No Signal package is in a public registry, so install the local archives. For TypeScript, also install `@types/react` 19 and `@types/react-dom` 19. Import the styles one time, in the entry point of your application.

```tsx
import '@signal/ui/styles.css';
```

## First screen

```tsx
import { Button, Metric, Notice } from '@signal/react';

export function Site() {
  return (
    <main>
      <h1>North 07</h1>
      <Notice state="stale">The feed sends no readings. Check the monitoring feed.</Notice>
      <Metric label="Last known latency" value={88} unit="ms" time="Last reading 10:05 UTC" state="stale" />
      <Button variant="primary" onClick={() => location.reload()}>Read again</Button>
    </main>
  );
}
```

`examples/` in the source has one file for each component.

The [documentation](https://kelin1003.github.io/signal/components.html) has the properties of each component.

## Conventions

- `variant` is the emphasis of an action. `size` is the size of a control. `label` is the visible or the accessible name. `help` and `error` are the text of a field, a time range, a checkbox, a switch or a set of options, and an error replaces the help.
- `state` is a `NetworkState` that your rules decided. `tone` is for a message that is not a network state. `Status` and `Notice` accept only one of them. `severity` is the rank of an alarm. Signal does not calculate health.
- `Metric`, `Badge` and `Progress` accept `null` for a missing value and show "Missing". They never show zero for it. Change the text with `missing` and the number format with `locale`.
- Each component passes `ref`, `className`, event handlers and native attributes to its main native element. For a field, this is the control. For a dialog, it is the `dialog` element.
- `onChange` on a field is the native event. A component that reports a value has `onValueChange`. Use `value` when your state holds the value, or `defaultValue` when it does not.
- `Button` has `type="button"`. Set `type="submit"` for the button that sends a form.
- A `busy` button keeps focus and ignores activation. A `disabled` button cannot have focus.
- `Dialog` and `Drawer` need `opener`, because Safari does not focus a button that a pointer activates. Set `fallback` when the opener can disappear.
- `Dialog` and `Drawer` call `onClose` after the operator closes them. Set `open` to false there. When `open` stays true, they open again.
- `Toast` stays in the page, so that a screen reader finds its message. Set `message` to null to hide it.
- `TimeRangeField` also calls `onValueChange` when a new `nowMs` moves the active preset. To put the range in form data, set `startName` and `endName`. A typed range with a problem blocks the form.
- `Combobox` and `TimeRangeField` show the problems that they find. An `error` that you give to them stays until you remove it.
- A form reset does not change your state, and no component reports it then. Set the state again in `onReset` of the form. React also resets a form after its `action` function, and `onReset` runs then too.
- Without `value`, `checked` or `selected`, a form reset returns each component to its first value. `Combobox`, `TimeRangeField` and `useTableSelection` also report it.
- In a hidden `<Activity>`, `Combobox`, `TimeRangeField` and `useTableSelection` do not follow a form reset, and a time that nobody applied is lost. Hold the value in your state when the operator can come back to the view.
- `hideLabel` and `hideCaption` keep a name for screen readers only. Use them only when a sighted operator sees the purpose in another way.
- `Popover`, `Menu` and `Tooltip` add attributes to the control that you supply. Use `Button`, `IconButton`, or a component that passes all its properties to a native control. For a menu button with a tooltip, put the tooltip in the trigger: `<Menu trigger={<Tooltip text="…"><IconButton label="…">…</IconButton></Tooltip>}>`.
- For a router, add `onClick` to the items of `Breadcrumbs` and `SideNavigation`. Keep the correct `href`.

A wrong use does not compile. Examples are an `IconButton` without `label`, a field without `label`, a `Table` without `caption` and a `Dialog` without `title`.

## Charts

The charts have their own entries, so the root entry does not load them. Each import registers its custom element in a browser.

```tsx
import { Trend } from '@signal/react/trend';
import { Topology } from '@signal/react/topology';
```

Keep the same `model` object while the data stays the same, for example with `useMemo`. Put a caption and a table or a list with the same data next to the chart.

To use `<sg-trend>` and `<sg-topology>` in JSX without these components, import the element types:

```tsx
import '@signal/ui/trend';
import type {} from '@signal/react/jsx';
```

## Hooks

- `SortHeader` is the header of a column that sorts. Give it `direction` and `onSort`, and pass the direction to `sortRows` of `@signal/ui`.
- `useTableSelection(ids, settings)` gives the properties for a native `input` in the header and in each row. Add `aria-label`. Shift changes a range. Supply the ids of the rows that the table lists now. A row that a filter removes keeps its selection, but `selected` does not contain it, so an action cannot change a row that the operator does not see. Keep the `ref` of the properties, because it finds the form.
- `useRowWindow({ count, rowHeight })` gives the rows to render for a long table. All rows must have the same height. A focused control loses focus when its row leaves the window.

## Server rendering

The components render on a server and use no browser object during render. Files with hooks or event handlers start with `'use client'`. In a framework with server components, use a component that takes a function, such as `Field`, in a client file.

These parts need the script in the browser:

- `Dialog` and `Drawer` are closed in the server markup, also with `open`.
- `EventLog`, `Trend` and `Topology` are empty in the server markup. Supply the same evidence as text or as a table.
- `TimeRangeField` shows its range after the script runs.
- The copy button of `CodeBlock` is hidden until the script runs.

Numbers use the locale "en" when you do not set `locale`, so the server and the browser agree. A strict `style-src` policy blocks a `style` attribute in server markup. No component uses one, but the row window example does.

## Components

- Actions: `Button`, `LinkButton`, `IconButton`, `ButtonGroup`
- Forms: `Field`, `TextField`, `TextArea`, `SelectField`, `Checkbox`, `RadioGroup`, `Switch`, `SearchField`, `Combobox`, `TimeRangeField`
- Feedback: `Status`, `Severity`, `Badge`, `Notice`, `Toast`, `EmptyState`, `Progress`, `Skeleton`, `Spinner`
- Data: `Metric`, `Table`, `SortHeader`, `TableScroll`, `EventLog`, `Trend`, `Topology`
- Navigation: `Tabs`, `Breadcrumbs`, `Pagination`, `SideNavigation`
- Overlays: `Dialog`, `Drawer`, `Tooltip`, `Popover`, `Menu`, `MenuItem`
- Content: `Card`, `Disclosure`, `CodeBlock`, `VisuallyHidden`
