# Changelog

What changed in each release of UnifyApps Headless for Claude Code.

## Unreleased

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
