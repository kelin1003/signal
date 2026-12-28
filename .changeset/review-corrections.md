---
"@signal/ui": minor
"@signal/react": minor
"@signal/tools": minor
---

Correct the packages after a review.

Changes that need work in a consumer:

- Toast: keep `.sg-toast` in the page without the `hidden` attribute. Write text in its `role="status"` element to show it, and empty the element to hide it. A toast with `hidden` continues to work, but a screen reader can miss its message.
- `signal migrate --write` does not replace names without the prefix `sg-`, because a product can use the same names. The command lists them. Add `--unprefixed` to replace them.
- `signal check` and `signal migrate` return 2 for a directory without supported files.
- `@signal/react` and `@signal/tools` accept only the `@signal/ui` version of the same minor release. Install the three packages together.
- `TimeRangeField` does not give its fields the names `start` and `end`. Set `startName` and `endName` when a form reads them.
- A Time Range stops its form when a typed range has a problem, or when it is `required` and empty. Before, only Apply checked the range.
- In HTML, give the fieldset of radio buttons the class `sg-choice` and `role="radiogroup"`. `RadioGroup` in React does this, so a test finds it with the role `radiogroup` and not `group`.
- `Checkbox` and `Switch` in React are in a `div` with the class `sg-choice`. Change a layout rule that expects the `label` as a direct child.
- `onSelectedChange` of `useTableSelection` also gives the ids of rows that a filter removed. For an action, use `selected`, which has only the rows in the table.
- A form reset does not change a `value` that your state holds. `Combobox` and `TimeRangeField` do not report their first value then. Set your state in `onReset` of the form.
- Without `selected`, a form reset returns `useTableSelection` to its first selection and runs `onSelectedChange`. Keep the `ref` of its properties on each checkbox.
- A link without a class in a notice has the color of the notice.

Forms:

- `Checkbox`, `Switch`, `RadioGroup` and `TimeRangeField` have `help` and `error`. In HTML, put one choice and its `small` element in a `div` with the class `sg-choice`. For a Time Range, put the `small` element at the end of the fieldset.
- A form always gets the option that a React `Combobox` shows. Before, a later render could restore the first value.
- `Combobox` and Time Range keep an `aria-invalid` of the application when their own error ends.
- After a form reset, the next line of a script reads the first value of a Combobox and a Time Range. Before, it read the old value. A value that the script sets in the next line stays.
- `bindCombobox`, `bindTimeRange` and `bindTableSelection` have the setting `keepOnReset`, for a page that holds the value. A form reset then keeps the value and gives no report.
- `RadioGroup` and `TimeRangeField` pass `form` to their inputs.
- `bindTimeRange` starts with the times in the two fields when the settings have no `value` and no preset is active. Before, it cleared them.
- A Time Range follows a change of `required`. New evidence or a new limit ends an error that is not true any more, and a new limit or language changes its text. The form does not accept a part of a date.
- Preset buttons can change: call `update` after it. In React, a new `presets` list does not remove the text of the operator.
- In the markup of Text Input and Text Area, the help is next to the label and not in it, so a screen reader does not read it as a part of the name.
- The documentation has a page about forms, with one complete form in HTML and in React.

Table:

- A row that a filter removes keeps its selection in React, as in HTML. In Firefox, Shift+Space selects a range also in React.

Themes:

- `checkTheme` also compares `major` with each other state. The minimum is 8 next to danger and warning, and 20 for the other states.

Dialogs:

- `openDialog` does not take the focus back from a control that received it after the close. When the same dialog opens again at once, the focus returns to the new opener.

React:

- `TimeRangeField` calls `onValueChange` when a new `nowMs` moves the active preset. When the owner keeps a different `value`, the field shows the value of the owner.
- The clear button of `SearchField` clears a default value and a controlled value, and runs `onChange`.
- `Dialog` and `Drawer` call `onClose` only after the operator closes them. When `open` stays true, they open again.
- `Dialog`, `Drawer`, `Combobox` and `TimeRangeField` work in `<Activity>`. An open dialog in a hidden view does not block the page. A form reset does not reach a hidden view.
- A `Tooltip` can be in the trigger of a `Menu` or a `Popover`. The opposite order gives an error with the correction.
- `Combobox` passes `disabled` and `form` to its form value. New `messages` alone do not change an open list.
- `Pagination` does not take the focus from a different control.
- `@types/react` is an optional peer dependency, so a strict package manager finds the types.

Tools:

- A fallback, such as `var(--display, serif)`, does not hide a deprecated variable any more.
- A file that is not UTF-8 stays as it is, and the command names it.
- An icon button can have its name in `sg-visually-hidden` text.
- Values with template syntax are not reported.

Each package contains its changelog. An archive from a checkout with pending changes has a preview version, such as `0.2.0-next.g1a2b3c4`.
