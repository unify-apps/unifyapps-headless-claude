# file

**Job.** Write the approved tickets out in build order, one file each, for the person to file where their team keeps
its work, and record them on the PRD version, so `docs/prd/<agent>.md` shows them. This plugin ships no issue-tracker
tools, so nothing is sent anywhere.

## Do

1. **Filed before?** `R/<piece>/keys.json` holds the keys a stopped run left behind: a ticket with a key is already
   filed and is not written out again.
2. **Write them out** into `R/<piece>/tickets/`: one Markdown file per ticket, T0 first, with the ticket's `title`,
   its rendered `description` (with the marker `nebula-scope/<agent>/<T n>`, and the agent's id once it exists), the tickets it depends on, and
   its assignee; and `index.md`, the build order.
3. **Keys.** Ask the person once, after they have filed, for the keys or links they got, and add each
   `{ "key", "url" }` to `R/<piece>/keys.json`. A person who keeps no keys says so, and the run goes on with the
   slice ids.
4. **Record them.** Write `R/<piece>/filed.json`, one row per ticket: `slice` (T0, T1…), `title`, `key` and `url`
   where the person gave them, `depends` and `requirements`. Then
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/ua.mjs" prd tickets <agent> --version <n> --file R/<piece>/filed.json --json`.
5. Write the proof `R/<piece>/proofs/file.json`.

## Done when

```json
{ "written": 4, "files": "R/p1/tickets", "keys": "R/p1/keys.json", "recorded": true }
```

## Know this

- A ticket is never deleted. A dropped one is named in the closing summary with why.

## Do not

- Do not write the tickets out before approve has its proof, or write a filed ticket out as new again.
