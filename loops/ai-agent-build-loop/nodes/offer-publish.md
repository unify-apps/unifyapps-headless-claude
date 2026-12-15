# offer-publish

**Job.** Ask the agent publish question on its own, once every line passed or the person accepted it.
Publishing makes the draft live for everyone who chats with the agent, so the saved plan never covers it.

**Do**

1. Who gets the change: `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" impact ai-agent <agent id> --change logic --json` (the apps, pages and
   channels that reach the agent).
2. One AskUserQuestion, the agent publish approval:
   "Publish <agent>? Everyone who chats with it gets the change at once: <apps and pages from step 1>.
   Change: <one line>. Tests: <passed>/<lines> lines passed<, n accepted as they are>."
   Options, in this order: `Keep as a draft (Recommended)` · `Publish`.
3. Write the proof `R/<piece>/proofs/offer-publish.json`.

**Done when** the proof holds the answer and the person's own words:

```json
{ "answer": "publish", "words": "Publish" }
```

`answer` is `publish` or `draft`.

**If it fails**

- `impact` reads `unknown` for a reader: run `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" solution refresh --json` once and ask it again. Still
  unknown: name it in the question as "not known".
- The person is away: the step waits. The run never publishes on its own.

**Know this**

- The recommended option is the one that releases nothing. A publish takes no default and no "for the rest of
  the run": each publish is its own yes.
- The next step reads this answer: `publish` adds the publish task; `draft` marks the publish skipped.

**Do not**

- Fold this question into approve's question or any other.
- Publish here.
