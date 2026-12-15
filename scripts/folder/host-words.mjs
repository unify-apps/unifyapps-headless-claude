/** The words that differ by host in a step the person has to take: loading a new version, pasting a value, starting a chat. */
import { clientHost, UNIFYAPPS_HOST } from '../lib/client-host.mjs';

const CLAUDE = Object.freeze({
  startSession: 'start a Claude session in that',
  pasteInto: 'Claude',
  reload: 'Type /reload-plugins to load it. Your chat stays. If UnifyApps Headless still says this after the reload, restart Claude Code.',
  reloadShort: 'Type /reload-plugins to use it.',
  updated: (version, required) => (required ? `UnifyApps Headless ${version} installed.` : `UnifyApps Headless updated to ${version}.`),
  // What /ua:check-plugin names and asks for.
  hostName: 'Claude Code',
  pluginStore: "Claude Code's plugin store",
  runInHost: 'run UnifyApps Headless in Claude Code (terminal or desktop app)',
  newChatThenHost: 'start a new chat; if it stays, run UnifyApps Headless in Claude Code',
  updateHost: 'update Claude Code to 2.1.295 or later',
  installCommands: Object.freeze(['unzip', 'claude']),
});

// The app installs a staged package on /reload-plugins, as Claude Code does, or at its next start.
const UNIFYAPPS = Object.freeze({
  ...CLAUDE,
  startSession: 'start a new chat in that',
  pasteInto: 'this chat',
  reload: 'Type /reload-plugins to load it. Your chat stays. If UnifyApps Headless still says this after the reload, restart the UnifyApps app.',
  hostName: 'the UnifyApps app',
  pluginStore: "the UnifyApps app's plugin store",
  runInHost: 'update the UnifyApps app, then start a new chat',
  newChatThenHost: 'start a new chat; if it stays, update the UnifyApps app',
  updateHost: 'update the UnifyApps app',
  // The app installs a package itself; only unzip is needed to check one.
  installCommands: Object.freeze(['unzip']),
});

export const wordsFor = host => (host === UNIFYAPPS_HOST ? UNIFYAPPS : CLAUDE);

/** The words for the host that started this process. */
export const hostWords = (env = process.env) => wordsFor(clientHost(env));
