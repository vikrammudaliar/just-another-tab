// Gets this folder ready: npm run setup
// Checks Node, runs the tests, and makes a clean copy of the extension to load in a browser (build/just-another-tab).
//   --browser   also installs the browser that npm run look and npm run thumb take pictures with
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { root } from './serve.mjs';

const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
const fail = text => { console.error('\n' + text); process.exit(1); };

if (+process.versions.node.split('.')[0] < 22) fail(`Node ${process.versions.node} is too old. Install version 22 or newer from https://nodejs.org and run this again.`);
console.log(`Node ${process.versions.node}: fine`);

const needed = ['manifest.json', 'newtab.html', 'src', 'styles', 'fonts', 'icons'], missing = needed.filter(f => !fs.existsSync(path.join(root, f)));
if (missing.length) fail(`Missing here: ${missing.join(', ')}. If you cloned only part of the repository, add them with: git sparse-checkout add ${missing.filter(f => !f.includes('.')).join(' ')}`);

const tests = run('npm', ['test']);
if (tests.status) { console.error(tests.stdout + tests.stderr); fail('The tests failed, so nothing was built.'); }
console.log(`Tests: ${/pass (\d+)/.exec(tests.stdout)?.[1] ?? 'all'} passed`);

const out = path.join(root, 'build', 'just-another-tab');
fs.rmSync(out, { recursive: true, force: true });
for (const f of needed) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true, filter: p => !/(\.test\.js|\.md|\.DS_Store)$/.test(p) });
console.log(`Extension: ${out}`);

if (process.argv.includes('--browser')) {
  console.log('Installing Playwright and its browser (a large download)...');
  for (const [cmd, args] of [['npm', ['install', '--no-save', '--no-package-lock', 'playwright']], ['npx', ['playwright', 'install', 'chromium']]]) {
    const r = run(cmd, args); if (r.status) { console.error(r.stdout + r.stderr); fail('That did not work. The extension itself is ready; only the picture tools need it.'); }
  }
  console.log('Browser for pictures: installed');
}

console.log(`
To use it in Chrome, Edge, Brave or Arc:
  1. Open chrome://extensions and turn on Developer mode.
  2. Click "Load unpacked" and choose the folder above.
  3. Open a new tab.
In Firefox: open about:debugging#/runtime/this-firefox, click "Load Temporary Add-on" and pick the manifest.json in it.
After a change, run this again and press the reload arrow on the extension's card.

To make a theme of your own:
  npm run new-theme -- my-theme "My theme"
  npm run dev -- my-theme`);
