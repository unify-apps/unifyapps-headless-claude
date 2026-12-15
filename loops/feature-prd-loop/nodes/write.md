# write

**Job.** Write the PRD, with its computed impact table, and pass the mechanical check without relaxing the
document.

## Do

1. **This ask's decisions.** Write `F/decisions.json`: every row of `features/<app slug>/decisions.json` whose
   `askFingerprint` is this ask's, in the same shape. The check and the reviewer read this file.
2. **The document.** Write `F/prd.md` in the shape of [the document](../references/prd.md). Requirements are
   numbered `R<n>`, in the order a reader meets them: `app-test-discover-loop` reads a PRD's requirements by that
   numbering.
3. **The impact table is computed, never typed.**
   `node "${CLAUDE_PLUGIN_ROOT}/loops/feature-prd-loop/scripts/feature.mjs" impact-table --blast <F>/blast-radius.json`, and paste what it prints into
   _Impact on the existing app_.
4. **The check.**
   `node "${CLAUDE_PLUGIN_ROOT}/loops/feature-prd-loop/scripts/feature.mjs" prd-check --prd <F>/prd.md --blast <F>/blast-radius.json --decisions <F>/decisions.json`. It exits 1 and
   names what is missing (a requirement with no edge cases, a blast-radius row absent from the impact table, a
   decision with no proof and no answer, a placeholder, a provenance line short of a fact). Fix what it names and
   run it again until it exits 0.
5. Say one line: `Write: <r> requirements, <e> edge cases, check passed.` Then write the proof
   `R/<piece>/proofs/write.json`.

## Done when

```json
{ "prd": "<F>/prd.md", "requirements": 12, "edgeCases": 31, "check": "passed" }
```

## If it fails

- The check names a row the table does not show: the table was edited by hand. Paste the script's table again.

## Know this

- Every requirement, edge case and line about what must not break cites where its fact came from. A fact nothing
  proved is marked unverified, never smoothed over.

## Do not

- Do not relax the document to make the check pass, or drop a row of the impact table.
