# Window planner

Use Node 22.18 or later. The downloadable starter contains a local UI archive. From the extracted folder run `pnpm install`, then `pnpm dev`. Run `pnpm build` to generate a relative-path static site. In the Signal repository, `pnpm build:starter` assembles the archive after the UI build.

Choose a start time of 23:45 UTC. A 30-minute window ends at 00:15 the next day. Remove the rollback check, download the note and confirm the file reflects your settings. No backend, personal data or real schedule is involved.

The starter exercises a standalone consumer boundary using only the packed `@signal/ui` archive and Vite, with no dependency on React, `@signal/incident-model`, or the Signal workspace.
