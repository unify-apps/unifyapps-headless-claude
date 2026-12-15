# design

**Job.** Write what the automation will be and how each acceptance line will be proven, in `R/<piece>/design.md`,
so approve can show it. Nothing is built.

**Do**

1. From `R/<piece>/context.md` and the requirement, write `R/<piece>/design.md` with the sections in Know this.
2. **Acceptance lines.** A ticket's lines go in word for word, numbered `A1`, `A2`, … in its order. From words, write
   each line in the PRD's given-then shape: "Given <records>, when <trigger with input>, then <what the run returns
   or writes>". One line per behaviour the requirement names, the failure it must handle included.
3. **Seed records** for each line: the object, every required field, and a name that starts with the piece's
   prefix, `ZZ_LOOP_<piece>_<MMDDHHmm now>` (`ZZ_LOOP_p2_12021843`). Every unique field (a key, an email, a code)
   gets its own value in each line's records: no two lines share one.
4. **A send** with no test recipient in the requirement: one AskUserQuestion, "Where should test runs of <automation>
   send?", with the person's own address or channel as the first option. A send never goes to a real person.
5. **Deploy.** Read the piece's `deploy` call in `R/scope.json`. Run: write the `deploy <automation>` line. Skipped:
   write "Not deployed: <the call's reason>".
6. Write `{ "file": "R/<piece>/design.md", "lines": <count> }` to `R/<piece>/proofs/design.json`.

**Done when.** `design.md` has every section, at least one acceptance line, and seed records for each line that
needs them.

**If it fails**

- The requirement leaves the trigger or the contract open and nothing read settles it: write the choice under
  `## Assumptions` with why. Approve and the closing summary show it, and the person can change it.

**Know this**

`R/<piece>/design.md`, in this order (the yes shows the first four):

- `## Automation`: name, new or changed, the trigger (a call, a record change on an object, a schedule with its time
  and time zone), the contract (each input and output with its type; a record change or a schedule has none), each
  step in one line.
- `## Acceptance`: `A1 …`, `A2 …`, the lines the spec copies word for word.
- `## Ready when`: `deploy <automation>`, or "Not deployed: <why>".
- `## Test records`: per line, the object and each seed record; the prefix; "removed by the run's cleanup".
- `## Sends`: each send, its connection and its test recipient, or `none`.
- `## Assumptions`: every choice made without asking, with why. A change to what the person asked (another channel,
  such as an in-app notification for an email; another recipient; another trigger) is a line
  `Check this: asked <what they asked>; building <what this builds>, because <why>`: approve and the closing
  summary show it.

- An automation that a page, a code app or an AI agent calls is built as a shell and its logic (the plan step).
  Its `## Ready when` always names its deploy: the shell deploys its stub.
- A line about the real trigger (a record change fires it, a schedule runs it) is proven twice: on the saved draft by
  a test run with the trigger's input, and on the deployed version at the real-event step.
- Every value in a line is a value the run can show: a count, a field, an output key, a step that ran.
- A record change or a schedule returns nothing to anyone: no output contract, no output key. Its lines say which
  step ran, or what was sent or written. A line where it must not act ("a Draft order notifies no one") is proven
  by the run stopping before the body: no step after the trigger ran, nothing sent or written.

**Do not**

- Ask about the deploy, the test records or the connection: they ride on this piece's plan.
- Seed, read rows past 5 per object, or write to the tenant.
- Reword a ticket's acceptance line.
- Build another channel, recipient or trigger than the person asked without its `Check this:` line.
