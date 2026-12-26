// justanothertab.com. One stage, fixed behind the page. Each world fills it and is seen through a card, the new tab, which
// opens to the whole window, shuts to a slit and opens again on the next world as the page scrolls. The animals stand
// outside the card. When the first card is fully open, it is the extension itself, running.
import { detectBrowser, installFor, HOME } from './config.js';
import { Alpaca, Koi, Stag, FEET } from './creatures.js';
import { guessLocation, sunNear } from '../kit/app/src/sun.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, q) => a + (b - a) * q;
const seg = (y, a, b) => clamp((y - a) / (b - a)), soft = q => q * q * (3 - 2 * q), swift = q => (q < 0.5 ? 8 * q ** 4 : 1 - (-2 * q + 2) ** 4 / 2);
const stage = $('#stage'), body = document.body;

// ---------- the timetable, in window heights of scroll ----------
const T = { open: [0.12, 1.1], live: [1.1, 2.55], shut1: [2.5, 2.95], pond: [2.9, 3.45], wide2: [4.4, 4.85], shut2: [4.85, 5.25], sea: [5.2, 5.8], gate: [7, 8], day: [8, 10], card5: [10.05, 10.8], shut5: [11.75, 12.15], night: [12.1, 12.7], end: 13 };
// each part's words: when they come and go, and where a link to them stops
const WORDS = { top: [-2, -1, 0.12, 0.5, 0], live: [1.02, 1.2, 2.35, 2.52, 1.5], calm: [3.2, 3.55, 4.25, 4.5, 3.8], worlds: [5.7, 6.05, 6.9, 7.12, 6.4], hours: [7.85, 8.15, 9.85, 10.1, 8.6], rare: [10.7, 11.05, 11.65, 11.85, 11.3], keep: [12.45, 12.8, 98, 99, T.end] };
const PAGES = [[0, '#c9e4f1', '#0e2b40'], [2.7, '#cfe3d6', '#123a30'], [5.05, '#0c0a20', '#efe9ff'], [8.5, '#4b1534', '#ffe9d6'], [11.95, '#101739', '#eef1ff']];
const CARDS = {   // the card in each part: how far in from the top, right, bottom and left, as shares of the window
  wide: { hero: [0.2, 0.05, 0.07, 0.42], pond: [0.15, 0.42, 0.1, 0.05], sea: [0.135, 0.17, 0.2, 0.17], stag: [0.2, 0.05, 0.09, 0.46], night: [0.2, 0.44, 0.07, 0.05] },
  tall: { hero: [0.55, 0.05, 0.05, 0.05], pond: [0.42, 0.05, 0.06, 0.05], sea: [0.18, 0.05, 0.275, 0.05], stag: [0.46, 0.05, 0.07, 0.05], night: [0.6, 0.05, 0.04, 0.05] },
};
let W = 0, H = 0, vh = 1, tall = false, C = CARDS.wide, R = 36;

// ---------- the pieces ----------
const wool = $('#w-wool'), pond = $('#w-pond'), sea = $('#w-sea'), day = $('#w-day'), night = $('#w-night'), whale = $('#whale'), clock = $('#clock'), sun = $('#sun');
const skies = $$('.sky'), lands = $$('.land'), films = { pond: $('#v-pond'), sea: $('#v-sea') };
const alpaca = new Alpaca($('#c-alpaca')), sleeper = new Alpaca($('#c-sleep'), { asleep: true });
let koi = null, stag = null;
const put = (el, on) => { const v = on ? 'inherit' : 'hidden'; if (el._v !== v) { el._v = v; el.style.visibility = v; } return on; };
const play = (v, on) => { if (calm || v._on === on) return; v._on = on; if (on) v.play().catch(() => {}); else v.pause(); };
const css = (el, k, v) => { const c = el._c || (el._c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
// a card between two others: a and b are [top, right, bottom, left]
const FULL = [0, 0, 0, 0], slit = c => [0.5, c[1] + 0.02, 0.5, c[3] + 0.02];
const cut = (el, a, b, q) => { const v = a.map((x, i) => mix(x, b[i], q)), n = v.map((x, i) => (x * (i % 2 ? W : H)).toFixed(1)), round = R * clamp(Math.max(...v) * 14); css(el, 'clipPath', v.some(x => x > 0) ? `inset(${n[0]}px ${n[1]}px ${n[2]}px ${n[3]}px round ${round.toFixed(1)}px)` : 'none'); };

// ---------- the pointer ----------
const mouse = { x: 0, y: 0, at: -1e9 };
addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.at = performance.now(); }, { passive: true });
const toward = (x, y) => (performance.now() - mouse.at < 4000 ? [clamp((mouse.x - x) / (W * 0.3), -1, 1), clamp((mouse.y - y) / (H * 0.4), -1, 1)] : [0.35 * Math.sin(performance.now() / 2300), 0.15]);
addEventListener('click', e => { if (y < 0.6 && !e.target.closest('a,button')) { const x = alpacaAt[0]; if (Math.abs(e.clientX - x) < H * 0.4) alpaca.greet(); } });

