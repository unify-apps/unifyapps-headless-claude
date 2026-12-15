# scope: what is this for

Read when the router answers `target: unknown`. Ask at most one question, and never guess.

1. **A deployed address or a bundle id** that is not in this solution is still a review. An `https` address is a
   web app; an id shaped like `com.example.app` is a mobile app. Run the router again as an app this solution does
   not hold: `node "${CLAUDE_PLUGIN_ROOT}/loop-kit/loops.mjs" target "<the address or id>" --verb review --kind app --new --platform web|mobile --json`,
   and say in one line which you took it for.
2. **A builder link of an app on this tenant** (`/interfaces/<id>` or `/apps/<id>`) that this solution does not
   hold: the router answers `unknown` for it even with `--new`. Find where it lives with `solution locate` and offer
   to link it here, as the solution guide's "Where work belongs" says; once linked, refresh and run the router again.
   On no, review it from its address as `url:<its deployed address>`.
3. **Anything else.** One AskUserQuestion, "Which app?", with the solution's apps from `R/solution.json` as the
   options (at most four, the likeliest first). Run the router again with the answer.
4. **No answer, or "none of these":** write `R/stop.json` as `{ "why": "review: the app is not named" }`. The steps
   command then prints `halted`: do finish, which writes the one-line summary and the self-review.

When you asked, add the router-miss signal the scope how-to names.
