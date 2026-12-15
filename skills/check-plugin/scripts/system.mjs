// What this computer is, for the check-plugin report. Node's own modules only,
// and each fact by itself: a fact that cannot be read says why, and the rest go on.
// Variables are listed by name; only NODE_OPTIONS, which holds no secret, by value.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const WINDOWS = process.platform === 'win32';
const run = (command, args) => {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 10_000, windowsHide: true });
  if (result.error) return `not available (${result.error.code ?? result.error.message})`;
  return (result.stdout || result.stderr || '').trim().slice(0, 600) || `exit code ${result.status}`;
};
const powershell = (script) => (WINDOWS ? run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script]) : undefined);
const gigabytes = (bytes) => `${(bytes / 1024 ** 3).toFixed(1)} GB`;

const MANAGED = { darwin: '/Library/Application Support/ClaudeCode', win32: 'C:\\Program Files\\ClaudeCode', linux: '/etc/claude-code' };
// Company settings that can stop the plugin or its MCP servers.
const BLOCKING = ['allowedMcpServers', 'deniedMcpServers', 'allowManagedMcpServersOnly', 'strictKnownMarketplaces', 'blockedMarketplaces', 'enabledPlugins', 'disableAllHooks', 'allowManagedHooksOnly', 'permissions', 'sandbox'];

function companySettings(folder = MANAGED[process.platform]) {
  const found = [];
  for (const name of ['managed-settings.json', 'managed-mcp.json']) {
    const file = path.join(folder ?? '', name);
    if (!folder || !fs.existsSync(file)) continue;
    try { const keys = Object.keys(JSON.parse(fs.readFileSync(file, 'utf8'))); found.push(`${name}: ${name === 'managed-mcp.json' ? 'only its MCP servers may run' : keys.filter((key) => BLOCKING.includes(key)).join(', ') || 'nothing that limits plugins'}`); }
    catch (error) { found.push(`${name}: cannot be read (${error.code ?? error.name})`); }
  }
  return found.length ? found : 'none on this computer; a company can also keep them with the account, which cannot be seen here';
}

const FACTS = {
  system: () => `${os.type()} ${os.release()} ${os.arch()}`,
  version: () => os.version(),
  memory: () => `${gigabytes(os.freemem())} free of ${gigabytes(os.totalmem())}`,
  disk: () => { const disk = fs.statfsSync(os.homedir()); return `${gigabytes(disk.bavail * disk.bsize)} free in the home folder`; },
  load: () => os.loadavg().map((n) => n.toFixed(1)).join(' ') + ` on ${os.cpus().length} cores`,
  node: () => `${process.version} at ${process.execPath}`,
  nodesOnPath: () => [...new Set(String(process.env.PATH ?? '').split(path.delimiter).filter(Boolean).map((dir) => path.join(dir, WINDOWS ? 'node.exe' : 'node')).filter((file) => fs.existsSync(file)))],
  bash: () => run('bash', ['--version']).split('\n')[0],
  claude: () => run(WINDOWS ? 'claude.exe' : 'claude', ['--version']),
  app: () => process.env.CLAUDE_CODE_ENTRYPOINT ?? 'gives no name',
  folder: () => process.cwd(),
  nodeOptions: () => process.env.NODE_OPTIONS || 'not set',
  variablesSet: () => Object.keys(process.env).filter((name) => /^(?:https?_proxy|no_proxy|all_proxy|NODE_.*|SSL_CERT_.*|UA_.*|ANTHROPIC_BASE_URL|CLAUDE_CONFIG_DIR)$/iu.test(name)).sort(),
  companySettings: () => companySettings(),
  networkCards: () => Object.keys(os.networkInterfaces()).filter((name) => /^(?:utun|tun|tap|ppp|wg)|vpn|zscaler|netskope|cisco|anyconnect|globalprotect/iu.test(name)),
  securitySoftware: () => powershell('(Get-CimInstance -Namespace root/SecurityCenter2 -ClassName AntiVirusProduct).displayName -join ", "'),
  powershell: () => powershell('"$($PSVersionTable.PSVersion) $($ExecutionContext.SessionState.LanguageMode) $(Get-ExecutionPolicy)"'),
};

export function systemFacts(facts = FACTS) {
  return Object.fromEntries(Object.entries(facts).flatMap(([name, read]) => {
    try { const value = read(); return value === undefined ? [] : [[name, value]]; }
    catch (error) { return [[name, `cannot be read (${error.code ?? error.message})`]]; }
  }));
}
