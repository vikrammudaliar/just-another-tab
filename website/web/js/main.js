// justanothertab.com. One stage, fixed behind the page. Each world fills it and is seen through a card, the new tab, which
// opens to the whole window, shuts to a slit and opens again on the next world as the page scrolls. The animals stand
// outside the card. When the first card is fully open, it is the extension itself, running.
import { detectBrowser, installFor, HOME } from './config.js';
import { Alpaca, Koi, Light, Stag, FEET } from './creatures.js';
import { guessLocation, sunNear } from '../kit/app/src/sun.js';

const $ = (s, e = document) => e.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, q) => a + (b - a) * q;
const seg = (y, a, b) => clamp((y - a) / (b - a)), soft = q => q * q * (3 - 2 * q), swift = q => (q < 0.5 ? 8 * q ** 4 : 1 - (-2 * q + 2) ** 4 / 2);
const stage = $('#stage'), body = document.body;

// ---------- the timetable, in window heights of scroll ----------
const T = {
  open: [0.12, 1.1], wall: [2.4, 2.95], lift: [4.3, 4.85], gate: [4.75, 5.8], day: [5.8, 7.8], fall: [7.8, 8.7], rise: [9.4, 10.1], card5: [10.05, 10.75], paint: [10.35, 11.25], shut5: [11.85, 12.25], trio: [12.2, 12.9], shut7: [13.7, 14.1], glass: [13.75, 14.5], drop: [15.3, 16.3], sand: [17.1, 18], iris: [18.8, 19.7],
  dusk: [20.1, 21], gear: [21.6, 22.7], room: [23.5, 24.4], stars: [25.3, 26.2], card9: [39.25, 40.05], list: 40.15, ui: [40.25, 40.95], shut9: [41.95, 42.35], night: [42.3, 42.95], end: 43.35,
};   // at T.list the page stands still while the list of worlds goes by, however long it is
// each part's words: when they come and go, and where a link to them stops
const REEL = [['rangoli', 0], ['paper', 1], ['dotcity', 0], ['ink', 1], ['lowpoly', 0], ['wash', 1], ['ferroclock', 0], ['shadow', 1], ['mountains', 1]].map(([id, pale], i) => ({ id, pale, a: 27 + i * 1.35 }));   // the nine that follow one another, and whether the words over them are dark
const WORDS = {
  top: [-2, -1, 0.12, 0.5, 0], live: [1.02, 1.2, 2.35, 2.52, 1.5], wall: [2.7, 2.95, 4.3, 4.5, 3.5], hours: [5.65, 5.95, 7.6, 7.85, 6.4], seasons: [8.4, 8.7, 9.35, 9.6, 9], rare: [10.7, 11.05, 11.75, 11.95, 11.4], worlds: [12.75, 13.1, 13.55, 13.75, 13.35],
  fruit: [14.3, 14.6, 15.25, 15.5, 14.9], feed: [16.05, 16.35, 17.05, 17.3, 16.7], dunes: [17.8, 18.1, 18.75, 19, 18.4], town: [19.4, 19.75, 21.4, 21.65, 19.95], watch: [22.4, 22.7, 23.45, 23.7, 23.05], window: [24.1, 24.4, 25.25, 25.5, 24.8], stars: [25.9, 26.2, 27, 27.25, 26.6], tools: [40.75, 41.1, 41.85, 42.05, 41.45], keep: [42.75, 43.1, 98, 99, T.end],
};
for (const q of REEL) WORDS['r-' + q.id] = [q.a + 0.5, q.a + 0.75, q.a + 1.3, q.a + 1.5, q.a + 0.95];
const PAGES = [[0, '#0b0920', '#f0eaff'], [6.2, '#1a0b2a', '#ffe9dc'], [12.1, '#0b0920', '#f0eaff'], [42.15, '#060818', '#eef1ff']];
const CARDS = {   // the card in each part: how far in from the top, right, bottom and left, as shares of the window
  wide: { hero: [0.16, 0.05, 0.1, 0.42], stag: [0.2, 0.05, 0.09, 0.46], pond: [0.2, 0.68, 0.23, 0.05], wool: [0.2, 0.355, 0.23, 0.355], glass: [0.2, 0.05, 0.23, 0.68], night: [0.16, 0.42, 0.1, 0.05], list: [0.2, 0.47, 0.2, 0.05], ui: [0.15, 0.53, 0.09, 0.05] },
  tall: { hero: [0.5, 0.05, 0.05, 0.05], stag: [0.46, 0.05, 0.07, 0.05], pond: [0.13, 0.05, 0.63, 0.05], wool: [0.39, 0.05, 0.37, 0.05], glass: [0.65, 0.05, 0.19, 0.05], night: [0.56, 0.05, 0.04, 0.05], list: [0.2, 0.05, 0.2, 0.05], ui: [0.64, 0.12, 0.03, 0.12] },
};
const down = v => (v > T.list ? v + L : v) * vh;   // from the timetable to the page
let W = 0, H = 0, vh = 1, tall = false, C = CARDS.wide, R = 36;

