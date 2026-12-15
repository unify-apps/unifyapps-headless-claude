# acceptance-lines

## Job

One acceptance line per thing the person will see or rely on, each naming the check that proves it, what those
checks will save, and who they sign in as, so approve can show it.

## Do

1. The recipe the scope entry names: read [feature recipes](../../../loop-kit/app/recipes/recipes.md) and the
   recipe it names (two when two fit). No recipe: plan from the words alone, with the same lines and checks. A
   feature that needs app code on the phone (a third-party SDK or tag) has no line here: it is an `Open:` line of
   the summary, for the app's own build.
2. The app's PRD (`R/<piece>/prd.md`, when start saved one): the requirement this feature serves. Its
   `A<n>.<m>` lines are this piece's lines, word for word, each citing its id. A feature the PRD has no
   requirement for is new to it: add `New to the PRD: <what>` under `## For the yes`.
3. Write the lines into `R/<piece>/spec.md` under `## Acceptance`, numbered, each naming its check:
   `- A1 · acceptance · A3.2 · a tap on Approve shows "Approved" on the first card`,
   `- A2 · realtime · a new request shows on the manager's list within 20 s`.
4. Under `## For the yes`: `Checks save: <what the steps save>, as the test user, on ZZ_LOOP_ test records`
   (or `Checks save: nothing; read-backs and test runs only`); for a check that sends a message,
   `Test recipient: <who>`; for a check between two people (a realtime line whose watcher is another user),
   `Second test user: <who>`. The test user is the profile's (`<solution>/.nebula/loops/profile.json`). A
   recipient or a second user the profile and memory do not name is an open question approve asks: write it
   under `## Open questions`. Each recipe question the cache, memory or the ask settles is not asked: write its
   default under `## Assumptions` as `Check this: <the default>`.
5. Under `## Business rules`: identity from the server (the signed-in user, never an id a page sends); a tap
   never waits on a side effect; the recipe's security and performance lines. Under `## Not proven when done`:
   the recipe's limits.
6. Write the proof `R/<piece>/proofs/acceptance-lines.json`.

## Done when

The proof holds `spec` (the full path of `R/<piece>/spec.md`), `lines`: one `{ "id": "A1", "check":
"acceptance" | "realtime", "prd": "A3.2" or null }` per line, each in the spec as `A<n> ·`, `saves`: the
`Checks save:` line as written, `secondUser`: the second test user or null, and `"issues": []`.

## If it fails

- An ask with nothing a person sees or relies on has no line to write: the piece takes the design way, or the
  front door's scope skips this step.

## Know this

- Only a realtime line says "within 20 s", "real time" or "live". Only what the person asked for: no line adds,
  changes or deletes a record unless the ask is about doing that, and no line waits on work the plan leaves
  undone.
- The steps files are written after the build, once the controls have their ids (the acceptance step). Name
  each control here by its label, as the person sees it.
- Each simulator signs in by the profile's recorded flow, so a check between two people needs a second test
  user's sign-in on the watcher.

## Do not

- Rewrite a PRD line in other words, or drop its id.
- Ask the recipe's questions here: their defaults ride in the run's plan.
