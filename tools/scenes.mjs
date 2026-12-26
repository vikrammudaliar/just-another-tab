// Renders each installed theme's thumbnail for the Scenes drawer into its own folder (thumb.jpg), and a live theme's
// still picture (still.jpg, shown when its engine cannot start), as its theme.js asks in `preview`, `stillPreview` and `stillNightPreview`.
// Needs Playwright.
// node tools/scenes.mjs            (every theme)
// node tools/scenes.mjs koi ferro  (only these)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from '../src/themes/index.js';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(8795);

// one characteristic moment each (in use, every scene follows the live time, weather and season); a still picture
// fills the screen, so it is larger
const only = process.argv.slice(2), shots = [];
for (const t of THEMES) {
  if (only.length && !only.includes(t.id)) continue;
  shots.push({ id: t.id, file: fileURLToPath(t.thumb), scale: 0.5, ...t.preview });
  if (t.still && t.stillPreview) shots.push({ id: t.id, file: fileURLToPath(t.still), scale: 1600 / 960, ...t.stillPreview, keepClock: false });
  if (t.stillNight) shots.push({ id: t.id, file: fileURLToPath(t.stillNight), scale: 1600 / 960, ...t.stillNightPreview, keepClock: false });
}
// WebGL without a GPU, for the live themes that need it
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const s of shots) {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: s.scale });
  await page.goto(`http://localhost:8795/newtab.html?theme=${s.id}&${s.query}&${s.keepClock ? '' : 'clear=1&'}still=1`);
  await page.waitForFunction(() => document.body.dataset.painted && window.__tabReady, null, { timeout: 90000 });
  await page.addStyleTag({ content: '#app, #floor { display: none !important; }' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: s.file, type: 'jpeg', quality: 82, clip: s.clip });
  console.log(path.relative(root, s.file));
  await page.close();
}
await browser.close(); srv.close();
