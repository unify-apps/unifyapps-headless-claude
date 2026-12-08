# Installs UnifyApps Headless on Windows into the coding agents on this machine:
# the PowerShell twin of install.sh and setup.sh. No bash, no admin rights.
#
#   irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1 | iex
#   & ([scriptblock]::Create((irm https://github.com/unify-apps/unifyapps-headless-claude/releases/latest/download/install.ps1))) --agents claude
#   powershell -ExecutionPolicy Bypass -File install.ps1 [--agents ...]   (from an unpacked copy)
#
# Node 22 or newer is used when it is on PATH; otherwise the official Node 22
# is downloaded, checked against its SHA-256, and kept under
# UA_HOME\runtime\node (default %USERPROFILE%\.unifyapps-solutions). Nothing is
# added to PATH or the registry.
#
# It installs the Latest GitHub Release. UA_REF installs another tag or a
# branch. The download signs in as you when it can (GH_TOKEN, GITHUB_TOKEN, or
# the GitHub CLI's sign-in), which a private copy of the repository needs.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
# Windows PowerShell 5.1 may default to TLS 1.0, which GitHub and nodejs.org refuse.
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Repo = 'unify-apps/unifyapps-headless-claude'
$UaHome = if ($env:UA_HOME) { $env:UA_HOME } else { Join-Path $HOME '.unifyapps-solutions' }
$NodeDir = Join-Path $UaHome 'runtime\node'

function Fail([string]$Message) { throw "UnifyApps Headless install: $Message" }

# True when $Exe runs and is Node 22 or newer.
function Test-Node([string]$Exe) {
  if (-not $Exe) { return $false }
  try {
    $version = & $Exe -e 'process.stdout.write(process.versions.node)' 2>$null
    return ($LASTEXITCODE -eq 0) -and ([int]("$version".Split('.')[0]) -ge 22)
  } catch { return $false }
}

function Get-Node {
  $onPath = Get-Command node -ErrorAction SilentlyContinue
  if ($onPath -and (Test-Node $onPath.Source)) { return $onPath.Source }
  $private = Join-Path $NodeDir 'node.exe'
  if (Test-Node $private) { return $private }

  Write-Host '  Installing Node automatically...'
  $arch = switch ($env:PROCESSOR_ARCHITECTURE) {
    'AMD64' { 'x64' }
    'ARM64' { 'arm64' }
    default { Fail "Node has no Windows build for $($env:PROCESSOR_ARCHITECTURE)." }
  }
  $base = 'https://nodejs.org/dist/latest-v22.x'
  $sums = (Invoke-WebRequest "$base/SHASUMS256.txt" -UseBasicParsing).Content
  $line = ($sums -split "`n") | Where-Object { $_ -match "\snode-v22\.\d+\.\d+-win-$arch\.zip\s*$" } | Select-Object -First 1
  if (-not $line) { Fail 'Could not resolve the official Node download.' }
  $expected, $asset = ($line.Trim() -split '\s+')
  $scratch = Join-Path ([IO.Path]::GetTempPath()) ("ua-node-" + [Guid]::NewGuid())
  New-Item -ItemType Directory -Path $scratch | Out-Null
  try {
    $zip = Join-Path $scratch $asset
    Invoke-WebRequest "$base/$asset" -OutFile $zip -UseBasicParsing
    $actual = (Get-FileHash -Algorithm SHA256 $zip).Hash
    if ($actual -ne $expected) { Fail 'Node download failed its checksum; run this again.' }
    Expand-Archive -Path $zip -DestinationPath $scratch -Force
    $unpacked = Join-Path $scratch ([IO.Path]::GetFileNameWithoutExtension($asset))
    if (Test-Path $NodeDir) { Remove-Item -Recurse -Force $NodeDir }
    New-Item -ItemType Directory -Path (Split-Path $NodeDir) -Force | Out-Null
    Move-Item -Path $unpacked -Destination $NodeDir
  } finally {
    Remove-Item -Recurse -Force $scratch -ErrorAction SilentlyContinue
  }
  if (-not (Test-Node $private)) { Fail 'The downloaded Node cannot run on this machine.' }
  return $private
}

# The folder that holds the plugin: this script's own folder when it is an
# unpacked copy, else a fresh download of the release.
function Get-Source {
  if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot 'scripts\install\index.mjs'))) { return $PSScriptRoot }

  $token = if ($env:GH_TOKEN) { $env:GH_TOKEN } elseif ($env:GITHUB_TOKEN) { $env:GITHUB_TOKEN } else { $null }
  if (-not $token -and (Get-Command gh -ErrorAction SilentlyContinue)) {
    $token = (& gh auth token --hostname github.com 2>$null)
  }
  $headers = @{ Accept = 'application/vnd.github+json' }
  if ($token) { $headers.Authorization = "Bearer $token" }

  $ref = $env:UA_REF
  if (-not $ref) {
    try { $ref = (Invoke-RestMethod "https://api.github.com/repos/$Repo/releases/latest" -Headers $headers).tag_name } catch { }
    if (-not $ref) { Fail "could not find the latest release of $Repo. Set UA_REF to a tag or branch to install that instead." }
  }
  Write-Host "Downloading $Repo ($ref) from GitHub"
  $scratch = Join-Path ([IO.Path]::GetTempPath()) ("ua-install-" + [Guid]::NewGuid())
  New-Item -ItemType Directory -Path $scratch | Out-Null
  $zip = Join-Path $scratch 'package.zip'
  try {
    Invoke-WebRequest "https://api.github.com/repos/$Repo/zipball/$ref" -Headers $headers -OutFile $zip -UseBasicParsing
  } catch {
    Fail "could not download $Repo ($ref). If the repository is private to you, sign in with ``gh auth login`` and run this again."
  }
  Expand-Archive -Path $zip -DestinationPath (Join-Path $scratch 'package') -Force
  # GitHub's archive puts the repository one folder down.
  $found = Get-ChildItem (Join-Path $scratch 'package') -Directory | Where-Object { Test-Path (Join-Path $_.FullName 'scripts\install\index.mjs') } | Select-Object -First 1
  if (-not $found) { Fail "the download has no scripts\install\index.mjs; $ref is not a UnifyApps Headless branch or tag." }
  return $found.FullName
}

Write-Host 'UnifyApps Headless setup'
$node = Get-Node
Write-Host "  OK  Node $(& $node --version)"
$source = Get-Source
try {
  # Which agents, and installing into each, is the installer's job, as on macOS
  # and Linux. It stages its own copy under UA_HOME, so the download can go.
  & $node (Join-Path $source 'scripts\install\index.mjs') @args
  $code = $LASTEXITCODE
} finally {
  if ($source -ne $PSScriptRoot) { Remove-Item -Recurse -Force (Split-Path (Split-Path $source)) -ErrorAction SilentlyContinue }
}
if ($code -ne 0) { Fail "the installer stopped with exit code $code." }
