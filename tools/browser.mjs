// Finds Playwright, here or installed for the whole computer, and starts its Chromium. WebGL works without a graphics card.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';

export async function launch() {
  const require = createRequire(import.meta.url);
  let playwright;
  try { playwright = require('playwright'); } catch {
    try { playwright = require(execSync('npm root -g', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() + '/playwright'); } catch { /* neither */ }
  }
  try {
    if (!playwright) throw new Error('Playwright is not installed.');
    return await playwright.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  } catch (e) {
    console.error(`This tool takes pictures with a browser of its own. Install it once with: npm run setup -- --browser\n(${e.message.split('\n')[0]})`);
    process.exit(1);
  }
}
