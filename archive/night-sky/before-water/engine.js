// Night sky: the real sky over where you are, now, above a mountain lake that holds it all a second time. Two thousand
// stars in their places and colours, and a dust of fainter ones between them; the Milky Way with its dark lanes and its
// glowing clouds; the constellations, which light up under your hand; the planets, named; the moon where it is, in its
// phase, and the light it throws on the peaks.
//
// By day the sun crosses the same sky, clouds drift, the lake is blue, and the stars are still there: wherever your hand
// goes the day grows thin and they show through. Hold the sky and it turns, the stars drawing their circles; let go and
// it turns back. Click a star to have it named, the sky for a meteor, the water for rings, the telescope to look through
// it, and the tent, the fire, the people, the dog, the swans and whoever has come to drink.
//
// astro.js knows where everything is, light.js the colours of the hours, land.js the shape of the land, lens.js draws it
// all with WebGL 2; camp.js is life by the water, lore.js what the telescope shows, sights.js the rare things.

import { ORBITS, PLANETS, RAD, TAU, clamp, daysJ2000, ease, facing, lstAt, mix, moonAt, planetAt, project, rngOf, shiftFor, showerOn, sky, sunAt, turn, vec, GALACTIC } from './astro.js';
import { lightOf } from './light.js';
import { Lens } from './lens.js';
import { Camp } from './camp.js';
import { MEANS, VIEWS } from './lore.js';
import { SIGHTS } from './sights.js';

const { sin, cos, abs, max, min, hypot, floor, sqrt, round, PI } = Math;
const TEXT = 'system-ui, sans-serif';
const spaced = s => s.toUpperCase().split('').join(' ');

