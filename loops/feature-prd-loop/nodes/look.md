# look

**Job.** Open the deployed app on the blast-radius surfaces and their immediate neighbours, read-only, to see what
config cannot show: what a condition hides, what a role actually sees, what an automation really returns.

## Do

1. Pick the surfaces as [look](../references/look.md) § Which surfaces says: the blast-radius rows' pages and their
   immediate neighbours, no others.
2. Sign in as an existing test user per role (look § Signing in). A role with no test user leaves its facts
   unverified and says so; nothing is created to get around it.
3. On each surface, navigate and read what look § What to confirm on a surface names.
4. Write one note per surface, `F/look/<surface>.md`: what config predicted, what the screen did, and whether they
   agree. A disagreement goes straight into the PRD.
5. Say one line: `Look: <s> surfaces, <d> disagreements, <u> facts unverified.` Then write the proof
   `R/<piece>/proofs/look.json`.

## Done when

```json
{ "surfaces": 5, "notes": "<F>/look/", "disagree": 1, "unverified": 2, "browser": true }
```

## If it fails

- No browser (the `playwright` MCP or the `app-testing` bridge is missing): look § When there is no browser. The
  PRD is still written, with every runtime fact marked unverified; the proof says `"browser": false`.
- The app was never published (`mcp__plugin_ua_application-builder__list_interface_versions` with
  `kind: "published"` lists none): there is nothing to open. Open no browser and send no helper; mark every runtime
  fact unverified, name it in the PRD's open questions, and write the proof with `"browser": false, "why": "never
  published"`.

## Know this

- Read-only: navigate and read. A fact that would need a write to confirm stays unverified, named.
- Close every browser this step opened before finish; finish checks it.

## Do not

- Do not submit, delete, email, pay, notify another person, change another user's data, or touch account or
  security settings.
- Do not author, run or submit a test, or operate Test Studio through the browser.
