# tickets

**Job.** Write one ticket per root cause, never one per issue, after the person's one yes, as
[tickets from a review](../references/tickets.md) says on the rules it shares with the Test Studio ticket loop
([ticket](../../app-test-ticket-loop/references/ticket.md)). This plugin ships no issue-tracker tools: the step
writes `RUN/tickets/*.md` and ends with that folder's path, for the person to file where their team keeps its work.

## Do

1. **The contract.** Read `tests/<app slug>/tickets-contract.md` (ticket.md, _The tickets contract_). The fields
   still empty with no default are the one settings question, asked in one AskUserQuestion; write the filled
   contract back, so the test loops and the next run ask nothing.
2. **Group and check.** `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/tickets.mjs" draft --merged RUN/merged.md --out RUN/tickets.json`,
   edit the file as tickets.md says, then `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/tickets.mjs" check --tickets RUN/tickets.json --merged RUN/merged.md --earlier ./app-critique`
   until it answers complete. A fingerprint already filed moves to `notTicketed` with `already filed <key>`; a
   nitpick stays listed and unwritten unless the person asked (`--nitpicks`).
3. **Dedupe and render.** The guards are the ones ticket.md _Dedupe_ names: this app's earlier runs (`--earlier`),
   the `Fingerprint:` line every description ends with, and a key the person gives at the approval for a ticket a
   teammate filed. Then `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/tickets.mjs" render --tickets RUN/tickets.json --merged RUN/merged.md --out RUN/tickets --app-url <url> --run <run folder name> --report RUN/report.md`:
   one description per ticket and `RUN/tickets-proposed.md`, the page the person reads.
4. **Approve.** Print the proposed tickets' table from `RUN/tickets-proposed.md` in chat, as a Markdown table, with
   the file's path under it; publish the file as a private page with the Artifact tool (load it with ToolSearch
   when it is deferred) and give its link. Then ONE AskUserQuestion with only the
   counts and the choice: "Write all <n>", "Write none", "Pick" (the numbers to write, `3: <new title>`, or
   `3: filed <key>` for one that exists) and, only when there are any, "Also write the <k> nitpicks". A dropped
   ticket goes to `notTicketed` as `person declined`; run `check` again and
   `node "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/tickets.mjs" list --tickets RUN/tickets.json --merged RUN/merged.md --out RUN/tickets-proposed.md`.
5. **Write.** One file per approved ticket in `RUN/tickets/`: the title with the contract's prefix, the priority
   word, the assignee, the rendered description and its `Fingerprint: nebula-review-bug/<fingerprint>` line. A bug a
   ticket already holds gets a comment file instead, with this run's folder name and issue IDs, for the person to
   paste on that ticket.
6. **Record.** Each key, id, link and status the person gives back onto its ticket in `RUN/tickets.json`; fill the
   report's `## Tickets` section; end with one line: `<n> written · <n> comments · <n> declined`, every ticket's
   file, the keys for the ones already filed, and the report's path.
7. Write the proof `R/<piece>/proofs/tickets.json`.

## Done when

```json
{ "written": 3, "comments": 0, "declined": 0, "alreadyFiled": 0, "files": "<full path of RUN/tickets>" }
```

## If it fails

- `check` is still not complete after five rounds: stop and say the open items; write nothing.

## Know this

- When the config review and the critic found the same defect, it is one ticket, naming the rule and the issue.

## Do not

- Do not write before "Write all" or a named subset; never write a ticket twice.