export class NightSky {
  static supported() { return Lens.supported(); }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, clockRect?: () => object|null}} opts */
  constructor(canvas, { interactive = true, clockRect = null } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); this.lens = new Lens(); this.lens.onBack = () => { this.fresh = false; this.resize(); }; this.clockRect = clockRect;
    this.look = { time: 'night', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 0.3, waxing: true }, south: false, lat: 35, lon: 0 };
    this.r = rngOf((Date.now() & 0xffff) + 401); this.t = this.r() * 200; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.offset = 0; this.shift = 0; this.spin = 0; this.arc = 0; this.flash = 0;
    this.air = document.createElement('canvas'); this.airCtx = this.air.getContext('2d'); this.airAt = -9; this.meteors = []; this.nextMeteor = 2 + this.r() * 5; this.rings = []; this.drops = []; this.fx = {}; this.lit = new Map(); this.tag = null; this.view = null; this.seen = 0;
    this.hand = { x: -1, y: -1, on: 0, down: 0, held: 0 }; this.handY = -1; this.open = 0; this.wide = 0; this.camp = new Camp(this); this.rare = null; this.had = []; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300;
    const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details'), at = e => { const q = canvas.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; };
    this.onMove = e => { const h = this.hand, [x, y] = at(e); if (h.down && hypot(x - h.x0, y - h.y0) > 60) h.down = 0; h.over = !calm(e); const far = hypot(x - h.x, y - h.y); [h.x, h.y] = [x, y]; h.on = 1; if (h.over && y > this.hy && far > 14 && this.t - (h.wet || 0) > 0.16) { h.wet = this.t; this.ring(x, y, 0.22); } };
    this.onDown = e => { if (calm(e) || e.button) return; const [x, y] = at(e), h = this.hand; [h.x, h.y] = [x, y]; h.on = 1; h.over = true; if (!this.poke(x, y)) { h.down = 1; h.held = 0; h.x0 = x; h.y0 = y; } }; this.onUp = () => { this.hand.down = 0; };
    this.onLeave = () => { this.hand.over = false; this.hand.down = 0; }; this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp); document.documentElement.addEventListener('pointerleave', this.onLeave); }
    document.addEventListener('visibilitychange', this.onVis);
  }

  /* ---------- the window, the hour ---------- */

  resize() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, sqrt(this.budget / (w * h))), cw = max(2, round(w * k)), ch = max(2, round(h * k));
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; } this.W = w; this.H = h; this.k = k; this.hy = h * 0.73; this.f = max(w / 3.36, this.hy / 1.53); this.cam = { x: w / 2, y: this.hy, f: this.f };
    this.lens.view(cw, ch, { x: w / 2 * k, y: this.hy * k, f: this.f * k }); this.camp.settle(); this.airH = Math.ceil(this.hy + 2); this.ak = min(k, 1.6); this.air.width = max(2, round(w * this.ak)); this.air.height = max(2, round(this.airH * this.ak)); this.airAt = -9; this.guard(); this.relight(); if (!this.raf) this.render();
  }
  // the clock, the date and the search box: stars keep out of their way
  guard() { const q = this.clockRect?.(), c = this.canvas.getBoundingClientRect(), { W, H } = this; this.box = q && q.width > 8 ? [q.left - c.left - H * 0.02, q.top - c.top - H * 0.02, q.right - c.left + H * 0.02, q.bottom - c.top + q.height * 1.75] : [W / 2, -H * 9, W / 2, -H * 9]; if (q && q.width > 8) { const m = (this.box[0] + this.box[2]) / 2, half = max(m - this.box[0], min(W * 0.46, H * 0.29)); this.box[0] = m - half; this.box[2] = m + half; } }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean, lat?: number, lon?: number, at?: number}} look */
  setLook(look) {
    if (look.at != null) this.offset = look.at - Date.now();   // the page's clock (a fixed one in screenshots)
    const was = this.look, l = this.look = { ...was, ...look }, key = q => [q.time, q.wx, q.season, q.moon?.lit?.toFixed(2), q.moon?.waxing, round(q.lat ?? 0), round(q.lon ?? 0)].join(), changed = key(was) !== key(l) || !this.fresh;
    if (changed || abs((this.litU ?? 9) - (l.u ?? 0.5)) > 0.012 || abs(this.now() - (this.shiftAt || 0)) > 6e5) { this.shiftAt = this.now(); this.shift = shiftFor(this.now(), l.lat ?? 35, l.lon ?? 0, l.time, l.u ?? 0.5); }
    if (!this.fresh) { this.fresh = true; this.resize(); return; }
    if (changed) { if (was.time !== l.time || was.wx !== l.wx) { this.leave(); this.view = null; } if (was.season !== l.season) this.camp.guest = null; this.guard(); this.relight(); } else if (abs(this.litU - (l.u ?? 0.5)) > 0.03) this.relight();
    this.airAt = -9; if (!this.raf) this.render();
  }
  now() { return Date.now() + this.offset; }
  orient() {
    const ms = this.now() + this.shift, d = this.d = daysJ2000(ms), l = this.look, lat = clamp(l.lat ?? 35, -89, 89), T = this.T = facing(lstAt(d, l.lon ?? 0) + this.spin * 15.04, lat); this.sunV = turn(T, sunAt(d)); this.moonV = turn(T, moonAt(d, l.moon));
    const G = GALACTIC, t = T; this.toGal = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => G[i * 3] * t[j * 3] + G[i * 3 + 1] * t[j * 3 + 1] + G[i * 3 + 2] * t[j * 3 + 2])); this.sunPx = this.sunV[1] > -0.12 && this.sunV[2] > -0.5 ? project(this.cam, this.sunV) : null;
  }
  relight() {
    if (!this.look || !this.W) return; const spin = this.spin; this.spin = 0; this.orient(); this.spin = spin; const l = this.look, up = ease((this.moonV[1] + 0.05) / 0.2), L = this.light = lightOf(l, up); this.litU = l.u ?? 0.5; const night = l.time === 'night', from = night && up * (l.moon?.lit ?? 0.5) > 0.05 ? this.moonV : this.sunV;
    // from which side the light falls: the real one, though never from below, and a starry night lights the peaks a little from the west
    this.toSun = night && from === this.sunV ? [0.75, 0.5, 0.2] : [from[0], max(0.04, from[1]), from[2]]; this.lens.bake(L, this.toSun, this.camp.flame()); this.airAt = -9; this.shower = showerOn(this.now());
  }

  /* ---------- your hand ---------- */

  poke(x, y) {
    const { W, H } = this, pan = x / W; if (this.view && hypot(x - this.view.x, y - this.view.y) < this.view.R) { this.peer(); return true; }
    const R = this.rare; if (R && R.x !== undefined && hypot(R.x - x, R.y - y) < R.R && !(R.id === 'aurora' && y > this.hy)) { if (!this.camp.poke(x, y)) { R.poke = 1; this.cue?.(SIGHTS[R.id].cue, pan); } return true; }
    if (this.camp.poke(x, y)) return true;
    if (y > this.hy) { this.ring(x, y, 1); this.splash(x, y); this.cue?.('plop', pan); return true; }
    let best = null, d = H * 0.03; if (this.thinAt(x, y) > 0.3) for (const s of this.named || []) { const q = hypot(s.x - x, s.y - y); if (q < d) { d = q; best = s; } }
    if (this.sunPx && this.look.time !== 'night' && hypot(this.sunPx[0] - x, this.sunPx[1] - y) < H * 0.04) best = { x: this.sunPx[0], y: this.sunPx[1], name: 'The Sun' }; const m = this.moonPx; if (m && hypot(m[0] - x, m[1] - y) < H * 0.04) best = { x: m[0], y: m[1], name: 'The Moon', say: this.look.moon?.name };
    if (best) { this.tag = { ...best, age: 0 }; if (best.con) this.lit.set(best.con, max(this.lit.get(best.con) || 0, 0.02)); this.follow = best.con || null; this.followFor = 6; this.cue?.('tinkle', pan); return false; }
    if (this.light.cover < 0.8 && this.thinAt(x, y) > 0.2) { this.meteor(x, y); this.cue?.('mist', pan); } return false;
  }
  thinAt(x, y) { return max(this.light.dark, this.openAt(x, y)); }
  openAt(x, y) { if (!this.open) return 0; const R = this.reach || 1; return this.open * (1 - ease((hypot(x - this.hand.x, y - this.handY) - R * 0.42) / (R * 0.58))); }
  ring(x, y, k = 1) { if (y < this.hy + 2) return; const d = (y - this.hy) / this.f, a = 2 * Math.atan((x - this.W / 2) / this.f / 2), R = min(60, 0.15 / d); this.rings.push({ x: sin(a) * R, z: cos(a) * R, t: 0, k }); if (this.rings.length > 8) this.rings.shift(); }
  splash(x, y) { const r = this.r; for (let i = 0; i < 12; i++) this.drops.push({ x, y, vx: (r() - 0.5) * 0.16, vy: -0.1 - r() * 0.2, y0: y, s: 0.7 + r() }); }
  /** A meteor: at (x, y) or somewhere, streaking away from the radiant of a shower that is on, or from a given place. */
  meteor(x, y, from, size = 1) {
    const { r, W, H } = this; if (x == null) { x = W * (0.08 + r() * 0.84); y = this.hy * (0.06 + r() * 0.6); } let dx = r() - 0.5, dy = r() * 0.5 + 0.15; if (!from && this.shower && r() < 0.8) { const v = turn(this.T, this.shower.v); from = project(this.cam, v); } if (from) { dx = x - from[0]; dy = y - from[1]; } const l = hypot(dx, dy) || 1;
    this.meteors.push({ x, y, dx: dx / l, dy: dy / l, len: H * (0.16 + r() * 0.18) * sqrt(size), t: 0, life: 0.55 + r() * 0.5 + (size > 1.5 ? 0.5 : 0), size, hue: r() < 0.5 ? '150,255,205' : r() < 0.5 ? '255,210,150' : '180,205,255' }); if (this.meteors.length > 40) this.meteors.shift();
  }
  thunder() { this.flash = 1; }

  /** Look through the telescope: the next thing worth seeing that is up. */
  peer() {
    if (this.view && !this.view.out) { this.view.out = 1; this.cue?.('pop', 0.2); return; } const day = this.light.day || this.light.dark < 0.2, l = this.look, up = V => { const v = V.at === 'sun' ? this.sunV : V.at === 'moon' ? this.moonV : turn(this.T, typeof V.at === 'string' ? planetAt(V.at, this.d).v : vec(...V.at)); return v[1] > 0.06 ? v : null; };
    let can = VIEWS.filter(V => !!V.day === day && up(V) && !(V.at === 'moon' && (l.moon?.lit ?? 1) < 0.04)); if (!can.length) can = VIEWS.filter(V => (day ? V.day : V.at === 'moon' || Array.isArray(V.at))); const V = can[this.seen++ % can.length], v = up(V), { W, H } = this, R = min(H * 0.135, W * 0.2);
    this.view = { V, t: 0, k: 0, R, x: clamp(this.camp.scope[0], R + 12, W - R - 12), y: this.hy - R - H * 0.115 }; if (this.box[3] > 0 && this.view.x + R > this.box[0] && this.view.y - R < this.box[3]) this.view.x = clamp(this.box[0] - R - 10, R + 12, W); this.sightAt = v ? project(this.cam, v) : null; this.cue?.('ratchet', 0.25); this.cue?.('tinkle', 0.25);
    const c = this.eye = document.createElement('canvas'); c.width = c.height = max(16, round(R * 2 * this.k));
  }

  /** Call up something rare. */
  sight(id) {
    const L = this.light, c = { night: L.night, day: L.day, dark: L.dark > 0.5, fine: L.cover < 0.5 && L.mist < 0.5, wet: L.rain > 0 || L.snowing > 0, sun: !!this.sunPx && this.sunPx[1] > this.H * 0.04 && this.sunPx[0] > 0 && this.sunPx[0] < this.W }, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)); let pick = can.includes(id) ? id : null;
    if (!pick) { let left = can.filter(k => !this.had.includes(k)); if (!left.length) { this.had = []; left = can; } pick = left[floor(this.r() * left.length)]; } this.leave(); this.had.push(pick); this.rare = { id: pick, t: 0, d: this.r() < 0.5 ? 1 : -1 }; SIGHTS[pick].make?.(this, this.rare); this.cue?.('ting', 0.5); return pick;
  }
  leave() { this.rare = null; this.fx = {}; this.nextRare = 180 + this.r() * 300; }

  /* ---------- one step ---------- */

  step(dt) {
    const h = this.hand, L = this.light, { r, H } = this; this.t += dt; this.flash *= Math.exp(-dt * 5);
    // held, the sky turns, faster and faster; let go, it comes back to now
    if (h.down) { h.held += dt; if (h.held > 0.35 && L.cover < 0.8) { const v = min(1.1, (h.held - 0.35) * 0.55); this.spin += v * dt; } } else if (this.spin) { this.spin *= Math.exp(-dt * 3.2); if (this.spin < 0.004) this.spin = 0; } this.turning = this.spin > 0; this.arc += ((h.down && h.held > 0.35 ? min(this.spin, 3.2) : 0) - this.arc) * min(1, dt * (h.down ? 5 : 2.2)); if (this.arc < 0.003) this.arc = 0;
    // by day the sky is thin under the hand, and thinner while it is held
    const want = h.on && h.over && L.dark < 0.7 && L.cover < 0.8 ? 1 - L.dark : 0; this.open += (want - this.open) * min(1, dt * (want ? 4 : 2)); if (this.open < 0.004) this.open = 0; const hold = h.down && h.held > 0.35 ? 1 : 0; this.wide += (hold - this.wide) * min(1, dt * (hold ? 1.5 : 2.6)); this.reach = H * mix(0.27, 1.5, ease(this.wide)); this.handY = h.y > this.hy ? 2 * this.hy - h.y : h.y;
    if (L.dark > 0.4 && L.cover < 0.6 && (this.nextMeteor -= dt) <= 0) { this.nextMeteor = 1 / (1 / 26 + (this.shower?.rate || 0)) * (0.5 + r()); this.meteor(null, null, null, r() < 0.12 ? 2 : 1); } for (const m of this.meteors) m.t += dt; this.meteors = this.meteors.filter(m => m.t < m.life * 1.8);
    for (const q of this.rings) q.t += dt; this.rings = this.rings.filter(q => q.t < 5); for (const d of this.drops) { d.vy += dt * 0.75; d.x += d.vx * dt * H; d.y += d.vy * dt * H; } this.drops = this.drops.filter(d => d.y < d.y0 + 1);
    // the constellation nearest the hand lights up
    let near = null; if ((this.followFor = max(0, (this.followFor || 0) - dt)) > 0) near = this.follow; else if (h.on && h.over && this.thinAt(h.x, this.handY) > 0.35 && this.figs) { let d = H * 0.1; for (const f of this.figs) { const q = f.near(h.x, this.handY); if (q < d) { d = q; near = f.con; } } }
    if (near && !this.lit.has(near)) this.lit.set(near, 0.01); for (const [c, v] of this.lit) { const n = clamp(v + (c === near ? dt * 1.5 : -dt * 0.9)); if (n <= 0) this.lit.delete(c); else this.lit.set(c, n); }
    if (this.tag && (this.tag.age += dt) > 5) this.tag = null; if (this.view) { const V = this.view; V.t += dt; V.k += ((V.out || V.t > 14 ? 0 : 1) - V.k) * min(1, dt * 5); if ((V.out || V.t > 14) && V.k < 0.02) { this.view = null; this.sightAt = null; } }
    this.camp.step(dt); if (this.rare) { const S = SIGHTS[this.rare.id], q = (this.rare.t += dt) / S.len; if (q >= 1) this.leave(); else S.step(this, this.rare, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
    this.weather(dt);
  }
  weather(dt) {
    const L = this.light, { r, W } = this, warm = L.year.flies && L.dark > 0.45 && !L.rain && !L.snowing, kind = L.rain ? 'rain' : L.snowing ? 'snow' : L.dust ? 'dust' : warm ? 'fly' : L.year.bright && !L.night ? 'leaf' : null, n = round({ rain: 170 * L.rain, snow: 240, dust: 120, fly: 38 * (L.year.flies || 0), leaf: 26 }[kind] * clamp(W / 1440, 0.35, 1.6) || 0); if (kind !== this.moteKind) { this.motes = []; this.moteKind = kind; } const M = this.motes;
    while (M.length < n) { const z = 0.4 + r() ** 1.6 * 0.6; M.push(kind === 'fly' ? { x: r() < 0.5 ? r() * 0.34 : 0.68 + r() * 0.32, y: 0.7 + r() * 0.12, z, a: r() * TAU, b: r() * TAU } : { x: r() * 1.1, y: r(), z, a: r() * TAU }); } if (M.length > n) M.length = n; const gale = L.wind;
    for (const m of M) { if (kind === 'fly') { m.x += dt * 0.012 * sin(this.t * 0.5 + m.a); m.y += dt * 0.012 * cos(this.t * 0.43 + m.b); continue; } const [vx, vy] = { rain: [-0.12 - gale * 0.22, 1.25], snow: [-0.03 * gale + 0.022 * sin(this.t * 0.9 + m.a), 0.055], dust: [-0.42, 0.02 * sin(this.t + m.a)], leaf: [-0.035 + 0.03 * sin(this.t * 0.8 + m.a), 0.04] }[kind]; m.x += vx * m.z * dt; m.y += vy * m.z * dt; if (m.y > 1.02) { m.y = -0.02; m.x = r() * 1.15; } if (m.x < -0.03) { m.x += 1.12; m.y = r(); } }
  }

  /* ---------- drawing ---------- */

  /** The part of the sky that is drawn by hand: the figures and their names, the planets, meteors, what is rare. */
  paintAir() {
    const g = this.airCtx, { W, H, ak: k, T, cam, light: L, t, box: B } = this, S = sky(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, this.air.width, this.air.height); g.setTransform(k, 0, 0, k, 0, 0); g.k = k; this.airAt = t; this.named = []; this.figs = []; this.labels = []; this.airOn = false;
    const dark = L.dark * L.dark * (1 - clamp((L.cover - 0.3) * 1.6)), any = max(dark, this.open); if (any > 0.03) {
      this.airOn = true; g.save(); g.beginPath(); g.rect(0, 0, W, this.airH); g.roundRect(B[0], B[1], max(0, B[2] - B[0]), max(0, B[3] - B[1]), H * 0.03); g.clip('evenodd'); g.lineCap = 'round';
      for (const f of S.figures) {
        const m = turn(T, f.v); if (m[1] < -0.35) continue; const segs = []; let sx = 0, sy = 0, n = 0; for (const line of f.lines) { let p = null; for (const q of line) { const v = turn(T, q), c = v[1] > 0.015 && v[2] > -0.75 ? project(cam, v) : null; if (c && p && hypot(c[0] - p[0], c[1] - p[1]) < W * 0.6) segs.push([p, c]); if (c) { sx += c[0]; sy += c[1]; n++; } p = c; } } if (!n) continue; const at = m[1] > 0.05 && m[2] > -0.6 ? project(cam, m) : [sx / n, sy / n], on = this.lit.get(f) || 0;
        this.figs.push({ con: f, near: (x, y) => { let d = 1e9; for (const [a, b] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); d = min(d, hypot(a[0] + dx * u - x, a[1] + dy * u - y)); } return d; } });
        const base = f.rank === 1 ? 0.36 : f.rank === 2 ? 0.22 : 0.1, show = (x, y) => max(dark, this.openAt(x, y) * 0.9); g.lineWidth = max(0.8, H * 0.00125); let i = 0;
        for (const [a, b] of segs) { const k = show((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (k > 0.03) { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, gap = min(l * 0.2, H * 0.007), ux = (b[0] - a[0]) / l * gap, uy = (b[1] - a[1]) / l * gap; g.strokeStyle = `rgba(142,180,255,${base * k})`; g.beginPath(); g.moveTo(a[0] + ux, a[1] + uy); g.lineTo(b[0] - ux, b[1] - uy); g.stroke(); if (on > 0) { const e = ease(on * 1.8 - i / segs.length * 0.8), X = mix(a[0] + ux, b[0] - ux, e), Y = mix(a[1] + uy, b[1] - uy, e); if (e > 0.01) for (const [w, c, al] of [[6.5, '90,140,255', 0.2], [3, '130,175,255', 0.34], [1.3, '225,236,255', 0.95]]) { g.strokeStyle = `rgba(${c},${al * k * min(1, on * 2)})`; g.lineWidth = w * max(0.8, H / 900); g.beginPath(); g.moveTo(a[0] + ux, a[1] + uy); g.lineTo(X, Y); g.stroke(); } g.lineWidth = max(0.8, H * 0.00125); } } i++; }
        const q = show(...at), out = at[0] < W * 0.05 || at[0] > W * 0.95 || at[1] < H * 0.1 || at[1] > this.hy - H * 0.1; if (q > 0.05 && !out && (f.rank === 1 || on > 0)) { if (at[0] < B[0] - H * 0.04 || at[0] > B[2] + H * 0.04 || at[1] < B[1] || at[1] > B[3] + H * 0.02) { this.labels.push([spaced(f.name), at[0], at[1], max(9.5, H * 0.0125), `rgba(178,202,255,${mix(f.rank === 1 ? 0.55 * q : 0, q, on)})`]); if (on > 0.3) this.labels.push([MEANS[f.id], at[0], at[1] + H * 0.021, max(11, H * 0.0148), `rgba(214,226,255,${(on - 0.3) / 0.7 * q * 0.92})`]); } }
      }
      g.restore(); for (const s of S.stars) if (s.name) { const v = turn(T, s.v); if (v[1] > 0.02 && v[2] > -0.7) { const [x, y] = project(cam, v); this.named.push({ x, y, name: s.name, con: s.con }); } }
    }
    // the planets, steady and named; Venus shows at dusk before any star
    for (const name of PLANETS) { const { v: q, mag } = planetAt(name, this.d), v = turn(T, q); if (v[1] < 0.01 || v[2] < -0.7) continue; const [x, y] = project(cam, v), a = clamp(max(L.dark * 1.5 - (mag > 0 ? 0.3 : 0), this.openAt(x, y)) * (1 - clamp((L.cover - 0.35) * 1.6))) * ease(v[1] / 0.12); if (a < 0.04) continue; this.airOn = true; const R = max(1.6, (3.1 - mag) * 0.72) * H / 900, c = ORBITS[name][3].map(v => round(v * 255)).join(); g.globalCompositeOperation = 'lighter'; for (const [m, al] of [[11, 0.16], [4.5, 0.42]]) { const z = g.createRadialGradient(x, y, 0, x, y, R * m); z.addColorStop(0, `rgba(${c},${al * a})`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.fillRect(x - R * m, y - R * m, R * m * 2, R * m * 2); } g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(${c},${a})`; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); const inBox = x > B[0] - 60 && x < B[2] && y > B[1] && y < B[3]; if (y > H * 0.1 && !inBox) { const end = x > W - 80; this.labels.push([name, x + R * (end ? -2.6 : 2.6), y - R * 1.8, max(10.5, H * 0.014), `rgba(${c},${0.86 * a})`, end ? 'right' : 'left']); } this.named.push({ x, y, name, say: 'a planet' }); }
    for (const m of this.meteors) { this.airOn = true; const u = m.t / m.life, head = min(1, u), hx = m.x + m.dx * m.len * (head * 1.5 - 0.3), hy = m.y + m.dy * m.len * (head * 1.5 - 0.3), tl = m.len * min(1, u * 2.4), a = u < 1 ? min(1, u * 7) * (1 - u * u * 0.4) : max(0, 1 - (u - 1) / 0.8) * 0.45, w = max(1, H * 0.0025) * m.size; g.globalCompositeOperation = 'lighter'; const z = g.createLinearGradient(hx - m.dx * tl, hy - m.dy * tl, hx, hy); z.addColorStop(0, `rgba(${m.hue},0)`); z.addColorStop(0.6, `rgba(${m.hue},${0.34 * a})`); z.addColorStop(1, `rgba(255,255,255,${a})`); const nx = -m.dy * w, ny = m.dx * w; g.fillStyle = z; g.beginPath(); g.moveTo(hx - m.dx * tl, hy - m.dy * tl); g.lineTo(hx + nx, hy + ny); g.arc(hx, hy, w, Math.atan2(ny, nx), Math.atan2(ny, nx) - PI, true); g.closePath(); g.fill(); if (u < 1) { const R = H * 0.022 * m.size, o = g.createRadialGradient(hx, hy, 0, hx, hy, R); o.addColorStop(0, `rgba(255,255,255,${0.75 * a})`); o.addColorStop(0.3, `rgba(${m.hue},${0.3 * a})`); o.addColorStop(1, `rgba(${m.hue},0)`); g.fillStyle = o; g.fillRect(hx - R, hy - R, R * 2, R * 2); } g.globalCompositeOperation = 'source-over'; }
    if (this.rare && SIGHTS[this.rare.id].air) { this.airOn = true; SIGHTS[this.rare.id].air(this, this.rare, g, this.rare.t / SIGHTS[this.rare.id].len); }
    if (this.airOn) this.lens.setAir(this.air);
  }

  render() {
    if (!this.W || !this.light || this.lens.lost) return; const g = this.ctx, { k, W, H, light: L, t, look: l } = this; this.orient(); const S = this.rare && SIGHTS[this.rare.id], busy = this.meteors.length || S?.air || this.turning || this.lit.size || this.open > 0; if (busy || t - this.airAt > 2 || this.airAt < 0) this.paintAir();
    const up = v => ease((v[1] + 0.07) / 0.1), lit = l.moon?.lit ?? 0.5, moonUp = up(this.moonV) * (this.moonV[2] > -0.6 ? 1 : 0) * (1 - clamp((L.cover - 0.5) * 2)) * (lit > 0.02 ? 1 : 0.4) * (1 - min(1, (this.fx.eclipse || 0) * 4)) * (this.sunPx && !L.night && hypot(...project(this.cam, this.moonV).map((v, i) => v - this.sunPx[i])) < H * 0.09 ? 0 : 1), side = !!l.moon?.waxing !== !!l.south ? 1 : -1, c = 2 * lit - 1, s = sqrt(max(0, 1 - c * c)); this.moonPx = moonUp > 0.3 ? project(this.cam, this.moonV) : null;
    const fire = this.camp.fire, sunUp = L.night ? 0 : up(this.sunV) * (this.sunV[2] > -0.6 ? 1 : 0), B = this.box.map(v => v * k), rings = new Float32Array(32); this.rings.forEach((q, i) => rings.set([q.x, q.z, q.t, q.k], i * 4));
    this.lens.draw(L, { uT: t, uDrift: (this.now() / 1000 % 1e5) * 0.0011 * (1 + L.wind * 2.2), uLens: [this.hand.x * k, this.handY * k || 0, max(1, (this.reach || 1) * k), this.open], uBox: B, uDark: L.dark + (this.fx.eclipse || 0) * 0.62, uSun: this.sunV, uMoon: this.moonV, uMoonK: [side * s * 0.93, -s * 0.36, c], uMoonUp: moonUp, uSunUp: sunUp, uToSun: this.toSun, uMilk: L.night ? 1.55 : 1.2, uFlash: this.flash, uAirH: this.airH * k, uAirOn: this.airOn ? 1 : 0, uAurora: this.fx.aurora || 0, uEclipse: this.fx.eclipse || 0, uHalo: this.fx.halo || 0, uGal: this.toGal, uRing: rings, uFireAt: [fire[0] * k, (fire[1] + this.camp.S * 0.1) * k, this.camp.burning ? 0.75 + 0.15 * sin(t * 9) : 0], uWater: L.day ? L.mid.map((v, i) => mix(v, L.low[i], 0.5)) : L.top.map((v, i) => mix(v, L.mid[i], 0.3)), uTurn: this.T, uLim: L.night ? 7.4 - L.moonlit * 1.1 : mix(2, 6.4, L.dark) * (1 - this.open) + this.open * 7.2, uHush: 0.72, uArc: -this.arc * 15.04 * RAD, uScrim: L.day ? 0 : mix(1, 0.62, L.dark) });
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.lens.canvas, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    for (const [s, x, y, size, c, side] of this.labels) { g.font = `500 ${size}px ${TEXT}`; g.textAlign = side || 'center'; g.fillStyle = c; g.fillText(s, x, y); }
    if (S?.over) S.over(this, this.rare, g, this.rare.t / S.len); this.camp.draw(g); if (this.drops.length) { g.fillStyle = L.day ? 'rgba(255,255,255,.9)' : 'rgba(190,212,255,.75)'; g.beginPath(); for (const d of this.drops) { g.moveTo(d.x + 2, d.y); g.arc(d.x, d.y, d.s * H * 0.0016, 0, TAU); } g.fill(); }
    this.drawWeather(g); if (this.view) this.drawView(g); if (this.tag) this.drawTag(g); if (this.spin > 0.06 && this.hand.down) { const m = this.spin * 60, s = `+ ${floor(m / 60)} h ${String(floor(m % 60)).padStart(2, '0')} min`; g.font = `500 ${max(12, H * 0.016)}px ${TEXT}`; g.textAlign = 'center'; g.fillStyle = 'rgba(232,240,255,.92)'; g.fillText(s, this.hand.x, this.hand.y - H * 0.035); }
  }
  drawWeather(g) {
    const K = this.moteKind, M = this.motes; if (!M?.length) return; const { W, H, light: L, t } = this;
    if (K === 'rain') { const s = 0.12 + L.wind * 0.22; g.strokeStyle = L.day ? 'rgba(92,112,140,.34)' : 'rgba(176,196,232,.3)'; g.lineWidth = max(0.8, H * 0.0011); g.beginPath(); for (const m of M) { const x = m.x * W, y = m.y * H, l = H * 0.034 * m.z; g.moveTo(x, y); g.lineTo(x + l * s, y - l); } g.stroke(); }
    else if (K === 'fly') { g.globalCompositeOperation = 'lighter'; for (const m of M) { const a = max(0, sin(t * 1.1 + m.a * 3)) ** 3; if (a < 0.05) continue; const x = m.x * W, y = m.y * H, R = H * 0.009 * m.z; const z = g.createRadialGradient(x, y, 0, x, y, R); z.addColorStop(0, `rgba(236,255,130,${a})`); z.addColorStop(0.25, `rgba(200,240,80,${a * 0.5})`); z.addColorStop(1, 'rgba(180,230,60,0)'); g.fillStyle = z; g.fillRect(x - R, y - R, R * 2, R * 2); } g.globalCompositeOperation = 'source-over'; }
    else if (K === 'leaf') { const C = L.year.wood[0].map((v, i) => v * (L.all[i] * 0.6 + L.sun[i] * 0.6) * 255 | 0); g.fillStyle = `rgba(${C},.9)`; for (const m of M) { const a = t * 1.3 + m.a, s = H * 0.0052 * m.z; g.beginPath(); g.ellipse(m.x * W, m.y * H, s, max(0.3, s * 0.55 * abs(cos(a))), a * 0.7, 0, TAU); g.fill(); } }
    else { g.fillStyle = K === 'dust' ? (L.day ? 'rgba(150,104,52,.32)' : 'rgba(200,150,100,.22)') : L.day ? 'rgba(255,255,255,.95)' : 'rgba(214,226,250,.72)'; g.beginPath(); for (const m of M) { const x = m.x * W, y = m.y * H, s = H * (K === 'dust' ? 0.0018 : 0.0032) * m.z; g.moveTo(x + s, y); if (K === 'dust') g.ellipse(x, y, s * 5, s * 0.7, 0, 0, TAU); else g.arc(x, y, s, 0, TAU); } g.fill(); }
  }
  drawTag(g) { const T = this.tag, { W, H } = this, a = min(1, (5 - T.age) * 1.4, T.age * 5), end = T.x > W * 0.78, x = T.x + (end ? -1 : 1) * H * 0.026, s = max(15, H * 0.021), sub = T.say || (T.con ? 'in ' + T.con.name + ', ' + (MEANS[T.con.id] || '') : ''), day = this.light.day && this.openAt(T.x, T.y) < 0.4, ink = day ? '19,33,58' : '240,245,255'; g.strokeStyle = `rgba(${ink},${0.7 * a})`; g.lineWidth = 1.2; g.beginPath(); g.arc(T.x, T.y, H * 0.015 * (1 + 0.6 * max(0, 1 - T.age * 3)), 0, TAU); g.stroke(); g.textAlign = end ? 'right' : 'left'; g.shadowColor = day ? 'rgba(255,255,255,.6)' : 'rgba(4,8,24,.9)'; g.shadowBlur = 8 * this.k; g.fillStyle = `rgba(${ink},${a})`; g.font = `500 ${s}px ${TEXT}`; g.fillText(T.name, x, T.y + (sub ? -1 : s * 0.34)); if (sub) { g.font = `400 ${s * 0.72}px ${TEXT}`; g.fillStyle = `rgba(${ink},${a * 0.86})`; g.fillText(sub, x, T.y + s * 0.86); } g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  // what the telescope sees, in a round window over the camp
  drawView(g) {
    const V = this.view, e = this.eye.getContext('2d'), n = this.eye.width / 2, q = ease(V.k), R = V.R * (0.6 + 0.4 * q); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.fillStyle = '#03050d'; e.fillRect(0, 0, n * 2, n * 2); e.setTransform(n, 0, 0, n, n + sin(this.t * 0.9) * n * 0.012, n + cos(this.t * 0.7) * n * 0.012); e.save(); V.V.draw(e, this.t, this); e.restore();
    const [sx, sy] = [this.camp.scope[0], this.camp.scope[1] - this.camp.S * 0.72]; g.save(); g.globalAlpha = q; const z = g.createLinearGradient(sx, sy, V.x, V.y); z.addColorStop(0, 'rgba(200,220,255,.4)'); z.addColorStop(1, 'rgba(200,220,255,.04)'); g.fillStyle = z; g.beginPath(); g.moveTo(sx, sy); g.lineTo(V.x - R * 0.8, V.y + R * 0.6); g.lineTo(V.x + R * 0.8, V.y + R * 0.6); g.fill();
    g.shadowColor = 'rgba(2,6,20,.6)'; g.shadowBlur = 24 * this.k; g.fillStyle = '#05070f'; g.beginPath(); g.arc(V.x, V.y, R, 0, TAU); g.fill(); g.shadowBlur = 0; g.save(); g.beginPath(); g.arc(V.x, V.y, R * 0.965, 0, TAU); g.clip(); g.drawImage(this.eye, V.x - R, V.y - R, R * 2, R * 2); const v = g.createRadialGradient(V.x, V.y, R * 0.55, V.x, V.y, R); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = v; g.fillRect(V.x - R, V.y - R, R * 2, R * 2); g.restore(); g.strokeStyle = 'rgba(206,220,250,.75)'; g.lineWidth = max(1.2, R * 0.016); g.beginPath(); g.arc(V.x, V.y, R * 0.98, 0, TAU); g.stroke();
    const s = max(14, this.H * 0.019), day = this.light.day; g.textAlign = 'center'; g.shadowColor = day ? 'rgba(255,255,255,.7)' : 'rgba(4,8,24,.95)'; g.shadowBlur = 9 * this.k; g.fillStyle = day ? '#13213a' : '#f3f6ff'; g.font = `500 ${s}px ${TEXT}`; const x = clamp(V.x, this.W * 0.02 + s * 11, this.W - s * 11), y = V.y - R - s * 1.5; g.fillText(V.V.name, x, y); g.font = `400 ${s * 0.76}px ${TEXT}`; g.fillText(V.V.say, x, y + s * 1.05); g.restore();
  }

  /* ---------- running ---------- */

  start() {
    this.running = true; if (this.raf || document.hidden) return; this.last = performance.now();
    const loop = now => { this.raf = requestAnimationFrame(loop); const dt = (now - this.last) / 1000, busy = this.hand.down || this.turning || this.meteors.length || this.open > 0.01 || this.flash > 0.02 || this.rare || this.rings.length || this.drops.length || this.view, goal = busy ? 1 / 61 : 1 / 31; if (dt < goal - 0.002) return; this.last = now; this.hand.on = this.hand.over ? 1 : 0; this.slow = dt > (busy ? 1 / 36 : 1 / 22) ? this.slow + 1 : max(0, this.slow - 1); if (this.slow > 24 && this.budget > 6e5) { this.budget *= 0.68; this.slow = -30; this.resize(); } this.step(min(dt, 0.05)); this.render(); };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off). */
  renderStill() { this.step(1 / 30); this.render(); }
  destroy() {
    this.running = false; this.stop(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp); document.documentElement.removeEventListener('pointerleave', this.onLeave); document.removeEventListener('visibilitychange', this.onVis); this.lens.destroy();
  }
}
