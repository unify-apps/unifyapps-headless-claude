# reproduce

## Job

Each issue of this piece seen going wrong again before anything is touched: its message sent to the draft agent as
the test user, its answer and trace read, and the first layer that explains the answer named.

## Do

1. **The issues**, numbered `1`, `2`, …, each in `R/<piece>/issues/<n>/`:
   - a conversation or a ticket: the user's message, the turns before it, and what the agent should have done,
     from the line of `R/<piece>/prd.md` that covers it, else the person's words;
   - an evaluation run (the `evaluation` way): `mcp__plugin_ua_evaluation__get_run_results` and
     `mcp__plugin_ua_evaluation__experiment_scorecard`; one issue per case under its metric's threshold, with its
     input, the expected output, the score and the judge's reason.
2. **Send it again.** `mcp__plugin_ua_agent-builder__send_test_message` with the same words (or
   `mcp__plugin_ua_agent-builder__send_test_messages` with the turns before it), with the `userId` and
   `chatSource` of `R/<piece>/replay.json`. Save the answer to `answer-before.md`, then `mcp__plugin_ua_agent-builder__read_trace` on it to
   `trace-before.md`.
3. **Not reproduced** (the answer is right): send it once more. Still right: one AskUserQuestion, "<agent> answered
   right twice: what differs?" (the channel, the user, the data), with **Try what I say** and **Park it**. Try what I say: send it once more as
   they say; still right, park it. Parked: the issue is listed under `parked` with what the answers showed.
4. **The cause**, cheapest read first, one line in `R/<piece>/issues/<n>/cause.md`, stopping at the first layer that
   explains the answer: `instructions` (the sentence that led here, or the one missing), `tool` (the trace's call;
   its automation run through `mcp__plugin_ua_automation-code__inspect_workflow_run`: wrong inputs, a failed step,
   a wrong answer), `knowledge` (what was found, and what should have been), `guardrail` (a refusal that fired, or
   did not), `model`.
5. Write the proof `R/<piece>/proofs/reproduce.json`.

## Done when

```json
{ "found": [{ "id": "1", "message": "<the words>", "trace": "<trace id>", "layer": "tool",
    "cause": "the order lookup tool is called with the customer name, not the order id", "owner": "automation:Order lookup" }],
  "parked": [{ "id": "2", "why": "answered right twice; the person said park it" }],
  "wrongCase": [{ "id": "3", "why": "the judge marks a right answer: the case expects the old price" }] }
```

## If it fails

- The test message fails to send (the agent errors): that error is the issue's answer; read its trace.

## Know this

- Replay against the draft agent as the test user; never a customer's conversation.
- A low score the judge explains as a wrong expectation (the case, not the agent) is listed under `wrongCase` and
  parked, named for `/ua:test-loop discover <agent>`: it is not an agent change.
- A cause in a tool's automation is fixed by the automation agent, on this piece's plan.

## Do not

- Change the agent, or send a builder.
- Call it a cause without a trace line or a read that shows it.
