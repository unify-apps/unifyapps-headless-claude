# Changelog

What changed in each release of UnifyApps Headless for Claude Code.

## Unreleased

- `/ua:ua-security-review` checks the security of a page, automation, object,
  role, API, connector, AI agent or code app, a whole app, or a whole solution,
  and writes a report with a verdict per part (Following, Misconfigured,
  Vulnerable or Not checked), why, and the fix. It changes nothing until you
  say yes to a fix.
- Builders follow 41 more security best practices: API sign-in, keys, rate
  limits and CORS, tokens and sign-in providers, role and team grants,
  certificate checks, run logging, cache keys, file link expiry, content
  security policy, code apps and exports. The code app builder now follows the
  security rules too.
- Five front doors take every ask: `/ua:build-loop`, `/ua:repair-loop`,
  `/ua:scope-loop`, `/ua:test-loop` and `/ua:review-loop`. Each one reads
  what you asked, splits it into pieces and gives each piece to the loop that
  fits. The specific loops no longer have their own `/ua:` commands.
- Every loop now runs on one shared engine, `loop-kit`. A build or fix run
  cannot say it is done until its checks have passed.
- New object loops: build and fix objects, their fields and their records
  through `/ua:build-loop` and `/ua:repair-loop`.
- Data Pipelines can be built, mapped, deployed and checked, with a new data
  builder agent and the `data-pipeline` server.
- Context graphs can have an ontology model: its entities, fields and
  relationships.
- Setup finds a solution by who built it, and tells same-named solutions
  apart, through the new read-only `solution-builder` server.
- A code app can be a mobile (Expo) app. Two code builders can work on one app
  at once, each in its own checkout.
- One builder holds each page for the whole session, so a later fix goes to
  the builder that already knows the page.
- A tenant module that is turned off is named in the refusal, and a check the
  tenant could not finish asks you to try again in a minute.
- Pausing or resuming a deployed automation happens only when you ask.
- Scope runs write their tickets as files for your own tracker.
- Decks, presentations and demo videos are no longer made here: `content-loop`,
  the three `demo-` loops, `demo-kit` and `demo-video-judge` are removed. An ask
  for one is answered in one line.
- Installing for Claude Code now names the permission rules and adds them only
  when you type yes. Enter is no. A server you have not allowed yet is always
  asked about, `--yes` still adds them, and with no terminal nothing is added.
- When the safety guard cannot start, or does not answer within 30 seconds,
  Claude Code 2.1.295 or later refuses the call instead of letting it through.
- `SECURITY.md` says what the guard does and does not limit, and how to run
  builders in Claude Code's sandbox.
- A file made public now waits for your yes. Uploading an app icon, a splash
  image or a test file makes a link anyone can download, so the plugin asks
  first and names the file, its size and type. A changed file asks again. The
  icon and splash screen ask once for all their files.
- Builder agents can no longer write the files that steer a coding agent in a
  later session, such as `AGENTS.md`, a code app's own agent rules in
  `.agents`, `.cursor` or `.windsurf`, or a `Makefile`.
- A solution in a workspace builds there. Every tool call from its folder names
  the workspace (`x-ua-project-id`), so a new automation, AI agent, evaluation
  dataset, metric or experiment, context graph, and Test Studio suite or plan
  lands in that workspace instead of Global. These are no longer refused in a
  workspace solution; a connection, a custom connector and an API policy still
  are, because the platform cannot place them yet.
- A new automation is linked to the solution and kept in its workspace again:
  the platform's automation tools now answer `{ success, response }`, and that
  answer was read as nothing created.
- A solution created in a workspace goes through `create_solution`, so it is
  checked for the Headless permission like every other create.
- `/ua:check-plugin` tries the programs and websites the plugin uses, and saves
  and reads back a made-up value in the computer's sign-in store. A missing
  one fails only when the plugin cannot work without it.
- `/ua:check-plugin` names a guard too slow to answer, a sign-in store it
  cannot read, and a missing hook script, each with what to do.
- A refused tool names the permission the platform checks, `NEBULA_MCP_TOOLS`
  ("Nebula" in Settings > Governance > Roles), not the old `AGENT_LLM_TOOLS`,
  and is still recognised as a refusal when the platform says more after it.

## 0.0.14

- A browser needs no npm. Playwright ships with the plugin, so page checks and
  browser tests work where a company blocks the npm registry. When Chrome for
  Testing cannot be downloaded, the Chrome or Edge on the computer is used.
- The safety guard works when the plugin's folder is reached through a link, as it
  is when the home folder is one, and it covers PowerShell on Windows.
- `check-plugin` opens a browser for real, and its proxy advice no longer breaks
  signing in.
- `/ua:check-plugin`: checks that UnifyApps Headless works on this computer and
  finds why it does not. It tests Node, the plugin's files, every MCP server's
  start, the guard, the app's policy, the network, the sign-in, the tenant's
  tools and a read, and on request makes one test object. It lists every problem
  with its fix and who can make it, and saves a report with no private details
  for an agent to read or a person to send. It answers even with no Node.
- An MCP server whose folder is blocked, or whose tenant tools fail to list, no
  longer looks like "cannot connect": it connects, and the `connection_problem`
  tool says why. Each server also records how the app last started it.

## 0.0.13

The first release from this repository. It has the same skills, builder agents, MCP servers and hooks as UnifyApps Headless 0.0.13, for Claude Code alone.
