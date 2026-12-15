// What the model in the UnifyApps app needs to know to follow skills written
// for Claude Code: the plugin's folder (the skills name it
// `${CLAUDE_PLUGIN_ROOT}`, which the app's shell does not set) and what the
// Claude Code tool names in them mean there. The app gets it from its
// SessionStart and SubagentStart hooks (hooks.mjs).

const BUILDERS = {
  unifyapps: (root) => `- A step that gives work to a builder or agent (the Agent or Task tool, subagent_type "ua:NAME", or a builder named in words): when Agent is listed, start the builder with it as the step says (subagent_type "ua:NAME", the step's prompt; together where it says together). When SendMessage is listed, use it where a step does; when it is not, do not try it: give that message to a new builder started with Agent. When Agent is not listed, the step is yours to do: first Read ${root}/agents/NAME.md in full, because it holds that builder's rules; then do the work with the prompt the step gives.`,
};

const COMMANDS = {
  unifyapps: () => '- A /ua:NAME command or a skill named ua:NAME means the UnifyApps Headless skill NAME, loaded with the Skill tool.',
};

const TOOLS = {
  unifyapps: '- Go by the tools listed in this chat, not by what a skill assumes. When ToolSearch is listed, a tool a step names is found with it. When no browser tool is listed, a link a step would open goes to the person in chat.',
};

// The UnifyApps app reads a folder's AGENTS.md and .unifyapps/skills, never its CLAUDE.md or .claude/.
const FOLDER_FILES = {
  unifyapps: '- A folder guide a skill calls CLAUDE.md is this folder\'s AGENTS.md here, and a folder\'s .claude/skills is its .unifyapps/skills. This app reads neither CLAUDE.md nor .claude/.',
};

// Claude Code's own commands and settings, which the skills name but the UnifyApps app does not have.
const NOT_HERE = {
  unifyapps: '- /permissions, /exit, /model, claude commands, ~/.claude files and auto mode are Claude Code\'s and do not exist here. Skip such a step; when a script\'s message names the step to take, say that. The app\'s own Manual and Auto modes decide what asks first.',
};

const NAMES = { unifyapps: 'UnifyApps app' };

export function agentContext(agent, root, { sessionId = null, notice = null } = {}) {
  return [
    `UnifyApps Headless is installed in this ${NAMES[agent]} from ${root}. Its skills were written for Claude Code. In this session:`,
    `- \${CLAUDE_PLUGIN_ROOT} and $CLAUDE_PLUGIN_ROOT in a skill mean ${root}. The shell does not set it: write that path in their place in every command you run.`,
    ...(sessionId ? [`- A Claude session means this chat, and its id is ${sessionId}. The shell sets CLAUDE_CODE_SESSION_ID to it, as Claude Code does.`] : []),
    COMMANDS[agent](root),
    BUILDERS[agent](root),
    TOOLS[agent],
    FOLDER_FILES[agent],
    NOT_HERE[agent],
    ...(notice ? [`- ${notice}`] : []),
  ].join('\n');
}
