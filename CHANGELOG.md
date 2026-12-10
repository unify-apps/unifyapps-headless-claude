# Changelog

What changed in each release of UnifyApps Headless for Claude Code.

## Unreleased

- Installing for Claude Code now names the permission rules and adds them only
  when you type yes. Enter is no. A server you have not allowed yet is always
  asked about, `--yes` still adds them, and with no terminal nothing is added.
- When the safety guard cannot start, or does not answer within 30 seconds,
  Claude Code 2.1.295 or later refuses the call instead of letting it through.
- `SECURITY.md` says what the guard does and does not limit, and how to run
  builders in Claude Code's sandbox.
- A solution in a workspace builds there. Every tool call from its folder names
  the workspace, so a new automation, AI agent, evaluation dataset, metric or
  experiment, context graph, and Test Studio suite or plan lands in that
  workspace instead of Global. These are no longer refused in a workspace
  solution; a connection, a custom connector and an API policy still are,
  because the platform cannot place them yet.
- A new automation is linked to the solution and kept in its workspace again.
- A solution created in a workspace goes through the same permission check as
  every other create.
- A refused tool names the permission the platform checks, `NEBULA_MCP_TOOLS`
  ("Nebula" in Settings > Governance > Roles), and is still recognised as a
  refusal when the platform says more after it.
- A file made public now waits for your yes. Uploading an app icon, a splash
  image or a test file makes a link anyone can download, so the plugin asks
  first and names the file, its size and type. A changed file asks again. The
  icon and splash screen ask once for all their files.
- Builder agents can no longer write `AGENTS.md`, a code app's own agent rules
  in `.agents`, or a `Makefile`, which steer Claude or run code in a later
  session.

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
