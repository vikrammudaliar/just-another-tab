// justanothertab.com: the page is a browser. Its pictures and films are the extension's own scenes; the sun and the seasons
// come from the extension's own code (kit/app/src), and the first tab is the extension itself, running.
import { detectBrowser, installFor, HOME } from './config.js';
import { guessLocation, sunNear } from '../kit/app/src/sun.js';
import { phaseAt } from '../kit/app/src/phase.js';
import { THEMES } from './scenes.js';   // written by build.py from the released extension

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
const root = document.documentElement, small = (id) => `img/scenes/${id}-s.webp`;

// ---------- the strip ----------
const tabs = $$('.tab'); 
const colour = el => { const s = getComputedStyle(el); return [s.getPropertyValue('--c').trim(), s.getPropertyValue('--k').trim()]; };
const ears = tabs.map((t, i) => {
  const at = document.createElement('div'), ear = document.createElement('div'), a = document.createElement('a'), img = document.createElement('img'), span = document.createElement('span'), [c, k] = colour(t);
  at.className = 'at'; ear.className = 'ear'; ear.style.setProperty('--i', i); a.href = '#' + t.id; a.style.setProperty('--c', c); a.style.setProperty('--k', k); img.alt = ''; span.textContent = t.dataset.ear;
  if (i) a.append(span); else { img.src = small('plush'); a.append(img, span); } ear.append(a); t.before(at, ear); t.style.zIndex = i + 1;
  return { at, a, t };
});
// where each tab begins, measured once and again only when the page changes size
let begins = [];
const measure = () => { begins = ears.map(e => e.at.getBoundingClientRect().top + scrollY); };
const go = (id, how = calm ? 'auto' : 'smooth') => { const e = ears.find(q => q.t.id === id); if (e) scrollTo({ top: e.at.getBoundingClientRect().top + scrollY, behavior: how }); };
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; const id = a.getAttribute('href').slice(1); if (ears.some(q => q.t.id === id)) { e.preventDefault(); go(id); } });
// a tab taller than the window scrolls through before it is covered
const strip = () => ears[0].a.parentElement.offsetHeight;
function stick() { const s = strip(), tall = tabs.map(t => t.offsetHeight); tabs.forEach((t, i) => t.style.setProperty('--stick', Math.min(s, innerHeight - tall[i]) + 'px')); measure(); }
const nth = (y = scrollY + innerHeight * 0.5) => { let on = 0; begins.forEach((b, i) => { if (b <= y) on = i; }); return on; }, shown = () => tabs[nth()].id;

// ---------- lettering that stretches to fill its line, as tabs do ----------
// A line's width is measured once, at the font's three drawn widths, and worked out from then on. Each change is a single
// layout; the stretch you see is a transform, which the graphics card does alone.
const ruler = document.createElement('span'); ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:-999px;font:850 100px Anybody;letter-spacing:-.02em;contain:layout'; ruler.setAttribute('aria-hidden', 'true'); document.body.append(ruler);
const widths = new Map();
function wide3(text) { let w = widths.get(text); if (!w) { ruler.textContent = text; w = [50, 100, 150].map(x => { ruler.style.fontVariationSettings = `'wdth' ${x}`; return ruler.getBoundingClientRect().width / 100; }); widths.set(text, w); } return w; }
const axis = (room, size, text) => { const [a, b, c] = wide3(text).map(w => w * size); return room >= c ? 150 : room >= b ? 100 + (room - b) / (c - b) * 50 : room > a ? 50 + (room - a) / (b - a) * 50 : 50; };
const SPRING = 'cubic-bezier(.2,1.25,.35,1)';
const pull = (el, from) => { if (!calm && Math.abs(from - 1) > 0.01) el.animate([{ transform: `scaleX(${from.toFixed(3)})` }, { transform: 'none' }], { duration: 520, easing: SPRING }); };
const big = $('#big-word'), narrow = matchMedia('(max-width: 820px)');
let room = null;   // the space each line has: read together, and only when the window changes
function rooms() { const p = getComputedStyle(big), q = $('.say'); room = { say: q.clientWidth, s: parseFloat(getComputedStyle(q).fontSize), big: big.parentElement.clientWidth - parseFloat(p.paddingLeft) - parseFloat(p.paddingRight), b: parseFloat(p.fontSize) }; }
const lines = el => { for (const s of el.querySelectorAll('.say span')) s.style.setProperty('--wdth', axis(room.say, room.s, s.textContent).toFixed(1)); };
function letter() { rooms(); lines(cover); big.style.setProperty('--wdth', axis(room.big, room.b, big.textContent).toFixed(1)); }

