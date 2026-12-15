// Everything UnifyApps Headless uses and did not write: programs and web
// addresses. On a company laptop any of them can be missing, old or blocked, so
// each says what stops without it and what works instead. /ua:check-plugin tests
// them on the person's computer. Before adding one, try to do without it; a browser's own list is in platform/browsers.mjs.
//
// `stops` is what a person loses: 'everything', 'setup', 'one feature' or
// 'nothing' (the code goes on without it).

const TEAM = 'our own team';

export const PROGRAMS = Object.freeze({
  bash: { stops: 'everything', use: 'starts every server and hook' },
  sh: { stops: 'nothing', use: 'reads the computer name' },
  node: { stops: 'everything', use: 'runs every script' },
  claude: { stops: 'one feature', use: 'installs an update' },
  unzip: { stops: 'one feature', use: 'opens an update' },
  'powershell.exe': { stops: 'setup', use: 'keeps the sign-in', only: 'win32', instead: 'a private file' },
  powershell: { stops: 'nothing', use: 'shows a notification', only: 'win32' },
  '/usr/bin/security': { stops: 'setup', use: 'keeps the sign-in', only: 'darwin', instead: 'a private file' },
  'secret-tool': { stops: 'nothing', use: 'keeps the sign-in', only: 'linux', instead: 'a private file' },
  pgrep: { stops: 'nothing', use: 'finds an old sign-in window' },
  pkill: { stops: 'nothing', use: 'closes an old sign-in window' },
  open: { stops: 'nothing', use: 'shows a plan or a report', only: 'darwin' },
  osascript: { stops: 'nothing', use: 'shows a notification', only: 'darwin' },
  'notify-send': { stops: 'nothing', use: 'shows a notification', only: 'linux' },
  caffeinate: { stops: 'nothing', use: 'keeps the Mac awake while a plan runs', only: 'darwin' },
  pmset: { stops: 'nothing', use: 'reads whether the Mac is on battery', only: 'darwin' },
  ps: { stops: 'nothing', use: 'finds the chat a command runs in' },
  lsof: { stops: 'nothing', use: 'finds what holds a port' },
  which: { stops: 'nothing', use: 'finds a program' },
  zip: { stops: 'one feature', use: 'packs a saved session', instead: 'tar' },
  tar: { stops: 'one feature', use: 'packs a saved session', instead: 'zip' },
  git: { stops: 'one feature', use: 'code apps', step: 'install git' },
  gh: { stops: 'one feature', use: 'GitHub work in the loops', step: 'install gh, then run: gh auth login' },
  ffmpeg: { stops: 'one feature', use: 'demo videos', step: 'install ffmpeg' },
  ffprobe: { stops: 'one feature', use: 'demo videos', step: 'install ffmpeg' },
  say: { stops: 'one feature', use: 'the voice of a demo video', only: 'darwin' },
  pdftotext: { stops: 'one feature', use: 'reads a PDF design', step: 'install poppler' },
  qlmanage: { stops: 'one feature', use: 'draws a design file', only: 'darwin' },
  sips: { stops: 'one feature', use: 'resizes pictures', only: 'darwin' },
  java: { stops: 'one feature', use: 'the QA automation loops', who: TEAM },
  python3: { stops: 'one feature', use: 'the QA automation loops', who: TEAM },
  '/bin/sh': { stops: 'one feature', use: 'finds demo tools' },
  vm_stat: { stops: 'nothing', use: 'reads free memory', only: 'darwin' },
  sysctl: { stops: 'nothing', use: 'reads memory and cores', only: 'darwin' },
  arch: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
  uname: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
  sw_vers: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
  plutil: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
  xcrun: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin', step: 'install Xcode' },
  xcodebuild: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin', step: 'install Xcode' },
  'xcode-select': { stops: 'one feature', use: 'MOBILE apps', only: 'darwin', step: 'install Xcode' },
  adb: { stops: 'one feature', use: 'MOBILE apps on Android' },
  argent: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
  baguette: { stops: 'one feature', use: 'MOBILE apps', only: 'darwin' },
});

// `ask` is the address the check asks, `good` the only answers that prove it is
// open (none: any answer that is not a web page, which is what a company's block
// page is). A host with no `ask` is not asked from Node.
export const HOSTS = Object.freeze({
  'cdn.playwright.dev': { stops: 'one feature', use: 'downloading Chrome for Testing', ask: '/', instead: 'the Chrome or Edge on this computer' },
  'registry.npmjs.org': { stops: 'one feature', use: 'Code Builder apps and demo animations', ask: '/-/ping', good: [200] },
  'api.github.com': { stops: 'one feature', use: 'GitHub work in the loops', ask: '/', good: [200] },
  'mcp.figma.com': { stops: 'one feature', use: 'Figma designs in the design loops', ask: '/' },
  'github.com': { stops: 'one feature', use: 'GitHub work in the loops' },
  'fonts.googleapis.com': { stops: 'nothing', use: 'fonts in decks and reports', instead: "the computer's own fonts" },
  'fonts.gstatic.com': { stops: 'nothing', use: 'fonts in decks and reports', instead: "the computer's own fonts" },
  'huggingface.co': { stops: 'one feature', use: 'transcripts of demo videos' },
  'nodejs.org': { stops: 'setup', use: 'installing Node', instead: 'a Node the company installs' },
});
