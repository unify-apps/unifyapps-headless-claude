# scope: hand-off

**Job.** Close the run when nothing in the ask is your front door's: each thing belongs to another front door, or to
no loop, and the run goes there with the same ask. When the ask also holds a piece your front door does, your
scope keeps the other part under `"later"` in `R/scope.json` instead, and finish names its command.

| Your front door's goal | The router answered | It goes to | `loop` in the hand-off |
| --- | --- | --- | --- |
| any | no `command`, with a `reason` (a connection, a connector, an environment variable, a team or a role) | chat | `chat` |

## Do

1. **Write `R/handoff.json`:** `{ "loop": "<loop>", "why": "<the router's answer, in one line>" }`. When the ask
   holds more than one thing, hand off the first in the brief's order and say the others in one line each, for a
   later run.
2. **Say it** in one line: which loop takes the run and why. For `chat`: "<what the reason names> has no loop. Ask
   for it in chat, and UnifyApps Headless does it there through its builder agents."
3. **Close the front door.** `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/engine/steps.mjs" --run "R"` now prints `halted`: do
   [finish](finish.md) by its how-to, which offers the cleanup. Nothing was made or changed, so cleanup undoes
   nothing, the finish gate passes, the summary is one line, and the self-review still runs, so a router miss is
   counted.
4. **Hand over** (not for `chat`). Load the `ua:<loop>` skill and follow it as written with the same ask (the words,
   the ticket with its ticket file, the link, the run id; a design, prototype or page link goes on as its design),
   from its first step to its stop fact, and stay in it
   ([after the hand-over](../../rules/which-loop.md#after-the-hand-over)). It opens its own run, asks its own
   questions, writes the ticket's comment and status when the person allows it, and its closing summary is this
   command's. When you had to ask what the ask was about, add the `router-miss` signal to the run it opens:
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run <its run folder> --key router-miss --stage route --reason "<what was missing>"`.

## Done when

`R/handoff.json` names the loop, finish has run, and the loop it names has its own run (or, for `chat`, the person
has the line).

## If it fails

- The loop it names cannot load: say so in one line with its name, and stop.

## Know this

- The hand-off is for a whole ask your front door does nothing of. A part of a mixed ask waits under `"later"`.

## Do not

- Make or change anything here, or ask before handing over: the router already answered.
