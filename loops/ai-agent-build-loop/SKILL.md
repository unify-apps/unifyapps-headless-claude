---
name: ai-agent-build-loop
description: The AI agent piece of /ua:build-loop. Makes a new AI agent or changes one that exists (its instructions, tools, knowledge, skills and guardrails) through the agent builder in the piece's own plan, replays each acceptance line as a test message with its trace read when the person asks for checks, and asks the publish on its own. Reached only through /ua:build-loop, which reads the ask, splits it into pieces and walks this piece's steps; never started on its own.
user-invocable: false
---

# AI agent build loop

The AI agent piece of `/ua:build-loop`. The front door runs it; to build or change an AI agent, use
`/ua:build-loop`. A new agent is a piece too: its plan creates it. To write an agent's PRD and tickets first, use
`/ua:scope-loop`.

- Its steps, in order, with what each does and whether the front door may skip it: [graph.json](graph.json).
- How to do each step: `nodes/<step>.md`, named by the step's `howto`. Each step ends by writing its proof,
  `R/<piece>/proofs/<step>.json`.
