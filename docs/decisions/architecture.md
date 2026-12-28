# Signal architecture decisions

Each record gives the context, the decision and the condition to examine it again. Records 001 to 009 describe the
local 0.1 preview, and records 010 to 021 describe 0.2. Preserve the reasoning here when a later decision supersedes one.
The maintainer in [CODEOWNERS](../../.github/CODEOWNERS) accepts a decision. [CONTRIBUTING.md](../../CONTRIBUTING.md)
tells how to propose one.

| Record | Status |
| --- | --- |
| 001 · Native controls and one custom element | In force. 018 adds a second element. |
| 002 · Shared evidence, independent views | In force. 012 moves the state language into the library. |
| 003 · One package and a public record | Superseded by 014 and 015 for the number of packages. |
| 004 · Design handoff | Superseded by 010 for the token files and the checks. |
| 005 · Folio documentation | In force. 010 changes the source of the theme, and 020 removes the visual studies. |
| 006 · Folio across interactive hosts | In force. 010 changes the source of the theme. |
| 007 · Public opt-in theme | In force. |
| 008 · Signal Operations | In force. |
| 009 · Documentation as a consumer | In force. |
| 010 · Token levels, and a theme as data | In force. |
| 011 · Color is for state, interaction is ink | In force. The maintainer approved the colors on 26 December 2026. |
| 012 · One language for states and severities | In force. |
| 013 · One style file for each family | In force. |
| 014 · A typed React package | In force. |
| 015 · Checks for consumers | In force. |
| 016 · Overlays in the top layer | In force. |
| 017 · Difficult controls stay native markup | In force. |
| 018 · A small topology map | In force. |
| 019 · Long tables without a data grid | In force. |
| 020 · Example themes instead of design studies | In force. The maintainer approved the colors on 27 December 2026. |
| 021 · One owner for each value | In force. |

## 001 · Native controls and one custom element

A labelled field, sortable table and modal already have browser semantics. Signal supplies namespaced styles and small helpers. The trend benefits from encapsulating SVG rendering, resize observation and selection, so it owns an autonomous custom element. An explicit browser entry keeps the package root safe to import when generating HTML.

Light DOM keeps native relationships inspectable. Cascade layers make overrides easy, so an unlayered host rule can override a component. Scope application rules narrowly and test the actual hosts. Revisit Shadow DOM for demonstrated collisions, or Lit if maintaining several reactive renderers becomes expensive.

## 002 · Shared evidence, independent views

The private incident model normalizes minute samples and derives the incident history, freshness and simulated check. Each host chooses its presentation. A clock tick extends the requested interval with nulls and preserves historical observations. The warning stays open through the first recovery observation.

The console passes a model property to a registered element in React 19. The report writes headings, numbers, observation timestamps, decisions and a table into the HTML at build time. Its module progressively adds the same SVG. A selected minute is local chart state. The chart has no network access. The one-series plot uses direct SVG paths because straight segments and gaps require little machinery. Revisit D3 scales if additional axes or more complex scales become necessary.

## 003 · One package and a public record

_Superseded by 014 and 015 for the number of packages._

Ship styles, optional chart registration, types, catalogue and Custom Elements Manifest together. Only the UI package has a consumer version. Maintain one compatibility fixture per host using the packed artifact. A separate token release would make sense if a consumer requires an independent release cycle.

Native patterns require documentation beyond a custom element manifest. Storybook serves interactive examples and failure cases. The homepage links into the stories. Build output under `dist/storybook/manifests/` and `services/core/docgen/` provides discovery alongside the stable package metadata. A custom MCP service would duplicate this path without a demonstrated gap.

## 004 · Design handoff

_Superseded by 010 for the token files and the checks._

Git owns semantic aliases. The source uses a subset of DTCG 2025.10 with opaque sRGB colors and aliases. Style Dictionary resolves references. The build checks both themes, important text pairs, graphic colors and control edges. Font, dimensions, density and motion are CSS foundations in the token build. The design is original. No external design file or credentials are required.

