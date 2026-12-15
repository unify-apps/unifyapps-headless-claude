# fix

## Job

The builders make each fix through this piece's own plan, each read back live, with a drift check on each page
after its builder reports.

## Do

1. **Before shots first**, when tasks queued any. Wait for each `capture` request tasks queued, in the background:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/device/pool/device-pool.mjs" queue await <id> --wait 900`. A capture that
   failed holds nothing up; finish names the issues it has no sheet for. Start a test runner for them as
   [retest](retest.md) step 2 says when none is running.
2. **The snapshot** of each no-code page a task changes, before its task goes:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/drift.mjs" snapshot <pageId> --app-id <appId> --out R/<piece>/jobs/<job>/drift-<pageId>.json`.
3. Send this piece's tasks as [builders](../../../loop-kit/nodes/front-door/builders.md) says: through
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`, every `send` line it prints, its
   builders in the background. A page keeps one builder for the session: a page whose builder already exists gets
   its task by `SendMessage`. Each report, question and `causeElsewhere` is handled there.
4. **Check each report.** Only the live read-back lines it quotes count. Then per no-code page:
   `node "${CLAUDE_PLUGIN_ROOT}/skills/native-loops/native-lint/scripts/drift.mjs" check <pageId> --app-id <appId> --since R/<piece>/jobs/<job>/drift-<pageId>.json --targets <the task's block ids>`:
   `foreign-edit` on a target block, or `reverted`, stops that job and goes to the person before anything is trusted.
5. When every task of this piece is done, write the proof `R/<piece>/proofs/fix.json`.

## Done when

```json
{ "tasks": [{ "id": "t1", "status": "done", "readBack": "<the quoted line>", "drift": "clean", "version": "draft v18" },
            { "id": "t2", "status": "done", "before": "<run id> failed", "after": "<run id> passed", "deployed": 7 }] }
```

## If it fails

- A task failed after its two tries: the next `send` line names it in `next`; do what it says.
- An automation task's test run before passed: the cause is elsewhere. Back to the issue's cause with what the run
  showed, then a new task with `plan revise`, as builders says.
- A sign-in that expired, a tenant that does not answer: as builders § If it fails says.

## Know this

- An issue that waits on another piece's task (`waitsOn` in `R/<piece>/proofs/tasks.json`): this step is done only
  when that task is done in that piece's plan (`plan get` on the plan in `R/<p>/plan.json`). A piece with no task of
  its own writes `{ "waited": ["<p>.<t>"] }` as its proof once they all are.
- On a code app the builder's report (the files changed, a clean `tsc -b`, the engine's green push) is the
  read-back: there is no drift snapshot.
- The app is never published, and nothing asks to, unless the retest cannot see a fix without it (a fix to an
  object or a data source that only the published app reads). Then ask once, "Publish <app>? <what the retest
  cannot see without it>", with **Publish** and **Keep it as a draft**: on Publish, a `publish` task (a code app:
  `code-publish`) on this piece's plan with `plan revise`; on Keep, those issues are `fixed (saved, not published)`
  and get no retest.
- An automation fix deploys on UAT on its task's `Deploy:` line, once its after run passed: pages call the deployed
  version. Off UAT the deploy waits for the person's yes, asked once here.
- A page that chats with an AI agent reaches its published version. Once an agent task's test message after
  passed, ask its publish as the [AI agent fix loop's publish](../../ai-agent-fix-loop/nodes/publish.md) does, a
  publish task on this piece's plan; on **Keep it as a draft** its issues are `fixed (saved, not published)` and get
  no browser retest.

## Do not

- Save a page, an automation or an agent yourself, or run `plan ready` yourself.
- Publish the app without that yes, or write the proof while a task of this plan is not done.
