# critique

**Job.** Judge what no single page shows: one consistency critic for all pages and one flow critic for the
navigation and probes, both from saved evidence, once the walk is done.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`). `RUN/EXPLORE_DONE` is there. Do not wait for the page
   critics still at work: neither of these two critics reads their files.
2. In one message, dispatch two `general-purpose` agents in the background with the prompts in
   [agents](../references/agents.md):
   - **the consistency critic**: the same thing should look and behave the same everywhere, theme included (colour
     per role, corner radius, shadow, borders, fonts, hover and focus styles), at both widths. It writes
     `RUN/findings/consistency.md`.
   - **the flow critic**: dead ends, lost state, confusing back behaviour, dialogs without a way out, flows that
     take too many steps, and what the phone width loses, with the branding, notifications and auth records. It
     writes `RUN/findings/flow.md`.
3. Once the critics are sent, write `R/waiting.json` as the loop's rules say, before you end the turn. Post one progress line when both have
   answered, with their counts per severity, marked as unverified.
4. When both have answered and every page critic's file is in `RUN/findings/`, write the proof
   `R/<piece>/proofs/critique.json`.

## Done when

```json
{ "findings": ["<full path of each RUN/findings/*.md>"], "consistency": { "critical": 0, "high": 0, "minor": 0, "nitpick": 0 },
  "flow": { "critical": 0, "high": 0, "minor": 0, "nitpick": 0 } }
```

## If it fails

- A critic answers nothing, or its file is missing: dispatch it again once with the same prompt; still nothing,
  write that critic's counts as `null` with `"why"`, and the report says the pass did not run.

## Know this

- None of them touch the browser. Each returns issues in the shape of [taxonomy](../references/taxonomy.md), each
  with a root-cause key, so the merger groups by key.
- The flow critic reads `RUN/auth.md` with the sign-in again's result in it: where the app returned after the
  person signed in.

## Do not

- Do not judge the pages again here; the page critics did that while the walk went on.
- Do not trust any finding yet: the coverage gate and the merge come first.
