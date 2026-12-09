#!/usr/bin/env node
// `.mcp.json`, written from the servers in `.claude-plugin/plugin.json`. It is
// read by Claude Code, which sets `CLAUDE_PLUGIN_ROOT`, and when this checkout is
// opened as a project, where nothing sets it. So each server starts Node with a few lines
// that work it out (`lib/node-launch.mjs`), and no shell. The publish run writes
// it; `npm test` fails when it is stale.
//
//   node scripts/release/mcp-json.mjs           write it
//   node scripts/release/mcp-json.mjs --check   exit 1 when it is stale
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT_FROM_ENV, loaderArgs, loaderCode } from '../lib/node-launch.mjs';

export const MCP_JSON = '.mcp.json';
const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const PREFIX = '${CLAUDE_PLUGIN_ROOT}/';

export function mcpJson(root = ROOT) {
  const claude = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/plugin.json'), 'utf8'));
  const code = loaderCode(ROOT_FROM_ENV);
  const mcpServers = Object.fromEntries(Object.entries(claude.mcpServers).map(([name, server]) => {
    const [script, ...rest] = server.args;
    if (server.command !== 'node' || !script?.startsWith(PREFIX)) throw new Error(`${MCP_JSON}: server "${name}" must run node ${PREFIX}<script>.`);
    return [name, { command: 'node', args: loaderArgs(code, script.slice(PREFIX.length), ...rest) }];
  }));
  return `${JSON.stringify({ mcpServers }, null, 2)}\n`;
}

export function writeMcpJson(root = ROOT) {
  fs.writeFileSync(path.join(root, MCP_JSON), mcpJson(root));
}

export function mcpJsonIsCurrent(root = ROOT) {
  try { return fs.readFileSync(path.join(root, MCP_JSON), 'utf8') === mcpJson(root); } catch { return false; }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    if (!mcpJsonIsCurrent()) { console.error(`${MCP_JSON} is out of date: run node scripts/release/mcp-json.mjs`); process.exit(1); }
  } else writeMcpJson();
}
