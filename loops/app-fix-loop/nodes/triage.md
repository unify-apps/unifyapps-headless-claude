# triage

## Job

The issues of this piece when nothing specific was named: the open issues of the app's last run, a list turned
into one issue per item with its layer and owner, or a quick audit of the pages named. Each issue has a cause and
an owner before any fix is written. Nothing changes on the tenant here.

## Do

1. **Open issues.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" run resume --json` names the app's last runs;
   the newest open `issues/merged.md` of one whose scope was this app is this piece's issues: copy it to
   `R/<piece>/issues/last-run.md`. An issue log the person named is copied the same way.
2. **A list** (a board, a CSV, a sheet, tracker tickets, or the piece's `tickets` in `R/scope.json`): the
   [triage stage](../../../loop-kit/nodes/stages/triage.md) § Load the lists, § Layers and § Write the table, on
   this app only, into `R/<piece>/issues/triage.md`. Every ticket is read whole: open
   [ticket sources](../../../loop-kit/rules/ticket-sources.md) § Read a ticket and follow its steps. A
   mobile-only ticket is `out of scope`; a request for something new is `out of scope` as a feature.
3. **Neither**: a quick audit, as [quick audit](triage-audit.md) says.
4. **Merge** what steps 1 to 3 wrote:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues merge <each issue log of R/<piece>/issues/> --out R/<piece>/issues/merged.md`,
   then `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues lint R/<piece>/issues/merged.md`.
5. **No proof, no fix.** An issue that was neither seen in a browser nor has its cause read back from config is
   left to the person, with the one question that would unblock it (which steps show it, which setting).
6. Write the proof `R/<piece>/proofs/triage.json`.

## Done when

```json
{ "issues": "R/p1/issues/merged.md", "open": 7, "byOwner": { "page": 5, "automation:<name>": 1, "person": 1 },
  "from": "triage of 6 tickets", "outOfScope": ["KEY-12: a feature"] }
```

## If it fails

- A board's tools fail: ticket sources § A board read through the browser.
- `issues lint` names a cell: fix the row, keep its id.

## Know this

- The plan's yes is asked once for every piece when the issues came from a list (`"approval": true` in the
  scope), so the person sees the fixes before they start.
- A copy of the app on another environment is looked at read-only, as the triage stage § Look at the moved copy
  says, never written to.

## Do not

- Fix, save or send a builder here; tap a control that writes; or copy a real person's name or value into a row.
