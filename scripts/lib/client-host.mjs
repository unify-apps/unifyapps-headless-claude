/** Which host started this plugin process, read from its environment: Claude, or the UnifyApps app. */

// Claude Code sets these in the shells, hooks and servers it starts.
const CLAUDE_MARKERS = ['CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT'];
const filled = value => Boolean(String(value ?? '').trim());

export const UNIFYAPPS_HOST = 'unifyapps';
export const hasClaudeMarker = (env = process.env) => CLAUDE_MARKERS.some(name => filled(env[name]));

// The UnifyApps app sets UA_CLIENT_HOST=unifyapps in every shell, hook and MCP server of a folder chat,
// as Claude Code sets CLAUDECODE in its own; it sets no Claude marker.
export function clientHost(env = process.env) {
  return !hasClaudeMarker(env) && env.UA_CLIENT_HOST === UNIFYAPPS_HOST ? UNIFYAPPS_HOST : 'claude';
}
