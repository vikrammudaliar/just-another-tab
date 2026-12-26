// justanothertab.com, a short film. The clips in film/ are the extension's own scenes, filmed frame by frame; the sun, the
// moon and the seasons come from the extension's own code (kit/app/src), and the tab in "Touch it" is the extension running.
import { detectBrowser, installFor, HOME } from './config.js';
import { Score } from './score.js';
import { guessLocation, sunNear, sunTimes } from '../kit/app/src/sun.js';
import { phaseAt } from '../kit/app/src/phase.js';
import { calendarFor, seasonalDate, seasonFor, moonPhase } from '../kit/app/src/season.js';
import { THEMES } from '../kit/app/src/themes/index.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, DAY = 86400000, now0 = new Date();
const clamp = v => Math.min(1, Math.max(0, v));

// ---------- installing ----------
const browser = detectBrowser(), sheet = $('#sheet');
let back = null;
function say(title, note, copy) {
  $('#sheet-title').textContent = title; $('#sheet-note').textContent = note; $('#sheet-copy').textContent = 'Copy the link'; sheet.hidden = false;
  $('#sheet-copy').hidden = !copy; $('#sheet-mail').hidden = !(copy && browser === 'mobile'); $('#sheet-share').hidden = !(copy && browser === 'mobile' && navigator.share); ask();
}
const mac = /Mac/.test(navigator.platform || navigator.userAgent);
for (const a of $$('[data-cta]')) {
  const i = installFor(browser, a.dataset.cta);
  a.textContent = a.classList.contains('small') ? i.short : i.label;
  if (i.href) { a.href = i.href; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', () => { back = true; }); }
  else a.addEventListener('click', e => { e.preventDefault(); back = null; say(i.title, i.note, i.copy); $('#sheet-close').focus({ preventScroll: true }); });
}
// back from the store: the last step
addEventListener('focus', () => { if (back) { back = null; say('Now open a new tab', `Press ${mac ? 'Command' : 'Ctrl'} and T. If your browser asks whether to keep the new page, keep it.`); } });
const shut = () => { sheet.hidden = true; ask(); };
$('#sheet-close').addEventListener('click', shut);
addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
$('#sheet-mail').href = `mailto:?subject=${encodeURIComponent('Open this on your computer')}&body=${encodeURIComponent(`Just Another Tab: every new tab opens on a living scene. Open this on your computer to add it to your browser.\n\n${HOME}`)}`;
$('#sheet-share').addEventListener('click', async e => { try { await navigator.share({ title: 'Just Another Tab', url: HOME }); } catch (x) { if (x.name !== 'AbortError') { e.target.hidden = true; $('#sheet-copy').click(); } } });
$('#sheet-copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(HOME); e.target.textContent = 'Copied'; } catch { e.target.textContent = HOME.replace('https://', ''); } });
if (browser === 'mobile') $('#final-note').textContent = 'For Chrome, Edge, Brave, Arc and Firefox, on a computer.';

// ---------- the visitor's own sky ----------
// clocks put forward for summer would move the guess an hour's worth of longitude, so it goes by the standard time
const standard = Math.max(...[0, 6].map(m => new Date(now0.getFullYear(), m, 1).getTimezoneOffset()));
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '', loc = { ...guessLocation(now0, zone), lon: -standard / 4 }, calendar = calendarFor(loc, zone);
const clock = d => (d ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '');
const HOURS = ['dawn', 'day', 'dusk', 'night'], NAME = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' };
const sun = sunNear(now0, loc.lat, loc.lon);
const phase = phaseAt(now0, sun);
const seasonOn = d => seasonFor(calendar === 'indian' ? d : seasonalDate(d, loc.lat), calendar);
const season = seasonOn(now0);
// the opening is filmed once for every season and hour; at dawn it is the dusk film, whose light is the same
const film = $('#hero-film'), take = `film/sky/${season}-${phase === 'dawn' ? 'dusk' : phase}`;
film.poster = take + '.jpg'; film.src = take + '.mp4';
const TIMEOF = { winter: 'a winter', plum: 'a late winter', sakura: 'a spring', summer: 'a summer', autumn: 'an autumn', cool: 'a winter', spring: 'a spring', hot: 'a summer', monsoon: 'a monsoon', postmonsoon: 'a post-monsoon' };
$('#hero-line').textContent = `It was in a new tab, under the sky you have right now: ${TIMEOF[season]} ${phase}, ${clock(now0)}. Yours are still\u00a0blank.`;

// ---------- the opening ----------
window.__jat = true;
const line = $('#sub-line'), score = new Score({ time: phase, season });
let timers = [], opened = false;
const at = (ms, f) => timers.push(setTimeout(f, ms));
const speak = t => { line.classList.toggle('on', !!t); if (t) line.textContent = t; };
function settle() { if (opened) return; opened = true; timers.forEach(clearTimeout); speak(''); body.classList.remove('opening', 'cut'); film.loop = !calm; }
function open(blank) {
  opened = false; timers.forEach(clearTimeout); timers = [];
  body.classList.remove('cut'); body.classList.add('opening'); film.loop = false; film.pause();
  const t0 = blank ? 1700 : 0;
  if (blank) at(150, () => speak(`It's ${clock(now0)}. You open another new tab.`));
  at(t0, () => { try { film.currentTime = 0; } catch {} film.play().catch(settle); body.classList.add('cut'); speak(blank ? 'Meanwhile, in someone else\'s' : ''); });
  at(t0 + 1500, () => speak(''));
  at(t0 + 4300, settle);
}
let seen = false; try { seen = sessionStorage.getItem('jat-seen'); sessionStorage.setItem('jat-seen', '1'); } catch {}
if (calm) opened = true;
else if (seen || scrollY > 40 || location.hash.length > 1) { opened = true; body.classList.remove('opening'); film.loop = true; film.play().catch(() => {}); }
else {
  open(true);
  for (const e of ['wheel', 'touchmove', 'keydown']) addEventListener(e, settle, { once: true, passive: true });
}
$('#again').addEventListener('click', () => { hear(true); open(false); });

// ---------- sound: the extension's own, off until asked for ----------
function hear(on) {
  score.turn(on); const e = $('#ear'); e.setAttribute('aria-pressed', on); e.setAttribute('aria-label', on ? 'Sound on. Turn it off' : 'Sound off. Turn it on'); e.querySelector('span').textContent = on ? 'Sound on' : 'Sound off';
  $('#again').textContent = on ? 'Watch it again' : 'Watch it again, with sound'; post({ sound: on }); roll();
}
$('#ear').addEventListener('click', () => hear(!score.on));
// the whale sings as it leaves the water, each time round
let head = 0;
setInterval(() => { const t = film.currentTime; if (!film.paused && scrollY < innerHeight * 0.6 && head < 1.2 && t >= 1.2 && t < 2) { score.cue('whale', 0.7, 0.9); setTimeout(() => score.cue('wash', 0.7), 1900); } head = t; }, 100);

// ---------- the reel ----------
// stay: how long the extension keeps each one, in seconds
const SHOTS = [
  { film: 'stag', title: 'A white stag stopped and looked.', where: 'Silhouettes, at dusk', fact: 'Looks up, then walks on', focus: '47%' },
  { film: 'dragon', title: 'A dragon made of wool went over.', where: 'Knitted world, by day', stay: 34, focus: '52%' },
  { film: 'koidragon', title: 'Something gold rose in the pond.', where: 'Koi pond, at night', stay: 30, focus: '40%' },
  { film: 'tornado', title: 'A tornado picked up the desert.', where: 'Falling sand', fact: 'Only ever comes by day', focus: '70%' },
  { film: 'skywhale', title: 'A whale swam up to the moon.', where: 'Knitted world, at night', stay: 46, focus: '48%' },
];
$('#reel').innerHTML = SHOTS.map(s => `<article class="shot" style="--focus:${s.focus}"><video class="film" muted loop playsinline preload="none" poster="film/${s.film}.jpg" data-src="film/${s.film}.mp4" aria-hidden="true"></video><div class="shade"></div>
<div class="shot-copy"><h3>${s.title}</h3><div class="shot-side"><b>${s.stay ? `Gone in ${s.stay} seconds` : s.fact}</b>${s.stay ? '<span class="left"><i></i></span>' : ''}<span>${s.where}</span></div></div></article>`).join('');
const shots = $$('.shot').map((el, i) => ({ el, ...SHOTS[i], label: el.querySelector('b'), bar: el.querySelector('.left i'), from: 0 }));

// films load as they come near, and only the one in view plays
const films = $$('video[data-src]').map(v => ({ v, box: v.parentElement }));
function roll() {
  const H = innerHeight;
  $('.bar').classList.toggle('solid', scrollY > H * 0.6);
  for (const f of films) {
    const r = f.box.getBoundingClientRect(), next = f.box.classList.contains('shot') && f.box.nextElementSibling?.getBoundingClientRect().top;
    const near = r.top < H * 2 && r.bottom > -H, on = r.top < H * 0.75 && r.bottom > H * 0.2 && !(next !== false && next != null && next < H * 0.15);
    if (near && !f.v.src && !calm) { f.v.src = f.v.dataset.src; f.v.preload = 'auto'; }
    if (on !== f.on) { f.on = on; if (on && !calm) f.v.play().catch(() => {}); else f.v.pause(); const s = shots.find(q => q.el === f.box); if (s) s.from = on ? performance.now() : 0; }
  }
  if (opened && !calm) { const vis = scrollY < H; if (vis && film.paused) film.play().catch(() => {}); else if (!vis && !film.paused) film.pause(); }
  listen(); dock(); wave();
}
// which part of the page is being heard: the one across the middle of the window
const PARTS = [['.hero', 'hero'], ...SHOTS.map((s, i) => [`.shot:nth-child(${i + 1})`, s.film]), ['.tonight', 'tonight'], ['.year', 'blank'], ['.try', 'tab'], ['.cert', 'blank'], ['.end', 'golden']].map(([q, k]) => [$(q), k]);
function listen() {
  const mid = innerHeight * 0.5; let at = null;
  for (const [el, k] of PARTS) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) at = k; }   // a later shot lies over an earlier one
  if (at) score.at(at);
}
// on a phone the button waits at the foot of the page whenever no other install button is in sight
const others = $$('.cta[data-cta]').filter(a => !a.closest('.bar, .dock'));
function dock() {
  const up = opened && sheet.hidden && !others.some(a => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  $('#dock').classList.toggle('up', up); $('#dock').inert = !up;
}
let due = false;
const ask = () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; roll(); }); } };
addEventListener('scroll', ask, { passive: true });
if (!calm) setInterval(() => {
  for (const s of shots) if (s.stay && s.from) {
    const left = Math.max(0, s.stay - (performance.now() - s.from) / 1000), n = Math.ceil(left);
    s.label.textContent = n ? `Gone in ${n} second${n > 1 ? 's' : ''}` : 'Gone.'; s.bar.style.transform = `scaleX(${left / s.stay})`;
  }
}, 200);

