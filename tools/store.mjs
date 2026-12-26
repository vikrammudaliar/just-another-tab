// Renders the store listing images into store/assets: twenty-three 1280×800 screenshots, the 440×280 and 1400×560
// promo tiles and a 300×300 logo. Needs Playwright; the third screenshot is live: Hyderabad's weather right now.
// node tools/store.mjs              (everything)
// node tools/store.mjs 6-scenes ...  (only the named screenshots)
// The page uses the system font. Machines without a good one (a bare Linux box) can point STORE_FONT_DIR at a folder
// holding inter-latin-400-normal.woff2 and inter-latin-500-normal.woff2 (from @fontsource/inter) to stand in for
// SF Pro or Segoe UI in the images.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'store/assets');
const PORT = +process.env.STORE_PORT || 8794, BASE = `http://localhost:${PORT}`;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(d); });
}).listen(PORT);
fs.mkdirSync(out, { recursive: true });

const fontDir = process.env.STORE_FONT_DIR;
const fontCSS = fontDir ? [400, 500].map(w => `@font-face { font-family: 'Store Sans'; font-weight: ${w}; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(fontDir, `inter-latin-${w}-normal.woff2`)).toString('base64')}) format('woff2'); }`).join('\n') + '\n:root { --sans: "Store Sans", system-ui, sans-serif !important; }' : '';

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });   // WebGL without a GPU, for the scenes that need it
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, timezoneId: 'Asia/Kolkata', locale: 'en-US' });
await ctx.route(/open-meteo\.com/, async route => {   // the sandboxed browser has no proxy; curl does
  for (let i = 0; i < 4; i++) {
    try { const body = execSync('curl -sS -m 20 ' + JSON.stringify(route.request().url())); return await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body }); } catch { /* try again */ }
  }
  await route.abort();
});
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
const HYDERABAD = { name: 'Hyderabad, India', lat: 17.38, lon: 78.49 };

async function scene(query, { settings = {}, hideUI = false, prepare } = {}) {
  await page.goto(`${BASE}/icons/icon.svg`);   // any page on the origin, to set its storage
  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('just-another-tab:settings', JSON.stringify(s)); }, settings);
  await page.goto(`${BASE}/newtab.html?still=1&${query}`);
  await page.waitForFunction(() => document.body.dataset.painted && window.__tabReady, null, { timeout: 120000 });
  if (fontCSS) await page.addStyleTag({ content: fontCSS });
  await page.evaluate(() => document.fonts.ready);
  if (hideUI) await page.addStyleTag({ content: '#app, #floor { display: none !important; }' });
  if (prepare) await prepare();
  await page.waitForTimeout(500);
}

