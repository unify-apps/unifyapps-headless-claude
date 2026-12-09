// Which browser UnifyApps Headless drives, best first.
//
// 1. `chromium`: Playwright's Chrome for Testing. It is downloaded once, about
//    100 MB, so a company that blocks downloads or unknown programs stops it. It
//    comes first because it is not the person's own browser: macOS sends a link
//    clicked in Slack to any running copy of Chrome, ours included.
// 2. `chrome`, then `msedge`: the ones already on this computer. A company that
//    turns off remote debugging in its browsers stops these, and not the first.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { channelPaths } from '../lib/chrome-candidates.mjs';

const CORE = path.resolve(import.meta.dirname, '../../tools/playwright/playwright-core');
export const BROWSER_NAMES = Object.freeze({ chromium: 'Chrome for Testing', chrome: 'Google Chrome', msedge: 'Microsoft Edge' });

/** Where Playwright keeps the browsers it downloads. */
export function playwrightBrowsersDir(env = process.env, platform = process.platform) {
  const set = env.PLAYWRIGHT_BROWSERS_PATH;
  if (set && set !== '0') return path.resolve(set);
  const home = env.HOME || os.homedir();
  if (platform === 'darwin') return path.join(home, 'Library', 'Caches', 'ms-playwright');
  if (platform === 'win32') return path.join(env.LOCALAPPDATA || path.join(home, 'AppData', 'Local'), 'ms-playwright');
  return path.join(env.XDG_CACHE_HOME || path.join(home, '.cache'), 'ms-playwright');
}

/** Whether the Chrome for Testing this plugin's Playwright opens is on disk. */
export function chromeForTestingReady(env = process.env, platform = process.platform) {
  const { revision } = JSON.parse(fs.readFileSync(path.join(CORE, 'browsers.json'), 'utf8')).browsers.find((browser) => browser.name === 'chromium');
  return fs.existsSync(path.join(playwrightBrowsersDir(env, platform), `chromium-${revision}`, 'INSTALLATION_COMPLETE'));
}

/** The installed browsers Playwright can drive, best first. */
export const installedBrowsers = (env = process.env, platform = process.platform, exists = fs.existsSync) => ['chrome', 'msedge'].filter((name) => channelPaths(name, platform, env).some(exists));

/** The browser to open when there is no time to download one. */
export const browserNow = (env = process.env, platform = process.platform) => (chromeForTestingReady(env, platform) ? 'chromium' : installedBrowsers(env, platform)[0] ?? 'chromium');
