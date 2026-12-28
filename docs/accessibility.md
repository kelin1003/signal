# Accessibility checks

The target is WCAG 2.2 AA for complete tasks. These steps show how to do a complete task with the keyboard and a screen reader. Use them for Signal Operations, and as an example for your own product.

## The operator task

1. At 10:05 UTC, move to the Latency heading with Tab and sort it. Select Warnings. Only the sorted heading has aria-sort.
2. Open North 07 with Enter. Listen for the name of the dialog. Focus is on its heading. Tab stays in the dialog.
3. Use Previous reading three times. The reading at 10:02 is missing in the control and in the table. The reading at 10:03 is above 80 ms. The warning opened at 10:04. The last reading is 88 ms at 10:05.
4. Advance to 10:08 in the dialog. Listen for one announcement. The current health is unknown, and the next step is a check of the feed.
5. Advance to 10:09. A new reading of 52 ms arrives. At 10:10 the second low reading closes the warning at 47 ms.
6. Close the dialog. When its button is not on the page, focus is on Sites. Clear the filters and reset.
7. Disable JavaScript and read each report. Find the limit, the time, the missing readings, the history of the warning and the next check. Print a report and read all rows.

The conclusion must be possible without the chart. The time axis goes from left to right in each direction of text.

## Comparison and handover

Use a local build and the guided investigation in Safari with VoiceOver.

1. Open North 07 and press Escape. Press Enter immediately. Confirm the title is announced again, then activate Compare sites.
2. Find West 03. Check that the option, selection and connected sites are announced. Compare the map with the table. Link health must remain unknown.
3. Select the site and its neighbors. At 10:08 choose 3 min. Verify the applied interval, three missing readings and a stale state. Check the ordering of the event log.
4. Select all sites, choose Full replay and Show all readings. Navigate beyond the first screen of rows. Check row counts and headings.
5. Review the alarm with evidence, acknowledge it and follow the guide to the shift report. Read the receipt and comparison. Confirm that acknowledging does not announce recovery.

Record browser and OS versions, speech output, focus position, reproduction steps and any differences between the map and the table.
