// Puts UnifyApps Headless's own runtimes first on PATH, for this process and every
// program it starts: the private Node setup installs when a machine has none, the
// private Claude Code, and ~/.local/bin, in the order `runtime.sh` gives them. The
// Node twin of `runtime.sh`, so the plugin's servers and hooks start with plain
// `node` and need no shell.
//
// Import it first, for its effect, in a script a manifest or a hook starts:
//   import './lib/runtime-path.mjs';
// Windows keeps the variable as `Path`; process.env reads and sets it by any case.
import { runtimePath } from './node-launch.mjs';

process.env.PATH = runtimePath();
