# Signal adoption exercise

This exercise is for an engineer who has never worked on Signal. Run it locally without access to the implementation. The supplied packages, their documentation, the starter and a text editor are enough. Use synthetic data only.

## Task

Build a shift note for West 03 in an empty app or in a copy of the starter. Show a 0 ms test reading at 10:03, a missing minute at 10:04 and 42 ms at 10:05. It is now 10:08 UTC and no newer evidence has arrived. Keep the last known reading and its timestamp available.

Let an operator choose a site, review the evidence and copy a note. Make the note available even when clipboard access fails. Use the same markup in both color modes. Include a keyboard path from the site chooser to the note.

## Starting points

Use Node 22.18 or newer. The HTML starter includes Vite and a local package reference. Unzip signal-starter.zip, install dependencies with pnpm install and start with pnpm dev. The starter declares Vite as a development dependency. The React option needs a React 19 host. Use the matching signal-ui.tgz and signal-react.tgz files. The optional signal-tools.tgz provides the signal check command. All three archives contain package documentation.

## Record observations

Work for up to 30 minutes. Note the time to first render, which example you used, each unclear decision, any local CSS or workaround and the first failure message. Stop and record the blocker if you cannot proceed. Avoid reading the project source or asking its authors for hints.

| Question | Result or evidence |
| --- | --- |
| Could you get started using only the supplied material? | |
| Can you distinguish zero, missing and stale in both themes? | |
| Can the operator recover after a blocked clipboard request? | |
| Which step needed the most interpretation? | |
| Which browser, keyboard and assistive technology did you use? | |

A maintainer should reproduce each blocker with the supplied archive and turn repeated problems into a test, story or consumer instruction. Record author-run checks separately from participant results.
