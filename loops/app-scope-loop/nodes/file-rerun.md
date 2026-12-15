# file: a re-run

Read from [file](file.md) step 4, when `R/<piece>/slices.json` holds the check's `slices` from a PRD version before
this one.

By each slice:

| Slice | What the run does |
| --- | --- |
| new | written out as [file](file.md) step 2 says |
| changed | written out again, and named in the closing summary as changed, with what changed, so the person updates that ticket |
| unchanged | nothing |
| dropped | named in the closing summary as dropped, with why |

A ticket is never deleted, and nothing rewrites a ticket under the person working on it: the run says what changed
and they decide. Count each changed and dropped slice for the proof, then go back to [file](file.md) step 5.