// ---------- the pieces ----------
const sea = $('#w-sea'), day = $('#w-day'), pond = $('#w-pond'), wool = $('#w-wool'), glass = $('#w-glass'), night = $('#w-night'), knit = $('#w-seasons'), deep = $('#w-koi'), dunes = $('#w-sand'), city = $('#w-city'), dark = $('#w-dark'), wall = $('#w-wall'), works = $('#w-works'), cozy = $('#w-cozy'), stars = $('#w-stars'), roll = $('#w-list'), ui = $('#w-ui'), list = $('#all'), clock = $('#clock'), sun = $('#sun');
const skies = $$('.sky'), lands = $$('.land'), films = { sea: $('#v-sea'), pond: $('#v-pond'), night: $('#v-night'), knit: $('#v-seasons'), glass: $('#v-glass'), deep: $('#v-koi'), sand: $('#v-sand'), city: $('#v-city'), dark: $('#v-dark'), works: $('#v-works'), cozy: $('#v-cozy'), stars: $('#v-stars') };
for (const q of REEL) { q.el = $('#w-' + q.id); q.film = $('video', q.el); }
const alpaca = new Alpaca($('#c-alpaca')); let light = null, koi = null, stag = null; try { light = new Light($('#c-light')); light.still = calm; } catch (e) { console.warn(e); light = null; }
const put = (el, on) => { const v = on ? 'inherit' : 'hidden'; if (el._v !== v) { el._v = v; el.style.visibility = v; } return on; };
// a film further down is fetched when the page comes within three screens of it
const near = (v, from) => { if (v._near || y < from - 3) return; v._near = true; const k = v === films.knit && tall ? '-tall.' : '.'; v.poster = v.dataset.poster.replace('.', k); if (calm) return; v.src = v.dataset.film.replace('.', k); v.preload = 'auto'; };
const play = (v, on) => { if (calm || v._on === on) return; v._on = on; if (on) v.play().catch(() => {}); else v.pause(); };
const css = (el, k, v) => { const c = el._c || (el._c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
// a card between two others: a and b are [top, right, bottom, left]
const FULL = [0, 0, 0, 0], slit = c => { const m = (c[0] + 1 - c[2]) / 2; return [m, c[1] + 0.02, 1 - m, c[3] + 0.02]; };
const cut = (el, a, b, q) => { const v = a.map((x, i) => mix(x, b[i], q)), n = v.map((x, i) => (x * (i % 2 ? W : H)).toFixed(1)), round = R * clamp(Math.max(...v) * 14); css(el, 'clipPath', v.some(x => x > 0) ? `inset(${n[0]}px ${n[1]}px ${n[2]}px ${n[3]}px round ${round.toFixed(1)}px)` : 'none'); };

// ---------- the pointer ----------
const mouse = { x: 0, y: 0, at: -1e9 };
const under = () => light && y < 0.95 ? light.pod[0] : light && y > T.night[0] ? light.pod[0] : null;
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); if (e.pointerType === 'mouse' && !calm) light?.stir(e.clientX, e.clientY); }, { passive: true });
const toward = (x, y) => (performance.now() - mouse.at < 4000 ? [clamp((mouse.x - x) / (W * 0.3), -1, 1), clamp((mouse.y - y) / (H * 0.4), -1, 1)] : [0.35 * Math.sin(performance.now() / 2300), 0.15]);
// a click on the whale and it leaps; on the alpaca and it hops; anywhere else, sparks
addEventListener('click', e => {
  if (e.target.closest('a,button,.sheet')) return; const a = under(); if (a && Math.hypot((e.clientX - a.x) / (a.L * 0.5), (e.clientY - a.y) / (a.L * 0.26)) < 1) { if (!light.jump(tall ? 0 : y < 2 ? 1 : -1, tall ? 0.18 : 0.27)) { a.flare = 1; a.dash = 1; light.sparks(e.clientX, e.clientY, 14); } } else if (y > T.trio[0] && y < T.shut7[0] && Math.abs(e.clientX - alpacaAt[0]) < alpaca.w * 0.4) alpaca.greet(); else if (!calm) light?.sparks(e.clientX, e.clientY); dirty();
});

// ---------- the extension itself ----------
const live = !touch && innerWidth > 700; let frame = null, ready = false, held = null;
const post = m => frame?.contentWindow?.postMessage({ jat: m }, '*');
const WORLDS = [['clay', 'dusk', 'summer'], ['cozy', 'dusk', 'autumn'], ['plush', 'day', 'autumn'], ['glass', 'day', 'autumn'], ['rangoli', 'night', 'postmonsoon'], ['sky', 'night', 'summer'], ['tinycity', 'day', 'summer'], ['clockwork', 'dusk', 'summer'], ['koi', 'day', 'summer'], ['sand', 'day', 'summer'], ['ink', 'day', 'sakura'], ['dotcity', 'night', 'summer'], ['silhouette', 'dusk', 'autumn'], ['paper', 'dusk', 'summer'], ['lowpoly', 'dusk', 'autumn']];
let n = 0; if (!live) $('#live h2').textContent = 'This is your new tab.';
function start() {
  if (!live) return;
  frame = document.createElement('iframe'); frame.title = 'The Just Another Tab new tab, running'; frame.allow = 'autoplay'; frame.src = `kit/app/tab.html?theme=clay&time=dusk&season=summer&u=.5`; $('#tab').append(frame); fit();
}
function fit() { if (!frame) return; const k = Math.max(1, 960 / W, 560 / H); Object.assign(frame.style, { width: W * k + 'px', height: H * k + 'px', transform: `scale(${1 / k})` }); }
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow) return;
  if (e.data?.tab === 'ready') { ready = true; held = null; dirty(); }
  if (e.data?.tab === 'another') another();
  if (e.data?.tab === 'away') say('That works in your browser', 'In your own new tab, searches go to your own search engine and shortcuts open their pages.');
});
// another world: its picture opens from the middle like a gate, and the live scene comes up through it
const openWorld = w => { const i = WORLDS.findIndex(q => q[0] === w[0]); if (i < 0) WORLDS.push(w); n = i < 0 ? WORLDS.length - 1 : i; $('#live h2 span')?.remove(); post({ show: { theme: w[0], time: w[1], season: w[2] } }); };
let swapping = false; const fetched = new Map(), picture = id => { let i = fetched.get(id); if (!i) { i = new Image(); i.src = `img/scenes/${id}-b.webp`; i.alt = ''; i.ok = i.decode().catch(() => {}); fetched.set(id, i); } return i; };
async function another() {
  if (swapping) return; swapping = true; $('#live h2 span')?.remove(); n = (n + 1) % WORLDS.length; const [theme, time, season] = WORLDS[n], im = picture(theme), box = $('#swap'); await im.ok; im.style.opacity = 1; box.append(im);
  if (!calm) await im.animate([{ clipPath: `inset(50% 12% 50% 12% round ${R}px)` }, { clipPath: `inset(16% 12% 16% 12% round ${R}px)`, offset: 0.5 }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: 1100, easing: 'cubic-bezier(.6,0,.15,1)' }).finished;
  post({ show: { theme, time, season } }); picture(WORLDS[(n + 1) % WORLDS.length][0]);
  if (!live) { for (const old of [...box.children]) if (old !== im) old.remove(); swapping = false; return; }   // phones keep the picture
  setTimeout(() => { if (ready) im.style.opacity = 0; swapping = false; setTimeout(() => im.remove(), 850); }, 1500);
}
$('#another').addEventListener('click', another);

