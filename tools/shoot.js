// Screenshots of the new-tab page in any theme, time and weather.
// node tools/shoot.js <outdir> theme:time:wx[:key=value...][,...] [width] [height]
// Extra keys go on the URL, e.g. ink:night:clear:season=summer:u=0.2:at=2026-10-26T22:00
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [out = 'docs/shots', list = 'ink:day:clear', w = '1440', h = '900'] = process.argv.slice(2);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(8793);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
for (const st of list.split(',')) {
  const [theme, time, wx, ...rest] = st.split(':'); const t0 = Date.now();
  const extra = rest.length ? rest.join(':').split(/:(?=\w+=)/) : [];
  const kv = Object.fromEntries(extra.map(e => [e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)]));
  const q = new URLSearchParams({ theme, time, wx, temp: { dawn: 11, day: 19, dusk: 16, night: 9 }[time] - (wx === 'snow' ? 12 : 0), at: '2026-10-18T' + { dawn: '06:12', day: '13:40', dusk: '17:52', night: '22:15' }[time], still: 1, ...kv });
  await page.goto('http://localhost:8793/newtab.html?' + q);
  await page.waitForFunction(() => document.body.dataset.painted, null, { timeout: 90000 }).catch(() => console.log('not painted', st, errs.join(' | ')));
  await page.waitForTimeout(250);
  const tag = Object.entries(kv).map(([k, v]) => '-' + k + v.replace(/[^\w.]/g, '')).join('');
  await page.screenshot({ path: `${out}/${theme}-${time}-${wx}${tag}${+w !== 1440 ? '-' + w + 'x' + h : ''}.png` });
  console.log(st, Date.now() - t0 + 'ms');
}
console.log('errors:', errs.join(' | ') || 'none');
await browser.close(); srv.close();
