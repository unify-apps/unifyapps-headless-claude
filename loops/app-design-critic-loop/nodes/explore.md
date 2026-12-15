# explore

**Job.** One explorer agent maps, uses and probes every page in scope at both widths, in the one browser; each page
it finishes goes to its page critic at once, so the critique starts while the walk goes on.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`). Dispatch one `general-purpose` agent in the background
   with the explorer prompt in [agents](../references/agents.md), its slots filled from `RUN/brief.md`. It walks
   breadth first from the first page (or only the flows or the page the way names) and finishes each page while
   it is on it, as that prompt and [capture](../references/capture.md) say: capture at rest at both widths, use
   every control within the off-limits list, run the behaviour probes, the direct open, the console and network
   counts, the URL and branding row and, where `RUN/design.md` lists the page, the design pass; time it; try what
   looks wrong a second time (`repro 2/2` or `repro 1/2`); then touch `RUN/pages/NN-<slug>/DONE`.
2. Start `bash "${CLAUDE_PLUGIN_ROOT}/loops/app-design-critic-loop/scripts/wait-pages.sh" RUN <pages-dispatched>` as a
   background command, with `<pages-dispatched>` 0 the first time. As soon as the explorer is sent, and before you end the turn, write `R/waiting.json` as the loop's rules say.
3. Each time it exits, dispatch page critics for the pages newly done: 2 or 3 small pages per agent, both widths of
   each, with the page critic prompt in [agents](../references/agents.md). A page with a design folder also gets
   its gap rows: each open row is a `design-drift` issue, placed in the category of what drifted, never critical.
   A page with more than about 20 states gets one critic per surface group instead. Start the wait again with the
   new count, until it reports `EXPLORE_DONE`.
4. Post one progress line per batch: pages done, states captured, critics sent, marked as unverified.
5. When `RUN/EXPLORE_DONE` is there, write the proof `R/<piece>/proofs/explore.json`, with `pageCritics` the
   number sent. Page critics still at work go on in the background: the next steps start now, and critique waits
   for their files before it ends.

## Done when

```json
{ "explored": "<full path of RUN/EXPLORE_DONE>", "pages": 0, "pageCritics": 0, "notifications": "ran | not reached",
  "auth": "ran | not run: <why>" }
```

## If it fails

- The explorer stops before `EXPLORE_DONE` (its context, a crash): dispatch a new explorer with the same prompt;
  it reads `navmap.md` and every `DONE`, and goes on from the first page not done.
- A page critic answers nothing: dispatch it again once for the same pages; still nothing, the coverage step names
  the gap.

## Know this

- Across the app the explorer also runs the notifications pass once, then, when the cap is reached or the app is
  exhausted, the coverage script on its own work, then, with the brief's yes, the auth pass last. Sign-out
  happens only there, only then.
- Behaviour is half of this review, and speed is part of behaviour: a page that loses the form on back has a worse
  issue than any spacing problem.
- No critic touches the browser. Each returns issues in the shape of [taxonomy](../references/taxonomy.md), each
  with a root-cause key.

## Do not

- Do not drive the browser from the main thread while the explorer works.
- Do not post a ranked list now; the report gives it once.