// ---------- the visitor's own sun ----------
const now = new Date(), said = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const plain = d => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;   // as the extension's own clock does
const standard = Math.max(...[0, 6].map(m => new Date(now.getFullYear(), m, 1).getTimezoneOffset())), loc = { ...guessLocation(now), lon: -standard / 4 }, today = sunNear(now, loc.lat, loc.lon);
const rise = today.sunrise || new Date(new Date(now).setHours(6, 30)), set = today.sunset || new Date(new Date(now).setHours(18, 30));
if (today.sunrise) $('#sunline').textContent = `Your sun goes down around ${said(today.sunset)} today. So will the one in your tab.`;
const tick = () => { const d = new Date(), h = plain(d); if (clock.textContent !== h) clock.textContent = h; }; tick(); setInterval(tick, 5000);

// ---------- one picture ----------
let L = 0, y = 0, at = 0, alpacaAt = [0, 0], late = false, born = 0, leapIn = 3, asked = false;
function paint(dt) {
  const s = a => seg(y, a[0], a[1]);
  // the page's colour, and the words' and buttons' with it; it only changes while a world covers it or a card is a slit
  let p = PAGES[0]; for (const q of PAGES) if (y >= q[0]) p = q; if (body._p !== p) { body._p = p; body.style.setProperty('--page', p[1]); body.style.setProperty('--ink', p[2]); $('meta[name=theme-color]').content = p[1]; }

  // over a pale picture the words at the top are dark
  const inReel = y > REEL[0].a + 0.5 && y < T.card9[0] + 0.25 && REEL.findLast(q => y > q.a + 0.5);
  const pale = inReel ? !!inReel.pale : y < T.card5[0] ? y > T.fall[0] + 0.5 && y < T.rise[0] + 0.3 : (y > T.glass[0] + 0.5 && y < T.drop[0] + 0.55) || (y > T.sand[0] + 0.62 && y < T.dusk[0] + 0.06); if (body._pale !== pale) { body._pale = pale; body.classList.toggle('pale', pale); }
  for (const [v, from] of LATER) near(v, from);

  // 1: the sea of light in its card; the card opens until it is the window, and then it is the extension
  const o = swift(s(T.open)), g = s(T.gate), k = Math.max(W / 1600, H / 1000), cy = H / 2 - 105.5 * k, inTab = y > T.open[1] - 0.06 && y < T.wall[0] + 0.5, z = 9 ** (g ** 1.6);
  if (put(sea, g < 1)) {
    cut(sea, C.hero, FULL, o); const z0 = tall ? 0.56 : 0.86, dx = tall ? 0 : 0.185 * W * (1 - o), dy = tall ? (0.685 * H - cy) * (1 - o) : 0.035 * H * (1 - o); css(films.sea, 'transform', `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(mix(z0, 1, o) * z).toFixed(4)})`);
    if (put(clock, y < 0.8)) { css(clock, 'transform', `translate(${(W / 2 + dx).toFixed(1)}px,${(cy + dy).toFixed(1)}px) translateY(-62%)`); css(clock, 'opacity', (1 - seg(y, 0.4, 0.75)).toFixed(3)); }
    css($('#dim'), 'opacity', (0.3 * (1 - o)).toFixed(3));
  }
  play(films.sea, g < 1 && !(ready && inTab && y > T.open[1] + 0.2)); $('#tab').classList.toggle('on', ready && y > T.open[1] - 0.12 && y < T.wall[1]); put($('#swap'), inTab);
  const run = ready && inTab && !scrolling; if (held !== run && ready) { held = run; post({ run }); }
  if (body._in !== inTab) { body._in = inTab; body.classList.toggle('in-tab', inTab); }

  // all nineteen, on a sheet that comes up over the tab and goes on up
  const w1 = swift(s(T.wall)), w2 = swift(s(T.lift)); if (put(wall, w1 > 0 && w2 < 1)) css(wall, 'clipPath', w1 < 1 ? `inset(${((1 - w1) * 100).toFixed(2)}% 0 0 0)` : w2 > 0 ? `inset(0 0 ${(w2 * 100).toFixed(2)}% 0)` : 'none');
  // 2: through the ring, into a day from sunrise to dusk; 3: the card again, and who comes
  const d = s(T.day), shut5 = swift(s(T.shut5)), c5 = swift(s(T.card5));
  if (put(day, g > 0 && y < T.shut5[1])) {
    if (g < 1) { css(day, 'clipPath', `circle(${(320 * k * z).toFixed(1)}px at 50% ${cy.toFixed(1)}px)`); css(day, 'opacity', soft(seg(g, 0.06, 0.36)).toFixed(3)); }
    else { css(day, 'opacity', '1'); cut(day, shut5 ? C.stag : FULL, shut5 ? slit(C.stag) : C.stag, shut5 || c5); }
    const noon = soft(seg(d, 0.16, 0.42)), dusk = soft(seg(d, 0.62, 0.92)), dark = soft(seg(y, T.card5[0], T.paint[1])) * 0.72; [1, noon, dusk, dark].forEach((q, i) => { const hid = i < 3 && [noon, dusk, 0][i] >= 1; for (const el of [skies[i], lands[i]]) if (put(el, q > 0 && !hid)) css(el, 'opacity', q.toFixed(3)); });
    const up = Math.sin(Math.PI * mix(0.06, 0.955, d)), sx = mix(tall ? 0.3 : 0.44, tall ? 0.66 : 0.72, d), sy = mix(0.66, tall ? 0.43 : 0.24, up); css(sun, 'transform', `translate(${(sx * W).toFixed(1)}px,${(sy * H).toFixed(1)}px) scale(${mix(1.1, 0.8, up).toFixed(3)})`); css(sun, 'backgroundColor', d > 0.75 ? '#ffd9a0' : '#fff3da');
  }
  if (y > 5.4 && y < 8.1) { const at = new Date(mix(+rise - 9e5, +set - 6e5, d)); at.setMinutes(Math.floor(at.getMinutes() / 5) * 5); const h = plain(at); if ($('#time')._t !== h) { $('#time')._t = h; $('#time').textContent = h; } }
  // four lands of one world come down over the day, a season each, and go up again
  const inKnit = y > T.fall[0] && y < T.rise[1]; if (put(knit, inKnit)) {
    const f = s(T.fall), r = s(T.rise), c = tall ? 2 : 4, w = W / c, h = tall ? H / 2 : H; let p = ''; for (let i = 0; i < 4; i++) { const q = swift(seg(f, i * 0.13, i * 0.13 + 0.61)), u = swift(seg(r, i * 0.13, i * 0.13 + 0.61)), x = (i % c) * w, top = Math.floor(i / c) * h, a = top + h * u, b = top + h * q; if (b > a) p += `M${x.toFixed(1)} ${a.toFixed(1)}h${(w + 0.6).toFixed(1)}V${b.toFixed(1)}h${(-w - 0.6).toFixed(1)}Z`; } css(knit, 'clipPath', f >= 1 && r <= 0 ? 'none' : `path("${p || 'M0 0Z'}")`);
  } play(films.knit, inKnit);

  // the stag: the torch goes round it once, and then it is there
  let figure = null; const seen = s(T.paint), there = calm ? s(T.card5) : soft(seg(seen, 0.62, 1));
  if (stag && put(stag.c, seen > 0 && shut5 < 0.95)) {
    const x = (tall ? 0.6 : 0.735) * W, f = 0.965 * H; stag.step(dt, toward(x, f - stag.h * 0.8)); if (there > 0) stag.draw(); css(stag.c, 'transform', `translate(${(x - stag.w * 480 / 1150).toFixed(1)}px,${(f - stag.h * 1.04).toFixed(1)}px)`); css(stag.c, 'opacity', (there * 0.96 * (1 - shut5)).toFixed(3));
    if (light) figure = { lines: stag.lines(), x: x, y: f, s: stag.h / 1000, drawn: clamp(seen / 0.8), k: (1 - 0.45 * there) * (1 - shut5) };
  }

  // 4: three of the others, side by side, and two of them get out
  const shut7 = swift(s(T.shut7)), three = [[pond, C.pond], [wool, C.wool], [glass, C.glass]], inTrio = y > T.trio[0] && y < T.shut7[1], wide = swift(s(T.glass));
  three.forEach(([el, c], i) => { if (put(el, i === 2 ? y > T.trio[0] && y < T.drop[1] : inTrio)) { const q = swift(seg(y, T.trio[0] + i * 0.09, T.trio[1] - 0.18 + i * 0.09)); if (i === 2 && wide > 0) cut(el, c, FULL, wide); else cut(el, shut7 && i < 2 ? c : slit(c), shut7 && i < 2 ? slit(c) : c, (i < 2 && shut7) || q); } });
  // the glass garden takes the window; the dunes open over it like a gate; the town over them from its own ring; night comes down on the town
  if (y > T.glass[0] + 0.2 && !films.glass._go && !calm) { films.glass._go = true; try { films.glass.currentTime = 0; } catch {} } play(films.glass, y > T.trio[0] && y < T.drop[1]);
  const g3 = s(T.sand), g4 = swift(s(T.iris)), fell = s(T.dusk), c9 = swift(s(T.card9)), KC = Math.max(W / 1600, H / 1000), oy = H / 2 - 128 * KC;
  // a drop falls on the glass garden, and the pond is in its rings until the rings are all there is
  const g7 = s(T.drop); if (put(deep, g7 > 0 && g3 < 1)) css(deep, 'clipPath', g7 < 1 ? `path(evenodd,"${rings(g7)}")` : 'none'); if (g7 > 0 && !films.deep._go && !calm) { films.deep._go = true; try { films.deep.currentTime = 0; } catch {} } play(films.deep, g7 > 0 && g3 < 1);
  if (put(dunes, g3 > 0 && g4 < 1)) { const m = [0.2, 0.14, 0.2, 0.14]; if (g3 < 0.5) cut(dunes, slit(m), m, soft(g3 * 2)); else cut(dunes, m, FULL, soft(g3 * 2 - 1)); } play(films.sand, g3 > 0 && g4 < 1);
  if (put(city, g4 > 0 && fell < 1)) css(city, 'clipPath', g4 < 1 ? `ellipse(${(400 * KC * mix(0.02, 3.4, g4 ** 1.5)).toFixed(1)}px ${(196 * KC * mix(0.02, 4.6, g4 ** 1.5)).toFixed(1)}px at 50% ${oy.toFixed(1)}px)` : 'none'); play(films.city, g4 > 0 && fell < 1);
  // a wheel of the watch turns up out of the dark, and grows until the works are all round
  const g8 = s(T.gear), g5 = s(T.room); if (put(works, g8 > 0 && g5 < 1)) css(works, 'clipPath', g8 < 1 ? `path("${wheel(W / 2, H / 2 - 76 * KC, KC * 424 * mix(0.05, 1, soft(seg(g8, 0, 0.5))) * 3.4 ** (seg(g8, 0.5, 1) ** 2), g8 * 1.9)}")` : 'none'); play(films.works, g8 > 0 && g5 < 1);
  // then a window in it, and the sky over that; the sky draws back into the card of the list
  const g6 = swift(s(T.stars)), M = tall ? [0.24, 0.12, 0.3, 0.12] : [0.2, 0.3, 0.3, 0.3], last = REEL[REEL.length - 1], open = y > last.a && y <= T.list + 0.02 && at < T.list + 0.6;
  if (put(dark, fell > 0 && g8 < 1)) css(dark, 'clipPath', `inset(0 0 ${((1 - fell) * 100).toFixed(2)}% 0)`); play(films.dark, fell > 0 && g8 < 1);
  if (put(cozy, g5 > 0 && g6 < 1)) { if (g5 < 0.5) cut(cozy, slit(M), M, soft(g5 * 2)); else cut(cozy, M, FULL, soft(g5 * 2 - 1)); } play(films.cozy, g5 > 0 && g6 < 1);
  const starry = g6 > 0 && y < REEL[0].a + 0.8; if (put(stars, starry)) css(stars, 'clipPath', g6 < 1 ? `inset(0 0 ${((1 - g6) * 100).toFixed(2)}% 0)` : 'none'); play(films.stars, starry);
  // nine more, each let in by a shape of its own; the last draws back into the card of the list
  REEL.forEach((q, i) => { const u = seg(y, q.a, q.a + 0.8), on = q === last ? open : u > 0 && y < REEL[i + 1].a + 0.8; if (put(q.el, on)) { if (q === last && c9 > 0) cut(q.el, FULL, tall ? slit(C.list) : C.list, c9); else if (u >= 1) css(q.el, 'clipPath', 'none'); else if (q.id === 'rangoli') { if (u < 0.5) cut(q.el, slit(M), M, soft(u * 2)); else cut(q.el, M, FULL, soft(u * 2 - 1)); } else css(q.el, 'clipPath', `path("${SHAPES[q.id](soft(u))}")`); } play(q.film, on); });
  if (town._f !== fell || town._oy !== oy) { town._f = fell; town._oy = oy; town.el.style.top = oy + 'px'; const line = fell * H, r = town.el.offsetHeight, q = clamp((line - (oy - r / 2)) / r) * 100; town.day.style.clipPath = `inset(${q}% -9% -9% -9%)`; town.night.style.clipPath = `inset(-9% -9% ${100 - q}% -9%)`; }

  // the list: the world being read about is the one in the card
  const reading = at > T.list - 0.12 && y < T.ui[1]; if (list._on !== reading) { list._on = reading; list.classList.toggle('on', reading); body.classList.toggle('reading', reading); } css(list, 'opacity', (soft(seg(at, T.list - 0.35, T.list - 0.05)) * (1 - soft(seg(at, T.list + L - 0.1, T.list + L + 0.15)))).toFixed(3));
  if (put(roll, !tall && reading && shown)) cut(roll, slit(C.list), C.list, 1);
  if (!tall && reading) follow();
  const u1 = swift(s(T.ui)), u2 = swift(s(T.shut9)); if (put(ui, u1 > 0 && u2 < 1)) cut(ui, u2 ? C.ui : slit(C.ui), u2 ? slit(C.ui) : C.ui, u2 || u1); play(films.pond, inTrio);
  const out = soft(seg(y, T.trio[1] - 0.25, T.trio[1])) * (1 - shut7);
  if (put(alpaca.c, inTrio && out > 0 && alpaca.P)) { const x = (tall ? 0.52 : 0.488) * W, f = H * (1 - C.wool[2]) + alpaca.h * 0.045; alpacaAt = [x + alpaca.h * 0.13, f - alpaca.h * 0.6]; alpaca.step(dt, { look: toward(...alpacaAt) }); alpaca.draw(); css(alpaca.c, 'transform', `translate(${(x - alpaca.w * FEET[0] / 150).toFixed(1)}px,${(f - alpaca.h * FEET[1] / 150 + (1 - out) * H * 0.05).toFixed(1)}px)`); css(alpaca.c, 'opacity', out.toFixed(3)); }
  if (koi && put(koi.c, inTrio && out > 0)) { const t = koi.t; koi.step(dt, tall ? [W * (0.5 + 0.24 * Math.cos(t * 0.6)), H * (0.245 + 0.045 * Math.sin(t * 0.6))] : [W * (0.2 + 0.13 * Math.cos(t * 0.45)), H * (0.48 + 0.24 * Math.sin(t * 0.45))]); koi.draw(); css(koi.c, 'opacity', out.toFixed(3)); }

  // 5: night over the same sea, and the whale again
  const n1 = swift(s(T.night)); if (put(night, n1 > 0)) { cut(night, slit(C.night), C.night, n1); css(films.night, 'transform', tall ? `translateY(${(0.745 * H - cy).toFixed(1)}px) scale(.5)` : `translate(${(-0.185 * W).toFixed(1)}px,${(0.035 * H).toFixed(1)}px) scale(.86)`); } play(films.night, n1 > 0);

  // the torch goes round the card each time a new world is in it, and runs along the edge of the night as that comes down
  const drawn = [figure]; if (light) {
    if (ring > 0 && !calm) { ring -= dt / 1.7; const q = 1 - ring; drawn.push({ lines: rim(C.list), x: 0, y: 0, s: 1, drawn: clamp(q * 1.5), k: 1.1 * (1 - soft(seg(q, 0.6, 1))) }); }
    for (const fell of [s(T.dusk), swift(s(T.stars)), 1 - swift(s(T.wall)), 1 - swift(s(T.lift))]) if (fell > 0 && fell < 1) { const e = []; for (let i = 0; i < 80; i++) e.push([W * i / 79, 0]); drawn.push({ lines: [[e, 2.4, 1.2]], x: 0, y: fell * H, s: 1, drawn: 1, k: Math.min(1, fell * 9, (1 - fell) * 9) }); }
  }
  const lines = drawn.filter(Boolean);

  // the torch over all of it
  if (light) {
    const early = 1 - soft(seg(y, 0.45, 0.95)), end = soft(seg(n1, 0.35, 1)), whale = Math.max(early, end);
    if (whale > 0 && light.pod[0]) { born = calm ? 9 : born + dt; const e = end > 0; if (asked !== e) { asked = e; if (e) light.whale(1, (tall ? 0.5 : 0.265) * W, (tall ? 0.74 : 0.58) * H); } light.pod[0].L = tall ? W * 0.86 : Math.min(W * 0.6, H) * (e ? 0.8 : 1); light.roam(dt, tall ? [W * 0.5, H * (e ? 0.74 : 0.69)] : [W * (e ? 0.265 : 0.705), H * (e ? 0.58 : 0.61 - o * 0.06)], tall ? [W * 0.05, H * 0.02] : [W * 0.035, H * 0.035], e && early === 0 ? clamp(end * 1.1) : clamp((born - 0.35) / 3.4)); }
    if (!calm && whale > 0.9 && born > 4 && (leapIn -= dt) < 0 && light.jump(tall ? 0 : end > 0 ? -1 : 1, tall ? 0.14 : 0.27)) leapIn = 12; light.tick(dt); const on = whale > 0.01 || lines.length || light.lit || light.after > 0; light.after = whale > 0.01 || lines.length || light.lit ? 0.8 : (light.after || 0) - dt; if (put(light.canvas, on && !inTab)) light.draw(whale, lines);
  }

  // the words
  for (const w of words) { const [a0, a1, b0, b1] = w.at, q = soft(seg(y, a0, a1)) * (1 - soft(seg(y, b0, b1))), up = (1 - seg(y, a0, a1)) * 28 - seg(y, b0, b1) * 28; css(w.el, 'opacity', q.toFixed(3)); css(w.el, 'transform', calm ? 'none' : `translateY(${up.toFixed(1)}px)`); if (w.on !== q > 0.5) { w.on = q > 0.5; w.el.classList.toggle('on', w.on); } }
}
// rings on water, as a path: each runs out from the middle after the one before, and the bands between them fill as they go
const circle = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
const rings = q => { const x = W / 2, y = H * (tall ? 0.6 : 0.62), far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.02; let p = ''; for (let i = 0; i < 4; i++) { const u = seg(q, i * 0.13, i * 0.13 + 0.6); if (u <= 0) break; const out = far * (1 - (1 - u) ** 2), hole = i === 3 ? 0 : out * (1 - 0.12 - 0.5 * u * u); p += circle(x, y, Math.max(0.5, out)); if (i < 3) p += circle(x, y, Math.max(0.4, hole)); } return p; };
// the shapes the nine come in by, from nothing to the whole window: cut paper, dots, a blot of ink, a facet, brush strokes, spikes of liquid, a window, a ridge
const poly = (n, f) => { let p = ''; for (let i = 0; i < n; i++) { const [x, y] = f(i / n * Math.PI * 2, i); p += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; } return p + 'Z'; };
const far = () => Math.hypot(W, H) * 0.56, blot = (q, x, y) => poly(72, a => { const k = 1 + 0.13 * Math.sin(a * 3 + 1) + 0.08 * Math.sin(a * 7 + 2) + 0.045 * Math.sin(a * 13), r = q * Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.4 * k; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const SHAPES = {
  paper: q => poly(64, a => { const c = Math.cos(a), d = Math.sin(a), e = 0.42, w = W * 0.72 * q, h = H * 0.72 * q; return [W / 2 + Math.sign(c) * Math.abs(c) ** e * w, H / 2 + Math.sign(d) * Math.abs(d) ** e * h]; }),
  dotcity: q => { const n = tall ? 7 : 14, d = W / n, m = Math.ceil(H / d); let p = ''; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = clamp(q * 1.9 - (i / n) * 0.55 - ((m - j) / m) * 0.35), r = u * d * 0.74; if (r > 0.4) p += circle((i + 0.5) * d, (j + 0.5) * d, r); } return p || 'M0 0Z'; },
  ink: q => blot(q, W * 0.62, H * 0.33), wash: q => { let p = ''; for (let i = 0; i < 5; i++) { const u = soft(clamp(q * 1.7 - i * 0.17)), y0 = H * i / 5 - 2, h = H / 5 + 4, x = u * (W + 260) - 130, l = i % 2; if (u <= 0) continue; const e = [0, 46, 12, 70, 30, 60, 8].map((k, j) => [l ? W - x - k : x + k, y0 + h * j / 6]); p += `M${l ? W : 0} ${y0.toFixed(1)}` + e.map(([a, b]) => `L${a.toFixed(1)} ${b.toFixed(1)}`).join('') + `L${l ? W : 0} ${(y0 + h).toFixed(1)}Z`; } return p || 'M0 0Z'; },
  lowpoly: q => poly(7, (a, i) => { const r = q * far() * [2.3, 2.7, 2.2, 2.6, 2.4, 2.8, 2.3][i] ; return [W / 2 + Math.cos(a + q * 0.9) * r, H * 0.55 + Math.sin(a + q * 0.9) * r]; }),
  ferroclock: q => { const n = tall ? 9 : 22, y = H * (1.12 - 1.3 * q), k = H * 0.16 * Math.sin(Math.PI * q); let p = `M0 ${H}L0 ${y.toFixed(1)}`; for (let i = 0; i < n; i++) { const x = W * i / n, w = W / n, up = k * (0.35 + Math.sin(Math.PI * (i + 0.5) / n) ** 2); p += `Q${(x + w * 0.42).toFixed(1)} ${y.toFixed(1)} ${(x + w / 2).toFixed(1)} ${(y - up).toFixed(1)}Q${(x + w * 0.58).toFixed(1)} ${y.toFixed(1)} ${(x + w).toFixed(1)} ${y.toFixed(1)}`; } return p + `L${W} ${H}Z`; },
  shadow: q => { const w = W * 0.66 * q, h = H * 0.62 * q, g = Math.max(0, 1 - q) * 26, x = W * 0.5, y = H * 0.5, k = 0.12 * (1 - q); let p = ''; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x0 = a < 0 ? -w : g / 2, x1 = a < 0 ? -g / 2 : w, y0 = b < 0 ? -h : g / 2, y1 = b < 0 ? -g / 2 : h, at = (u, v) => `${(x + u + v * k).toFixed(1)} ${(y + v + u * k).toFixed(1)}`; p += `M${at(x0, y0)}L${at(x1 + (g < 0.5 ? 1 : 0), y0)}L${at(x1 + (g < 0.5 ? 1 : 0), y1 + (g < 0.5 ? 1 : 0))}L${at(x0, y1 + (g < 0.5 ? 1 : 0))}Z`; } return p; },
  mountains: q => { const y = H * (1.05 - 1.5 * q), k = Math.max(W, H * 0.9) / 60 * (0.5 + 0.5 * q); return `M0 ${H + 2}L0 ${(y + 26 * k).toFixed(1)}` + [[2, 23], [14, 11.5], [21, 17.5], [33.5, 3.5], [47, 18], [52.5, 13], [62, 23]].map(([a, b]) => `L${(W / 2 + (a - 32) * W / 60).toFixed(1)} ${(y + b * k).toFixed(1)}`).join('') + `L${W} ${(y + 26 * k).toFixed(1)}L${W} ${H + 2}Z`; },
};
// a toothed wheel, as a path
const wheel = (x, y, r, turn) => { const n = 28; let p = ''; for (let i = 0; i < n; i++) for (const [a, k] of [[0, 0.93], [0.22, 0.93], [0.34, 1.02], [0.66, 1.02], [0.78, 0.93]]) { const g = turn + (i + a) / n * Math.PI * 2; p += `${p ? 'L' : 'M'}${(x + Math.cos(g) * r * k).toFixed(1)} ${(y + Math.sin(g) * r * k).toFixed(1)}`; } return p + 'Z'; };
// the frame of a card as a line for the torch, from its top left corner round
const rim = c => { const [t, r, b, l] = c.map((v, i) => v * (i % 2 ? W : H)), x0 = l, x1 = W - r, y0 = t, y1 = H - b, p = [], arc = (x, y, a) => { for (let i = 0; i <= 8; i++) { const q = a + i / 8 * Math.PI / 2; p.push([x + Math.cos(q) * R, y + Math.sin(q) * R]); } }, to = (xa, ya, xb, yb) => { for (let i = 1; i < 24; i++) p.push([mix(xa, xb, i / 24), mix(ya, yb, i / 24)]); };
  arc(x0 + R, y0 + R, Math.PI); to(x0 + R, y0, x1 - R, y0); arc(x1 - R, y0 + R, -Math.PI / 2); to(x1, y0 + R, x1, y1 - R); arc(x1 - R, y1 - R, 0); to(x1 - R, y1, x0 + R, y1); arc(x0 + R, y1 - R, Math.PI / 2); to(x0, y1 - R, x0, y0 + R); return [[p, 2, 1.2]]; };