// ---------- tonight ----------
$('#strips').innerHTML = HOURS.map(h => `<button type="button" data-h="${h}" aria-pressed="false"><img src="img/hour-${h}.webp" alt="" loading="lazy"><span>${NAME[h]}<small>${h === phase ? 'Now' : h === 'dawn' ? 'Around ' + clock(sun.sunrise) : h === 'dusk' ? 'Around ' + clock(sun.sunset) : ''}</small></span></button>`).join('');
const pickHour = h => $$('#strips button').forEach(b => { const on = b.dataset.h === h; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
pickHour(phase);
for (const b of $$('#strips button')) for (const e of ['pointerenter', 'focus', 'click']) b.addEventListener(e, () => pickHour(b.dataset.h));
function tick() {
  const now = new Date(), marks = [];
  for (const k of [0, 1]) { const s = sunTimes(new Date(now.getTime() + k * DAY), loc.lat, loc.lon); marks.push(['Sunrise', s.sunrise], ['Sunset', s.sunset]); }
  const next = marks.filter(m => m[1] > now).sort((a, b) => a[1] - b[1])[0]; if (!next) return;
  const s = Math.floor((next[1] - now) / 1000), t = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  $('#next-what').textContent = `${next[0]} reaches you in`;
  $('#count').innerHTML = [...t].map(c => (c === ':' ? ':' : `<i>${c}</i>`)).join('');
  $('#next-note').textContent = `About ${clock(next[1])}, going by your time zone. A new tab could turn with it. A blank one won't notice.`;
}
tick(); setInterval(tick, 1000);

// ---------- coming dates ----------
const SEASONS = {
  winter: ['The first snow light', 'Winter settles on every scene'], plum: ['Plum blossom', 'The first trees flower'], sakura: ['Cherry blossom', 'Petals cross the whole screen'], summer: ['High summer', 'The land goes green'], autumn: ['Autumn leaves', 'Every tree turns'],
  cool: ['The cool season', 'Clear air and long shadows'], spring: ['Spring in flower', 'The trees come into blossom'], hot: ['The great heat', 'Lions, dust and a white sun'], monsoon: ['The monsoon', 'The rains arrive'], postmonsoon: ['After the rains', 'Clear skies and green land'],
};
const SHOWERS = [['Quadrantids', 1, 3], ['Lyrids', 4, 22], ['Eta Aquariids', 5, 6], ['Perseids', 8, 12], ['Orionids', 10, 21], ['Leonids', 11, 17], ['Geminids', 12, 14]];   // as in the Night sky scene
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dates = [], today = midnight(now0), plus = n => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
let last = seasonOn(plus(0)), turns = 0, moons = 0, was = moonPhase(new Date(plus(0).getTime() + DAY * 0.9)).age;
for (let n = 1; n < 300; n++) {
  const d = plus(n), s = seasonOn(d), age = moonPhase(new Date(d.getTime() + DAY * 0.9)).age;
  if (s !== last && turns < 2) { turns++; dates.push({ d, title: SEASONS[s][0], note: SEASONS[s][1], img: `season-${s}` }); }
  if (was < 14.765 && age >= 14.765 && moons < 1) { moons++; dates.push({ d, title: 'The full moon', note: 'In your tab the same night', img: 'moon' }); }
  last = s; was = age;
}
let showers = 0;
for (let n = 1; n < 366 && showers < 2; n++) { const d = plus(n), m = SHOWERS.find(q => q[1] === d.getMonth() + 1 && q[2] === d.getDate()); if (m) { showers++; dates.push({ d, title: `The ${m[0]}`, note: 'Shooting stars in the Night sky scene', img: showers > 1 ? 'meteors-2' : 'meteors' }); } }
dates.sort((a, b) => a.d - b.d);
$('#posters').innerHTML = dates.map(e => { const n = Math.round((e.d - today) / DAY); return `<li><img src="img/${e.img}.webp" alt="" loading="lazy"><div><h3>${e.title}</h3><p><b>${e.d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</b>${n === 1 ? 'Tomorrow' : `In ${n} days`}. ${e.note}.</p></div></li>`; }).join('');

// ---------- a year of tabs ----------
const per = $('#per-day'), wall = $('#wall'), g = wall.getContext('2d'), sprite = new Image();
const count = () => { $('#per-out').textContent = per.value; $('#sum').textContent = (per.value * 365).toLocaleString(); };
per.addEventListener('input', count); count();
$('#next-month').textContent = now0.toLocaleDateString(undefined, { month: 'long' });
const days = [];
for (let m = 0; m < 12; m++) { const first = new Date(now0.getFullYear(), now0.getMonth() + m, 1), len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(); for (let d = 1; d <= len; d++) days.push({ m, d: d - 1, past: m === 0 && d < now0.getDate(), today: m === 0 && d === now0.getDate(), pic: (d * 7 + m * 11 + ((d * m) % 5)) % 18, hour: (d * 5 + m * 3) % 4 }); }
let lit = -1, W = 0, tall = false;
function sizeWall() {
  W = wall.clientWidth; tall = W < 700; const dpr = Math.min(2, devicePixelRatio || 1), cols = tall ? 12 : 31, rows = tall ? 31 : 12, cw = W / cols, h = Math.round(cw * 0.66 * rows);
  wall.width = W * dpr; wall.height = h * dpr; wall.style.height = h + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); lit = -1; wave();
}
function wave() {
  if (!W) return;
  const r = wall.getBoundingClientRect(), p = calm ? 1 : clamp((innerHeight * 0.72 - r.top) / Math.max(r.height * 0.9, innerHeight * 0.5));
  if (Math.abs(p - lit) < 0.002) return; lit = p;
  const cols = tall ? 12 : 31, cw = W / cols, ch = cw * 0.66, gap = Math.max(2, cw * 0.07); g.clearRect(0, 0, W, 9999);
  for (const t of days) {
    const x = (tall ? t.m : t.d) * cw + gap / 2, y = (tall ? t.d : t.m) * ch + gap / 2, w = cw - gap, h = ch - gap, q = t.past ? 0 : clamp(p * 1.35 * 6 - (t.m / 12 + t.d / 62) * 4.6);
    g.fillStyle = t.past ? '#dcdfe4' : '#fff'; g.fillRect(x, y, w, h); g.fillStyle = '#c9cdd4'; g.fillRect(x + w * 0.2, y + h * 0.45, w * 0.6, Math.max(1, h * 0.1));
    if (q > 0 && sprite.complete && sprite.naturalWidth) { g.globalAlpha = q; g.drawImage(sprite, t.hour * 128, t.pic * 80, 128, 80, x, y, w, h); g.globalAlpha = 1; }
    if (t.today) { g.strokeStyle = '#d63c2f'; g.lineWidth = 3; g.strokeRect(x, y, w, h); }
  }
}
sprite.onload = () => { lit = -1; wave(); }; sprite.src = 'img/year.webp';
new ResizeObserver(() => { if (wall.clientWidth !== W) sizeWall(); }).observe(wall);

// ---------- the real tab ----------
const HINT = {
  mountains: 'Watch the snow stream off the summits.', ink: 'Click the paper for a drop of ink.', wash: 'Click for a bloom of colour.', koi: 'Click the water to feed the koi. Click a koi and it leaps.', paper: 'Click the sea for a swell.', sand: 'Hold on a dune to raise a peak.', ferroclock: 'Press and hold near the pool.',
  clockwork: 'Click a creature to open it up.', plush: 'Click an animal and it answers.', dotcity: 'Click the road to hop, the sky for fireworks.', tinycity: 'Click a building to pour colour over it.', silhouette: 'Click an animal and it answers.', shadow: 'Click for a gust.', glass: 'Click a fruit and see what it does.', clay: 'Click a whale and it leaps.', lowpoly: 'Click an animal and it answers.', rangoli: 'Click someone in the village.', cozy: 'Click the lamp, the mug or the cat.', sky: 'Click a star to have it named.',
};
const HAS_RARE = ['koi', 'sand', 'plush', 'tinycity', 'silhouette', 'glass', 'clay'];
const FIRST = ['clay', 'koi', 'silhouette', 'plush', 'glass', 'sand', 'tinycity'], order = [...FIRST.map(id => THEMES.find(t => t.id === id)).filter(Boolean), ...THEMES.filter(t => !FIRST.includes(t.id))];
const stageEl = $('#stage'); let frame = null, scene = order[0].id, hour = phase, ready = false;
$('.n').textContent = THEMES.length; $('.alive').textContent = THEMES.filter(t => t.kind === 'live').length;
$('#picker').innerHTML = order.map(t => `<button type="button" data-id="${t.id}" aria-pressed="false"><img src="img/scenes/${t.id}.webp" alt="" loading="lazy">${t.name}</button>`).join('');
$('#hours').innerHTML = HOURS.map(h => `<button type="button" role="radio" data-h="${h}" aria-checked="false">${NAME[h]}</button>`).join('');
const post = m => frame?.contentWindow?.postMessage({ jat: m }, '*');
function mark() {
  for (const b of $$('#picker button')) b.setAttribute('aria-pressed', b.dataset.id === scene);
  for (const b of $$('#hours button')) b.setAttribute('aria-checked', b.dataset.h === hour);
  $('#hint').textContent = HINT[scene] || ''; $('#rare').disabled = false; $('#rare').hidden = !HAS_RARE.includes(scene); if (!ready) $('#stage-pic').src = `img/scenes/${scene}.webp`;
}
function fit() { if (!frame) return; const w = stageEl.clientWidth, h = stageEl.clientHeight, k = Math.max(1, 1000 / w); Object.assign(frame.style, { width: w * k + 'px', height: h * k + 'px', transform: `scale(${1 / k})` }); }
function begin() {
  if (frame) return; stageEl.classList.add('live');
  frame = document.createElement('iframe'); frame.title = 'The Just Another Tab new tab, running'; frame.src = `kit/app/tab.html?theme=${scene}&time=${hour}`; stageEl.append(frame); fit();
}
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow) return;
  if (e.data?.tab === 'mood') score.tab(e.data.mood);
  if (e.data?.tab === 'cue') score.cue(...e.data.cue, 'tab');
  if (e.data?.tab === 'thunder') score.thunder('tab');
  if (e.data?.tab === 'sound') hear(!!e.data.on);
  if (e.data?.tab === 'ready') { ready = true; frame.classList.add('on'); post({ show: { theme: scene, time: hour } }); post({ sound: score.on }); }
  if (e.data?.tab === 'away') say('That works in your browser', 'In your own new tab, searches go to your own search engine and shortcuts open their pages.');
});
$('#picker').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; scene = b.dataset.id; mark(); begin(); post({ show: { theme: scene, time: hour } }); stageEl.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); });
$('#hours').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; hour = b.dataset.h; mark(); begin(); post({ show: { theme: scene, time: hour } }); });
$('#hours').addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); const b = $$('#hours button')[(HOURS.indexOf(hour) + k + 4) % 4]; b.focus(); b.click(); });
$('#rare').addEventListener('click', () => { begin(); post({ sight: 1 }); });
$('#start').addEventListener('click', begin);
mark();
// it runs only while it is in view, and starts by itself on a computer
new IntersectionObserver(([e]) => { if (e.isIntersecting && browser !== 'mobile' && !calm) begin(); post({ run: e.isIntersecting }); }, { rootMargin: '10% 0px' }).observe(stageEl);
addEventListener('resize', () => { fit(); ask(); });

$('#yr').textContent = now0.getFullYear();
roll();