const shots = [
  ['1-misty-peaks', 'theme=mountains&time=day&wx=cloudy&u=0.42&at=2026-10-19T13:02&place=Hyderabad&temp=32'],
  ['2-misty-peaks-night', 'theme=mountains&time=night&wx=clear&u=0.45&at=2026-10-19T21:40&place=Hyderabad&temp=24'],
  // live, at the real time, so the forecast in the card is real
  ['3-ink-lake-live-forecast', 'theme=ink', { settings: { location: HYDERABAD }, prepare: async () => { await page.waitForTimeout(2500); await page.hover('.place'); await page.waitForTimeout(600); } }],
  ['4-watercolour-dusk', 'theme=wash&time=dusk&wx=clear&u=0.4&at=2026-10-19T17:40&place=Hyderabad&temp=27'],
  // the koi pond on a monsoon night: the koi glowing, the moon on the water (the koi are different in every tab)
  ['5-koi-pond-night', 'theme=koi&time=night&wx=clear&season=monsoon&u=0.5&at=2026-07-20T21:30&place=Hyderabad&temp=26'],
  ['6-scenes', 'theme=ink&time=day&wx=rain&season=sakura&at=2026-04-02T15:05&place=Hyderabad&temp=24', { prepare: async () => { await page.click('.scenes-btn'); await page.waitForTimeout(400); } }],
  ['7-settings', 'theme=mountains&time=day&wx=snow&season=winter&at=2026-01-20T11:30&temp=18', { settings: { location: { ...HYDERABAD, live: true } }, prepare: async () => { await page.click('.gear'); await page.waitForTimeout(300); } }],
  // the tiny city on a summer morning, its time in four swimming pools
  ['8-tiny-city', 'theme=tinycity&time=day&wx=clear&season=summer&u=0.5&at=2026-07-12T10:24&place=Hyderabad&temp=29'],
  // the clock in rain, posed: the pointer near the pool, which climbs to it, on the beat of the magnet
  ['9-ferrofluid-clock', 'theme=ferroclock&time=dusk&wx=rain&season=autumn&u=0.4&at=2026-10-19T19:42&place=Hyderabad&temp=24', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.now = () => 0; e.t = 3.875; for (let i = 0; i < 90; i++) { e.move(820, 600); e.step(1 / 30); } e.render(); });
  } }],
  // the koi pond, posed: food just dropped near the bottom right, the koi coming for it
  ['10-koi-pond', 'theme=koi&time=day&wx=clear&season=summer&u=0.5&at=2026-07-12T10:24&place=Hyderabad&temp=29', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.pulse(1, 860, 590); for (let i = 0; i < 45; i++) { e.step(1 / 30); e.water.flow(e.owed); e.owed = 0; } e.render(); });
  } }],
  // the paper lighthouse at dusk, its beam sweeping across
  ['11-paper-lighthouse', 'theme=paper&time=dusk&wx=clear&season=summer&u=0.5&at=2026-07-12T19:24&place=Hyderabad&temp=27', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.t = 5.75; e.render(); });
  } }],
  // falling sand, posed: mid-change, the old minute's sand falling onto the dunes and the new one gathering in its place
  ['12-falling-sand', 'theme=sand&time=day&wx=clear&season=hot&u=0.4&at=2026-05-12T10:24&place=Hyderabad&temp=36', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.running = true; e.setTime('10:25'); for (let i = 0; i < 40; i++) e.step(1 / 30); e.running = false; e.render(); });
  } }],
  // the knitted world in autumn, posed: the eagle just clicked, its wings spread and hearts rising, the others looking
  ['13-plush-meadow', 'theme=plush&time=day&wx=clear&season=autumn&u=0.5&at=2026-10-25T10:24&place=Hyderabad&temp=27', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live, eagle = e.animals.find(a => a.kind === 'eagle'); e.poke(eagle.x, eagle.y - 50 * eagle.u); for (let i = 0; i < 22; i++) e.step(1 / 30); e.render(); });
  } }],
  // the dot city on a full-moon night, posed: a firework just burst over the towers, left of the clock
  ['14-dot-city', 'theme=dotcity&time=night&wx=clear&season=autumn&u=0.55&at=2026-10-25T21:40&place=Hyderabad&temp=24', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.poke(e.W * 0.2, e.H * 0.22); for (let i = 0; i < 28; i++) e.step(1 / 30); e.render(); });
  } }],
  // an autumn dusk: a stag and a doe on the crest against the setting sun
  ['15-silhouettes', 'theme=silhouette&time=dusk&wx=clear&season=autumn&u=0.4&at=2026-10-25T18:02&place=Hyderabad&temp=27', { prepare: async () => {
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.settle('stag', true); for (let i = 0; i < 30; i++) e.step(1 / 30); e.render(); });
  } }],
  // the shadow wall on a summer morning, the branch's shadow in the window's light
  ['16-shadow-wall', 'theme=shadow&time=day&wx=clear&season=summer&u=0.35&at=2026-07-12T10:24&place=Hyderabad&temp=29'],
  // the glass garden on a winter morning in India, posed: an orange just peeled, a pomegranate scattering its seeds
  ['17-glass', 'theme=glass&time=day&wx=clear&season=cool&u=0.4&at=2026-12-12T10:24&place=Hyderabad&temp=22', { prepare: async () => {
    await page.waitForFunction(() => { const e = document.querySelector('#stage .scene')._live; return ![...e.plants, ...e.fruit].some(p => (p.pic || p.bears).wait); });
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live, step = n => { for (let i = 0; i < n; i++) e.step(1 / 30); }; e.react(e.fruit.find(f => f.d[0] === 'orange')); step(68); e.react(e.plants.find(p => p.kind?.[0] === 'pomegranate')); step(32); e.render(); });
  } }],
  // the ocean of light on a summer night: the moon round the clock, a humpback and its company below
  ['18-ocean-of-light', 'theme=clay&time=night&wx=clear&season=summer&u=0.4&at=2026-07-26T21:40&place=Hyderabad&temp=26'],
  // the poly forest at dusk in autumn: the stag looking up, the fox out in the clearing, the rabbits
  ['19-poly-forest', 'theme=lowpoly&time=dusk&wx=clear&season=autumn&u=0.4&at=2026-10-25T18:02&place=Hyderabad&temp=27', { prepare: async () => {
    // the clouds clear of the sun
    await page.evaluate(() => { const e = document.querySelector('#stage .scene')._live; e.clouds.forEach((c, i) => { c.x = e.W * [0.12, 0.27][i % 2]; c.y = e.H * [0.15, 0.1][i % 2]; }); e.render(); });
  } }],
  // the 90s village on a warm evening: supper on the fire, the neighbours before the one television, the terrace beds
  ['20-90s-village', 'theme=rangoli&time=night&wx=clear&season=postmonsoon&u=0.3&at=2026-10-10T20:40&place=Hyderabad&temp=26', { prepare: async () => {
    await page.evaluate(async () => { const e = document.querySelector('#stage .scene')._live; await e.signs; for (let i = 0; i < 240; i++) e.tick(1 / 20); e.render(); });
  } }],
  // the cozy room on a rainy autumn evening: the lamp on, rain running down the glass, the cat asleep
  ['21-cozy-room', 'theme=cozy&time=dusk&wx=rain&season=autumn&u=0.5&at=2026-10-25T18:20&place=Hyderabad&temp=23'],
  // the night sky over Hyderabad on a July night: the Milky Way through Sagittarius and Scorpius
  ['22-night-sky', 'theme=sky&time=night&wx=clear&season=summer&u=0.4&at=2026-07-20T23:30&temp=26', { settings: { location: HYDERABAD } }],
  // inside the watch on a summer dusk, the clock on its enamel dial
  ['23-clockwork', 'theme=clockwork&time=dusk&wx=clear&season=summer&u=0.4&at=2026-07-12T19:24&place=Hyderabad&temp=27'],
];
const only = process.argv.slice(2);
for (const [name, query, opts] of shots) {
  if (only.length && !only.includes(name)) continue;
  await scene(query, opts);
  await page.screenshot({ path: `${out}/screenshot-${name}.jpg`, type: 'jpeg', quality: 92 });
  console.log('screenshot', name);
}

