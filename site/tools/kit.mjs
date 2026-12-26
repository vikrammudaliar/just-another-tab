// Builds the website kit: everything an agent needs to build justanothertab.com without this repository, in
// dist/justanothertab-site-kit/ and dist/justanothertab-site-kit.zip:
//   BRIEF.md, README.md, LICENSES.md   the brief, how to use the kit, and the licences
//   scenes.js, demo.html               a small API over the extension's scenes, and a page that shows it working
//   app/                               the extension's new tab, runnable as a plain web page (and what scenes.js runs)
//   assets/                            brand, store screenshots, promo tiles, reference pictures, and posters rendered
//                                      here: every scene at every hour, and a day of the paper lighthouse in 32 frames
// Needs Playwright for the posters.
// node site/tools/kit.mjs              (everything)
// node site/tools/kit.mjs --no-posters (keep the posters already rendered)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from '../../src/themes/index.js';

const ext = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), site = path.join(ext, 'site');
const out = path.join(ext, 'dist', 'justanothertab-site-kit'), zip = out + '.zip';
const posters = !process.argv.includes('--no-posters');
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(from, to, { recursive: true }); };

// the kit's own files, the brief, and the extension's runtime as app/ (tests and notes left out)
for (const keep of ['app', 'assets/brand', 'assets/screenshots', 'assets/promo', 'assets/reference']) fs.rmSync(path.join(out, keep), { recursive: true, force: true });
for (const f of ['scenes.js', 'demo.html', 'README.md', 'LICENSES.md']) copy(path.join(site, 'kit', f), path.join(out, f));
copy(path.join(site, 'BRIEF.md'), path.join(out, 'BRIEF.md'));
for (const f of ['newtab.html', 'src', 'styles', 'fonts', 'icons']) copy(path.join(ext, f), path.join(out, 'app', f));
for (const f of fs.readdirSync(path.join(out, 'app'), { recursive: true })) if (/\.test\.js$|\.md$/.test(f)) fs.rmSync(path.join(out, 'app', f));
// assets: brand, store screenshots and promo tiles, reference pictures
copy(path.join(ext, 'icons'), path.join(out, 'assets/brand'));
copy(path.join(ext, 'store/assets/logo-300x300.png'), path.join(out, 'assets/brand/logo-300x300.png'));
for (const f of fs.readdirSync(path.join(ext, 'store/assets'))) {
  if (f.startsWith('screenshot-')) copy(path.join(ext, 'store/assets', f), path.join(out, 'assets/screenshots', f));
  if (f.startsWith('promo-')) copy(path.join(ext, 'store/assets', f), path.join(out, 'assets/promo', f));
}
copy(path.join(ext, 'docs/screenshots'), path.join(out, 'assets/reference'));
copy(path.join(ext, 'store/privacy.html'), path.join(out, 'assets/copy/privacy.html'));
copy(path.join(ext, 'PRIVACY.md'), path.join(out, 'assets/copy/PRIVACY.md'));
copy(path.join(ext, 'store/listing.md'), path.join(out, 'assets/copy/store-listing.md'));
copy(path.join(ext, 'README.md'), path.join(out, 'assets/copy/extension-README.md'));

if (posters) {
  const require = createRequire(import.meta.url);
  const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const srv = http.createServer((q, s) => {
    const f = path.join(ext, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
  }).listen(8796);
  // a full moon on a summer's night, and a moment in each hour to match (the night sky draws the stars for it)
  const AT = { dawn: '2026-07-29T05:40', day: '2026-07-29T12:00', dusk: '2026-07-29T19:20', night: '2026-07-29T23:00' };
  const shots = [];
  for (const t of THEMES) {
    const season = new URLSearchParams(t.preview?.query || '').get('season') || 'summer';
    for (const hour of ['dawn', 'day', 'dusk', 'night']) shots.push({ file: `assets/posters/${t.id}-${hour}.jpg`, q: `theme=${t.id}&time=${hour}&u=0.45&wx=clear&season=${season}&at=${AT[hour]}`, w: 1600, h: 1000, quality: 80 });
  }
  // a day on the paper coast: dawn to night, eight moments in each hour
  ['dawn', 'day', 'dusk', 'night'].forEach((hour, i) => { for (let j = 0; j < 8; j++) shots.push({ file: `assets/day/paper-${String(i * 8 + j).padStart(2, '0')}.jpg`, q: `theme=paper&time=${hour}&u=${((j + 0.5) / 8).toFixed(3)}&wx=clear&season=summer&at=${AT[hour]}`, w: 1440, h: 900, quality: 78 }); });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  for (const s of shots) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.goto(`http://localhost:8796/newtab.html?${s.q}&clear=1&still=1`);
    await page.waitForFunction(() => document.body.dataset.painted && window.__tabReady, null, { timeout: 90000 });
    await page.addStyleTag({ content: '#app, #floor { display: none !important; }' });
    await page.waitForTimeout(250);
    fs.mkdirSync(path.join(out, path.dirname(s.file)), { recursive: true });
    await page.screenshot({ path: path.join(out, s.file), type: 'jpeg', quality: s.quality });
    process.stdout.write('.');
  }
  console.log(`\n${shots.length} posters`);
  await browser.close(); srv.close();
}

fs.rmSync(zip, { force: true });
execSync(`cd ${JSON.stringify(path.dirname(out))} && zip -qr ${JSON.stringify(path.basename(zip))} ${JSON.stringify(path.basename(out))} -x '*.DS_Store'`);
console.log('wrote', path.relative(ext, zip), (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
