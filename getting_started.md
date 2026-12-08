# Install UnifyApps Headless

UnifyApps Headless is a Claude Code plugin. The quickest install is Claude Code's own plugin command: see the [Install section of the README](./README.md#install). The installer below does the same, and also installs Node 22 when the machine has none.

1. Run the installer, either way:
   - from GitHub: `curl -fsSL https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.sh | bash`
   - from a clone: `bash setup.sh` in that folder
   - on Windows, in PowerShell: `irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1 | iex`, or `powershell -ExecutionPolicy Bypass -File install.ps1` in a clone
2. Exit any running Claude Code session and start a new one.
3. Type `/ua:setup`, alone or followed by what you want to do. It checks the UnifyApps Headless version first, then asks the tenant, signs you in and opens or creates a solution. When it is done it goes straight on with what you asked. In a folder that is already set up, it checks the sign-in, the guide, the sync and the tenant tools, and fixes only what is broken.

`setup.sh` installs a private Node 22 under `UA_HOME/runtime` (default `~/.unifyapps-solutions/runtime`) when Node 22+ is missing, then stages one copy of UnifyApps Headless under `UA_HOME/plugin/<version>` and installs it into Claude Code as the `ua@unifyapps-headless` plugin at user scope. It never installs Claude Code itself. Setup does not use sudo or edit a shell profile. `bash setup.sh --check` says whether Node is ready and the plugin is installed; `--uninstall` removes it. `install.ps1` does the same on Windows, with the private Node under `%USERPROFILE%\.unifyapps-solutions\runtime\node`.

Once installed, the plugin needs only Node 22 or newer: every MCP server and hook starts `node` directly, with no shell script in between, so bash is not required on any system. When the installer had to use its own private Node, it writes that Node's full path into the installed copy, since no `PATH` names it.

To update, run the installer again, then restart Claude Code. UnifyApps Headless never updates itself. Persistent cookies and solution cache remain under `UA_HOME`; the plugin copy is separate.

A Claude session that starts in a solution folder syncs the folder in the background and records the result in `.nebula/sync.json`. Restart Claude Code after a reinstall so the new skills, hooks and MCP servers load.

For a local checkout, run `node scripts/install-local.mjs`. To check a change from the checkout, run `npm test` and `npm run validate`.

## It does not connect

Type `/ua:check-plugin`, or paste this:

> UnifyApps Headless does not connect. Use its check-plugin skill to test every step, tell me each problem and who can fix it, and help me fix mine one at a time. Run the check again after each fix.

When that does not work, on Windows run this in PowerShell and send the result to UnifyApps:

```powershell
irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/check-plugin.ps1 | iex
```
