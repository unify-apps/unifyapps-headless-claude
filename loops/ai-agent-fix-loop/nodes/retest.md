# retest

## Job

Every fix proven on the saved draft: each issue's message replayed with its trace read, and one ordinary message
the pages rely on. What is still wrong, or got worse, gets a retry, up to the limit the steps command prints.

## Do

1. For each issue fixed: the same words with `mcp__plugin_ua_agent-builder__send_test_message` (or
   `mcp__plugin_ua_agent-builder__send_test_messages` with the turns before it), with the `userId` and
   `chatSource` of `R/<piece>/replay.json`, then
   `mcp__plugin_ua_agent-builder__read_trace`. Save `answer-after.md` and `trace-after.md` beside the issue.
2. One ordinary message the pages that chat with it rely on (from `R/<piece>/prd.md`, else the brief), replayed the
   same way, into `R/<piece>/ordinary/answer.md`.
3. Judge each: `pass` when the answer does what the issue says it should, and the trace shows the right tool and
   inputs; else `fail` with the trace line. The ordinary message is a `fail` when it got worse.
4. **What still fails**: a round as [retry](retry.md) says, then this step again from step 1 for the issues the round
   touched, up to the `limit` line
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R" --piece <piece>` prints. A fix that made
   another message worse is undone first, in the same round. Past the limit, or a cause owned elsewhere:
   [escalate](escalate.md).
5. Write the proof `R/<piece>/proofs/retest.json`.

## Done when

Every issue passed, or has the person's answer:

```json
{ "lines": [{ "id": "1", "trace": "<trace id>", "result": "pass" }, { "id": "ordinary", "trace": "<trace id>", "result": "pass" }],
  "issues": [], "answers": [], "rounds": 1 }
```

## If it fails

- An answer is right in words but the trace shows a wrong tool call: it is a `fail`.

## Know this

- A task of another kind on this piece's plan (an automation, an AI agent, an object) is proven by its builder's own
  test after, as [kinds](../../../loop-kit/nodes/fix/kinds.md) says; this step retests the issue where it showed.
- An answer from a model varies: a `pass` that rests on one wording is checked with one more send.
- A tool's automation that was fixed is replayed through the agent here, after its own test run passed and it was
  deployed. One kept undeployed (a no off UAT) is not replayed: its issues stay open with that answer.

## Do not

- Change the issue's expected answer to make it pass, or publish here.
