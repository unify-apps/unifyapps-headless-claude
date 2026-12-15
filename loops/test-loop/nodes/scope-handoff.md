# scope: hand-off

Read when the router names a loop this table lists, a `no graph for loop` problem names one, or the router answers
no `command`. The front door tests no piece of it: the whole run goes to that loop. Routed before a run opened
(the door's § Before the run): skip steps 1 and 3.

## The loops still handed off

These test loops run their own run from their own SKILL.md, not as a piece:

| Loop | Mode | Tests |
| --- | --- | --- |
| `app-test-signoff-loop` | run, on a ticket | the fix a web app's ticket names |
| `app-test-affected` | run, on a pull request link | the cases a code app's pull request reaches |

## Do

1. **Write `R/handoff.json`:** `{ "loop": "<loop>", "why": "<the router's answer, in one line>" }`; `"loop": "chat"`
   when the router answered no `command`.
2. **Say it** in one line: which loop takes the run, in which mode, and why. For `chat`: the reason the router gives;
   for an automation, name `/ua:build-loop <automation>` and `/ua:repair-loop <automation>`, whose test runs prove
   it. Ask nothing, and start neither: the person types the one they want.
3. **Close the front door.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` now prints `halted`: do finish by
   its how-to. Nothing was made, so it passes the finish gate, writes a one-line summary and runs the self-review.
4. **Hand over** (not for `chat`). Load `ua:<loop>` with the Skill tool and follow it as written with the same ask:
   the app or agent, `--walk`, `--heal` or `--fix` when the ask had them, a suite or plan name after the app in `run`
   mode, and for `app-test-signoff-loop` the ticket key
   and `for <app URL>`. Follow it from its first step to its
   stop fact and stay in it
   ([after the hand-over](../../../loop-kit/rules/which-loop.md#after-the-hand-over)). It opens its own run, asks
   its own questions, and its closing summary is this command's.
