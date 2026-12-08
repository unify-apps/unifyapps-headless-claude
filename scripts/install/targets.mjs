// The coding agents UnifyApps Headless installs into: Claude Code. Each one is a
// file in `targets/` with this shape:
//
//   id            short name, used by --agents
//   label         what the person reads
//   detect()      { found, version?, note? }: whether the agent is on this machine
//   install(ctx)  ctx = { pluginRoot, version }; returns { start, notes }
//   uninstall(ctx)
//
// The installer adds the plugin to agents already installed; it never installs an agent.
import claude from './targets/claude.mjs';

export const TARGETS = Object.freeze([claude]);
