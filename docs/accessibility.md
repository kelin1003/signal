# Verification record and manual protocol

The target is WCAG 2.2 AA across complete tasks. Automated checks cannot certify conformance.

## Reproduce the operator task

1. At 10:05 UTC, tab to the Latency heading, sort it and choose Warnings. Check that just the sorted header has aria-sort. Open North 07 using Enter. Confirm the dialog name, heading focus, contained Tab sequence and Escape return.
2. Use Previous reading three times. Confirm 10:02 is missing in the control and table. Confirm 10:03 exceeds 80 ms, the second breach opens the warning at 10:04, and the last reading is 88 ms at 10:05.
3. With the dialog open, advance to 10:08. Listen for one meaningful transition. The warning is historical, current health is unknown and checking the feed replaces the comparison suggestion.
4. Advance to 10:09. Fresh data returns at 52 ms. At 10:10 the second low minute closes the warning at 47 ms. Close the dialog. If the opener is gone, focus lands on Sites. Clear filters and reset.
5. Disable JavaScript and read the report at each cutoff. Identify the threshold, timestamp, missing periods, warning history and next check. Print a snapshot and confirm all rows remain legible.

## Human checks before a public release

Record the system, versions, date, tester, observed behavior and issue links for each run. Repeat with VoiceOver and Safari, then NVDA and Firefox. Check that reading order and announcements make the same conclusions possible without the graph. Include keyboard-only navigation, 200% text enlargement, 320 CSS pixel reflow, forced colors, reduced motion, both themes and compact density. Check long labels and isolated identifiers with an RTL reader. The chronological axis intentionally stays left to right. The current content is English.

The initial local exercise used automated Chromium, Firefox and WebKit journeys plus axe scans and Chromium visual references. Manual screen reader sessions, human baseline approval, independent localization review and a full WCAG audit are pending.
