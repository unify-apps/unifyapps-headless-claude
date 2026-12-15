# scope: hand-off

Read when the router names a loop that is not a scope loop, or no loop. The front door plans no piece of it.

| The router answered | The run goes to | `loop` in the hand-off |
| --- | --- | --- |
| no `command`, with a `reason` (an object model on its own, a connector) | chat | `chat` |

1. **Write `R/handoff.json`:** `{ "loop": "<loop>", "why": "<the router's answer, in one line>" }`.
2. **Say it** in one line: which loop takes the run and why. For `chat`: "<what the reason names> has no scope
   loop. Ask for it in chat, and UnifyApps Headless plans and builds it through its builder agents."
3. **Close the front door.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` now prints `halted`: do finish by its how-to. Nothing was made, so
   finish passes the finish gate, writes a one-line summary and runs the self-review.
4. **Hand over** (not for `chat`). Load `ua:<loop>` with the Skill tool and follow it as written with the same ask
   (the ticket with its ticket file, the link, the words, `R/intake/brief.md`), from its first step to its stop
   fact, and stay in it ([after the hand-over](../../../loop-kit/rules/which-loop.md#after-the-hand-over)). It
   opens its own run, asks its own questions, and its closing summary is this command's.
