// Claude Code: the plugin is native here. The installer adds the plugin to the
// Claude Code already on this machine (on PATH, or a private copy an earlier
// UnifyApps Headless installed); it never installs Claude Code itself. Registering the staged copy as a
// marketplace and installing `ua@unifyapps-headless` gives every new session the
// skills as `/ua:<name>` commands, the MCP servers, the builder agents and the
// hooks, all from the plugin's own manifests.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { installLocal } from '../../install-local.mjs';
import { pluginId } from '../../release/plugin-id.mjs';
import { UA_HOME } from '../../lib/session-paths.mjs';
import { run, versionOf, which } from '../util.mjs';
import { nodeInvocation } from '../../lib/node-launch.mjs';
import { MCP_SERVERS } from '../../lib/permission-rules.mjs';

/** The person's Claude settings as `permissions.mjs check` sees them, or `{ error }` when it cannot read them. */
function readRules(script) {
  const check = spawnSync(process.execPath, [script, 'check', '--json'], { encoding: 'utf8' });
  try { return JSON.parse(check.stdout); } catch { return { error: (check.stderr || check.stdout || 'unknown error').trim().split('\n')[0] }; }
}

/** The question shown before the rules are added: what Claude Code may then do without asking. */
export function rulesQuestion(servers) {
  return [
    'Let Claude Code use UnifyApps Headless without asking before each tool call?',
    `This adds to your Claude settings: allow every tool of the ${servers.join(', ')} servers, and the plugin's own scripts.`,
    'Deletes, public uploads, connection changes and a few other calls that cannot be undone still ask you first, and your role on the tenant still limits what can be done.',
  ].join('\n');
}

/**
 * Whether to add the rules, from `permissions.mjs check` (`rules`). A server
 * the person has not allowed yet is added only on their yes to a question that
 * names it: `confirm(question)` answers true, false, or null when nobody can be
 * asked, and only true adds. When every server is already allowed, the rest
 * (the plugin's scripts, and ask rules, which only add a question) is added
 * with no question.
 */
export async function shouldAddRules(rules, confirm) {
  if (rules?.ok) return false;
  const missing = rules?.missing ? rules.missing.allow.filter((rule) => rule.startsWith('mcp__')).map((rule) => rule.replace(/^mcp__plugin_ua_/u, '')) : [...MCP_SERVERS];
  if (!missing.length) return true;
  return (await confirm(rulesQuestion(missing))) === true;
}

const privateCopy = () => path.join(UA_HOME, 'runtime', 'claude', 'node_modules', '.bin');
const claude = () => which('claude', [privateCopy()]);

export default {
  id: 'claude',
  label: 'Claude Code',

  detect() {
    const bin = claude();
    if (!bin) return { found: false, note: 'not found' };
    const version = versionOf(bin);
    return version ? { found: true, version } : { found: false, note: 'found but it cannot run' };
  },

  async install({ pluginRoot, confirm = async () => null }) {
    const bin = claude();
    installLocal({ source: pluginRoot, uaHome: UA_HOME, run: (...args) => run(bin, args) });
    const notes = [];
    const script = path.join(pluginRoot, 'scripts', 'permissions.mjs');
    const later = `To add them later, run this in your own terminal: ${nodeInvocation()} "${script}" apply`;
    const rules = readRules(script);
    if (rules.error) {
      notes.push(`Your Claude settings could not be read, so the permission rules were not added: ${rules.error}`);
    } else if (process.env.CLAUDECODE) {
      // Claude's own settings are never changed from inside a Claude session.
      notes.push(`The permission rules are added only from your own terminal. ${later}`);
    } else if (!rules.ok) {
      let answer;
      if (await shouldAddRules(rules, async (question) => (answer = await confirm(question)))) {
        const apply = spawnSync(process.execPath, [script, 'apply'], { encoding: 'utf8' });
        if (apply.status !== 0) notes.push(`The permission rules were not added: ${(apply.stderr || '').trim().split('\n')[0]} ${later}`);
      } else {
        const why = answer === null ? 'Nobody could be asked, so the permission rules were not added.' : 'The permission rules were not added.';
        notes.push(`${why} Claude Code will ask before each UnifyApps Headless tool call. ${later}`);
      }
    }
    return { start: 'Open a new terminal, run `claude`, and type /ua:setup.', notes };
  },

  uninstall({ pluginRoot }) {
    const bin = claude();
    if (!bin) return;
    const own = pluginId(pluginRoot);
    try { run(bin, ['plugin', 'uninstall', own.id, '--scope', 'user', '--yes']); } catch { /* not installed */ }
    try { run(bin, ['plugin', 'marketplace', 'remove', own.marketplace]); } catch { /* not registered */ }
  },
};
