# escalate: what the person decides

Read from a piece's `escalate` how-to, in every loop a front door runs. The question and the answers are the same everywhere;
the piece's `escalate.md` says only where its issues and their evidence are.

**Job.** The person decides each issue a step cannot close itself: one past its fix rounds (`limit`), one owned by
something this piece does not change (`outside`: another piece of the run, or a thing no piece changes), or a
failed task whose builder found the fault in another entity (`causeElsewhere`).

## Do

1. **Read each issue**: what is still wrong, its evidence, its owner, the rounds it used.
2. **One AskUserQuestion** for every open issue, one question per issue (at most four per call; more, the next call
   right after). Each says in plain words what is still wrong, the evidence's own line and the rounds used, then
   offers these, each with what it does. Recommend none: the person chooses.
   - **Accept as is**: it stays as it is; the summary lists it under `Not proven:` with its evidence.
   - **Park it**: it stays as it is; the summary lists it under `Open:` for a later ask.
   - **One more round**: one more [fix round](fix-round.md) on this piece's plan (`limit`). For `outside` and
     `causeElsewhere` it reads **Fix <owner>**: a round on that entity, offered only when a builder can change it.
     Another piece of the run: one fix task on that piece's plan, as its `fix.md` writes it. An entity of this
     solution that no piece builds: one task for its builder on this piece's plan, through `plan revise` with
     `--impact major`, the failed task waiting on it. A thing no builder changes (a tool that is down, the
     platform) gets no such option.
   - **Stop the run**: write `R/stop.json` as `{ "why": "<piece>: stopped at <issue>" }`; finish still runs and
     offers the cleanup.
3. **Write the answers** into the proof of the step that asked, under `answers`, and leave each accepted or parked
   issue out of its `issues`:
   `"answers": [{ "issue": "<id>", "answer": "accept|park|more|stop", "why": "<their words>" }]`.
4. **`more`**: the round, then the step's check again; asked again if it still fails. Then back to the step that
   sent you here.

## Done when

Every issue the step could not close has the person's answer in its proof's `answers`. The finish gate reads only
`answers`.

## If it fails

- The person answers in words that fit no option: ask once more, with their words in the question.
- Where AskUserQuestion is not offered, end the message on the question itself, so it never reads as a summary.

## Know this

| Loop | Its issues and evidence | Added to each answer |
| --- | --- | --- |
| app | the check step's results in `R/<piece>/` | nothing |
| automation | each line's `result.md` or `deployed.md`, and `best-practice.md` | nothing |
| object | the evidence files in `R/<piece>/evidence/` | `target` (the object or task name) and `check` (`object diff`, `rows`, `test run`, `data source`, `source` or `move`): the finish gate lets that check go |
| ai-agent | each line's `R/<piece>/accept/<line id>/result.md` | nothing |

A loop not in this table says where its issues are in its own `escalate.md`.

- An answer is the person's own every time, never carried over from another issue or run.
- A piece waits for another only until that one is built, so a fault in another piece may show while that piece
  is still working: its fix goes on its own plan, never into this one's.

## Do not

- Answer for the person, recommend an option, or ask about an issue that passed.
- Change another entity, or add a piece to the run, without the person's answer.
