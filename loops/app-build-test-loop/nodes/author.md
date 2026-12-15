# author

## Job

Hand the approved cases to the Test Studio create loop, and follow it to its last message. It writes every case;
this step writes none. Then write what landed against each approved case: its Test Studio case id and state, read
from the create loop's run file.

## Do

1. Load `ua:app-test-create-loop` with the Skill tool, with `for <app URL>`, its contract's case source set to
   `tests/<app slug>/design/cases.md` and its scope "every case in the file".
2. Follow it as written, from its first step to its stop fact: its kickoff asks its own remaining contract
   questions once (test users, naming, browsers, cleanup), then it runs alone and reports. Its progress lines stand;
   add nothing between them.
3. When it ends (its report, or `ua:app-test-create-loop resume` after a stall), note its firing id: the folder
   `tests/<app slug>/loops/<firing id>/` that holds its `run.json`.
4. `node "${CLAUDE_PLUGIN_ROOT}/loops/app-discover-test-loop/scripts/cases.mjs" automation --cases tests/<app slug>/design/cases.json --run tests/<app slug>/loops/<firing id>/run.json --json`.
   Each approved case gets `automation`: its Test Studio case id and state, `saved`, `authored` (the contract said
   not to submit) or `parked` with the reason.
5. Count each state, and list each parked case with its reason.
6. Write the proof `R/<piece>/proofs/author.json`.

## Done when

```json
{ "firing": "<firing id>", "run": "<full path of tests/<app slug>/loops/<firing id>/run.json>",
  "saved": 10, "authored": 0, "parked": [{ "id": "ORD-009", "why": "<the create loop's reason>" }] }
```

Every approved case in `cases.json` carries a Test Studio case id, a parked reason, or the authored state.

## If it fails

- The create loop stalls: `ua:app-test-create-loop resume`, as its own text says, then step 3.
- The create loop stalled before it wrote its run file: `ua:app-test-create-loop resume`, then step 4.
- It stops before it authors anything (a sign-in it cannot do, a tool missing): write `R/stop.json` as
  `{ "why": "<piece>: <its words>" }`.

## Know this

- The create loop's duplicate rule holds: a case already in Test Studio under the same name is parked, never
  written twice.
- Its helpers, browsers, gate, parked reasons and evaluator are its own; this piece adds none.
- The numbers come from the run file the command read, never from the create loop's chat lines.

## Do not

- Do not write or change a case, change the app so a case passes the create loop's gate, or run a case: that is
  `/ua:test-loop run <app>`.
- Do not write a case id by hand into `cases.json`.