// ---------- the extension itself ----------
const live = !touch && innerWidth > 700; let frame = null, ready = false, held = null;
const post = m => frame?.contentWindow?.postMessage({ jat: m }, '*');
const WORLDS = [['plush', 'day', 'autumn'], ['glass', 'day', 'autumn'], ['tinycity', 'day', 'summer'], ['clay', 'dusk', 'summer'], ['cozy', 'dusk', 'autumn'], ['koi', 'day', 'summer'], ['sand', 'day', 'summer'], ['ink', 'day', 'sakura'], ['dotcity', 'night', 'summer'], ['silhouette', 'dusk', 'autumn'], ['paper', 'dusk', 'summer'], ['lowpoly', 'dusk', 'autumn']];
let n = 0; if (!live) $('#live h2').textContent = 'This is your new tab.';
function start() {
  if (!live) { const v = $('#v-wool'); v.src = 'film/wool.mp4'; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); films.wool = v; return; }
  frame = document.createElement('iframe'); frame.title = 'The Just Another Tab new tab, running'; frame.allow = 'autoplay'; frame.src = `kit/app/tab.html?theme=plush&time=day&season=autumn`; $('#tab').append(frame); fit();
}
function fit() { if (!frame) return; const k = Math.max(1, 960 / W, 560 / H); Object.assign(frame.style, { width: W * k + 'px', height: H * k + 'px', transform: `scale(${1 / k})` }); }
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow) return;
  if (e.data?.tab === 'ready') { ready = true; held = null; dirty(); }
  if (e.data?.tab === 'another') another();
  if (e.data?.tab === 'away') say('That works in your browser', 'In your own new tab, searches go to your own search engine and shortcuts open their pages.');
});
// another world: its picture opens from the middle like a gate, and the live scene comes up through it
let swapping = false; const fetched = new Map(), picture = id => { let i = fetched.get(id); if (!i) { i = new Image(); i.src = `img/scenes/${id}-b.webp`; i.alt = ''; i.ok = i.decode().catch(() => {}); fetched.set(id, i); } return i; };
async function another() {
  if (swapping) return; swapping = true; n = (n + 1) % WORLDS.length; const [theme, time, season] = WORLDS[n], im = picture(theme), box = $('#swap'); await im.ok; im.style.opacity = 1; box.append(im);
  if (!calm) await im.animate([{ clipPath: `inset(50% 12% 50% 12% round ${R}px)` }, { clipPath: `inset(16% 12% 16% 12% round ${R}px)`, offset: 0.5 }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: 1100, easing: 'cubic-bezier(.6,0,.15,1)' }).finished;
  post({ show: { theme, time, season } }); picture(WORLDS[(n + 1) % WORLDS.length][0]);
  if (!live) { for (const old of [...box.children]) if (old !== im) old.remove(); swapping = false; return; }   // phones keep the picture
  setTimeout(() => { if (ready) im.style.opacity = 0; swapping = false; setTimeout(() => im.remove(), 850); }, 1500);
}
$('#another').addEventListener('click', another);

// ---------- the visitor's own sun ----------
const now = new Date(), said = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const standard = Math.max(...[0, 6].map(m => new Date(now.getFullYear(), m, 1).getTimezoneOffset())), loc = { ...guessLocation(now), lon: -standard / 4 }, today = sunNear(now, loc.lat, loc.lon);
const rise = today.sunrise || new Date(new Date(now).setHours(6, 30)), set = today.sunset || new Date(new Date(now).setHours(18, 30));
if (today.sunrise) $('#sunline').textContent = `Your sun goes down around ${said(today.sunset)} today. So will the one in your tab.`;
const tick = () => { const d = new Date(), h = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?/i, ''); if (clock.textContent !== h) clock.textContent = h; }; tick(); setInterval(tick, 5000);

