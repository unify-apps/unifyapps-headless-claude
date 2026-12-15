# prove

**Job.** Replay every acceptance line against the draft agent, read each trace, and judge the line by its own
check. A failed line this piece can fix gets its fix round here, then the line is replayed again.

**Do**

1. No `R/<piece>/settings.json` (checks were off at scope): do [scope](scope.md) steps 1 to 4 first, and ask its
   `ask` line now as one AskUserQuestion. Then send one background `Agent` to replay the lines, with `R/<piece>/lines.json`, `R/<piece>/settings.json`, the
   agent id from `R/<piece>/agent.json`, the tenant's bare host, and these steps. For each line, in
   `R/<piece>/accept/<line id>/`:
   - `mcp__plugin_ua_agent-builder__send_test_message` with `host`, `agentId`, `message`, and `userId` and
     `chatSource` from the settings. A line with more messages sends each in turn with the first answer's
     `caseId`, so they are one conversation. Many one-message lines at once:
     `mcp__plugin_ua_agent-builder__send_test_messages` with `messages`; it takes minutes, and its reply is the
     only copy of the rows, so write them to a file first.
   - Save `message.txt` and `answer.md`; `mcp__plugin_ua_agent-builder__read_trace` with the `caseId`, saving the
     tools offered, each tool called with its inputs, and the knowledge searched in `trace.json`.
   - Judge the line by its check alone, and write `result.md`: pass, or fail with the answer, the trace lines and
     what differed.
2. When it reports, read the `result.md` files: one issue per failed line, with its owner (Know this).
3. **Issues this piece owns:** one round as [fix](fix.md) says, then step 1 again for the lines that failed. Each
   line gets the rounds the `limit` line of the steps command allows; a line still failing after them goes to
   [escalate](escalate.md).
4. **Issues owned by another piece or outside the run:** [escalate](escalate.md) asks the person; never fix them.
5. Write the proof `R/<piece>/proofs/prove.json` once every line passed or has the person's answer.

**Done when** the proof has one entry per line from its last replay, the rounds, and every issue left with the
person's answer:

```json
{ "lines": [{ "id": "A3.1", "message": "Where is order 1042?", "traceId": "c_88", "verdict": "pass" },
            { "id": "N1", "message": "Cancel order 1042", "traceId": "c_91", "verdict": "fail" }],
  "rounds": [{ "round": "prove-1", "lines": ["N1"], "task": "t3" }],
  "issues": [],
  "answers": [{ "issue": "p2-N1", "answer": "accept", "why": "fine for now, the cancel tool ships next week" }] }
```

`traceId` is the `caseId` that `read_trace` read. An issue is `{ "id", "owner", "line", "what", "evidence" }`;
an empty `issues` list means every line passed or has the person's answer.

**If it fails**

- A reply with a `warning` (a fluent apology that means the agent never ran), or a trace with no model call:
  read the trace again in a moment; still none, the line fails with the warning as evidence.
- `send_test_message` refuses for a missing field: the line fails, owner this piece; the fix adds the field.

**Know this**

- Owner: this piece for the agent's own parts (instructions, a tool's description, knowledge, a guardrail, the
  model). The tool's automation piece when the trace shows the tool called with the right inputs and it returned
  the wrong thing. A target outside the run (`automation:Orders sync`) when no piece changes what is at fault.
- An issue's id is `<piece>-<line id>` and its `line` the line id, the same in every round: rounds count per line.
- A turn that calls a tool comes back with no answer and no `caseId`. For an agent whose tools only read, pass
  `runAgainToFindAnswer: true`. A tool that writes would write twice: judge that line by the record it wrote,
  read back, put its id in the line's `written` in place of `traceId`, and log it for the front door's cleanup:
  `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/run/data-undo.mjs" add --run "R" --object <object id> --record <record id> --op create --job <piece>.prove`.
- A test message runs the saved draft, never the published version. A line about what another user may see is
  judged, then marked `"unverified": true` on its entry.

**Do not**

- Change the agent here, or soften a check so a line passes.
- Pass a line on `get_agent` alone: the trace says what reached the model.
