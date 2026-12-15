<!-- loop-kit's copy of skills/native-loops/loop-orchestrator/references/stages/sweep.md, kept the same until every loop reads this one. -->
# Stage: sweep (same bug elsewhere)

## Contents

- Before the plan: what already does this
- When it runs
- What to search
- A hit is not yet a match
- The sweep file
- Matches: fixed or parked
- The gate
- On the automation fix loop
- Done when

A bug often lives in more than one place. A table copied onto three pages carries the
same broken filter three times; four automations call the same node the same
wrong way. When a fix passes, this stage looks for the same fault on the
solution's other pages, modules and automations, and every match it finds
becomes one more issue, fixed and retested in the same run. The person never
has to come back and type "now do the same on the other tables".

## Before the plan: what already does this

Before a job is briefed, and before the plan approval on the Find issues way,
look once for what the app already has that does what the fix needs: a modal,
a confirm step, a validator, a formatter, a shared module, an automation
node. Search the words of the fix hint:

```
ua cache grep "<what the fix adds>"
ua cache grep "<what the fix adds>" --automations
```

The job's brief carries one line, `Reuse: <block, module or automation · id>
for <issue id>`, or `Reuse: none found (<the searches>)`. The builder reuses
what the line names instead of building a second one.

## When it runs

Once per job, right after [test-and-fix](test-and-fix.md) verifies it, for
every issue of the job that is `verified`. An issue the person accepted was not
fixed, so it is not swept. A match a sweep found is never swept again: the
sweep that found it already looked at the whole solution.

Whether matches are fixed is settled up front, before any fix: the plan
approval's call asks the sweep question as its second question
([approvals](../../rules/approvals.md)). On the Reproduce way, which has no plan
approval, the sweep question rides in a question round that is already
happening, such as the run settings; it never opens a round of its own. With
no round, it takes "Only list them": each match is parked
(`parked (listed: no round asked the sweep question)`), and the closing
summary's `Same bug elsewhere:` lines say so. Fixing a match is an effect
outside what the person approved, so it is never assumed. Its answer covers
every sweep of the run, so nothing is asked after the fix.

## What to search

Search for the fault, not the place: what the fix changed, in the words the
config stores it in.

| The fix changed | Search |
| --- | --- |
| a block's look, content or settings (`config`) | `ua cache grep "<the value or key it changed>" --field <path>` (every cached app of the solution), keeping hits on the same component type |
| an event chain (`event`): a missing refresh, the wrong action | `ua cache grep "<the action type or target>"`, then `ua cache events --app-id <app> <page> --name <block>` on each hit |
| a data source or a binding (`data source`, `state`) | `ua cache grep "<the expression or parameter>"`, then `ua cache ds` on each hit |
| a shared module or card | the same config in the solution's other modules (`cache grep`); its own pages are already retested by its job (`loops impact`) |
| an automation node or its code (`automation`) | `ua cache grep "<the resource, field or expression>" --automations`, then `ua cache wf <id>` on each hit |
| an AI agent's instructions, or an object's field | nothing to sweep when the fault belongs to that one agent or object; the `- Searched:` line says so |

The cache holds no TypeScript source, so an automation search matches what a
node stores: its resource, its inputs, its field names and expressions.

## A hit is not yet a match

A hit is a match only when the same fault is there: the same wrong value, the
same missing step, the same wrong binding. Read the hit's own config
(`cache blocks`, `cache events`, `cache ds`, `cache wf`) before calling it one.
A hit that already has the fix, or does something different on purpose, is
not a match; it is counted on the `- Searched:` line and nothing else.

## The sweep file

`issues/sweep-<job>-<n>.md`, `<n>` the attempt whose retest passed, in the
issue log's shape ([formats](../../rules/formats.md) § Sweep file). It is written even
when nothing matched, with an empty table: the finish gate reads its
`- Swept for:` line to know the sweep ran.

```
# Sweep — page-orders attempt 1
- Run: <run-id> · stage sweep · after issues/retest-page-orders-1.md
- Swept for: RP1-01
- Searched: RP1-01 · cache grep "favouriteButton" --field component → 4 hits, 2 matches
- Matches: fix (the sweep question said yes)

| id | page (name · id) | region / element | check | rule | severity | kind | expected | actual | evidence | fix hint | cause | owner | device | status | attempt | steps |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SW1-01 | Wishlist · e_… | favouriteButton b_… | sweep | same as RP1-01 | critical | logic | the save runs before the early return | the early return runs first | cache events --name favouriteButton | same change as RP1-01 | event | page | config | open | 0 | steps:repro/SW1-01/steps.md |
```

A match's id is `SW<g>-<nn>`, `<g>` the sweep's number in the run. Its `rule`
is `same as <issue id>`, and its `severity` and `kind` are its source's. An
automation match has no page: its `page` cell names the automation
(`automation <name> · <id>`) and its `region` the node. The table keeps the
issue log's columns, so it lints: `loops run finish` refuses a sweep file
that does not.

## Matches: fixed or parked

**Fixed** (the sweep question said yes): each match joins the job that fixed
its source, as that job's next attempt, taking the page lock of the match's
page, with the brief "same change as <issue id>" and the source's fix report
line. A match on a page another job of the run holds goes to that job
instead: never two jobs on one page. An automation match is an automation job
of its own, deployed once its test run passes ([fix](fix.md) § Automation job). Each match is retested like any issue
(`loops queue add --kind retest --issues <id>`) and closed by its retest file.
When its source has recorded steps, the sweep copies its steps file to
`repro/<match id>/steps.md`, changed to the match: its `- Page:` line, route
and block ids are the match's, `- Flow:` is `none (sweep copy)` (the source's
argent flow taps the source's page), and `Data:` and `Expect:` name the
match's record and element. The match's `steps` cell names that copy, and its
retest is a `replay` of it (`loops queue add --kind replay --issues <id>`),
which writes its result in `repro/<match id>/replay-<n>/` like any replay, so
the match is proven the way its source was.
A match that needs an object change or an AI agent publish still waits on that
approval.

**Parked**, its status `parked (<why>)`, when the person chose to list matches
only or no round asked the sweep question (§ When it runs), another session
holds the match's page, or the change needs an approval the person declined. A match past `limits.maxAttempts` goes to the
escalation like any issue; an accept there logs `check.accepted` with its id
and the check `sweep`.

## The gate

`loops run finish` refuses a fix run while an issue whose fix passed has no
sweep written after that fix that names it, a sweep file does not lint, or a
match is neither verified by a retest nor parked with a reason. A park on a
match whose retest still fails is refused too: that match goes to the
escalation. When it passes it prints `Same bug elsewhere:` with each match
and what became of it, and the closing summary copies those lines.

## On the automation fix loop

That loop has no board, so its finish runs
`loops sweep check --run <RUN> --passed <the issues whose re-run passed, or none>`,
which reads the same `issues/sweep-*.md` and `issues/retest-*.md` files.

## Done when

Every verified issue of the run is named on a sweep file's `- Swept for:`
line, every match is verified by its retest or parked with a reason, and the
closing summary lists each match.
