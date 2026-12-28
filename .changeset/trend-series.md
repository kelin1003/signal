---
"@signal/ui": minor
---

Extend `sg-trend` and make its state available to the page.

New:

- `series` in the model for up to four series with one unit. `samples` stays for one series.
- `threshold` is optional. `domain` selects an axis that includes zero, fits the readings, or stays fixed.
- `selectedAt` reads and sets the selected time. `sg-trend-select` tells the page which reading the operator selected.
- `sg-trend-error` gives the cause of an invalid model. The console shows the same error.
- `messages` replaces each visible and spoken text for a page in another language.

Changes that need work in a consumer:

- The plot contains a native range input. A test or a script that selected the buttons by position must use their names.
- A new model keeps the selected time and the focus. Set `selectedAt = null` to go to the latest reading.
