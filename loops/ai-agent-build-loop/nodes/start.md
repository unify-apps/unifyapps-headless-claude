# start

**Job.** The front door opened the run and the solution. This piece's own part: read the agent as it is and
the lines it already promises, so every later step works from the same copy.

**Do**

1. Read this piece's entry in `R/scope.json`: its target (`ai-agent:<name or id>`, or `new:ai-agent` with its
   `name`), its way and its step calls. A new agent has nothing to read yet: skip steps 2 and 3.
2. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache agent <agent> --json`. When it reads `stale` or misses, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json` once
   and read it again. Keep its id, instructions, models, tools, knowledge, skills, guardrails and `readiness`.
3. `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd get <agent slug> --part prd --json`: the `R<n>` requirement lines and their `A<n>.<m>`
   acceptance lines. An agent with no PRD is fine: say so in the proof.
4. On a ticket: read the ticket file the front door's intake wrote
   (`.nebula/loops/tickets/<KEY>/ticket.md`). Copy each acceptance line it holds, from the description or a
   comment, word for word into `R/<piece>/lines.json` (the shape is in `acceptance-lines.md`), with the PRD id
   it cites. A ticket with no acceptance lines gets no file here: the scope then runs `acceptance-lines`.
5. Write `R/<piece>/agent.json`: what step 2 kept, and the PRD version step 3 read. A new agent:
   `{ "new": true, "name": "<the piece's name>" }`; build adds its id once it is made.
6. Write the proof `R/<piece>/proofs/start.json`.

**Done when** the proof holds what was read:

```json
{ "agentId": "e_agent_1", "prdVersion": 3, "ticketLines": 4 }
```

`prdVersion` is `null` with no PRD; `ticketLines` is `0` on words or on a ticket with none. A new agent:
`"agentId": null, "new": true`.

**If it fails**

- The agent is still missing after a refresh: the scope named an agent this solution does not hold. Stop this
  piece and fix the scope: an agent the run makes is `new:ai-agent`.
- `readiness` names a missing field: write it in `agent.json`. The plan step adds a task for it, since the agent
  cannot answer a test message without it.

**Know this**

- The cache is this folder's last copy and is never proof of a write. Every write is read back live by the
  builder that made it.
- A ticket line is copied, never reworded: approve, the replay and the ticket's write-back all quote it.

**Do not**

- Call any tool that writes. Before this piece's approve saves its plan, nothing changes on the tenant.
- Open `records/` or `entities/` directly; read them through the UnifyApps Headless commands.
