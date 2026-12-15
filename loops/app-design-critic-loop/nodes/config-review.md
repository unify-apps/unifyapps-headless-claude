# config-review

**Job.** The performance half of a web app's review: the stored app read against the rulebook, its report written
to the solution folder, before the live critic walks the app.

## Do

1. The app is the piece's `target` in `R/scope.json` (`app:<name or id>`). Read its id and name from
   `R/solution.json`.
2. Load `ua:app-config-review` with the Skill tool and follow it as written, with a narrowed ask, not the person's
   words: the app (its cached id and name), `Whole app`, config review only, no fix offer, no ticket offer and no
   hand-off. Once its reviewers are sent to the background, write `R/waiting.json` as the loop's rules say, before you end the turn.
3. Read its report's verdict and its P0 and P1 counts from the report it wrote.
4. Say in one line: `Config review: <verdict> · <P0> P0 · <P1> P1 · <path of its report>`.
5. Write the proof `R/<piece>/proofs/config-review.json`.

## Done when

```json
{ "report": "<full path of the config review's report>", "verdict": "<its verdict>", "p0": 0, "p1": 0 }
```

## If it fails

- The app is not one of this solution's (`/ua:setup` never opened it), or is a Code Builder app: there is no config
  review. Write `{ "skipped": true, "why": "<that reason>" }` and go on to the brief.
- The review stops on a sign-in code: do what the solution guide says, then this step again.

## Know this

- Its fix and ticket offers are skipped on purpose: its P0 and P1 go into the summary's `Next:` line, nothing from
  it is fixed in this run, and the tickets of this run are the critic's, one per root cause.
- When both reviews find the same defect (a page slug the rulebook's slug rules flag, and the critic's `url-slug`
  issue), the tickets step makes it one ticket, naming the rule and the issue.

## Do not

- Do not offer a fix, file a ticket or hand off from here.
- Do not change the app: the config review only reads it.
