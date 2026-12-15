# plan

**Job.** Draft this piece's tasks for the agent-builder in `R/<piece>/tasks.json`. This piece's approve saves them
as its own plan. Nothing changes on the tenant here.

**Do**

1. Read `R/<piece>/agent.json`, `R/<piece>/lines.json` and this piece's entry in `R/scope.json`.
2. Name each part the lines need changed, and the full tool the builder uses for it:

   | Part | Tool |
   |---|---|
   | a new agent (`new:ai-agent`) | `mcp__plugin_ua_agent-builder__create_agent` |
   | instructions, model, role and goal | `mcp__plugin_ua_agent-builder__update_agent` |
   | a tool on an automation, its description | `mcp__plugin_ua_agent-builder__add_tools`, `mcp__plugin_ua_agent-builder__update_tools` |
   | an app action | `mcp__plugin_ua_agent-builder__add_app_action` |
   | knowledge | `mcp__plugin_ua_agent-builder__add_knowledge`, `mcp__plugin_ua_agent-builder__attach_knowledge_sets` |
   | skills | `mcp__plugin_ua_agent-builder__save_skill`, `mcp__plugin_ua_agent-builder__attach_skills` |
   | denied topics | `mcp__plugin_ua_agent-builder__set_guardrails` |

3. Write the tasks in the shape `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" plan create` takes, with ids of this piece (`t1`, `t2`, …):

   ```json
   [{ "id": "t1", "title": "Support agent: look up an order with the Look up order tool", "kind": "ai-agent",
      "entity": { "kind": "ai-agent", "name": "Support agent", "id": "e_agent_1" }, "dependsOn": [],
      "body": "…", "proof": "…" }]
   ```

   The body, five lines or more: read the live agent with `mcp__plugin_ua_agent-builder__get_agent` first; each
   part and its tool; the lines it serves, word for word; new instructions as the whole text in a file
   (`instructionsFile`), never a fragment. A new agent is one task, `entity` with no `id`, its body naming the
   name, role, goal, the whole instructions, the model (Know this), a tool for each automation of the pieces it `dependsOn`, and
   knowledge only when the ask names a source. The proof: the `get_agent` fields that moved, and one
   `mcp__plugin_ua_agent-builder__send_test_message` with its `mcp__plugin_ua_agent-builder__read_trace`
   showing the change reached the model (the tool in `toolsOffered`, the source searched).
4. Write the proof `R/<piece>/proofs/plan.json`.

**Done when** `{ "file": "R/p2/tasks.json", "tasks": ["t1", "t2"] }`.

**If it fails**

- A line needs something that is not the agent's (a new automation, an object field, a page): the scope missed
  a piece, which scope names up front. Ask the person once: add it as a piece, or build the agent without it.
  Never add a piece on your own.

**Know this**

- Two `ai-agent` tasks on one agent must wait one on the other: the plan refuses two of one kind on one entity
  side by side. One task for a small change; a chain when knowledge is added, so the instructions that say
  when to search come after it.
- A tool's automation is its own piece, in this piece's `dependsOn`: its tasks wait until it is built and deployed. Name it by the name and id in that piece's `R/<p>/proofs/build.json` (by name while it still builds;
  approve adds the id). The builder reads its inputs with `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" cache wf <automation> --contract`.
- A source works only when the agent reaches it, `companyKnowledge` is on and the instructions say when to
  search. Say all three in the body.
- **The model.** `mcp__plugin_ua_agent-builder__list_models` with `forSlot: "TEXT_GENERATION"` and `nameContains`
  set to the model the ask names, else `"Sonnet"`; take the `id` and `name` of the first card in `models` with
  `canCallTools: true` (a tool needs it) and `connectionActive: true`. A reply saved to a file because it is too
  long holds the same `models` list: read that card's two values from it, nothing else.
- The plan refuses TBD, TODO, "to be decided" and the like in a body or proof.

**Do not**

- Add a publish task. The publish is asked on its own after prove (`offer-publish.md`).
- Remove a tool, skill or source without naming it in the task's `deletes`: the person is asked first.