// ---------- one picture ----------
let y = 0, alpacaAt = [0, 0], late = false;
function paint(dt) {
  const s = (a) => seg(y, a[0], a[1]);
  // the page's colour, and the words' and buttons' with it; it only changes while a world covers it or a card is a slit
  let p = PAGES[0]; for (const q of PAGES) if (y >= q[0]) p = q; if (body._p !== p) { body._p = p; body.style.setProperty('--page', p[1]); body.style.setProperty('--ink', y > T.gate[0] + 0.6 && y < 8.5 ? '#ffe9d6' : p[2]); $('meta[name=theme-color]').content = p[1]; }

  // 1: the wool world, opening until it is the window
  const o = swift(s(T.open)), shut1 = swift(s(T.shut1));
  if (put(wool, y < T.shut1[1])) {
    cut(wool, shut1 ? FULL : C.hero, shut1 ? slit(C.pond) : FULL, shut1 || o);
    const img = wool.firstElementChild, z = mix(1.26, 1, o); css(img, 'transform', `translate(${(mix(tall ? 0 : 0.1, 0, o) * W).toFixed(1)}px,${(mix(tall ? 0.13 : 0.075, 0, o) * H).toFixed(1)}px) scale(${z.toFixed(4)})`);
  }
  const inTab = y > T.open[1] - 0.06 && y < T.shut1[0] + 0.1; $('#tab').classList.toggle('on', ready && y > T.open[1] - 0.12);
  const run = ready && inTab && !scrolling; if (held !== run && ready) { held = run; post({ run }); }
  if (body._in !== inTab) { body._in = inTab; body.classList.toggle('in-tab', inTab); } if (films.wool) play(films.wool, inTab);
  if (put(clock, y < 0.7)) { const x = (C.hero[3] + (tall ? 0.05 : 0.035)) * W, t = (C.hero[0] + (tall ? 0.03 : 0.06)) * H; css(clock, 'transform', `translate(${x.toFixed(1)}px,${(t - o * H * 0.1).toFixed(1)}px)`); css(clock, 'opacity', (1 - seg(y, 0.25, 0.6)).toFixed(3)); }
  if (put(alpaca.c, y < T.open[1] + 0.1)) {
    const go = seg(y, 0.2, T.open[1] + 0.05), far = (tall ? 1.1 : 0.62) * W * go, x = (tall ? 0.44 : 0.7) * W + far, f = 0.975 * H; alpacaAt = [x + alpaca.h * 0.13, f - alpaca.h * 0.6];
    alpaca.step(dt, { look: toward(...alpacaAt), go: go > 0 && go < 1 && scrolling ? 1 : 0, stride: far / (alpaca.h / 150 * 8.5) }); alpaca.draw(); css(alpaca.c, 'transform', `translate(${(x - alpaca.w * FEET[0] / 150).toFixed(1)}px,${(f - alpaca.h * FEET[1] / 150).toFixed(1)}px)`);
  }

  // 2: the pond, and the koi that swims out of it
  const p1 = swift(s(T.pond)), p2 = swift(s(T.wide2)), p3 = swift(s(T.shut2)), inPond = y > T.pond[0] && y < T.shut2[1];
  if (put(pond, inPond)) cut(pond, p3 ? FULL : p2 ? C.pond : slit(C.pond), p3 ? slit(C.sea) : p2 ? FULL : C.pond, p3 || p2 || p1); play(films.pond, inPond);
  if (koi && put(koi.c, inPond && p3 < 0.98)) {
    const t = koi.t, near = performance.now() - mouse.at < 2500, goal = near ? [mouse.x, mouse.y] : tall ? [W * (0.5 + 0.3 * Math.cos(t * 0.5)), H * (0.67 + 0.13 * Math.sin(t * 0.5))] : [W * (0.5 + 0.2 * Math.cos(t * 0.4)), H * (0.5 + 0.3 * Math.sin(t * 0.4))];
    koi.step(dt, goal); koi.draw(); css(koi.c, 'opacity', (soft(seg(y, T.pond[0] + 0.25, T.pond[1])) * (1 - p3)).toFixed(3));
  }

  // 3: the sea at dusk, the whale over it, and then through the ring
  const a = swift(s(T.sea)), g = s(T.gate), inSea = y > T.sea[0] && y < T.gate[1], k = Math.max(W / 1600, H / 1000), cy = H / 2 - 105.5 * k, z = (tall ? 0.56 : 0.74) * 9.5 ** (g ** 1.7) ;
  if (put(sea, inSea)) { const wide = swift(clamp(g * 1.9)); cut(sea, wide ? C.sea : slit(C.sea), wide ? FULL : C.sea, wide || a); css(films.sea, 'transformOrigin', '50% 39.45%'); css(films.sea, 'transform', `scale(${mix(z, Math.max(z, 1), wide).toFixed(4)})`); } play(films.sea, inSea);
  const wq = calm ? 0 : soft(seg(y, T.sea[0] + 0.35, T.sea[1])) * (1 - seg(g, 0, 0.3)); if (put(whale, wq > 0)) css(whale, 'opacity', wq.toFixed(3)); css($('#dim'), 'opacity', (wq * 0.34).toFixed(3)); if (whale._on !== wq > 0 && wq > 0) whale.currentTime = 0; play(whale, wq > 0);

  // 4: a day, from sunrise to dusk; 5: the card again, and who comes
  const d = s(T.day), shut5 = swift(s(T.shut5)), c5 = swift(s(T.card5));
  if (put(day, g > 0 && y < T.shut5[1])) {
    if (g < 1) { const wide = swift(clamp(g * 1.9)), r = 322 * k * mix(z, Math.max(z, 1), wide); css(day, 'clipPath', `circle(${r.toFixed(1)}px at 50% ${cy.toFixed(1)}px)`); css(day, 'opacity', soft(seg(g, 0.02, 0.3)).toFixed(3)); }
    else { css(day, 'opacity', '1'); cut(day, shut5 ? C.stag : FULL, shut5 ? slit(C.night) : C.stag, shut5 || c5); }
    const noon = soft(seg(d, 0.16, 0.42)), dusk = soft(seg(d, 0.62, 0.92)); [1, noon, dusk, shut5 * 0.6].forEach((q, i) => { const under = i < 3 && [noon, dusk, 0][i] >= 1; for (const el of [skies[i], lands[i]]) if (put(el, q > 0 && !under)) css(el, 'opacity', q.toFixed(3)); });
    const up = Math.sin(Math.PI * mix(0.06, 0.955, d)), sx = mix(tall ? 0.3 : 0.44, tall ? 0.66 : 0.72, d), sy = mix(0.66, tall ? 0.43 : 0.24, up); css(sun, 'transform', `translate(${(sx * W).toFixed(1)}px,${(sy * H).toFixed(1)}px) scale(${mix(1.1, 0.8, up).toFixed(3)})`); css(sun, 'backgroundColor', d > 0.75 ? '#ffd9a0' : '#fff3da');
  }
  if (y > 7.6 && y < 10.3) { const at = new Date(mix(+rise - 9e5, +set - 6e5, d)); at.setMinutes(Math.floor(at.getMinutes() / 5) * 5); const h = said(at).replace(/\s?[ap]\.?m\.?/i, ''); if ($('#time')._t !== h) { $('#time')._t = h; $('#time').textContent = h; } }
  if (stag && put(stag.c, y > T.card5[0] + 0.1 && shut5 < 0.95)) {
    const q = seg(y, T.card5[0] + 0.1, T.card5[1] + 0.25), e = 1 - (1 - q) ** 2, x = mix(W + stag.w, (tall ? 0.6 : 0.735) * W, e), f = 0.965 * H;
    stag.step(dt, { walk: q < 1 && scrolling ? 1 : 0, stride: x / stag.h * 9, look: toward(x, f - stag.h * 0.8) }); stag.draw(); css(stag.c, 'transform', `translate(${(x - stag.w * 480 / 1150).toFixed(1)}px,${(f - stag.h * 1.04).toFixed(1)}px)`); css(stag.c, 'opacity', (1 - shut5).toFixed(3));
  }

  // 6: night, and sleep
  const n1 = swift(s(T.night)); if (put(night, n1 > 0)) { cut(night, slit(C.night), C.night, n1); css(night.firstElementChild, 'transform', tall ? 'translateY(16%) scale(1.3)' : 'translate(-19%,8%) scale(1.4)'); }
  if (put(sleeper.c, n1 > 0.3 && sleeper.P)) { const x = (tall ? 0.42 : 0.27) * W, f = 0.975 * H; sleeper.step(dt); sleeper.draw(); css(sleeper.c, 'opacity', seg(n1, 0.3, 0.9).toFixed(3)); css(sleeper.c, 'transform', `translate(${(x - sleeper.w * FEET[0] / 150).toFixed(1)}px,${(f - sleeper.h * FEET[1] / 150 + (1 - n1) * H * 0.06).toFixed(1)}px)`); }

  // the words
  for (const w of words) { const [a0, a1, b0, b1] = w.at, q = soft(seg(y, a0, a1)) * (1 - soft(seg(y, b0, b1))), up = (1 - seg(y, a0, a1)) * 28 - seg(y, b0, b1) * 28; css(w.el, 'opacity', q.toFixed(3)); css(w.el, 'transform', calm ? 'none' : `translateY(${up.toFixed(1)}px)`); if (w.on !== q > 0.5) { w.on = q > 0.5; w.el.classList.toggle('on', w.on); } }
}
const words = Object.entries(WORDS).map(([id, at]) => ({ id, at, el: $('#' + id + ' .pin') }));

