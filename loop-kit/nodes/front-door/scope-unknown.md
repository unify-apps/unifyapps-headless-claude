# scope: what is this about

**Job.** Find what a thing in the brief is about when the router answers `target: unknown`: the words do not say
which app, AI agent or automation it is, or which kind of thing. One question at most, then the router again.

## Do

1. **Sure without asking.** On a `fix` run, when `R/solution.json` holds one app and no AI agent or automation the
   words could mean, it is that app: run the router again as step 3 says for a cached app, and ask nothing.
2. **One question.** Else one AskUserQuestion, with your front door's question and choices, from `R/solution.json`:
   - `build`: "What is this for?", the two likeliest cached apps, agents or automations, then "A new web app" and
     "A new mobile app". When the words are about stored values (a record, a field, a value on the person's own
     user), "Data: an object, its rows or a user's values" takes the second likeliest one's place.
   - `fix`: "What is this about?", the cached apps, AI agents, automations and objects the words come closest to,
     at most four, the likeliest first.

   The person types any other name in Other. Never guess. When the brief's files are not read yet, the question
   names them.
3. **Run the router again** with the answer, `<goal>` being your front door's goal:
   - a cached app: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask>" --verb <goal> --kind app --app "<name>" --json`;
   - a cached AI agent or automation: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<its name>" --verb <goal> --kind ai-agent --json`
     (`--kind automation` for an automation);
   - a new web app (`build`): `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask>" --verb build --kind app --new --platform web --json`
     (`--platform mobile` for a new mobile app);
   - data or an object: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask>" --verb <goal> --kind object --json`.
4. **Note it.** Write the answer into the brief's `Target:` line with `(asked)` and under `## Asked`, then add
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
5. Go back to your front door's scope, to the step that reads the router's answers, with the new answer.

## Done when

The router names a command for the thing, and the brief's `Target:` line says it was asked.

## If it fails

- The router still answers `unknown`: say in one line what is missing, add the `router-miss` signal of step 4, then
  follow [hand-off](scope-handoff.md) from its step 1, with `"loop": "chat"` and what is missing as `why`: it runs
  finish.

## Know this

- Asking what an ask is about is a router miss the self-review counts, whatever the answer.

## Do not

- Ask a second question, or pick an answer for the person.
