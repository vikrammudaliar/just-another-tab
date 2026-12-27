// Pictures of a theme in every hour, weather and season on one sheet, and a check that it runs without errors:
//   npm run look -- koi
// Writes build/look/<id>.png. Needs the browser from npm run setup -- --browser.
import fs from 'node:fs';
import path from 'node:path';
import { serve, root } from './serve.mjs';
import { launch } from './browser.mjs';
import { THEMES } from '../src/themes/index.js';
import { PHASES, WEATHERS } from '../src/phase.js';
import { SEASONS } from '../src/season.js';

const id = process.argv[2], theme = THEMES.find(t => t.id === id);
if (!theme) { console.error(`Give the id of a listed theme: ${THEMES.map(t => t.id).join(', ')}`); process.exit(1); }

const W = 960, H = 600, shots = [
  ...PHASES.map(time => ({ time, wx: 'clear', season: 'summer' })),
  ...WEATHERS.filter(wx => wx !== 'clear').map(wx => ({ time: 'day', wx, season: wx === 'snow' ? 'winter' : 'summer' })),
  { time: 'night', wx: 'rain', season: 'summer' },
  ...SEASONS.filter(s => s !== 'summer').map(season => ({ time: 'day', wx: 'clear', season })),
  { time: 'day', wx: 'clear', season: 'summer', size: [1720, 720] }, { time: 'dusk', wx: 'clear', season: 'autumn', size: [700, 900] },
];
const { url, close } = await serve(), browser = await launch(), errors = new Set(), pictures = [];
const open = async (query, size = [W, H], moving = false) => {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  page.on('pageerror', e => errors.add(e.message)); page.on('console', m => m.type() === 'error' && errors.add(m.text()));
  // a browser without a graphics card would hold the scene still: ask for motion by hand, as its settings can
  if (moving) await page.addInitScript(() => localStorage.setItem('just-another-tab:settings', JSON.stringify({ fullMotion: true, batterySaver: false })));
  await page.goto(`${url}/newtab.html?theme=${id}&${query}`);
  await page.waitForFunction(() => document.body.dataset.painted && window.__tabReady, null, { timeout: 60000 }).catch(() => errors.add(`never appeared: ${query}`));
  // the page falls back to a still picture, or to nothing, when an engine cannot start
  if (theme.kind === 'live' && !await page.$('canvas.live')) errors.add(`its engine did not start: ${query}`);
  return page;
};

const queue = shots.map((s, i) => [i, s]);
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let next; (next = queue.shift());) {
    const [i, { size, ...q }] = next, query = new URLSearchParams({ ...q, u: 0.5, still: 1 });
    const page = await open(query, size); await page.waitForTimeout(300);
    pictures[i] = { label: `${q.time}, ${q.wx}, ${q.season}${size ? `, ${size.join(' × ')}` : ''}`, data: (await page.screenshot({ type: 'jpeg', quality: 80 })).toString('base64') };
    await page.close();
  }
}));

// and moving: click about, change the window's size, let it run
const page = await open('time=day&wx=clear&season=summer', [W, H], true);
for (const [x, y] of [[0.2, 0.3], [0.8, 0.25], [0.3, 0.7], [0.7, 0.75]]) { await page.mouse.move(x * W, y * H, { steps: 4 }); await page.mouse.click(x * W, y * H); await page.waitForTimeout(500); }
await page.setViewportSize({ width: 1200, height: 700 }); await page.waitForTimeout(1500);
await page.close();

const sheet = await browser.newPage({ viewport: { width: 1640, height: 800 } });
await sheet.setContent(`<style>body{margin:20px;background:#1b1d22;color:#dfe3ea;font:14px system-ui;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}img{width:100%;height:240px;object-fit:contain;display:block;margin-bottom:5px}</style>${pictures.map(p => `<div><img src="data:image/jpeg;base64,${p.data}">${p.label}</div>`).join('')}`);
await sheet.waitForFunction(() => [...document.images].every(i => i.complete));
const out = path.join(root, 'build/look', id + '.png');
fs.mkdirSync(path.dirname(out), { recursive: true }); await sheet.screenshot({ path: out, fullPage: true });
await browser.close(); close();
console.log(`${out}\n${errors.size ? 'Errors:\n  ' + [...errors].join('\n  ') : 'No errors, still or moving.'}`);
process.exit(errors.size ? 1 : 0);