// ---------- 1: open another ----------
// word, time and season to show it at, the tab's colour and its ink
const WORLDS = [
  ['plush', 'alpaca', 'day', 'autumn', '#8fd2f6', '#142434'], ['koi', 'koi', 'day', 'summer', '#5accae', '#0b2f2b'], ['clay', 'whale', 'dusk', 'summer', '#3b2a86', '#ffd9f0'],
  ['glass', 'pomegranate', 'day', 'autumn', '#d3ec7a', '#3a0714'], ['silhouette', 'sunset', 'dusk', 'autumn', '#ffb14a', '#3a0b2c'], ['tinycity', 'city', 'day', 'summer', '#5fd0e6', '#0c2b3a'],
  ['cozy', 'cat', 'dusk', 'autumn', '#f7c7a0', '#3a1a10'], ['sand', 'desert', 'day', 'summer', '#2a5fcb', '#fff3dc'], ['ink', 'fisherman', 'day', 'sakura', '#e9e4d6', '#1d1b1a'],
  ['paper', 'lighthouse', 'dusk', 'summer', '#b99be0', '#2c1740'], ['lowpoly', 'forest', 'dusk', 'autumn', '#f0a231', '#1f2b1a'], ['dotcity', 'night drive', 'night', 'summer', '#23242c', '#ffffff'],
  ['rangoli', 'village', 'day', 'spring', '#ff6fae', '#4a130b'], ['mountains', 'mountain', 'dawn', 'autumn', '#c3d3ff', '#1c2550'], ['ferroclock', 'magnet', 'dawn', 'sakura', '#f3d3dc', '#141216'],
  ['wash', 'waterfall', 'day', 'sakura', '#a9cbbb', '#12302a'], ['shadow', 'afternoon', 'dusk', 'summer', '#e0b27a', '#33200f'], ['sky', 'universe', 'night', 'summer', '#1b2760', '#ffe9b0'],
].filter(w => THEMES.some(t => t.id === w[0])).map(([id, word, time, season, c, k]) => ({ ...THEMES.find(t => t.id === id), word, time, season, c, k }));
// what to try in each, and now and then a word about how it is going
const TRY = { plush: 'Click an animal. It answers.', koi: 'Click the water to feed them. Click a koi and it leaps.', clay: 'Click a whale. It leaps.', glass: 'Click the pomegranate. Then the corn.', silhouette: 'Click an animal and see who runs.', tinycity: 'Click a building and pour paint on it.', cozy: 'Someone is asleep on the desk. Click them.', sand: 'Hold the button down to pour sand.', ink: 'Click the paper for a drop of ink.', paper: 'Click the sea for a swell.', lowpoly: 'Click the deer. Click it again.', dotcity: 'Click the road and the car hops.', rangoli: 'Click someone in the village.', mountains: 'Click the snow and let an avalanche go.', ferroclock: 'Hold the button down near the pool.', wash: 'Click for a bloom of colour.', shadow: 'Click for a gust of wind.', sky: 'Click a star and find out its name.' };
// phones get the scene as a film where there is one: the extension itself is for computers
// the second value is where to look on a narrow screen
const FILMS = { plush: ['sheep', 20], koi: ['koi', 84], clay: ['whale', 58], glass: ['pomegranate', 44], silhouette: ['peacock', 42], tinycity: ['paint', 22] };
const pane = $('#pane'), openTab = $('#open'), first = ears[0], bar = $('.bar'); let n = 0, frame = null, ready = false, cover = $('#cover'), hide = 0;
const live = !touch && innerWidth > 600, born = performance.now();
const post = m => frame?.contentWindow?.postMessage({ jat: m }, '*');
const look = w => ({ show: { theme: w.id, time: w.time, season: w.season } });
const fetched = new Map(), picture = w => { let p = fetched.get(w.id); if (!p) { const i = new Image(); i.src = `img/scenes/${w.id}-b.webp`; p = i.decode().catch(() => {}); fetched.set(w.id, p); } return p; };
function uncover(ms) { clearTimeout(hide); hide = setTimeout(() => { if (ready) { frame.classList.add('on'); cover.classList.add('off'); } }, ms); }
function wear(w) {   // the page's own tab takes the scene's name and colour
  n = WORLDS.indexOf(w); first.a.querySelector('span').textContent = `Just another ${w.word}`; first.a.querySelector('img').src = small(w.id); $('#nudge').textContent = TRY[w.id];
  for (const el of [openTab, first.a]) { el.style.setProperty('--c', w.c); el.style.setProperty('--k', w.k); }
}
function roll(w) {   // no extension here: play the scene's film over its picture
  const f = FILMS[w.id]; if (live || calm || !f) return; const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, src: `film/${f[0]}.mp4` }); v.style.objectPosition = `${f[1]}% 50%`;
  const at = cover; v.addEventListener('playing', () => at.querySelector('img').after(v), { once: true }); v.play().catch(() => {});
}
// Another tab: its picture slides up with its name across it, the scene starts underneath, and then both clear away.
function show(i) {
  const w = WORLDS[(i + WORLDS.length) % WORLDS.length]; wear(w);
  picture(w).then(() => {
    if (WORLDS[n] !== w) return;
    const old = cover, next = document.createElement('div'), im = new Image(), say = document.createElement('p'); next.className = 'cover in'; next.dataset.tone = w.tone[w.time]; im.src = `img/scenes/${w.id}-b.webp`; im.alt = `The scene ${w.name}`;
    say.className = 'say'; say.setAttribute('aria-hidden', 'true'); say.append(...['Just another', w.word + '.'].map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); next.append(im, say); cover = next; lines(next); pane.append(next);
    for (const s of say.children) pull(s, 0.8);
    setTimeout(() => { old.remove(); if (WORLDS[n] === w) { post(look(w)); roll(w); } }, calm ? 0 : 660); uncover(2300); picture(WORLDS[(n + 1) % WORLDS.length]);
  });
}
const another = () => { if (shown() !== 'open') go('open'); show(n + 1); };
$('#another').addEventListener('click', another);
addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest?.('input,textarea')) another(); });
function fitFrame() { if (!frame) return; const w = pane.clientWidth, h = pane.clientHeight, k = Math.max(1, 960 / w, 560 / h); Object.assign(frame.style, { width: w * k + 'px', height: h * k + 'px', transform: `scale(${1 / k})` }); }
function start() {   // the extension itself, under the picture until it has drawn; phones keep the pictures
  frame = document.createElement('iframe'); frame.title = 'The Just Another Tab new tab, running'; frame.allow = 'autoplay'; const w = WORLDS[n]; frame.src = `kit/app/tab.html?theme=${w.id}&time=${w.time}&season=${w.season}`; pane.prepend(frame); fitFrame();
}
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow) return;
  if (e.data?.tab === 'ready') { ready = true; post(look(WORLDS[n])); uncover(Math.max(900, 2800 - (performance.now() - born))); }
  if (e.data?.tab === 'scene') { const w = WORLDS.find(q => q.id === e.data.theme); if (w) { clearTimeout(hide); wear(w); } }   // picked in the extension's own drawer
  if (e.data?.tab === 'another') show(n + 1);
  if (e.data?.tab === 'away') say('That works in your browser', 'In your own new tab, searches go to your own search engine and shortcuts open their pages.');
});
// ---------- 2: a day, a year, any weather ----------
const now = new Date(), clock = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
// clocks put forward for summer would move the guess an hour's worth of longitude, so it goes by the standard time
const standard = Math.max(...[0, 6].map(m => new Date(now.getFullYear(), m, 1).getTimezoneOffset())), loc = { ...guessLocation(now), lon: -standard / 4 }, sun = sunNear(now, loc.lat, loc.lon);
function hourPic(h) {   // the picture for this hour of the visitor's own day; they were taken for a twelve-hour one
  const t = new Date(now); t.setHours(h, 30, 0, 0); const p = phaseAt(t, sunNear(t, loc.lat, loc.lon));
  if (p === 'dawn') return t < sun.sunrise ? 5 : 6; if (p === 'dusk') return t < sun.sunset ? 17 : 18;
  if (p === 'day') return sun.sunrise ? Math.min(16, Math.max(7, 7 + Math.floor((t - sun.sunrise) / (sun.sunset - sun.sunrise) * 10))) : 12;
  return h >= 12 ? Math.min(23, Math.max(19, h)) : Math.min(4, h);
}
const SETS = {
  day: Array.from({ length: 24 }, (_, h) => { const t = new Date(now); t.setHours(h, 0, 0, 0); return [`h${hourPic(h)}`, t.toLocaleTimeString(undefined, { hour: 'numeric' })]; }),
  year: [['s-winter', 'Winter'], ['s-plum', 'Plum blossom'], ['s-sakura', 'Cherry blossom'], ['s-summer', 'Summer'], ['s-autumn', 'Autumn'], ['s-cool', "India's winter"], ['s-spring', "India's spring"], ['s-hot', 'The great heat'], ['s-monsoon', 'The monsoon'], ['s-postmonsoon', 'After the rains']],
  weather: [['w-clear', 'Clear'], ['w-cloudy', 'Cloudy'], ['w-haze', 'Haze'], ['w-fog', 'Fog'], ['w-dust', 'Dust storm'], ['w-rain', 'Rain'], ['w-snow', 'Snow'], ['w-storm', 'Thunderstorm']],
};
const NOTES = {
  day: sun.sunrise ? `Your sun comes up around ${clock(sun.sunrise)} and goes down around ${clock(sun.sunset)}. So does the tab's.` : 'One scene through your twenty-four hours, by your own sun.',
  year: "The same hill through the year, from cherry blossom to India's monsoon.",
  weather: 'Set your city, and the tab has whichever weather is outside.',
};
const box = $('#slices'), sheet2 = $('#cut'), g = sheet2.getContext('2d'); let set = 'day', wide = now.getHours(), pics = [], sizes = [], goal = [], raf = 0, W = 0, H = 0;
function slice(key) {
  set = key; wide = key === 'day' ? now.getHours() : key === 'year' ? 8 : 6; $('#sun-note').textContent = NOTES[key];
  for (const b of $$('#pick button')) b.setAttribute('aria-pressed', b.dataset.k === key);
  box.querySelectorAll('button').forEach(b => b.remove());
  box.append(...SETS[key].map(([, name], i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', name); b.dataset.i = i; return b; }));
  const mine = pics = SETS[key].map(() => null), once = new Map();
  SETS[key].forEach(([p], i) => { if (!once.has(p)) { const im = new Image(); im.src = `img/sky/${p}.webp`; once.set(p, im.decode().then(() => im, () => null)); } once.get(p).then(im => { mine[i] = im; if (mine === pics) draw(); }); });
  sizes = []; drawn = []; cut();
}
// All the slices are one canvas: moving along it repaints one picture, not two dozen. It is as fine as the pictures are, so
// they are copied across as they come and the graphics card does the enlarging.
const PW = 1200, PH = 675; let k0 = 1, ox = 0, oy = 0;
function cut() {
  if (!pics.length || !W) return; const S = SETS[set], grow = Math.min(W * (narrow.matches ? 0.42 : 0.24), 420), rest = (W - grow) / (S.length - 1); goal = S.map((_, i) => (i === wide ? grow : rest));
  let x = 0; const hits = box.querySelectorAll('button'), b = box.querySelector('b'); goal.forEach((w, i) => { hits[i].style.cssText = `width:${w}px;transform:translateX(${x}px)`; if (i === wide) { b.textContent = set === 'day' && i === now.getHours() ? `You, now. ${clock(now)}` : S[i][1]; const half = b.textContent.length * 4.6 + 28; b.style.transform = `translateX(${Math.min(W - half, Math.max(half, x + w / 2)).toFixed(1)}px) translateX(-50%)`; } x += w; });
  if (!sizes.length || calm) { sizes = [...goal]; draw(); } else if (!raf) { then = performance.now(); raf = requestAnimationFrame(ease); }
}
let then = 0;
function ease(t) { const k = 1 - Math.exp(-(t - then) / 85); then = t; let far = 0; sizes = sizes.map((s, i) => { const d = goal[i] - s; far = Math.max(far, Math.abs(d)); return s + d * k; }); if (far < 0.4) sizes = [...goal]; draw(); raf = far < 0.4 ? 0 : requestAnimationFrame(ease); }
let drawn = [];   // only the slices that moved are painted again
function draw() { let x = 0; sizes.forEach((w, i) => { const a = Math.round(x / k0), b = Math.round((x + w) / k0), at = pics[i] && a + '-' + b; if (at && drawn[i] !== at && b > a) { drawn[i] = at; g.drawImage(pics[i], ox + a, oy, b - a, sheet2.height, a, 0, b - a, sheet2.height); } x += w; }); }
function sizeCut() {
  const w = box.clientWidth, h = box.clientHeight; if (w === W && h === H) return; W = w; H = h; k0 = Math.max(W / PW, H / PH);
  sheet2.width = Math.min(PW, Math.round(W / k0)); sheet2.height = Math.min(PH, Math.round(H / k0)); ox = Math.round((PW - sheet2.width) * 0.72); oy = Math.round((PH - sheet2.height) * 0.62); sizes = []; drawn = []; cut();
}
box.addEventListener('pointermove', e => { const i = Math.min(SETS[set].length - 1, Math.max(0, Math.floor(e.clientX / W * SETS[set].length))); if (i !== wide) { wide = i; cut(); } });
for (const k of ['focusin', 'click']) box.addEventListener(k, e => { const b = e.target.closest('button'); if (b && (k === 'focusin' ? b.matches(':focus-visible') : touch)) { wide = +b.dataset.i; cut(); } });
$('#pick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) slice(b.dataset.k); });

// ---------- 3: the rare ones ----------
const RARE = [['skywhale', 'A whale among the stars', 'Knitted world'], ['stag', 'A white stag', 'Silhouettes'], ['dragon', 'A dragon made of wool', 'Knitted world'], ['golden', 'A great golden whale', 'Ocean of light'], ['tornado', 'A tornado, out for a walk', 'Falling sand'], ['koidragon', 'Something gold in the pond', 'Koi pond']];
const rare = $('#rare'); let at = -1, here = '';
function visit(i) { at = i % RARE.length; const [film, name, where] = RARE[at]; $('#rare-name').textContent = `${name}, in ${where}`; rare.setAttribute('aria-label', name); rare.poster = `film/${film}.jpg`; if (!calm) { rare.src = `film/${film}.mp4`; if (here === 'luck') rare.play().catch(() => {}); } }
$('#next').addEventListener('click', () => visit(at + 1)); rare.addEventListener('ended', () => visit(at + 1));

// ---------- installing ----------
const browser = detectBrowser(), sheet = $('#sheet'); let back = false;
function say(t, text, copy) {
  $('#sheet-title').textContent = t; $('#sheet-note').textContent = text; $('#sheet-copy').textContent = 'Copy the link'; sheet.hidden = false;
  $('#sheet-copy').hidden = !copy; $('#sheet-mail').hidden = !(copy && browser === 'mobile'); $('#sheet-share').hidden = !(copy && browser === 'mobile' && navigator.share);
}
for (const a of $$('[data-cta]')) {
  const i = installFor(browser, a.dataset.cta);
  if (a.dataset.cta === 'strip') a.textContent = i.short; else if (a.dataset.cta === 'final') big.textContent = '+ ' + i.short; else a.textContent = i.label;
  if (i.href) { a.href = i.href; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', () => { back = true; }); }
  else a.addEventListener('click', e => { e.preventDefault(); say(i.title, i.note, i.copy); $('#sheet-close').focus({ preventScroll: true }); });
}
addEventListener('focus', () => { if (back) { back = false; say('Now open a new tab', `Press ${/Mac/.test(navigator.platform || navigator.userAgent) ? 'Command' : 'Ctrl'} and T. If your browser asks whether to keep the new page, keep it.`); } });
$('#sheet-close').addEventListener('click', () => { sheet.hidden = true; }); addEventListener('keydown', e => { if (e.key === 'Escape') sheet.hidden = true; });
$('#sheet-mail').href = `mailto:?subject=${encodeURIComponent('Open this on your computer')}&body=${encodeURIComponent(`Just Another Tab: every new tab opens on a living place. Open this on your computer to add it to your browser.\n\n${HOME}`)}`;
$('#sheet-share').addEventListener('click', async e => { try { await navigator.share({ title: 'Just Another Tab', url: HOME }); } catch (x) { if (x.name !== 'AbortError') { e.target.hidden = true; $('#sheet-copy').click(); } } });
$('#sheet-copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(HOME); e.target.textContent = 'Copied'; } catch { e.target.textContent = HOME.replace('https://', ''); } });

// ---------- only the tab in front runs ----------
let due = false;
function front() {
  const i = nth(), id = tabs[i].id; if (id === here) return; here = id; root.style.setProperty('--on', i); bar.classList.toggle('away', i > 0); post({ run: id === 'open' }); still = false; getReady();
  for (const e of ears) e.a.toggleAttribute('aria-current', e.t.id === id);
  if (calm) return;
  if (id === 'luck') rare.play().catch(() => {}); else rare.pause();
  for (const v of pane.querySelectorAll('video')) if (id === 'open') v.play().catch(() => {}); else v.pause();
}
// The scene in the first tab and the page share one thread, so the scene holds still while the page moves.
let still = false, rest = 0;
addEventListener('scroll', () => {
  if (!due) { due = true; requestAnimationFrame(() => { due = false; front(); }); }
  if (here === 'open') { if (!still) { still = true; post({ hold: true }); } clearTimeout(rest); rest = setTimeout(() => { if (still) { still = false; if (here === 'open') post({ hold: false }); } }, 180); }
}, { passive: true });
// what the next tab needs is fetched while this one is being read
const ready2 = new Set();
function getReady() {
  const n = nth(); for (const id of [tabs[n].id, tabs[n + 1]?.id]) { if (!id || ready2.has(id)) continue; ready2.add(id);
    if (id === 'sky') { sizeCut(); slice(set); } if (id === 'luck') visit(0); }
}

$('#yr').textContent = now.getFullYear(); wear(WORLDS[0]);
letter(); stick(); front();
addEventListener('load', () => setTimeout(getReady, 1200), { once: true });
const size = () => { letter(); stick(); sizeCut(); fitFrame(); };
document.fonts.ready.then(() => { widths.clear(); size(); }); addEventListener('resize', size); new ResizeObserver(stick).observe($('#main'));
if (location.hash.length > 1) requestAnimationFrame(() => go(location.hash.slice(1), 'auto'));
if (live) (window.requestIdleCallback || setTimeout)(start, { timeout: 900 }); else addEventListener('load', () => roll(WORLDS[n]), { once: true });
