# review

**Job.** An agent that did not write the PRD checks it, and its findings are applied and shown whole in the
document.

## Do

1. Dispatch one subagent with the brief in [review](../references/review.md). It gets the firing folder `F` and
   nothing else: it reads the PRD, the blast radius, the decisions and the look notes, and answers met or not met
   on each check, with the line it is about, into `F/review.json`.
2. Apply what it finds, in one pass. Run the write step's `prd-check` again until it exits 0.
3. Write its findings and what you did into the PRD's _Review_ section, whole, a finding you disagreed with
   included, with why.
4. A second review runs only when the first found something that changed a requirement. Two rounds at most; a
   finding still open after them stays in _Review_ as open.
5. Say one line: `Review: <f> findings, <a> applied, <o> open.` Then write the proof `R/<piece>/proofs/review.json`.

## Done when

```json
{ "rounds": 1, "findings": 5, "applied": 4, "disagreed": 1, "open": 0, "check": "passed" }
```

## If it fails

- The reviewer answers nothing usable: dispatch it once more with the same brief; still nothing, say so in
  _Review_ and in the closing lines.

## Know this

- A review the reader cannot see is a review that did not happen: the _Review_ section holds it whole.

## Do not

- Do not give the reviewer the chat, your reasoning, or anything outside `F`.
- Do not run a third round.
