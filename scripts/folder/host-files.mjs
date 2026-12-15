/** The folder files each host reads. The UnifyApps app is a host of its own, not Claude Code: it reads a folder's
 * AGENTS.md and .unifyapps/skills, and never the folder's CLAUDE.md or .claude/. */
import { clientHost, UNIFYAPPS_HOST } from '../lib/client-host.mjs';

export const HOST_FOLDER_FILES = Object.freeze({
  claude: Object.freeze({ guide: 'CLAUDE.md', folder: '.claude' }),
  [UNIFYAPPS_HOST]: Object.freeze({ guide: 'AGENTS.md', folder: '.unifyapps' }),
});

const filesOf = env => HOST_FOLDER_FILES[clientHost(env) === UNIFYAPPS_HOST ? UNIFYAPPS_HOST : 'claude'];

export const guideFileName = (env = process.env) => filesOf(env).guide;
export const folderSkillsDir = (env = process.env) => `${filesOf(env).folder}/skills`;
