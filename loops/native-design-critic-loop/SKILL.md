---
name: native-design-critic-loop
description: Critique a finished mobile app (iOS or Android, production or release build) page by page as a demanding end user, through argent screenshots and the accessibility tree, and report UI and UX issues ranked critical, high, minor and nitpick in a fixed category order. Use when asked to review, critique, audit or QA the design or UX of a running mobile app, "review my app like a user", or "find UI/UX issues in the app"; a WEB app is `app-design-critic-loop`.
argument-hint: "<app name or bundle id> [device] [--pages N] [--flows 'checkout,signup'] [--page home]"
user-invocable: false
---

# Native app design critic

One piece of a `/ua:review-loop` run: a finished iOS or Android app (a
production or release build) judged page by page as a demanding end user
would, through argent screenshots and the accessibility tree. The front door
runs it: it finds the app, writes the scope and says the closing summary.
This loop's steps are in [graph.json](graph.json), each with its how-to in
[nodes/](nodes/); the front door's steps command names the next one. Who the
critic is, what it sees and its rules are in [the critic](references/critic.md).

Reached any other way, hand the ask to `/ua:review-loop` with the words and
flags as typed. A WEB app is the web critic's: `app-design-critic-loop`.

The how-tos read these: [the critic](references/critic.md),
[the brief](references/brief.md), [capture](references/capture.md),
[agent prompts](references/agents.md), [checklist](references/checklist.md),
[taxonomy](references/taxonomy.md) and [the report template](references/report.md).
