# cause: whose fault each issue is

## Job

Read first by every fix loop's tasks step: before any task is written, settle each reproduced issue. Not a bug at
all, this piece's own thing, or another thing (an automation, an AI agent, an object) that this piece fixes through
that thing's builder under [kinds](kinds.md). It reads only files the run already has: no tool call, no question.

## Do

1. **The issues.** Each issue reproduce or triage found, with its `R/<piece>/issues/<n>/cause.md`, written layer by
   layer as reproduce found it. A parked issue stays parked.
2. **Is it a bug?** Read the line of `R/<piece>/prd.md` that covers it (start saved the PRD when the thing has one).
   When the thing does what that line says and the person expected something else, the issue is `as-designed`: no
   task. Quote the line in its `cause.md`. No PRD, or no line on it: it is a bug as the person describes it.
3. **Whose is it.** Every other issue gets one owner, from the layer reproduce stopped at:
   - **this piece's own thing** (the page of an app piece, the automation of an automation piece): `own`;
   - **another kind of thing** this piece's builders can change: `automation:<id>`, `ai-agent:<id>`, `object:<id>`.
     Its task is this piece's, written as [kinds](kinds.md) says for that kind;
   - **something no builder here can change** (a renderer bug, an outside system's own error, a page found by any
     piece but an app's, which only an app piece can prove): `outside`, for escalate.
4. **Fixed once.** For an owner that is not `own`, read every other piece's `R/<p>/tasks.json`. A task there on the
   same thing (`entity.id`) already fixes it: write no task of your own; the issue waits on it as `"waitsOn":
   "<p>.<t>"`, and this piece's `fix` step is done only when that task is.
5. The verdicts go in the tasks step's proof, `R/<piece>/proofs/tasks.json`, under `verdicts`.

## Done when

Every issue reproduce did not park has a verdict:

```json
{ "verdicts": [{ "issue": "1", "verdict": "own" },
  { "issue": "2", "verdict": "automation:<workflowId>", "waitsOn": "p2.t1" },
  { "issue": "3", "verdict": "as-designed", "line": "A2.1 A rejected request keeps its dates" }] }
```

## If it fails

- No line says what the thing should do, and the person's words are not enough to judge: the issue is `own` (or its
  other owner), with a `Check this:` line in the spec saying what was assumed.

## Know this

- An `as-designed` issue is told to the person at finish under `As designed:`, with the line, and offered as a
  change: `/ua:build-loop <the change, in their words>`.
- Another kind's fix stays this piece's work: no new piece, no other fix loop.

## Do not

- Call an issue `as-designed` without a line that says so, or overrule the person's ticket when no line covers it.
