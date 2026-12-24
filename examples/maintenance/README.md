# Maintenance handover

An agent assembled this static shift report using the public Signal catalogue and stylesheet. The task was to identify two scheduled sites, explain why a third is on hold and support an incoming operator's checklist. All work and timestamps are synthetic.

The page uses the Action, Metric, Status, Notice and Table recipes. A native fieldset and checkboxes cover the checklist. No library edits, private imports, chart logic, hardcoded colors or external data are needed. The host serves the exported styles and font at `../ui/` and the mark at `../signal.svg`. The schedule and native checklist remain usable without scripts.

## Agent self-check

Playwright loaded the local files with Chromium at 1080 and 320 CSS pixels. Both widths kept scrolling inside the table, with no page overflow. Axe reported no violations in the initial views. Space completed all three checks, Enter reset the count, and print emulation hid the action buttons. With scripts disabled at 320 pixels, all three schedule rows were present and the print button was hidden.

The first visual check caught a generic paragraph rule overriding the notice foreground. Scoping muted text to the introductory and closing notes restored the component's warning colors. The browser checks passed again.

The agent had prior experience integrating Signal in the console. Independent adoption, screen reader usability and physical print output remain untested.