For a future Figma review, map the semantic key `sg.warning` to a color variable named `sg/warning` with light and dark modes, and bind the status and notice text to that variable. Compare both modes against `tokens/dist/colors.json`. Inspect the relevant selection through an approved connection, review a Git diff of the affected aliases and run the token and browser checks. Never treat a single selected mode as a complete collection export.

## 005 · Folio documentation

Folio is the default documentation design. Its serif headings, geometric artwork and warm light and dark palettes belong to the documentation site. Keep operational status and chart semantics in the shared UI library. The console, report and Storybook retain their existing themes.

Keep links relative so the site works under a path prefix.

## 006 · Folio across interactive hosts

Extend decision 005 to the console and Storybook. Both opt into the same Folio aliases as the documentation homepage. The manager follows the preview theme. Keep the semantic state colors and tabular figures from the UI package, and use serif type for headings. The report, maintenance example and package defaults remain independent. The token build checks contrast for both Folio modes.

## 007 · Public opt-in theme

Consumers install the base stylesheet once and can add `@signal/ui/folio.css` to select the documentation look. `@signal/ui/colors.json` exposes both resolved palettes to documentation and validation tools. The base appearance stays compatible with the shift report. The console's isolated installation must build with no access to the workspace token directory. This replaces copying a theme into its public directory.

## 008 · Signal Operations

Extend 006 and 007 to all hosted examples. The UI stylesheet supplies a native application shell pattern. The product owns destinations, display preferences and the optional North 07 tour. Static reports render navigation and evidence at build time. The hosted planner adds navigation after packaging so consumers can install the starter without any product routes.

The incident minute travels in URLs. Acknowledgements are tab-local simulation receipts, separate from the incident model. The maintenance handover is a fixed shift record. A window draft cannot reschedule work or remove a hold.

## 009 · Documentation as a consumer

The documentation site uses the public Signal shell, navigation, form controls and dialog behavior. Folio owns the editorial grid, artwork, responsive placement and typography of the masthead. Shared CSS compositions cover cards, native disclosures, segmented choices and code blocks. These remain ordinary HTML and do not require additional custom elements. Keep examples readable without clipboard permission or scripts. Test the generated navigation and controls on every page so template changes cannot silently bypass the library.

## 010 · Token levels, and a theme as data

In 0.1 the tokens had one level, and Folio had its own rules in the build. A third look needed a change of the build
script, and the build examined the contrast of text only.

The source now has a reference level (the palette), a system level (roles with a purpose) and a theme level (the roles
that a look changes). A new look is three data files and no code. Each color is one `light-dark()` value and
`data-theme` sets `color-scheme`, so a light region in a dark page is correct in each look. There is no component level,
because a cascade layer already lets a product change one component with a usual rule.

The build stops when a look breaks a rule for contrast, for the distance between two meanings, or for the difference of
two data series with a color vision deficiency. `checkTheme` in `@signal/ui/theme` gives a product the same rules.
The cost is a newer browser range. Examine the levels again when two products need different values for the same role
in one component.

## 011 · Color is for state, interaction is ink

In 0.1 the brand color was also the color of buttons, links and selections. Its CIEDE2000 distance to the success color
was 3.0 in the base look, and its distance to the danger color was 10.9 in Folio. An operator could not separate
a control from a state by color.

Buttons, links and selections now use `--sg-accent`, which is the ink of the look. Focus and data series use blue.
`--sg-brand` and `--sg-art` stay for identity and decoration. The smallest distance from the accent to danger, major, warning
or success is now 20.2, and `pnpm tokens` keeps a minimum of 20. No check compares the accent with `info`, which is the color
of planned work and of the lowest severity.

This decision changed the appearance of each screen, so the maintainer approved the colors, and the screenshot references show them.
A look that wants a colored accent sets `accent` and `on-accent` in its theme files, and the build tells if the color is
too near a state.

## 012 · One language for states and severities

Three hosts had their own table from a state to a color. The tables did not agree, and the report showed the state
`Unknown` in green.

