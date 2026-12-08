# Starts the UnifyApps Headless check on Windows, and is the check itself when
# Node is missing or cannot start. Changes nothing.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File check-plugin.ps1 [--tenant <host>]
#   irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/check-plugin.ps1 | iex
#
# Commands only, no .NET calls: a locked-down computer (ConstrainedLanguage)
# refuses those.
$install = 'irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1 | iex'
$restart = 'Then quit Claude Code and open it again.'

function Show-Problem($Code, $Found, $Who, $Fix) {
  Write-Output 'UnifyApps Headless check'
  Write-Output "Windows PowerShell $($PSVersionTable.PSVersion), $($ExecutionContext.SessionState.LanguageMode)"
  Write-Output ''
  Write-Output "[fails] $Code"
  Write-Output "    $Found"
  Write-Output "    Fix ($Who): $Fix"
}

$uaHome = $env:UA_HOME
if (-not $uaHome) { $uaHome = Join-Path $HOME '.unifyapps-solutions' }
$claudeHome = $env:CLAUDE_CONFIG_DIR
if (-not $claudeHome) { $claudeHome = Join-Path $HOME '.claude' }

# Beside this file; when it was pasted, in the newest installed copy of the plugin.
$check = $null
if ($PSScriptRoot) { $check = Join-Path $PSScriptRoot 'check-plugin.mjs' }
if (-not $check -or -not (Test-Path $check)) {
  $check = Get-ChildItem -Path (Join-Path $claudeHome 'plugins'), $uaHome -Filter check-plugin.mjs -Recurse -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName
}

$node = (Get-Command node -ErrorAction SilentlyContinue | Select-Object -First 1).Source
$private = Join-Path $uaHome 'runtime\node\node.exe'
if (-not $node -and (Test-Path $private)) { $node = $private }

if (-not $node) {
  Show-Problem 'NODE_MISSING' 'Node is not installed, or not on PATH. Every UnifyApps Headless server needs it, so none can start.' 'you' "Run this, or install Node 22 from nodejs.org: $install   $restart"
  return
}

$said = ''
try { $said = (& $node --version 2>&1 | Out-String).Trim() } catch { $said = "$_" }
if ($said -notmatch '^v\d+\.') {
  if ($env:NODE_OPTIONS) {
    Show-Problem 'NODE_OPTIONS' "Node does not start. NODE_OPTIONS is '$env:NODE_OPTIONS'. Node said: $said" 'you' "Remove the environment variable NODE_OPTIONS, or update Node to 22.19 or later. $restart"
  } else {
    Show-Problem 'NODE_BLOCKED' "$node does not start. It said: $said" 'IT' 'Allow node.exe to run in AppLocker, Defender or the other security software.'
  }
  return
}

if (-not $check) {
  Write-Output "[works] Node"
  Write-Output "    $said at $node"
  Write-Output '[fails] Plugin files PLUGIN_MISSING'
  Write-Output "    No UnifyApps Headless with this check was found in $claudeHome or $uaHome."
  Write-Output '    Fix (you): claude plugin marketplace update unifyapps-headless; claude plugin update ua@unifyapps-headless'
  Write-Output "    $restart"
  return
}
# Exit codes do not count: some company computers report 1 for every command.
$out = (& $node $check @args) -join "`n"
if ($out -match 'WHAT TO DO|"format": 1') { Write-Output $out; return }
Show-Problem 'CHECK_CRASHED' "The check itself stopped before it answered. $out" 'you' 'Install the plugin again. If it stays, send UnifyApps what this window shows.'
