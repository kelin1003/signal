# Maintenance handover

A static shift handover composed from the public Signal catalogue and base stylesheet. It lists two scheduled maintenance windows, explains why North 07 is on hold, and provides an incoming operator checklist. All work and timestamps are synthetic.

The page uses the Action, Metric, Status, Notice, and Table patterns with a native fieldset and checkboxes for the checklist. No library edits, private imports, chart logic, hardcoded colors, or external data are required. The host serves the exported styles and font at `../ui/` and the mark at `../signal.svg`.

The schedule, hold notice, and native checklist remain usable with JavaScript disabled, and the print stylesheet hides interactive buttons for paper handovers.