const LATER = [[films.knit, T.fall[0]], [films.glass, T.trio[0]], [films.deep, T.drop[0]], [films.sand, T.sand[0]], [films.city, T.iris[0]], [films.dark, T.dusk[0]], [films.works, T.gear[0]], [films.cozy, T.room[0]], [films.stars, T.stars[0]], ...REEL.map(q => [q.film, q.a])];
const town = { el: $('#town .pin'), day: $('.by-day'), night: $('.by-night') };

// ---------- the list of worlds ----------
const rows = $$('#all article'); let shown = null, ring = 0, places = [];
function follow() {
  const line = scrollY + H * 0.52; let i = 0; while (i < rows.length - 1 && places[i + 1] < line) i++; const row = rows[i]; if (row === shown) return;
  shown?.classList.remove('now'); shown = row; row.classList.add('now'); ring = 1;
  const im = new Image(); im.alt = ''; im.src = picture(row.dataset.id).src; for (const k of [1, 2]) if (rows[i + k]) picture(rows[i + k].dataset.id);
  picture(row.dataset.id).ok.then(() => { if (row !== shown) return; roll.append(im); while (roll.children.length > 3) roll.firstChild.remove(); if (!calm) im.animate([{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 750, easing: 'cubic-bezier(.6,0,.15,1)' }); });
}
// every button that names a world opens it in the live tab; where the tab does not run, it goes to the world's place in the list
for (const b of $$('[data-open]')) b.addEventListener('click', () => { const id = b.dataset.open, row = $('#t-' + id); if (!live) { hop(id === 'random' ? 'all' : 't-' + id); return; } if (id === 'random') { const i = Math.floor(Math.random() * rows.length); openWorld([rows[i].dataset.id, ...rows[i].dataset.look.split('/')]); } else openWorld([id, ...row.dataset.look.split('/')]); hop('live'); });

const words = Object.entries(WORDS).map(([id, at]) => ({ id, at, el: $('#' + id + ' .pin') }));

// ---------- the clock of the page: it runs while something on it moves, and rests when the extension has the window ----------
let raf = 0, last = 0, scrolling = false, moved = 0;
function loop(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; const goal = scrollY / vh, was = at; at = calm || Math.abs(goal - at) < 0.0004 ? goal : at + (goal - at) * (1 - Math.exp(-dt * 9)); y = at < T.list ? at : Math.max(T.list, at - L); if (Math.abs(at - was) > 0.0003) moved = t; const s = t - moved < 160; const changed = s !== scrolling; scrolling = s;
  if (!late && y > 0.02) prepare(); paint(dt);
  const animals = !calm && (y < T.open[1] || (y > T.card5[0] && y < T.shut7[1]) || y > T.night[0] || ring > 0 || light?.after > 0 || (light?.lit && !body._in)); if (at !== goal || animals || scrolling || changed) dirty();
}
function dirty() { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); }
addEventListener('scroll', dirty, { passive: true }); addEventListener('pointermove', dirty, { passive: true }); addEventListener('visibilitychange', () => { last = performance.now(); dirty(); });

