# scope: what is this for

Read when the router answers `target: unknown`, or a design link names no app: it could be two kinds of thing, or
which app it is cannot be told.

1. **One question.** One AskUserQuestion, "What is this for?", four options in this order: a web app, a mobile
   app, an AI agent, an automation; the router's hint first when it gave one. The person types a cached app,
   agent or automation by name in Other. Never guess.
2. **Run the router again** with the answer:
   - a web app: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask>" --verb scope --kind app --new --platform web --json`
     (`--platform mobile` for a mobile app; `--app "<name>"` in place of `--new --platform …` for a cached app);
   - an AI agent: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the ask>" --verb scope --kind ai-agent --json`
     (`--kind automation` for an automation).

   If the router still answers `unknown`, say in one line what is missing, then follow
   [hand-off](scope-handoff.md) from its step 1, with `"loop": "chat"` and what is missing as `why`.
3. **Note it.** Write the answer into the brief's `Target:` line with `(asked)` and under `## Asked`, then add
   `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" signals add --run "R" --key router-miss --stage route --reason "<what was missing>"`.
4. Go back to [scope](scope.md) step 3 with the new answer.
