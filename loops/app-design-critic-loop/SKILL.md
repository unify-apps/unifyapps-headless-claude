---
name: app-design-critic-loop
description: Critique a finished UnifyApps WEB app page by page as a demanding user and a senior designer, through whole-page screenshots, the accessibility tree and measured layout at the design width and at 375 CSS px, in the loops' own browser, with four go-live passes (sign-out and sign-in again, the address bar and branding, the notifications bell, and a coverage gate a script proves) and console and request counts per page, and report UI and UX issues ranked critical, high, minor and nitpick in a fixed category order, then write one ticket per root cause after one yes. Use when asked to review, critique, audit or QA the design or UX of a deployed web app before a go-live or a demo, "review my web app like a user", or "find UI/UX issues in the app"; a MOBILE app is `native-design-critic-loop`.
argument-hint: "<app URL> [--width 1440] [--pages N] [--flows 'checkout,signup'] [--page orders] [--no-tickets] [--nitpicks]"
user-invocable: false
---

# App design critic

One piece of a `/ua:review-loop` run: a finished WEB app (no-code or Code
Builder) judged page by page as a demanding user and a senior designer would,
at the design width and at 375, in the loops' own browser, with the config
review of a no-code app first and one ticket per root cause after one
yes. The front door runs it: it finds the app, writes the scope and says the
closing summary. This loop's steps are in [graph.json](graph.json), each with
its how-to in [nodes/](nodes/); the front door's steps command names the next
one. Who the critic is, what it sees and its rules are in
[the critic](references/critic.md).

Reached any other way, hand the ask to `/ua:review-loop` with the words and
flags as typed. A MOBILE app is the native critic's:
`native-design-critic-loop`.

The how-tos read these: [the critic](references/critic.md),
[the brief](references/brief.md), [capture](references/capture.md),
[agent prompts](references/agents.md), [checklist](references/checklist.md),
[taxonomy](references/taxonomy.md), [the report template](references/report.md)
and [tickets](references/tickets.md).