// what the first view does not need is fetched once it has been drawn
function prepare() {
  if (late) return; late = true; start();
  for (const im of $$('img[data-src]')) { im.src = im.dataset.src; im.decode?.().catch(() => {}); }
  for (const v of [films.sea, films.pond]) v.preload = 'auto';
  setTimeout(() => { try { koi = new Koi($('#c-koi')); } catch { koi = null; } stag = new Stag($('#c-stag')); size(true); picture(WORLDS[1][0]); }, 400);
}
addEventListener('load', () => setTimeout(prepare, 900), { once: true });

// ---------- sizes ----------
function size(force) {
  const w = stage.clientWidth, h = stage.clientHeight; if (w === W && h === H && force !== true) return; const keep = vh > 1 ? scrollY / vh : null, first = !W; W = w; H = h; vh = touch ? h : innerHeight; tall = W < H; C = tall ? CARDS.tall : CARDS.wide; if (!tall) { const h = Math.min(0.7, W * 0.48 * 0.72 / H), t = 0.53 - h / 2; C.list = [t, 0.47, 1 - t - h, 0.05]; const a = Math.min(0.76, 0.42 * W / H), b = 0.53 - a / 2; C.ui = [b, 0.95 - a * H / W, 1 - b - a, 0.05]; } R = Math.min(44, W * 0.026 + 12);
  list.style.top = (T.list + (tall ? 0.12 : 0)) * vh + 'px'; L = list.offsetHeight / vh - (tall ? 0.1 : 0.3); places = rows.map(r => r.offsetTop + list.offsetTop);
  $('#main').style.height = (T.end + L + 1) * vh + 'px'; for (const [id, a] of Object.entries(WORDS)) { const el = $('#' + id); el.style.top = down(a[4]) + 'px'; el.style.height = '1px'; }
  for (const [k, i, d] of [['top', 0, H], ['right', 1, W], ['bottom', 2, H], ['left', 3, W]]) { roll.style.setProperty('--' + k, C.list[i] * d + 'px'); ui.style.setProperty('--' + k, C.ui[i] * d + 'px'); }
  if (keep && !first && force !== true) scrollTo(0, keep * vh);
  if (light) { light.measure(); light.backdrop(); if (!light.pod[0]) light.whale(W * 0.5, tall ? W * 0.5 : W * (calm ? 0.73 : 0.66), tall ? H * 0.7 : H * 0.6); }
  if (late) { alpaca.size(tall ? Math.min(H * 0.25, W * 0.7) : Math.min(H * 0.56, W * 0.36)); koi?.size(W, H, tall ? Math.min(H * 0.17, W * 0.4) : Math.min(H * 0.52, W * 0.33), [W * 0.12, H * (tall ? 0.28 : 0.6), -0.6]); stag?.size(tall ? Math.min(H * 0.5, W * 1.05) : Math.min(H * 0.86, W * 0.56)); }
  const k = Math.max(W / 1600, H / 1000); for (const v of [films.sea, films.night]) Object.assign(v.style, { width: 1600 * k + 'px', height: 1000 * k + 'px', left: (W - 1600 * k) / 2 + 'px', top: (H - 1000 * k) / 2 + 'px' });
  fit(); dirty();
}
addEventListener('resize', size); size(); document.fonts.ready.then(() => size(true));
const spot = id => (WORDS[id] ? down(WORDS[id][4]) : id === 'all' ? T.list * vh : (r => r ? r.getBoundingClientRect().top + scrollY - (tall ? 0.12 : 0.3) * H : null)(document.getElementById(id)));
// far off, the page is simply there: it does not fly through everything between
function hop(id) { const to = spot(id), far = Math.abs(to - scrollY) > 2.5 * vh; scrollTo({ top: to, behavior: calm || far ? 'instant' : 'smooth' }); if (far) { at = to / vh; stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 0 : 700 }); dirty(); } }
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), id = a?.getAttribute('href').slice(1); if (a && !e.defaultPrevented && spot(id) !== null) { e.preventDefault(); if (id === 'keep' && a.classList.contains('btn')) return; hop(id); } });
for (const w of words) w.el.addEventListener('focusin', () => { if (!w.on) scrollTo(0, down(w.at[4])); });

