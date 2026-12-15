// The calling session's id when a command was not given --session: Claude Code sets CLAUDE_CODE_SESSION_ID.
// Another harness gets its own adapter with this function.
export function harnessSession(env = process.env) {
  return env.CLAUDE_CODE_SESSION_ID ?? null;
}
