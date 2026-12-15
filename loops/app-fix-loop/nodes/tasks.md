# tasks

## Job

This piece's fix tasks in `R/<piece>/tasks.json` and its short spec in `R/<piece>/spec.md`, from its issue log: one
task per page, shared module, app shell, automation, AI agent or object at fault, each with what it reuses. The
before shots are queued here, while the pages still show the issues.

First, each issue's verdict as [cause](../../../loop-kit/nodes/fix/cause.md) says (it reads only the run's files): an `as-designed` issue, or one that waits on another
piece's task (`waitsOn`), gets no job here.

## Do

1. **The jobs.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" issues split <the issue log> --jobs 6 --out-dir R/<piece>/jobs`
   (the log is `issues/reproduce-1.md` or `issues/merged.md`), with `--impact` from
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" impact <appId> --module <id>` (or `--nav`) when a shared module,
   card or the menu is at fault. A job follows its issues' `owner`, as the
   [fix stage](../../../loop-kit/nodes/stages/fix.md) § Jobs table says (the table only: its locks and its dispatch are not this loop's; builders go through the steps
   command). An unproven issue lands in the
   `person-unproven` job, with the one question that would unblock it: it gets no task.
2. **What already does this.** `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache grep "<what the fix adds>"`
   (and with `--automations`): each task gets `Reuse: <block, module or automation · id>`, or
   `Reuse: none found (<the searches>)`.
3. **One task per job** (Know this), `dependsOn` only a job it needs first. A page task that needs an automation's,
   agent's or object's fix first is a `page-bind` waiting on it: a `page-layout` never waits on one.
   - a page, a shared module or a card: kind `page-layout` (a no-code app's `ua:app-agent`; a code app's
     `ua:code-app-agent` changes the source); the app shell (menu, bar, a shared header or footer): kind `app`,
     with menu items, groups, order and the default page through `apply_navigation_edits` and what draws the bar
     through `set_navigation_style`; moving the bar has no tool, so it is a manual step for the person, named in
     the summary;
   - an automation, an AI agent or an object ([cause](../../../loop-kit/nodes/fix/cause.md) named it): its task, before check and after checks as
     [kinds](../../../loop-kit/nodes/fix/kinds.md) says for that kind, with the callers, the deploy, the publish or the object question it names;
   - a renderer bug (`platform`): no task; a handoff note in `R/<piece>/handoff-<issue id>.md` for the person's list.
4. **Before shots**, only when the scope called `shots` to run. For each page an issue shows on that has no `fail.png`
   from reproduce, one
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" queue add --run "R/<piece>" --kind capture --side before --issues R/<piece>/jobs/issues-<job>.md --page <pageId> --page-name "<Page>" --version draft --app <appId> --platform web --note "before shots, job <job>; widths <the widths seen>; path <path>"`.
5. **The spec**, `R/<piece>/spec.md` in the shape of
   [the short spec](../../../skills/ua-change/references/short-spec-template.md): `## Requested outcome` the issues
   in the person's words; `## Touches` each page, module, automation, agent or object at fault (`existing`);
   `## Contract` one line per task; `## Ready when` each issue retested; `## Assumptions` each issue left to the
   person, and a `Check this:` line for every guess.
6. `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/task-lint.mjs" R/<piece>/tasks.json --platform WEB`:
   fix every blocking line. Then the proof `R/<piece>/proofs/tasks.json`.

## Done when

```json
{ "tasks": "R/p1/tasks.json", "jobs": { "page-orders": "t1", "automation-<id>": "t2" },
  "person": ["RP1-03: which steps show it?"], "captures": ["<request id>"], "handoff": [] }
```

## If it fails

- Every issue was left to the person, parked or `as-designed`: no task and no spec. Write this proof with `"tasks": null`, then
  `{ "skipped": true, "why": "every issue was left to the person: nothing to fix" }` as the proof of `approve`,
  `fix`, `retest` and `sweep`, and the same with "no fixed issue shows on a page" for `shots`.
- Every issue left waits on another piece's task (`waitsOn` in this step's proof): no task and no spec. Write
  `{ "skipped": true, "why": "its fixes are <p>.<t>" }` as the proof of `approve` only: the `fix` step waits for
  those tasks, then the retest runs as usual.

## Know this

A page task's body, five lines at least: `Asked: "<the person's words>"`; `Read: <the cache command for the page>`;
`Issues: <each issue id, expected and actual, its fix hint and cause>`; `Reuse: <the line>`; `Done when: <one line per
issue>`; then `Rule: Drafts only: no publish and no deploy.`, `Rule: Before each write, compare the blocks you write
with the page's snapshot; a block someone else changed stops you.`, `Write once`, `Read back: <the blocks by id>`,
`Report each Read back line.`

- A visual check issue's task comes from
  `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-visual-check/scripts/fix-brief.mjs" <its gaps.json> --platform web`
  (`--help` lists the rest): a browser pass in CSS px at the issue's width, the design's values 1:1.
- A performance issue is a task of its own, fixed one at a time and measured by `web-profile`'s probe of the
  page's draft before and after, its results in `R/<piece>/perf/<pageId>/`.

## Do not

- Write a task for an issue with no proof, or two tasks on one page.
- Write a task that changes platform code, publishes the app (only fix adds that, on the person's yes), or deletes.
