# knowledge-ready

**Job.** Hold the replays until every knowledge source this piece added or changed is indexed. An "I do not
know that" from a source still indexing proves nothing.

**Do**

1. From this piece's build tasks in `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan get <plan> --json`, take the knowledge ids and knowledge
   set ids they added or changed.
2. `mcp__plugin_ua_agent-builder__check_knowledge_status` with `host` and the agent's `agentId` (or
   `knowledgeSetId` for a set, `knowledgeIds` for named sources). It only reads.
3. `readyToTest` is true: write the proof `R/<piece>/proofs/knowledge-ready.json`.
4. Not yet: say in one line that `<n>` sources are still indexing, run `sleep 120` as a background command, and
   meanwhile do the next step of another piece that has one. When the sleep ends, go back to step 2. After the
   first 10 minutes, sleep 300 at a time: a large app or website source can take many minutes.

**Done when** the proof holds the last status read:

```json
{ "agentId": "e_agent_1", "readyToTest": true, "sources": [{ "id": "k_1", "status": "finished" }] }
```

**If it fails**

- A source reads `FAILED`, `partial: true` or `enabled: false`: waiting will not make it ready. Write the proof
  with `"readyToTest": false` and the source's `error` in `sources`. The lines that need it then fail in
  prove with that error as evidence, and a fix round repairs the source.
- Still not ready after 30 minutes: the same, with `"why": "still indexing after 30 minutes"`.

**Know this**

- A background sleep frees the run: other pieces' steps go on while this one waits.
- Indexing starts again when a source changes, so a fix round that changes knowledge waits for it inside its
  own task, not here.

**Do not**

- Resync or change a source here: that is a fix task's work.
- Sleep in the foreground: the other pieces would wait with it.
