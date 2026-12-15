# write-report

**Job.** Write the review's report in its fixed order and give the ranked list once, in chat.

## Do

1. Read `RUN` from `R/<piece>/proofs/brief.json` (`run`), then `RUN/merged.md`, the coverage proof's `notCovered`
   and the config review's proof, when it ran.
2. Write `RUN/report.md` with [the report template](../references/report.md). The order is fixed and never changes:
   - severity: **Critical → High → Minor → Nitpick**;
   - within a severity, the category order in [taxonomy](../references/taxonomy.md);
   - within a category, the page order of the navigation map.
   Every line still missing after the coverage gate goes into its coverage section as "not covered".
3. Reply in chat with the counts table, the critical and high titles, and the report's path. Offer to publish it
   as a shareable page.
4. Write the proof `R/<piece>/proofs/write-report.json`.

## Done when

```json
{ "report": "<full path of RUN/report.md>", "critical": 0, "high": 0, "minor": 0, "nitpick": 0 }
```

## If it fails

- A section has no issue: it still appears, with "None found."

## Know this

- The fixes are `app-fix-loop`'s (`/ua:repair-loop <app>`): the report is its input, never changed here.
- A second role named in the brief (`secondRole` in its proof) is a new `/ua:review-loop` run, signed in as that
  role, into `./app-critique/<app-slug>-<stamp>-<role>/`; the summary's `Next:` line names it. An issue only one
  role sees names the role.

## Do not

- Do not change the app, or fix anything the report names.
- Do not reorder the list by how sure a critic sounded.
