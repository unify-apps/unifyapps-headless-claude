# scope

**Job.** The front door wrote this piece's scope. This piece's own part: name who the replays run as, the test
user or the channel, so the proof tests the agent the way its users reach it.

**Do**

With checks off (`"checks"` is not true in `R/scope.json`) no replay runs: write the proof
`{ "skipped": true, "why": "checks are off: no replay runs" }` and stop here. With checks on:

1. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" memory get --json`: a line that names the test user or channel for this agent or this solution.
2. On a ticket, the ticket file (`.nebula/loops/tickets/<KEY>/ticket.md`): a user, a role or a channel it names
   for the test.
3. A user named by name: find its id with `mcp__plugin_ua_agent-builder__find_users_and_groups` (a read).
4. Write `R/<piece>/settings.json`:

   ```json
   { "user": "QA Tester", "userId": "u_123", "chatSource": null, "from": "memory" }
   ```

   `from` is `memory` or `ticket`. When neither names one, write `"from": "ask"` and an `ask` line, such as
   `"Which user should the test messages for Support agent run as?"`, with `"Me, the signed-in person"` as its
   recommended option. This piece's approve asks it as a question the piece left open (in the one question when
   the person asked to see the plans) and writes the answer into this file.
5. Write the proof `R/<piece>/proofs/scope.json`.

**Done when** the proof names the file and where the answer came from:

```json
{ "settings": "R/p2/settings.json", "from": "memory" }
```

**If it fails**

- The user lookup finds two people with the name: write both in `ask`; approve asks which.

**Know this**

- `mcp__plugin_ua_agent-builder__send_test_message` takes `userId` and `chatSource`. Whether it really runs the
  question as that user is not proven, so a line about what another user may or may not see is never passed on
  a replay alone: prove marks it unverified.
- Whether a tool's automation may be deployed is its own piece's call, and the ticket write-back is the front
  door's: neither is asked here.

**Do not**

- Ask the person yourself. This piece's approve asks once.
- Pick a real customer's account as the test user.