// ---------- installing ----------
const browser = detectBrowser(), sheet = $('#sheet'); let back = false;
function say(t, text, copy) {
  $('#sheet-title').textContent = t; $('#sheet-note').textContent = text; $('#sheet-copy').textContent = 'Copy the link'; sheet.hidden = false;
  $('#sheet-copy').hidden = !copy; $('#sheet-mail').hidden = !(copy && browser === 'mobile'); $('#sheet-share').hidden = !(copy && browser === 'mobile' && navigator.share);
}
for (const a of $$('[data-cta]')) {
  const i = installFor(browser, a.dataset.cta); a.textContent = a.dataset.cta === 'nav' ? i.short : i.label;
  if (i.href) { a.href = i.href; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', () => { back = true; }); }
  else a.addEventListener('click', e => { e.preventDefault(); say(i.title, i.note, i.copy); $('#sheet-close').focus({ preventScroll: true }); });
}
addEventListener('focus', () => { if (back) { back = false; say('Now open a new tab', `Press ${/Mac/.test(navigator.platform || navigator.userAgent) ? 'Command' : 'Ctrl'} and T. If your browser asks whether to keep the new page, keep it.`); } });
$('#sheet-close').addEventListener('click', () => { sheet.hidden = true; }); addEventListener('keydown', e => { if (e.key === 'Escape') sheet.hidden = true; });
$('#sheet-mail').href = `mailto:?subject=${encodeURIComponent('Open this on your computer')}&body=${encodeURIComponent(`Just Another Tab: every new tab opens on a living world. Open this on your computer to add it to your browser.\n\n${HOME}`)}`;
$('#sheet-share').addEventListener('click', async e => { try { await navigator.share({ title: 'Just Another Tab', url: HOME }); } catch (x) { if (x.name !== 'AbortError') { e.target.hidden = true; $('#sheet-copy').click(); } } });
$('#sheet-copy').addEventListener('click', async e => { try { await navigator.clipboard.writeText(HOME); e.target.textContent = 'Copied'; } catch { e.target.textContent = HOME.replace('https://', ''); } });
