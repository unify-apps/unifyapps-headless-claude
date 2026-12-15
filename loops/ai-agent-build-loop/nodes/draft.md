# draft

**Job.** With checks off, one short task and spec: the agent, its instructions and a tool for each automation
piece it depends on. The agent-builder builds the agent and tests it itself.

**Do**

1. Read `R/intake/brief.md`, this piece's entry in `R/scope.json`, `R/<piece>/agent.json`, and `R/<p>/tasks.json`
   of each automation piece in its `dependsOn`: the automation's name, inputs and outputs.
2. Write `R/<piece>/tasks.json` as the example shows: one `ai-agent` task (a new agent: `entity` with no `id`).
   Body lines: `Build:` (new or changed, who chats with it and why), `Instructions:` (the whole text, in the
   brief's words), `Model:` (the one the brief names, else a Sonnet model that can call tools), `Tools:` (one per
   automation by name, with its inputs and outputs), `Knowledge:` only when the brief names a source,
   `Test it yourself:`, `Read back:`.
3. Write `R/<piece>/spec.md` as the example shows, with no publish line: the publish is asked on its own.
4. Write `{ "tasks": "R/<piece>/tasks.json", "spec": "R/<piece>/spec.md" }` to `R/<piece>/proofs/draft.json`.

```json
[{ "id": "t1", "title": "Order Desk assistant", "kind": "ai-agent", "dependsOn": [],
   "entity": { "kind": "ai-agent", "name": "Order Desk assistant" }, "proof": "The agent reads back with its instructions, model and tool, and one test message's trace calls Look up order.",
   "body": ["Build: a new AI agent Order Desk assistant, for ops staff who ask where an order is.",
     "Instructions: You help ops staff with orders. Ask for the order number when none is given, look it up with the Look up order tool, and answer with its status, customer and shipped date. Never change an order.",
     "Model: a Sonnet model that can call tools.", "Tools: Look up order, the automation of this run's Look up order piece: input orderNumber; outputs status, customerName, amount, shippedOn.",
     "Test it yourself: send one test message that needs the tool, read its trace, and fix until the tool is called and the answer names the status.",
     "Read back: the agent's instructions, model and tools."] }]
```

```markdown
# Order Desk assistant
## Requested outcome
Ops staff ask an assistant where an order is, and it answers from the order's record.
## Touches
- ai-agent · Order Desk assistant · new
## Contract
- ai-agent · create · Order Desk assistant: one tool, Look up order
## Ready when
- Asked where an order is, the assistant names its status.
```

**Done when** the proof names both files.

**If it fails**

- A tool's automation is in no piece of the run and not in the solution: the scope missed it. Ask the person once:
  add it as a piece, or build the agent without that tool. Never add a piece on your own.

**Know this**

- A tool's automation is its own piece, in this piece's `dependsOn`: this task waits until it is built, deploy
  included, so the builder reads its contract itself.

**Do not**

- Run plan or acceptance-lines, add a publish task, or propose the plan: this piece's approve does.
