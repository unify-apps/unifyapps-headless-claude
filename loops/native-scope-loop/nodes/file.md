# file

**Job.** Write the tickets out in build order, one file each, for the person to file where their team keeps its
work; on a re-run, say which ones changed or were dropped; then record them on the PRD version. This plugin ships
no issue-tracker tools, so nothing is sent anywhere.

## Do

1. **Filed before?** `R/<piece>/keys.json` holds the keys a stopped run left behind: a ticket with a key is
   already filed and is never written out as new again.
2. **Write them out.**
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" scope tickets-render R/<piece>/tickets.json --prd R/<piece>/prd.md --version <n> --app-name "<name>" --app-id <appId> --solution-name "<solution>" --solution-id <solutionId> --keys R/<piece>/keys.json --out R/<piece>/rendered.json --files R/<piece>/tickets`.
   `R/<piece>/tickets/` holds one Markdown file per ticket and `index.md`, the build order, T0 first and alone in
   its layer. Each file is a whole ticket: its goal, its requirements with their acceptance lines, what it waits
   for, the command that builds it, and its scope marker.
3. **Keys.** Ask the person once, after they have filed, for the keys or links they got. Write them into
   `R/<piece>/keys.json` (`{ "T0": { "key": "<key>", "url": "<link>" } }`) and run step 2 again, so every
   `Depends on` line names the real ticket rather than a slice id. A person who keeps no keys says so, and the run
   goes on with the slice ids.
4. **A re-run** says what changed, as [a re-run](file-rerun.md) says.
5. **Record them.** `R/<piece>/tickets-filed.json`: `{ "tracker": { "team", "project", "assignee" }, "tickets": [...] }`,
   each slice with its `key` and `url` where the person gave them, in build order. Then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd tickets <app> --version <n> --file R/<piece>/tickets-filed.json --app-id <appId> --json`.
6. Write the proof `R/<piece>/proofs/file.json`.

## Done when

```json
{ "written": 5, "changed": 0, "dropped": 0, "files": "R/p1/tickets", "keys": "R/p1/keys.json", "recorded": true }
```

## Know this

- `docs/prd/<app>.md` shows the tickets once they are recorded, and the next run compares its slices with them.

## Do not

- Do not delete a ticket, or rewrite a started ticket under the person working on it: say what changed and they decide.
- Do not write the tickets out before approve has its proof.