if (only.length) { console.log('errors:', errs.join(' | ') || 'none'); await browser.close(); srv.close(); process.exit(0); }

// promo tiles: the scene behind the name
const LOGO = '<svg class="logo" viewBox="0 0 64 26"><path d="M2 23L14 11.5l7 6L33.5 3.5 47 18l5.5-5L62 23"/></svg>';
async function tile(file, w, h, query, mark) {
  await page.setViewportSize({ width: w * 2, height: h * 2 });
  await scene(query, { hideUI: true });
  const bg = (await page.screenshot({ type: 'jpeg', quality: 94 })).toString('base64');
  await page.goto('about:blank');   // leave the new-tab page before resizing, so its resize timer stays quiet
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><html><head><style>
    ${fontCSS.replace(/:root \{[^}]*\}/, '')}
    html, body { margin: 0; width: ${w}px; height: ${h}px; overflow: hidden; }
    body { background: url(data:image/jpeg;base64,${bg}) center / cover; font-family: ${fontCSS ? "'Store Sans'," : ''} system-ui, sans-serif; color: #13213a; }
    .mark { position: absolute; ${mark.pos}; text-shadow: 0 0 22px rgba(248,250,251,.8); }
    .brand { display: flex; align-items: center; gap: ${mark.gap}px; }
    .logo { width: ${mark.logo}px; height: auto; fill: none; stroke: currentColor; stroke-width: 2.8; stroke-linecap: round; overflow: visible; }
    .brand b { font-weight: 400; font-size: ${mark.size}px; letter-spacing: .3em; }
    .tag { margin: ${mark.tag * 0.9}px 0 0; font-size: ${mark.tag}px; letter-spacing: .06em; color: rgba(19,33,58,.75); max-width: ${mark.wrap || 9999}px; line-height: 1.35; }
  </style></head><body><div class="mark"><div class="brand">${LOGO}<b>just another tab</b></div><p class="tag">${mark.text}</p></div></body></html>`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${file}`, type: 'png' });
  console.log('tile', file);
}
// the middle of the sky is the clock's in the app, so it is free for the name here
await tile('promo-small-440x280.png', 440, 280, 'theme=mountains&time=day&wx=cloudy&u=0.42&at=2026-10-19T13:02', { pos: 'left: 26px; top: 30px', gap: 12, logo: 40, size: 22, tag: 13, text: 'A calm new tab' });
await tile('promo-marquee-1400x560.png', 1400, 560, 'theme=mountains&time=dusk&wx=clear&u=0.4&at=2026-10-19T17:40', { pos: 'left: 90px; top: 92px', gap: 26, logo: 96, size: 52, tag: 26, wrap: 640, text: 'A calm new tab that follows your light, weather and season' });

// the store logo (Edge asks for 300×300)
await page.setViewportSize({ width: 300, height: 300 });
await page.setContent(`<html><body style="margin:0;background:transparent">${fs.readFileSync(path.join(root, 'icons/icon.svg'), 'utf8').replace('width="128" height="128"', 'width="300" height="300"')}</body></html>`);
await page.screenshot({ path: `${out}/logo-300x300.png`, omitBackground: true, clip: { x: 0, y: 0, width: 300, height: 300 } });
console.log('logo ok');

console.log('errors:', errs.join(' | ') || 'none');
await browser.close(); srv.close();