The library now owns the names: `data-state` for health and evidence, and `data-severity` for the perceived severities of
ITU-T X.733. `stateTone` gives the same answer to a program. A state that the library does not know is neutral, never
a success. `stale` and `unknown` are neutral, because old or absent evidence says nothing about health. In a notice they
use the warning tone, because the operator must check the feed. A severity also has a rank sign, so its order does not
depend on color. A product translates the names of its source at its border.

Color alone does not separate two states for each operator. With protanopia, the severities major and minor have almost the
same color in the light mode. The word and the sign give the state, so the build compares the state colors for normal color
vision only.

## 013 · One style file for each family

One stylesheet of 0.1 contained all components, and its low-specificity rules depended on their order in that file.

Each family now has a file that works alone with `tokens.css`. A component that contains another one, such as a combobox with
a field, names the other files in the catalogue field `needs`. The package check compares each element of each component with
only these files and with the complete style sheet. `styles.css` joins all files for a page that needs most of
them. The layers are `signal.tokens`, `signal.themes`, `signal.preferences` and `signal.components`, so a product
overrides with a usual rule and without `!important`. The other side of this choice is that an unlayered reset of the host
also wins. The styling guide shows how to put a reset into a layer.

## 014 · A typed React package

003 kept one package, because each host could write the markup. In practice a wrong variant, a missing label or a wrong
id compiled without a message.

`@signal/react` gives typed components that write the documented markup. The package has no styles. It uses the helpers of
`@signal/ui` for dialogs, overlays, combobox, time range and event log. Tabs, row selection and pagination keep their state in
React. Accessible names are necessary properties, and a wrong combination does not compile. React is a peer dependency. Add
a package for another framework only when a product needs it, and build it in the same way.

All public packages have one version number. A consumer then sees which versions belong together, and the cost is a release
of a package that did not change.

## 015 · Checks for consumers

A catalogue helps a person who reads it. It does not find a class with a typing error in an application.

`@signal/tools` reads the same catalogue, tokens and deprecation list as the documentation. It has ESLint rules, the
command `signal check` for HTML and CSS, and `signal migrate` for renamed names. The rules contain no list of their own,
so they cannot become different from the library. The package has no dependency and does not use the network.

The library uses the same rules for its own examples. The catalogue field `script` has the example of a function. The
documentation, Storybook and the data for assistants show this one example.

## 016 · Overlays in the top layer

A tooltip of 0.1 had a fixed position below its trigger. At the edge of a window or in a scroll container, most of the
tooltip was not visible.

Overlays now use the native `popover` attribute, so no container cuts them and no `z-index` is necessary. A function
calculates the position. An anchor can move without an event, so the function compares the geometry in each frame while an
overlay is open, and writes a position only after a change. CSS anchor positioning would need less code, but the browser range starts at Firefox 125 and
Safari 17.5, which do not have it. The public contract is a side and an alignment, not a method. When the range moves,
the library can change to CSS anchors without a change for consumers.

## 017 · Difficult controls stay native markup

Menu, combobox, time range and event log are HTML that a helper improves, not custom elements. Labels, form values, server
rendering and strict content security policies work in the usual way, and a team can examine the result in the page.
The cost is more markup to write. The React package, the examples and the lint rules reduce this cost.

Each `bind` function has one contract. It takes the element and one object with settings, and returns a control with
`dispose()`. It works in a shadow root, follows a form reset, and explains a missing element and a second call for the same
element.

A state from a feed can be `CRITICAL`. The styles and the functions ignore the letter case, because an alarm without its
color is a larger risk than a loose rule. `signal check` stays strict, because a developer writes that text.

A time range uses two native `datetime-local` fields and presets. All times are UTC, because operators in different places
compare the same record, and a change of the local clock must not move a range. The presets end at the newest evidence and
not at the clock of the device. There is no custom calendar, because the native field already has the keyboard and
language support of the platform.

## 018 · A small topology map

An operator asks which neighbors an alarm can reach. Rows of text do not answer this quickly, so the library has a second
custom element, `sg-topology`.

