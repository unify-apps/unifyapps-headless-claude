# builders: sending them and reading their reports

Read from every step that sends builder work, in every loop a front door runs: a piece's build, a fix round, a
deploy, a publish. Each piece's own how-to says only what is its own.

**Job.** Every builder task goes out through the steps command, so a task waits until the work it needs is built,
and every builder's report and question is handled the same way.

## Do

1. **Send.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --release`. It prints one `send`
   line per piece with tasks that may go now (send another piece's too: its tasks are ready as well), and a `wait`
   line per task still held. Run each `send` line as printed, with `--agent-ids "<agentName>=<agentId>,…"` added
   for every `Agent(...)` call made since the last one. Then do its `next`, in order and word for word:
   - `Agent(...)` and `SendMessage(...)` lines: all in one message, in the background (leave `name:` out when
     your Agent tool has none); keep each agentId with its name. "If that send fails: Agent(...)": make that call
     only when the `SendMessage` above it fails.
   - an "Ask the person" line: step 3.
   - a `manual` task: show its steps, then one AskUserQuestion "Done?" with **Done** · **Skip it**, and the
     command its line names for the answer.
   - a tool reply `CONFIRM_REQUIRED (d_…)`: one AskUserQuestion with its summary and `(d_…)` id in the question
     as given, then the same call again.
   - a wait line: wait as written.

   Then go on at once to the next piece that has a step to do: each builder's report wakes you.
2. **A report.** A notification that starts with `Recorded` is in: show that line, then step 1. Any other ending:
   put the last fenced json block of its reply in a file (`{}` when there is none) and run once
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan report <plan> --agent-name <its name> --report-file <file> --json`,
   with `--usage-limit` when it stopped on a usage or rate limit (then wait until the limit resets). Then step 1.
   Several reports at once: record each, then step 1, before their proofs and questions.
3. **A builder's question** (`needs_confirmation`). The person answers it. Ask every open question of the run in
   one AskUserQuestion, each as the builder wrote it, with its options (the builder's own pick named as its pick).
   Record each answer with
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan task <plan> <task id> --answer "<their words>" --json`,
   then step 1. An answer that picks another way than the task's body is a change to the task: write it into the
   body with `plan revise`, as [fix round](fix-round.md) writes a tasks file.
4. **A fault in another entity.** A failed task whose report names `causeElsewhere` left that entity unchanged.
   Ask the person, as [escalate](escalate.md) says, whether to fix it; never fix it unasked.

## Done when

Every task the step sent is `done` (or failed and settled as its piece's how-to says) in
`node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`.
The step that read this file writes its own proof.

## If it fails

- `AUTH_EXPIRED`, or a `Sign-in expired` line: load `ua:setup` to sign in again, then step 1.
- `PLATFORM_UNREACHABLE` (a `send` line exits 6): say the tenant did not answer, wait 15 minutes (a background
  `sleep 900`), then step 1. The plan stays in progress.
- The plan is not in progress (a `send` line exits 5): say its status, and stop the run: `R/stop.json` as
  `{ "why": "<piece>: plan <status>" }`.
- A line naming `NEBULA_MCP_TOOLS`, or `Blocked by auto mode`: [run loop](../../../skills/ua-change/references/run-loop.md)
  § Rules says what to ask; send nothing more until the person answers.
- A builder ended its turn with no report and its task still `running`:
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan reclaim <plan> --agent-name <its name> --json`,
  then step 1.

## Know this

- A task added by `plan revise` (a fix, a deploy, a publish) goes out through step 1 like any other.
- The run keeps at most 6 builders at once, across every plan; a `wait` line for a busy agent clears on a report.
- A builder that asks to delete the test records it made is answered "Skip the delete: the cleanup removes the
  test records": the person decides on those at the finish.

## Do not

- Run `plan ready` yourself, or send a builder by hand: only a `send` line holds a task until its work is built.
- Answer a builder's question for the person, even with its own pick.
- Open a builder's work files or screenshots in this chat.