// ---------- the clock of the page: it runs while something on it moves, and rests when the extension has the window ----------
let raf = 0, last = 0, scrolling = false, moved = 0;
function loop(t) {
  raf = 0; const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; const goal = scrollY / vh, was = y; y = calm || Math.abs(goal - y) < 0.0004 ? goal : y + (goal - y) * (1 - Math.exp(-dt * 9)); if (Math.abs(y - was) > 0.0003) moved = t; const s = t - moved < 160; const changed = s !== scrolling; scrolling = s;
  if (!late && y > 0.02) prepare(); paint(dt);
  const animals = !calm && (y < T.open[1] + 0.1 || (y > T.pond[0] && y < T.shut2[1]) || y > T.card5[0]); if (y !== goal || animals || scrolling || changed) dirty();
}
function dirty() { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); }
addEventListener('scroll', dirty, { passive: true }); addEventListener('pointermove', dirty, { passive: true }); addEventListener('visibilitychange', () => { last = performance.now(); dirty(); });

// what the first view does not need is fetched once it has been drawn
function prepare() {
  if (late) return; late = true; start();
  for (const im of $$('img[data-src]')) { im.src = im.dataset.src; im.decode?.().catch(() => {}); }
  for (const v of $$('video[src]')) v.preload = 'auto';
  setTimeout(() => { try { koi = new Koi($('#c-koi')); } catch { koi = null; } stag = new Stag($('#c-stag')); size(true); picture(WORLDS[1][0]); }, 500);
}
addEventListener('load', () => setTimeout(prepare, 900), { once: true });

