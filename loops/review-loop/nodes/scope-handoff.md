# scope: hand-off

Read when the router names no critic: an AI agent or an automation. The front door reviews no piece of it.

| The router answered | The run goes to | `loop` in the hand-off |
| --- | --- | --- |
| no `command`, with a `reason`: an AI agent (its experiment scorecard, `/ua:test-loop run <agent>`) or an automation (its best-practice report, `/ua:repair-loop <automation>`) | chat | `chat` |

1. **Write `R/handoff.json`:** `{ "loop": "<loop>", "why": "<the router's answer, in one line>" }`.
2. **Say it** in one line: the router's `reason`, which names where that thing's review is. Start no loop for it.
3. **Close the front door.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` now prints
   `halted`: do finish by its how-to. Nothing was made, so finish passes the gate, writes a one-line summary and
   runs the self-review.
