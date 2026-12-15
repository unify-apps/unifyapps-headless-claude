# context

**Job.** Know what exists before anything is designed, read only, and write it to `R/<piece>/context.md`.

**Do**

1. Read the piece's entry in `R/scope.json` (its `target`, `way` and the reasons for its step calls) and the
   requirement the front door's intake wrote. From a ticket, also its ticket file,
   `.nebula/loops/tickets/<KEY>/ticket.md`: the trigger, contract, steps, acceptance lines and the PRD ids it cites,
   with what the comments added or changed.
2. **The automation**, when it exists: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --contract`, then `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf "<name>" --deps`
   as its own call. Note its trigger, inputs and outputs, what calls it and what it calls, and whether it is
   deployed.
3. **Each object** it reads or writes: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache obj "<object>"`. Note the required fields: a seed record fills
   every one, or the create is refused.
4. **The pattern**: `mcp__plugin_ua_automation-code__find_workflow_examples` once, with the trigger and the main step
   in a few words.
5. **The PRD** of the app it serves, when `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution context --json` lists one under `prds`:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <slug> --part prd --json`. Note the lines this automation answers to.
6. **Each send** (an email, a Slack or Teams message, a text): its connection, with
   `mcp__plugin_ua_automation-code__list_connections` and `appNames`, and the test recipient the requirement names.
7. Write `R/<piece>/context.md` (Know this), then `{ "file": "R/<piece>/context.md" }` to
   `R/<piece>/proofs/context.json`.

**Done when.** `context.md` has every section below, each with what was read or `none`.

**If it fails**

- The cache answers `miss` or `stale` for the automation or an object: read it live with
  `mcp__plugin_ua_automation-code__open_workflow` or `mcp__plugin_ua_object__get_records` with `limit: 1`, and say
  which in the section.
- `find_workflow_examples` fails: go on without it, and write `none (the tool failed)` under Pattern.

**Know this**

`R/<piece>/context.md` has these sections: `## Automation` (exists or new, trigger, contract, deployed, callers and
callees), `## Objects` (each with its required fields), `## Pattern`, `## PRD lines`, `## Sends` (connection and
test recipient, or `none`), `## Earlier plans` (any plan in the solution context on the same automation: its id and
status, read as context only).

- A called automation is its own piece, built and proven first. When the automation calls one the scope has no
  piece for, and it does not exist, write that under `## Automation`: the design step says it at approve.

**Do not**

- Write anything to the tenant, start a test run, or read more than 5 records of an object.
- Call `find_workflow_examples` a second time, even when its error says to.
- Resume, reclaim or start an earlier plan: this piece saves its own at approve.