// ---------- sizes ----------
function size(force) {
  const w = stage.clientWidth, h = stage.clientHeight; if (w === W && h === H && force !== true) return; const keep = vh > 1 ? scrollY / vh : null, first = !W; W = w; H = h; vh = touch ? h : innerHeight; tall = W < H; C = tall ? CARDS.tall : CARDS.wide; R = Math.min(44, W * 0.026 + 12);
  $('#main').style.height = (T.end + 1) * vh + 'px'; for (const [id, at] of Object.entries(WORDS)) { const el = $('#' + id); el.style.top = at[4] * vh + 'px'; el.style.height = '1px'; }
  if (keep && !first && force !== true) scrollTo(0, keep * vh);
  const tallest = tall ? Math.min(H * 0.46, W * 1.02) : Math.min(H * 0.745, W * 0.5); alpaca.size(tallest);
  if (late) { sleeper.size(tall ? Math.min(H * 0.36, W * 0.9) : tallest * 0.96); koi?.size(W, H, tall ? Math.min(H * 0.33, W * 0.72) : Math.min(H * 0.76, W * 0.5), tall ? [W * 0.25, H * 0.7, 0.2] : [W * 0.3, H * 0.62, -0.5]); stag?.size(tall ? Math.min(H * 0.5, W * 1.05) : Math.min(H * 0.86, W * 0.56)); }
  const k = Math.max(W / 1600, H / 1000); Object.assign(films.sea.style, { width: 1600 * k + 'px', height: 1000 * k + 'px', left: (W - 1600 * k) / 2 + 'px', top: (H - 1000 * k) / 2 + 'px' });
  fit(); dirty();
}
addEventListener('resize', size); size();
const go = id => scrollTo({ top: WORDS[id][4] * vh, behavior: calm ? 'auto' : 'smooth' });
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'), id = a?.getAttribute('href').slice(1); if (a && !e.defaultPrevented && WORDS[id]) { e.preventDefault(); go(id); } });
for (const w of words) w.el.addEventListener('focusin', () => { if (!w.on) scrollTo(0, w.at[4] * vh); });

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
