# ripple

**Job.** The blast radius: every entity the feature can reach, from a script over the solution's own wiring, so
the same app and targets give the same list every run; then your ranking on top of it.

## Do

1. `node "${CLAUDE_PLUGIN_ROOT}/loops/feature-prd-loop/scripts/feature.mjs" ripple --targets <F>/targets.json --out <F>/blast-radius.json`.
   It walks the seven layers of [ripple](../references/ripple.md): direct, shared data, write conflict, schema,
   contract, navigation and roles, deploy. It writes one row per entity, each with the layer that found it and the
   chain that proves it.
2. **Reason on top of the list, never instead of it.** Rank each row's risk, and add the collisions no graph edge
   carries: two features that fight over the same state, an assumption the ask makes that the app's current
   behaviour contradicts. A row you add is marked `semantic` and says what it rests on.
3. A row you judge harmless stays, with `risk: "low"` and the reason.
4. Say one line: `Ripple: <n> entities in the blast radius, <h> high risk.` Then write the proof
   `R/<piece>/proofs/ripple.json`.

## Done when

```json
{ "blast": "<F>/blast-radius.json", "rows": 14, "high": 3, "semantic": 1, "byLayer": { "direct": 4, "shared-data": 3 } }
```

## If it fails

- The script exits with an error: say it in one line; a cache read it names as missing is refreshed once, then
  the script runs again. Never write the blast radius by hand.

## Know this

- The blast radius is the script's. You rank it and add to it; you never shorten it. The write step's check fails
  on a row the impact table drops.

## Do not

- Do not remove a row the script found.
