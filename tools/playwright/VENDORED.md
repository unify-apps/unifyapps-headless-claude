# Playwright (vendored)

`playwright-core/` is Microsoft's [playwright-core](https://www.npmjs.com/package/playwright-core) (Apache-2.0, licence files included; its version is in its `package.json`), without its trace viewer, types and browser install scripts. It ships with the plugin because many companies block the npm registry. Do not edit it: a script copies it, and a check compares it with the official package.

`cli.cjs` and `mcp.cjs` are ours. They start `playwright-cli` and the Playwright MCP server from that copy.
