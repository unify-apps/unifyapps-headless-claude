# acceptance-lines

**Job.** Turn the ask into the lines this piece replays, each with a check a test message and its trace can
judge. Approve names them, so the person sees what "done" means before anything is built.

**Do**

1. Read the ask as the scope wrote it, `R/<piece>/agent.json`, and the PRD lines start read.
2. Map the ask to the PRD's `R<n>` lines and take their `A<n>.<m>` acceptance lines word for word.
3. For what the PRD does not cover, write new lines in the same shape, ids `N1`, `N2`, … under the requirement
   they serve. A requirement the PRD lacks is `"prd": "new"`; the front door's PRD update adds it. A new agent
   has no PRD: every line is new, and two or three cover what it is for (one per tool it calls).
4. Give each line the user's words and its check, and write them all to `R/<piece>/lines.json`:

   ```json
   [{ "id": "A3.1", "prd": "R3", "line": "Asked where order 1042 is, the agent names its status.",
      "messages": ["Where is order 1042?"],
      "check": { "kind": "tool", "tool": "Look up order", "inputs": { "orderNumber": "1042" } } }]
   ```

   A check is one of: `exact` (the answer is this text), `contains` (the answer holds this text), `tool` (the
   trace shows this tool called with these inputs), `knowledge` (the trace shows this source searched and a
   passage from it used), `refuses` (it declines and calls no tool). A line with more than one message is one
   conversation.
5. Write the proof `R/<piece>/proofs/acceptance-lines.json`.

**Done when** the proof names the file and where each line came from:

```json
{ "file": "R/p2/lines.json", "lines": 3, "fromPrd": ["A3.1"], "new": ["N1", "N2"], "issues": [] }
```

**If it fails**

- The ask maps to nothing the agent could show in an answer or a trace ("make it smarter"): ask the person,
  once, what a user would see when it works, and write that as the line.

**Know this**

- A check is something an answer or a trace shows. "Answers helpfully" is no check: write what the answer
  holds.
- A line whose tool writes runs that write for real on every replay. Say in the line what record it writes, so
  prove can list it for the front door's cleanup.
- A line about what another user may or may not see cannot be passed on a replay alone (see `scope.md`): keep
  it, and prove marks it unverified.

**Do not**

- Reword a PRD line. Change the PRD itself: that is the front door's finish.