The scope is a map of one area with a calm, fixed layout. The same model always gives the same picture, so an operator
learns the places. There is no physics layout, no drag and no zoom. The map is for up to about 60 nodes in tiers. The page
that uses it supplies a list or a table with the same nodes and states, because the element needs scripts. Use a specialized
graph library for a network with hundreds of nodes, and keep the state language of Signal.

## 019 · Long tables without a data grid

A native table stays the base. `bindTableSelection` adds selection of rows, and `bindVirtualRows` renders only the visible
rows of a long table and keeps the row count for a screen reader. Sorting stays a pure function.

New data can arrive while an operator presses a button in a row. A new row under the pointer would lose the click, so
an update waits until the press ends, and at most one second. `render` also receives the present element of the row. A
product can change it in place, so an open menu or a text field stays.

Column resize, pinned columns, cell editing and pivot are not in the scope. A product that needs them can use a table
library without styles and add the classes of Signal. Examine this again when two products ask for the same grid function.

## 020 · Example themes instead of design studies

Five visual studies led to Folio, and they stayed in the documentation after the decision. They used the components of
Signal. But each study gave a new layout to an old homepage, with style rules that a consumer cannot use. The studies thus
did not show that a product can adapt the system. One fifth of the style rules of the site existed only for them.

Two of their palettes are now example themes in `examples/themes/`. Precision and Relay are files with 16 values, which is
all that a product needs to write. The Theming page links to the console in four themes, and each Operations screen has a
theme setting. The markup, the components and the layout stay the same.

The examples are not in the package. A theme in the package also needs a Figma mode, visual references and support. Move an
example to `tokens/themes/` when a product asks for it.

## 021 · One owner for each value

React and a helper wrote the same hidden field of the combobox. React wrote its first value again in a later render, so a
form could send a different site from the one on the screen. The selection of a table had two rules.

Each value now has one owner. When React renders an attribute, the state in React holds its value, and the helper reports
each change. An error also has one owner: a helper shows and ends only its own error, and keeps the error of the
application. In both versions, a row that a filter removes keeps its selection, and an action gets only the rows in the
table.

A form reset changes the fields, and the browser asks no owner. When a helper holds the value, the value returns to the
first one, and the helper reports it. When the application holds the value, only the application changes it: it sets the
new value in its own listener for the reset, and the helper reports nothing. React has the same rule for its own controls.
The React components know the owner from `value` or `selected`. A page in HTML sets `keepOnReset`. During the event, the
helper gives the new value to the browser, so a script reads correct form data in the next line.

One difference stays. In React, a control in a long table loses the focus when its row leaves the view, because the product
renders the rows.

Signal has no function for a complete form. The Forms page shows one in HTML and in React, because the questions and the
server belong to the product. Examine this again when two products copy the same code.

## 022 · Evidence for a shift handover

Operators can compare sites inside the inspection dialog. Site state belongs to the replay snapshot. The time range filters observations and events only. A missing sample remains missing. The synthetic connections give adjacency, and their health is unknown. The selection table carries the same states and connections as the map.

The evidence link carries a snapshot minute, a UTC interval and site IDs. The report accepts only sites in its own snapshot and renders measurements from its own static data. A different snapshot drops the comparison. The base report remains usable without scripts. No service or storage of report content is required.

Keep selection in the small site table. Only the read-only list of observations uses a scrolling window above 40 rows. A complete table is available for browser search and assistive technology. This avoids putting focusable controls in rows that disappear on scroll.

## 023 · Keep adoption checks independent of the workspace

The comparison flow uses the existing public hooks and controls. The replay, connection fixture, report URL and selection policy belong to Operations. No new library export or runtime dependency is needed. Continue to measure the packed entry and each helper before adding behavior to the shared package. The combined entry is close to its compressed size limit. Keep larger optional visualizations on their own entry points and investigate growth before raising a limit.

For an independent trial use [the consumer exercise](../consumer-exercise.md) with an engineer who has not seen the source.
