# explore

**Job.** One explorer agent, the only one on the device, maps, uses and probes every page in scope; each page it
finishes goes to its page critic at once, so the critique starts while the walk goes on.

## Do

1. Read `RUN` and the device from `R/<piece>/proofs/brief.json`. Dispatch one `general-purpose` agent in the
   background with the explorer prompt in [agents](../references/agents.md), its slots filled from `RUN/brief.md`.
   It walks breadth first from launch (or only the flows or the page the way names) and finishes each page while
   it stands on it, as that prompt and [capture](../references/capture.md) say: capture at rest with
   `scripts/capture.sh`, use every pressable within the off-limits list, run the behaviour probes, time the page
   open, back, every sheet and every allowed core action (3 runs each, cold start once per run first), record the
   key transitions on video on an iOS simulator or Android, try what looks wrong a second time (`repro 2/2` or
   `repro 1/2`), then touch `RUN/pages/NN-<slug>/DONE`.
2. Start `bash "${CLAUDE_PLUGIN_ROOT}/loops/native-design-critic-loop/scripts/wait-pages.sh" RUN <pages-dispatched>`
   as a background command, with `<pages-dispatched>` 0 the first time. As soon as the explorer is sent, and before you end the turn, write `R/waiting.json` as the loop's rules say.
3. Each time it exits, dispatch page critics for the pages newly done: 2 or 3 small pages per agent, with the page
   critic prompt in [agents](../references/agents.md). A page with more than about 20 states gets one critic per
   surface group instead (for a chat page: composer and attachments; sending and answers; answer actions and
   sheets; edge replies and navigation). Start the wait again with the new count, until it reports
   `EXPLORE_DONE`.
4. Post one progress line per batch: pages done, states captured, critics sent, marked as unverified.
5. When `RUN/EXPLORE_DONE` is there, write the proof `R/<piece>/proofs/explore.json`, with `pageCritics` the
   number sent. Page critics still at work go on in the background: critique starts now and waits for their files
   before it ends.

## Done when

```json
{ "explored": "<full path of RUN/EXPLORE_DONE>", "pages": 0, "pageCritics": 0, "recorded": true }
```

`recorded` is false on a physical iPhone, where only stills are taken.

## If it fails

- The explorer stops before `EXPLORE_DONE`: dispatch a new explorer with the same prompt; it reads `navmap.md` and
  every `DONE`, and goes on from the first page not done.
- The explorer reports that screenshots fail with "Developer App Certificate is not trusted" (a physical iPhone):
  ask the person to trust it under Settings → General → VPN & Device Management (the phone needs internet for that
  check), then dispatch the explorer again. Never fall back to a simulator without asking.
- A page critic answers nothing: dispatch it again once for the same pages; still nothing, coverage names the gap.

## Know this

- Behaviour is half of this review, and speed is part of behaviour: a page that loses the form on back, or hides
  the submit button under the keyboard, has a worse issue than any spacing problem.
- No critic touches the device. Each returns issues in the shape of [taxonomy](../references/taxonomy.md), each
  with a root-cause key.

## Do not

- Do not drive the device from the main thread while the explorer works.
- Do not post a ranked list now; the report gives it once.
