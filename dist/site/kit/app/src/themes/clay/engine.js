// The ocean of light: a night-photographer's long exposure of the sea, every line of it painted in the air with a torch.
// When the tab opens the strokes are drawn: the swell runs across, silk mountains rise behind it, the sun (or, at
// night, the moon in its phase) is swept in a great ring round the clock, a folded paper boat is lit, and out of the dark come the whales.
//
// A humpback cruises under the surface, comes up to breathe, sings, and now and then throws itself out of the water in an
// arc of spray; with it, by season, its calf, dolphins that leap in line, orcas, narwhals, a whale shark, a manta, a
// turtle, jellyfish and a shoal. Whatever moves leaves a trail, as it would with the shutter open, and so does your
// pointer. Click an animal and it flares and answers (they are silent otherwise); click the water and a fish is drawn
// there and swims off; click the sky and the torch writes something on it; click the sun and it flares.
//
// light.js is the camera (WebGL 2), creatures.js the animals, sea.js the place, its hours, weathers and seasons, and
// sights.js the rare things. This file is what happens.

import { Camera, Pen, TAU, clamp, ease, lightOf, mix, rngOf, torch } from './light.js';
import { bird, dressOf, paint } from './creatures.js';
import { AIR, HOUR, KIN, SEASON, drawAurora, drawBoat, drawHills, drawKelp, drawMoon, drawSun, drawSwell, haloAt, hillsOf, kelpOf, wave } from './sea.js';
import { SIGHTS } from './sights.js';

const { sin, cos, abs, max, min, PI, hypot, exp } = Math;
export const VOICE = { humpback: 'whale', calf: 'calf', dolphin: 'dolphin', orca: 'orca', narwhal: 'narwhal', whaleshark: 'whaleshark', manta: 'manta', turtle: 'turtle', jelly: 'jelly', fish: 'plop' };
const TILT = { turtle: 0.75, manta: 0.72, whaleshark: 0.4, humpback: 0.14, calf: 0.16, jelly: 0 };   // how far each leans its back toward you
const LEAP = { humpback: [0.2, 1.45, 3.5], calf: [0.13, 1.7, 1.9], orca: [0.15, 1.7, 2], dolphin: [0.13, 2.5, 1.25], narwhal: [0.06, 1.9, 1.7] };   // how high, how long, how many seconds
const near = (a, b) => (((a - b) % TAU) + TAU + PI) % TAU - PI;

export class LightOcean {
  static supported() { return Camera.supported(); }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.cam = new Camera(canvas); this.pen = new Pen(); this.r = rngOf((Date.now() & 0xffff) + 31); this.seed = 7 + (this.r() * 50 | 0);
    this.look = { time: 'night', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.3e6; this.slow = 0; this.flash = 0; this.tide = 0; this.busy = 0; this.born = 0; this.rough = 0.2; this.haloFlare = 0;
    this.pod = []; this.boats = []; this.drops = []; this.rings = []; this.fall = []; this.trail = []; this.doodles = []; this.songs = []; this.gulls = []; this.bolt = null; this.motes = [];
    this.pointer = { x: 0, y: 0, on: 0 }; this.rare = null; this.seen = []; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300; this.nextLeap = 7; this.nextGulls = 6;
    this.onMove = e => { const q = canvas.getBoundingClientRect(); this.stir(e.clientX - q.left, e.clientY - q.top); };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const q = canvas.getBoundingClientRect(); this.poke(e.clientX - q.left, e.clientY - q.top); } };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    this.onLost = e => e.preventDefault(); this.onBack = () => { this.cam.setup(); this.measure(); this.backdrop(); this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    this.measure();   // painted at the first setLook, which follows at once
  }

  measure() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k), was = [this.W, this.H, this.k].join();
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k; this.u = h / 900; this.yH = h * 0.56; this.size = clamp(min(h / 900, w / 1150), 0.4, 2.4); this.fine = clamp(this.u, 0.75, 1.8); this.pen.min = 0.62 / k;
    this.cam.size(w, h, k); return was !== [w, h, k].join();
  }
  // the page asks when its fonts arrive too, though nothing has changed
  resize() { const w = this.W, h = this.H; if (this.measure() && this.L) { for (const a of [...this.pod, ...this.boats, ...this.fall, ...this.motes]) { a.x *= this.W / w; a.y *= this.H / h; if (a.act) a.act = null; } this.trail = []; this.compose(false); } if (!this.raf) this.render(); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const was = this.look, key = l => [l.time, l.wx, l.season, l.moon?.lit?.toFixed(2)].join(); this.look = { ...was, ...look };
    const fresh = !this.L || was.season !== this.look.season; if (fresh || key(was) !== key(this.look)) this.compose(fresh);
    if (!this.raf) this.render();
  }

  /* ---------- what is there ---------- */

  compose(fresh) {
    const { W, H, r } = this, l = this.look, S = this.S = SEASON[l.season] || SEASON.summer, air = this.air = AIR[l.wx] || AIR.clear; this.h = HOUR[l.time] || HOUR.night; this.night = l.time === 'night'; this.gain = this.h.gain * (air.fog > 1 ? 0.8 : 1);
    const slim = clamp(W / H / 1.4, 0.3, 1);
    this.L = { a: torch(S.a, 1.45), b: torch(S.b, 1.45), c: torch(S.c, 1.4), d: torch(S.d, 1.25), hill: S.hills.map(c => torch(c, 1.35)), gold: torch(S.gold, 1.3), sun: torch('#ffc060', 1.4) };
    this.dress = dressOf([this.L.a, this.L.b, this.L.c, this.L.d]); this.hills = hillsOf(S.land, this.seed, W, H); this.kelp = kelpOf(this.seed + 3, W, H);
    if (fresh) {
      const add = (kin, n, o = () => ({})) => Array.from({ length: Math.round(n) }, (_, i) => this.animal(kin, { i, ...o(i) })), has = k => Math.ceil((S.who[k] || 0) * (k === 'fish' ? 1 : slim));
      this.pod = [...add('humpback', 1), ...(S.who.calf ? add('calf', 1) : []), ...add('whaleshark', slim > 0.7 ? has('whaleshark') : 0), ...add('orca', has('orca')), ...add('narwhal', has('narwhal')), ...add('manta', has('manta')), ...add('turtle', has('turtle')), ...add('dolphin', has('dolphin')), ...add('jelly', has('jelly')), ...add('fish', has('fish'))];
      const h = this.pod[0], shark = this.pod.find(a => a.kin === 'whaleshark'); if (shark) { h.deep = [0.24, 0.34]; shark.deep = [0.64, 0.72]; Object.assign(shark, { x: W * 0.86, y: this.deep(0.66), ty: this.deep(0.66), dir: -1, yaw: 0.25 - PI, tx: W * 0.05 }); }
      Object.assign(h, { x: W * 0.36, ty: this.deep(shark ? 0.3 : 0.42), y: this.deep(shark ? 0.3 : 0.42), dir: 1, yaw: -0.25, tx: W * 0.95, show: this.t + 1 }); for (const a of this.pod) if (a.kin === 'calf') Object.assign(a, { x: h.x - 0.3 * h.L, y: h.y + 0.2 * h.L, dir: 1, yaw: -0.25 });
      this.boats = Array.from({ length: S.who.boats || 1 }, (_, i) => ({ x: W * [0.745, 0.2, 0.33, 0.88][i], y: H * [0.012, 0.004, 0.001, 0.02][i], s: [42, 20, 14, 25][i], v: [1.4, 0.8, 0.5, 1][i] * (i % 2 ? 1 : -1), ph: i * 1.7, face: i % 2 ? -1 : 1, show: this.t + 1.3 + i * 0.4 }));
      this.leave(); this.doodles = []; this.songs = []; this.shoal = { x: W * 0.7, y: this.deep(0.45), tx: W * 0.3, ty: this.deep(0.4) };
    }
    const kind = air.rain ? 'rain' : air.snow ? 'snow' : air.dust ? 'dust' : S.petals ? 'petal' : null;
    this.fall = Array.from({ length: air.rain || air.snow || air.dust || (S.petals ? 22 : 0) }, () => this.faller(kind, true)); if (!this.motes.length) this.motes = Array.from({ length: 90 }, () => ({ x: r() * W, y: mix(this.yH + H * 0.03, H, r()), ph: r() * TAU, s: 2 + r() * 3.4, z: 0.3 + r() * 0.7, vx: 0, vy: 0 }));
    this.backdrop();
  }
  deep(q) { return mix(this.yH, this.H, q); }
  animal(kin, o = {}) {
    const { r, W } = this, K = KIN[kin], dir = r() < 0.5 ? 1 : -1, L = K.L * this.size * (kin === 'fish' ? 0.7 + r() * 0.7 : 0.92 + r() * 0.16);
    return { kin, kind: kin === 'calf' ? 'humpback' : kin, id: r() * 9, x: W * (r() < 0.4 ? 0.02 + 0.14 * r() : 0.62 + 0.34 * r()), y: this.deep(mix(K.deep[0], K.deep[1], r())), vx: 0, vy: 0, L, dir, yaw: dir > 0 ? -0.25 : 0.25 - PI, pitch: 0, roll: 0, phase: r() * TAU, power: 1, arch: 0, turn: 0, flare: 0, act: null, wait: 5 + r() * 12, tx: W * (dir > 0 ? 0.95 : 0.05), ty: this.deep(mix(K.deep[0], K.deep[1], r())), ph: r() * TAU, hue: r(), show: this.t + 1.6 + r() * 1.8, spin: 0, ...o };
  }
  faller(kind, any) { const { r, W, H, u, yH } = this, v = { rain: 760 + r() * 260, snow: 26 + r() * 34, dust: 6, petal: 20 + r() * 18 }[kind] * u; return { kind, x: (r() * 1.2 - 0.1) * W, y: any ? r() * H * 0.8 : -20, land: yH + H * (0.004 + r() ** 1.6 * 0.2), v, z: 0.4 + r() * 0.6, ph: r() * TAU }; }

  backdrop() {
    const { W, H, h, air, look, S } = this, r = rngOf(this.seed), P = new Pen(), grey = c => c.map((v, i) => mix(v, [0.12, 0.14, 0.2][i] * (this.night ? 0.35 : 2.2), air.cloud * 0.45)), warm = c => (air.warm ? c.map((v, i) => v * [1 + air.fog * 0.75, 1 + air.fog * 0.08, 1 - air.fog * 0.5][i] + [0.05, 0.03, 0.01][i] * (this.night ? 0.4 : 1)) : c); P.min = 0.5 / this.k;
    const stars = h.stars * (1 - air.cloud * 0.85) * (air.fog > 0.5 ? 0.4 : 1);
    if (stars > 0.02) {
      const tint = [[0.75, 0.88, 1.1], [1, 1, 1], [1.15, 0.95, 0.75], [0.6, 0.8, 1.25]];
      for (let i = 0; i < 1000 * clamp(W / H / 1.6, 0.4, 1.6); i++) { let x = r(), y = r() ** 1.25; if (i % 3 === 0) { const e = (r() + r() + r() - 1.5) * 0.3; x = clamp((W / H * 0.72 - (y * 0.56 - 0.2) * 0.77) / (W / H) + e, 0, 1); } const m = r() ** 7, k = (0.16 + m * 1.7) * stars * (1 - y ** 5), c = tint[r() * 4 | 0]; P.dot(x * W, y * this.yH * 0.96, (2.1 + m * 5.5) * max(this.u, 0.8), c[0] * k, c[1] * k, c[2] * k); if (m > 0.55) P.dot(x * W, y * this.yH * 0.96, 20 * this.u, c[0] * k * 0.12, c[1] * k * 0.16, c[2] * k * 0.24); }
    }
    this.twinkles = stars > 0.02 ? Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * this.yH * 0.75, ph: r() * TAU, s: 3 + r() * 4, k: stars })) : [];
    this.cam.backdrop({ yH: this.yH, milky: h.milky * (1 - air.cloud) * (air.fog > 0.5 ? 0.3 : 1), cloud: air.cloud, night: this.night ? 1 : 0, top: warm(grey(lightOf(h.sky[0]))), mid: warm(grey(lightOf(h.sky[1]))), low: warm(grey(lightOf(h.sky[2]))), sea: grey(lightOf(h.sea[0])), deep: grey(lightOf(h.sea[1])), glow: lightOf(h.glow).map(v => min(v, 2)), dust: torch(S.c, 0.34), sun: [W / 2, 0, 0, h.sun * (1 - air.cloud * 0.65)] }, P);
    const day = look.time === 'day'; this.fogCol = (air.warm ? lightOf(day ? '#d8b98c' : '#7a5a4c') : lightOf(h.sky[2]).map((v, i) => v * 0.6 + [0.06, 0.09, 0.14][i])).map(v => min(v, 1.6)); this.shaftCol = lightOf(h.shaft).map(v => min(v, 2)); this.tideCol = torch('#38ffd8', 0.9);
  }
  get halo() { return haloAt(this.look.time, clamp(this.look.u ?? 0.5, 0, 1), this.W, this.H, this.t); }

  /* ---------- your hand ---------- */

  stir(x, y) {
    const P = this.pointer, d = hypot(x - P.x, y - P.y); this.busy = 1.4; if (P.on > 0.05 && d < 3) return;
    if (P.on > 0.05) { this.trail.push({ x, y, t: this.t }); if (this.trail.length > 120) this.trail.shift(); const dx = clamp(x - P.x, -40, 40), dy = clamp(y - P.y, -40, 40); for (const m of this.motes) { const q = hypot(m.x - x, m.y - y); if (q < 90) { m.vx += dx * (1 - q / 90) * 3; m.vy += dy * (1 - q / 90) * 3; } } for (const s of this.kelp) if (abs(s.x - x) < 50 && y > this.H - s.h) s.push = clamp((s.push || 0) + dx * 0.012, -0.5, 0.5); }
    P.x = x; P.y = y; P.on = 1;
  }
  poke(x, y) {
    const { W, H, yH, r } = this, pan = x / W, T = this.t; this.busy = 4; let hit = null, best = 1;
    for (const a of this.pod) { if (T < a.show || a.gone) continue; const c = a.kind === 'jelly' ? 0.35 : 0.5, d = hypot((x - a.x) / (a.L * (a.kind === 'fish' ? 0.9 : c)), (y - a.y) / (a.L * (a.kind === 'fish' ? 0.7 : a.kind === 'jelly' ? 0.6 : 0.24))); if (d < best) { best = d; hit = a; } }
    if (hit) { this.touch(hit, pan); return; }
    for (const b of this.boats) if (hypot(x - b.x, y - this.boatY(b)) < b.s * this.size * 1.3) { b.kick = 1; b.v += (b.x > x ? 1 : -1) * 9; b.glow = 1; this.ripple(b.x, yH + H * 0.01, 1.4); for (let i = 0; i < 10; i++) this.drop(b.x + (r() - 0.5) * 50 * this.size, this.boatY(b) - 14 * this.size, (r() - 0.5) * 70, -60 - r() * 110, 1.1 + r(), 'c', 40); this.cue?.('tinkle', pan); return; }
    const [cx, cy, R] = this.halo, d = hypot(x - cx, y - cy); if (d < R * 1.1 && d > R * 0.9 && y < yH) { this.haloFlare = 1; for (let i = 0; i < 26; i++) { const g = Math.atan2(y - cy, x - cx) + (r() - 0.5) * 0.5, v = 60 + r() * 210; this.drop(cx + cos(g) * R, cy + sin(g) * R, cos(g) * v, sin(g) * v, 0.8 + r() * 1.1, this.night ? 'd' : 'sun', 50); } this.cue?.('tinkle', pan); return; }
    if (y > yH) {
      this.ripple(x, y, 1.2); this.cue?.('plop', pan); for (let i = 0; i < 6; i++) this.bubble(x + (r() - 0.5) * 24, y + r() * 14);
      const f = this.animal('fish', { x, y, show: T, L: (44 + r() * 26) * this.size, dir: r() < 0.5 ? 1 : -1, wild: 9 + r() * 6, flare: 1 }); f.yaw = f.dir > 0 ? -0.2 : 0.2 - PI; f.tx = f.dir > 0 ? W * 1.2 : -W * 0.2; f.ty = this.deep(0.25 + r() * 0.4); if (this.pod.length < 60) this.pod.push(f);
    } else { this.doodles.push({ x, y, t: 0, id: (this.nth = (this.nth ?? (r() * 5 | 0)) + 1) % 5, s: (46 + r() * 20) * this.size, a: r() * TAU }); if (this.doodles.length > 6) this.doodles.shift(); this.cue?.('mist', pan); }
  }
  touch(a, pan) {
    a.flare = 1; this.cue?.(VOICE[a.kin], pan); if (a.kind !== 'fish' && a.kind !== 'jelly') this.songs.push({ a, t: 0 });
    if (LEAP[a.kin] && !a.act) this.leap(a);
    else if (a.kind === 'manta' || a.kind === 'turtle' || a.kind === 'whaleshark') { if (a.spin <= 0) a.spin = a.kind === 'manta' ? 1 : 0.999; a.dash = 1; }
    else if (a.kind === 'jelly') { a.vy -= 60 * this.size; a.phase = PI / 2; for (let i = 0; i < 14; i++) this.bubble(a.x + (this.r() - 0.5) * a.L * 0.5, a.y); } else { a.dash = 1; a.ty = this.deep(0.2 + this.r() * 0.5); }
  }
  thunder() {
    this.flash = 1; const { W, yH, r } = this, x = W * (r() < 0.5 ? 0.04 + r() * 0.22 : 0.74 + r() * 0.22), one = (x0, y0, y1, w) => { const p = [[x0, y0]]; let X = x0; for (let y = y0; y < y1;) { y += (y1 - y0) / 13; X += (r() - 0.5) * w; p.push([X, min(y, y1)]); } return p; };
    const main = one(x, -10, yH, W * 0.035); this.bolt = { t: 0, paths: [[main, 1], ...[3, 5, 8].map(i => { const [a, b] = main[i]; return [one(a, b, b + yH * (0.12 + r() * 0.16), W * 0.014), 0.45]; })] };
    for (const a of this.pod) { a.flare = max(a.flare, 0.6); a.ty = this.deep(KIN[a.kin].deep[1]); a.dash = 0.6; }
  }

  /* ---------- light let go ---------- */

  drop(x, y, vx, vy, life, col = 'a', g = 420) { if (this.drops.length < 900) this.drops.push({ x, y, vx: vx * this.size, vy: vy * this.size, t: 0, life, col, g: g * this.size }); }
  bubble(x, y) { this.drop(x, y, (this.r() - 0.5) * 14, -24 - this.r() * 30, 1.4 + this.r() * 1.6, 'd', -12); }
  ripple(x, y, s = 1) { if (this.rings.length < 110) this.rings.push({ x, y: max(y, this.yH + 2), t: 0, s }); }
  splash(x, p, dir = 0) { const { r, yH } = this; for (let i = 0; i < 95 * p; i++) { const g = (r() + r() - 1) * 1.25, v = (150 + r() * 420) * p ** 0.55; this.drop(x + g * 60 * p * this.size, yH + r() * 6, sin(g) * v + dir * 70 * p, -cos(g) * v * (1 - abs(g) * 0.35), 1 + r() * 1.3, r() < 0.12 ? 'c' : r() < 0.5 ? 'a' : 'd'); } for (let i = 0; i < 3 + p * 3; i++) this.ripple(x + (r() - 0.5) * 70 * p, yH + this.H * 0.012 * (i + 1), 1.4 + p * (1 + i * 0.6)); for (let i = 0; i < 20 * p; i++) this.bubble(x + (r() - 0.5) * 120 * p * this.size, yH + 20 + r() * 70 * p); if (p > 0.7) for (const b of this.boats) b.kick = max(b.kick || 0, 1.2 * exp(-abs(b.x - x) / this.H)); }

  /* ---------- the animals ---------- */

  // up and out: an arc from where it is, higher when it will not cross the clock
  leap(a) {
    const [hi, len, dur] = LEAP[a.kin], dir = cos(a.yaw) > 0 ? 1 : -1, D = a.L * len, mid = a.x + dir * D / 2, clear = clamp((abs(mid - this.W / 2) / this.W - 0.12) * 7, 0.28, 1); a.dir = dir; a.act = { x0: a.x, y0: a.y, y1: this.deep(mix(...(a.deep || KIN[a.kin].deep), 0.6)), D: D * dir, top: this.yH - this.H * hi * clear, dur: dur * (0.8 + 0.2 * clear), t: 0, up: false, down: false, dir };
  }
  leaping(a, dt) {
    const A = a.act, K = a.kin, was = A.q || 0; A.t += dt; const e = A.t / A.dur; let q = e < 0.35 ? e * e / 0.35 * 0.62 + e * 0.2 : 0; if (e >= 0.35) q = 0.287 + (e - 0.35) * 1.097; A.q = q;
    const path = p => { const b = p < 0.5 ? A.y0 : A.y1; return b + (A.top - b) * sin(clamp(p, 0, 1) * PI) ** 1.15; }, x = A.x0 + A.D * q, y = path(q), dy = path(q + 0.02) - path(q - 0.02), want = clamp(Math.atan2(-dy, abs(A.D) * 0.04), -1.05, 1.15);
    a.pitch += (want - a.pitch) * min(1, dt * 6); a.arch += ((q > 0.42 ? 0.75 : -0.25) - a.arch) * min(1, dt * 3.5); a.vy = (y - a.y) / max(dt, 1e-3); a.x = x; a.y = y; a.yaw += near(A.dir > 0 ? -0.32 : 0.32 - PI, a.yaw) * min(1, dt * 4); a.power = 1.4;
    const roll = (K === 'humpback' || K === 'calf' ? 1.9 : 0.5) * ease((q - 0.3) / 0.4) * (1 - ease((q - 0.72) / 0.28)) * A.dir; a.roll += (roll - a.roll) * min(1, dt * 7); a.spread = 0.85 * ease((q - 0.25) / 0.2) * (1 - ease((q - 0.75) / 0.2));
    const head = y - sin(a.pitch) * a.L * 0.38, hx = x + cos(a.pitch) * A.dir * a.L * 0.36, p = clamp(a.L / 480, 0.16, 1.15); if (!A.up && head < this.yH) { A.up = true; this.splash(hx, p * 0.7, A.dir); if (p > 0.5) this.cue?.('wash', x / this.W, 0.6); } if (A.up && head < this.yH && a.y < this.yH + a.L * 0.2 && this.r() < dt * 60 * p) this.drop(a.x + (this.r() - 0.5) * a.L * 0.7, a.y + this.r() * a.L * 0.1, a.act.dir * 20, 10, 0.9 + this.r() * 0.5, this.r() < 0.5 ? 'a' : 'd');
    if (!A.down && was > 0.5 && head > this.yH) { A.down = true; this.splash(hx, p * 1.15, A.dir); }
    if (q >= 1) { a.act = null; a.vy *= 0.3; a.wait = 14 + this.r() * 18; a.ty = this.deep(mix(...(a.deep || KIN[K].deep), 0.7)); a.tx = A.dir > 0 ? this.W * 1.05 : -this.W * 0.05; }
  }

  live(a, dt) {
    const { W, H, yH, r, t, pointer: P } = this, K = KIN[a.kin]; a.flare *= exp(-dt * 1.6); a.dash = max(0, (a.dash || 0) - dt * 0.7); if (a.spin > 0) a.spin = max(0, a.spin - dt * (a.kind === 'manta' ? 0.75 : 0.5));
    a.phase += dt * K.beat * (0.75 + 0.25 * a.power + a.dash * 1.2);
    if (a.act) { this.leaping(a, dt); return; }
    a.power += (1 + a.dash * 0.5 - a.power) * min(1, dt * 2); a.spread = (a.spread || 0) * exp(-dt * 3); a.arch *= exp(-dt * 1.4);
    if (a.kind === 'jelly') {   // a pulse, then a glide
      const kick = max(0, cos(a.phase)); a.vy += (-kick * 34 * this.size + 11 * this.size + (a.y < yH + a.L * 0.55 ? 30 : a.y > this.deep(0.55) ? -26 : 0) * this.size - a.vy * 0.9) * dt; a.y += a.vy * dt; a.x += (sin(t * 0.13 + a.ph) * 9 + 3) * this.size * dt; if (a.x > W + a.L) a.x = -a.L; a.pitch = 0.16 * sin(t * 0.4 + a.ph); a.roll = 0.3 + 0.12 * sin(t * 0.31 + a.ph); a.trail = -0.12 * sin(t * 0.3 + a.ph); return;
    }
    // where it wants to go
    const mum = a.kin === 'calf' && this.pod.find(b => b.kin === 'humpback'), lead = a.kin === 'dolphin' && a.i > 0 && this.pod.find(b => b.kin === 'dolphin' && b.i === 0), curious = P.on > 0 && P.y > yH && (a.kin === 'calf' || a.kin === 'dolphin' || a.kin === 'turtle') && hypot(P.x - a.x, P.y - a.y) < H * 0.55; let v = K.v * a.L * (1 + a.dash * 1.3);
    if (a.kind === 'fish') { if (a.wild == null) { const S = this.shoal, g = t * (0.35 + a.hue * 0.3) + a.ph; a.tx = S.x + cos(g) * 105 * this.size * (0.5 + a.hue); a.ty = S.y + sin(g * 1.3) * 42 * this.size; v = clamp(hypot(a.tx - a.x, (a.ty - a.y)) * 0.9, 12 * this.size, 120 * this.size); } else if ((a.wild -= dt) < 0) { a.gone = (a.gone || 0) + dt; } if (P.on > 0 && hypot(P.x - a.x, P.y - a.y) < 70) { a.dash = 1; a.tx = a.x + (a.x - P.x) * 6; a.ty = clamp(a.y + (a.y - P.y) * 3, yH + 30, H * 0.9); v *= 2.2; } }
    else if (mum) { a.tx = mum.x + mum.dir * mum.L * (0.18 + 0.28 * sin(t * 0.17)); a.ty = mum.y + mum.L * (0.05 + 0.16 * sin(t * 0.23 + 1)); if (mum.act) a.ty = this.deep(0.45); v *= clamp(abs(a.tx - a.x) / (mum.L * 0.3), 0.55, 2.2); }
    else if (lead && !lead.act) { a.tx = lead.x - lead.dir * lead.L * (0.55 + a.i * 0.35) + lead.dir * W * 0.12; a.ty = lead.ty + (a.i % 2 ? 1 : -0.6) * a.L * 0.42; v *= clamp(1 + (abs(lead.x - a.x) / a.L - a.i * 0.6) * 0.35 * (lead.dir * (lead.x - a.x) > 0 ? 1 : -1), 0.6, 1.7); }
    else if (abs(a.tx - a.x) < a.L * 0.35 || (a.tx - a.x) * (a.x - W / 2) > 0 && abs(a.x - W / 2) > W * 0.56 + a.L * 0.2) { const right = a.x < W / 2; a.tx = W * (right ? 0.78 + r() * 0.3 : 0.22 - r() * 0.3); a.ty = this.deep(mix(...(a.deep || K.deep), r())); }
    if (a.kind !== 'fish') for (const b of this.pod) if (b !== a && b.kind !== 'fish' && !b.act && abs(b.x - a.x) < (a.L + b.L) * 0.42 && abs(b.y - a.y) < (a.L + b.L) * 0.17 && !(a.L > b.L * 1.5)) a.ty = clamp(a.ty + (a.y >= b.y ? 1 : -1) * 80 * this.size * dt, this.deep(0.14), this.deep(0.8));   // room for each other
    if (curious && !a.act) { a.tx = P.x; a.ty = P.y; if (hypot(P.x - a.x, P.y - a.y) < a.L * 0.7) v *= 0.5; }
    if (abs(a.tx - a.x) > a.L * 0.12) a.dir = a.tx > a.x ? 1 : -1;
    // turn toward you as it goes about, never away
    const slant = a.kind === 'fish' ? 0.15 : 0.3 + 0.1 * sin(t * 0.21 + a.ph), want = a.dir > 0 ? -slant : slant - PI, dy = want - a.yaw, rate = (a.kind === 'fish' ? 5 : a.kin === 'dolphin' ? 2.4 : a.kin === 'humpback' ? 0.55 : 1.1) * dt, by = clamp(dy * 1.4 * dt, -rate, rate); a.yaw += by; a.turn += (clamp(by / dt * -0.75, -0.7, 0.7) - a.turn) * min(1, dt * 2);
    const breath = a.kin === 'humpback' && a.blowing; if (breath) a.ty = yH + a.L * 0.1; const vy = clamp((a.ty - a.y) * 0.5, -v * 0.5, v * 0.5); a.vy += (vy - a.vy) * min(1, dt * (a.kind === 'fish' ? 4 : 1.1)); a.x += v * cos(a.yaw) * dt; a.y += a.vy * dt; if (a.kind !== 'fish') a.y = max(a.y, yH + a.L * 0.085);
    a.pitch += (clamp(Math.atan2(-a.vy, v) * 0.9 + 0.05 * sin(t * 0.4 + a.ph), -0.6, 0.6) - a.pitch) * min(1, dt * 1.8);
    const lean = (TILT[a.kin] ?? 0.12) * cos(a.yaw), spun = ease(1 - a.spin) * TAU * (a.spin > 0 ? 1 : 0); a.roll += (lean + 0.07 * sin(t * 0.33 + a.ph) - a.roll) * min(1, dt * 2.2); a.whirl = spun;
    // up for a breath, or right out of the water
    if (breath && a.y < yH + a.L * 0.16) { a.blowing += dt; if (a.blowing > 0.8 && a.blowing < 2.1 && a.hole) for (let i = 0; i < 4; i++) { const g = (r() - 0.5) * 0.5; this.drop(a.hole[0], min(a.hole[1], yH - 2), sin(g) * 130 + a.dir * 16, -(210 + r() * 170) * (1.9 - a.blowing * 0.7), 0.9 + r() * 0.7, r() < 0.15 ? 'c' : 'd', 330); } if (a.blowing > 2.6) { a.blowing = 0; a.ty = this.deep(a.deep ? 0.32 : 0.6); a.wait = 9 + r() * 10; } }
    else if (!breath && (a.wait -= dt) < 0 && a.kin === 'humpback') { a.wait = 12; a.blowing = 0.01; }
  }

  // when the time comes and it is well placed, somebody leaps; dolphins go in line
  timeToLeap() {
    const { W, r } = this, side = a => { const m = a.x + (cos(a.yaw) > 0 ? 1 : -1) * a.L * LEAP[a.kin][1] / 2; return abs(cos(a.yaw)) > 0.8 && m > W * 0.09 && m < W * 0.91 && (abs(m - W / 2) > W * 0.23 || W < this.H); }, list = this.pod.filter(a => LEAP[a.kin] && a.kin !== 'calf' && !a.act && !a.blowing && this.t > a.show + 3 && side(a)); if (!list.length) { this.nextLeap = 0.4; return; }
    const a = list.find(b => b.kin === 'humpback' && this.lastLeap !== 'humpback') || list[r() * list.length | 0]; this.lastLeap = a.kin; this.leap(a); if (a.kin === 'dolphin') this.pod.filter(b => b.kin === 'dolphin' && b !== a && !b.act).forEach((b, i) => { b.due = 0.28 * (i + 1); }); this.nextLeap = this.look.wx === 'storm' ? 16 + r() * 10 : 9 + r() * 11;
  }

  sight(id) {
    const c = { night: this.night, dark: this.look.time !== 'day', clear: this.air.cloud < 0.8 }, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)); if (!can.length) return;
    let pick = id && can.includes(id) ? id : null; if (!pick) { let left = can.filter(k => !this.seen.includes(k)); if (!left.length) { this.seen = []; left = can; } pick = left[Math.floor(this.r() * left.length)]; }
    this.seen.push(pick); this.rare = { id: pick, t: 0 }; SIGHTS[pick].make?.(this, this.rare); this.cue?.('ting', 0.5);
  }
  leave() { this.rare = null; this.nextRare = 180 + this.r() * 300; }
  boatY(b) { return this.yH + b.y + wave(this, b.x) * 1.6 + sin(this.t * 1.1 + b.ph) * this.H * 0.002 * (1 + this.rough * 3); }

  step(dt) {
    const t = (this.t += dt), { r, W, H, yH, u, air } = this; this.flash *= exp(-dt * 4.5); this.haloFlare *= exp(-dt * 1.1); this.busy -= dt; this.pointer.on = max(0, this.pointer.on - dt / 1.6); this.rough += (air.rough - this.rough) * min(1, dt * 0.6); this.tide += ((this.rare?.id === 'tide' ? 1 : 0) - this.tide) * min(1, dt * 0.7);
    if (this.bolt && (this.bolt.t += dt) > 0.7) this.bolt = null;
    for (const a of this.pod) { if (a.due > 0 && (a.due -= dt) <= 0 && !a.act) this.leap(a); if (t >= a.show) this.live(a, dt); } this.pod = this.pod.filter(a => !(a.gone > 1));
    const S = this.shoal; if (S) { const d = hypot(S.tx - S.x, S.ty - S.y); if (d < 30) { S.tx = W * (0.1 + r() * 0.8); S.ty = this.deep(0.22 + r() * 0.4); } else { S.x += (S.tx - S.x) / d * 30 * this.size * dt; S.y += (S.ty - S.y) / d * 30 * this.size * dt; } }
    if ((this.nextLeap -= dt) < 0) this.timeToLeap();
    for (const b of this.boats) { b.v += (Math.sign(b.v || 1) * 1.2 - b.v) * dt * 0.4; b.x += b.v * dt * u; if (b.x > W * 0.94) b.v = -abs(b.v); if (b.x < W * 0.06) b.v = abs(b.v); b.kick = (b.kick || 0) * exp(-dt * 0.9); b.glow = (b.glow || 0) * exp(-dt * 1.2); }
    for (const d of this.drops) { d.px = d.x; d.py = d.y; d.t += dt; d.vy += d.g * dt; d.vx *= 1 - dt * 0.5; d.x += d.vx * dt; d.y += d.vy * dt; if (d.g > 100 && d.vy > 0 && d.y > yH + 3) { d.t = 9; if (r() < 0.12) this.ripple(d.x, yH + r() * H * 0.03, 0.5); } if (d.g < 0 && d.y < yH + 2) d.t = 9; } this.drops = this.drops.filter(d => d.t < d.life);
    for (const q of this.rings) q.t += dt / (0.7 + q.s * 0.5); this.rings = this.rings.filter(q => q.t < 1); for (const s of this.songs) s.t += dt / 2.8; this.songs = this.songs.filter(s => s.t < 1); for (const d of this.doodles) d.t += dt; this.doodles = this.doodles.filter(d => d.t < 4.2); this.trail = this.trail.filter(p => t - p.t < 1.3);
    const wind = 0.3 + this.rough; for (const f of this.fall) { if (f.kind === 'rain') { f.y += f.v * f.z * dt; f.x += wind * 130 * u * f.z * dt; if (f.y > f.land) { if (r() < 0.55) this.ripple(f.x, f.land, 0.35); Object.assign(f, this.faller('rain')); } } else { f.y += f.v * f.z * dt + (f.kind === 'dust' ? sin(t + f.ph) * 6 * dt : 0); f.x += (sin(t * 0.7 + f.ph) * 16 + wind * (f.kind === 'dust' ? 210 : 26)) * u * f.z * dt; if (f.y > f.land || f.x > W * 1.12) Object.assign(f, this.faller(f.kind), f.kind === 'dust' ? { x: -20, y: r() * yH } : {}); } }
    for (const m of this.motes) { m.vx *= exp(-dt * 1.6); m.vy *= exp(-dt * 1.6); m.x += (sin(t * 0.2 + m.ph) * 5 + 3 + m.vx) * dt; m.y += (cos(t * 0.27 + m.ph) * 4 - 2 + m.vy) * dt; if (m.x > W + 5) m.x = -5; if (m.x < -6) m.x = W; if (m.y < yH + 8) m.y = H; if (m.y > H + 5) m.y = yH + 10; } for (const s of this.kelp) if (s.push) s.push *= exp(-dt * 1.3);
    if ((this.nextGulls -= dt) < 0) { this.nextGulls = 28 + r() * 40; if (!this.night && !air.rain) { const d = r() < 0.5 ? 1 : -1; this.gulls = Array.from({ length: 3 + r() * 4 | 0 }, (_, i) => ({ x: (d > 0 ? -40 : W + 40) - d * i * (34 + r() * 26), y: H * (0.13 + r() * 0.12), d, ph: r() * TAU, s: 13 + r() * 7 })); } } for (const b of this.gulls) b.x += b.d * 46 * u * dt; this.gulls = this.gulls.filter(b => b.x > -W * 0.4 && b.x < W * 1.4);
    if (this.rare) { const R = SIGHTS[this.rare.id]; this.rare.t += dt; const q = this.rare.t / R.len; if (q >= 1) this.leave(); else R.step?.(this, this.rare, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
  }

  /* ---------- one exposure ---------- */

  beast(a, o = {}, dress = this.dress) { const q = clamp((this.t - a.show) / (a.kind === 'fish' ? 0.8 : 2.4), 0, 1); if (q <= 0) return; const gone = 1 - (a.gone || 0); this.pen.tip = 0.2; paint(this.pen, { ...a, roll: a.roll + (a.whirl || 0), drawn: q, gain: (a.kind === 'fish' ? 0.75 : a.kind === 'jelly' ? 0.72 : 0.82) * this.gain * gone * (1 + a.flare * 1.6), ...o }, dress, this.t); this.pen.tip = 1; }   // a body is many strokes at once: no sparks at their ends

  render() {
    if (!this.L) return; const { pen, t, W, H, yH, u, L, air, S } = this, { X, Y, C } = pen, T = t - this.born, draw = (from, len) => clamp((T - from) / len, 0, 1), k = this.gain; pen.clear();
    if (S.aurora && this.night && air.cloud < 0.8) drawAurora(pen, this, 0.75 * draw(1.2, 3));
    for (const s of this.twinkles) { const q = max(0, sin(t * 0.9 + s.ph * 3)) ** 3 * s.k; pen.dot(s.x, s.y, s.s * 1.7 * this.fine, q, q * 1.05, q * 1.2); }
    const m = this.look.moon || { lit: 1, waxing: true }, k0 = (1 - air.cloud * 0.4) * (air.fog > 1 ? 0.6 : 1), sweep = 1 - (1 - clamp((T - 0.8) / 2, 0, 1)) ** 2.2;
    if (this.night) drawMoon(pen, this, sweep, k0, this.haloFlare, m.lit, m.waxing !== !!this.look.south); else drawSun(pen, this, sweep, k0, this.haloFlare);
    const rare = this.rare && SIGHTS[this.rare.id], rq = rare ? this.rare.t / rare.len : 0; rare?.back?.(this, pen, this.rare, rq);
    drawHills(pen, this.hills, this, draw(0.2, 2.6)); drawSwell(pen, this, draw(0, 1.8)); drawKelp(pen, this.kelp, this, draw(0.9, 2.2));
    for (const b of this.gulls) bird(pen, b.x, b.y + sin(t * 0.6 + b.ph) * 8 * u, b.s * this.size, t * 5.4 + b.ph, L.d, 1.2 * k, b.d);
    for (const o of this.motes) { const q = o.z * (0.25 + 0.4 * max(0, sin(t * 0.8 + o.ph))) * (1 + this.tide * 3) * k * draw(1.5, 2), c = this.tide > 0.3 ? this.tideCol : L.d; pen.dot(o.x, o.y, o.s * 1.5 * this.fine, c[0] * q, c[1] * q, c[2] * q); }
    for (const a of this.pod) this.beast(a);
    for (const s of this.songs) { const a = s.a, f = cos(a.yaw) > 0 ? 1 : -1, x = a.x + f * a.L * 0.4 * abs(cos(a.pitch)), y = a.y - sin(a.pitch) * a.L * 0.4; for (let j = 0; j < 4; j++) { const q = s.t * 1.45 - j * 0.13; if (q <= 0 || q >= 1) continue; const R = (0.06 + q * 0.55) * max(a.L, 200 * this.size), n = 25; for (let i = 0; i < n; i++) { const g = (i / (n - 1) - 0.5) * 1.5 - a.pitch * f * f, e = (1 - q) * sin(i / (n - 1) * PI) * 0.75; X[i] = x + cos(g) * R * f; Y[i] = y + sin(g) * R; for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(L.a[c], L.c[c], j / 3) * e; } pen.stroke(n, 1.3 * this.fine); } }
    for (const b of this.boats) { const q = clamp((t - b.show) / 1.6, 0, 1); if (q > 0) drawBoat(pen, b.x, this.boatY(b), b.s * this.size, sin(t * 0.9 + b.ph) * (0.035 + this.rough * 0.09) + sin(t * 5.5) * 0.3 * (b.kick || 0), (0.92 + 0.06 * sin(t * 2.3 + b.ph) + (b.glow || 0) * 0.9) * (this.look.time === 'day' ? 1.15 : 1), b.face, q); }
    for (const q of this.rings) { const n = 33, e = q.t, R = (6 + 62 * q.s * e ** 0.7) * u, flat = 0.13 + 0.45 * clamp((q.y - yH) / (H - yH), 0, 1), g = (1 - e) ** 1.4 * 0.75 * k * min(1, 0.4 + q.s * 0.5); for (let i = 0; i < n; i++) { const w = i / (n - 1) * TAU; X[i] = q.x + cos(w) * R; Y[i] = max(yH, q.y + sin(w) * R * flat); for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(L.a[c], L.d[c], 0.3) * g; } pen.stroke(n, 1.1 * this.fine); }
    for (const d of this.drops) { if (d.px == null) continue; const e = 1 - d.t / d.life, c = L[d.col]; if (d.g < 0) pen.dot(d.x, d.y, 5 * this.fine, c[0] * e * 0.7, c[1] * e * 0.7, c[2] * e * 0.7); else pen.dash(d.x - d.vx * 0.035, d.y - d.vy * 0.035, d.x, d.y, 1.15 * this.fine, c, 0, e * 1.1 * k); }
    for (const f of this.fall) {
      if (f.kind === 'rain') pen.dash(f.x - 0.02 * 130 * u * f.z, f.y - 34 * u * f.z, f.x, f.y, 0.9 * this.fine, L.d, 0, 0.55 * f.z * k); else if (f.kind === 'snow') pen.glow(f.x, f.y, (5 + f.z * 6) * this.fine, L.d, 0.75 * f.z * k); else if (f.kind === 'dust') pen.dash(f.x - 14 * u * f.z, f.y, f.x, f.y, 0.9 * this.fine, L.c, 0, 0.5 * f.z);
      else { const g = t * 1.4 + f.ph, l = (6 + 4 * f.z) * u, w = cos(g * 1.3), c = this.petal || (this.petal = {}), col = c[S.petals] || (c[S.petals] = torch(S.petals, 1.3)); for (let i = 0; i < 9; i++) { const q = i / 8 * TAU, px = cos(q) * l, py = sin(q) * l * 0.5 * w * (1 + 0.3 * cos(q)); X[i] = f.x + px * cos(g) - py * sin(g); Y[i] = f.y + px * sin(g) + py * cos(g); for (let j = 0; j < 3; j++) C[i * 3 + j] = col[j] * 0.75 * k; } pen.stroke(9, 1.1 * this.fine); }
    }
    rare?.draw?.(this, pen, this.rare, rq);
    for (const d of this.doodles) this.doodle(d);
    if (this.trail.length > 1) { const p = this.trail, n = p.length; for (let i = 0; i < n; i++) { X[i] = p[i].x; Y[i] = p[i].y; const e = (1 - (t - p[i].t) / 1.3) ** 1.5 * 1.1, w = 0.5 + 0.5 * sin(i * 0.12 + p[i].t * 2); for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(L.a[c], L.c[c], w) * e; } pen.stroke(n, 1.8 * this.fine); const z = p[n - 1]; pen.glow(z.x, z.y, 34 * this.fine, L.d, 0.6 * this.pointer.on); }
    if (this.bolt) { const e = this.bolt.t, g = e < 0.12 || (e > 0.2 && e < 0.3) ? 1 : exp(-(e - 0.1) * 6); for (const [p, w] of this.bolt.paths) { p.forEach(([x, y], i) => { X[i] = x; Y[i] = y; C[i * 3] = 2.6 * g * w; C[i * 3 + 1] = 2.8 * g * w; C[i * 3 + 2] = 3.4 * g * w; }); pen.stroke(p.length, 2.6 * w * this.fine); } }
    // the trail lasts as long whatever the frame rate
    this.cam.expose(pen, exp(-(this.dt || 1 / 40) / 0.24), { yH, t, rough: this.rough, shafts: this.h.shafts * (1 - air.cloud * 0.7), flash: this.flash * 0.55, fog: air.fog * draw(0, 2), tide: this.tide, fogCol: this.fogCol, shaftCol: this.shaftCol, tideCol: this.tideCol, sun: [W / 2, 0, 0, 1], ptr: [this.pointer.x, this.pointer.y, this.pointer.y > yH ? this.pointer.on : 0] });
  }

  // what the torch writes on the sky: a rosette, a spiral, a star, a wave, a fish
  doodle(d) {
    const { pen, L } = this, { X, Y, C } = pen, n = 180, s = d.s, out = clamp((4.2 - d.t) / 1.8, 0, 1) ** 1.5, A = cos(d.a), B = sin(d.a);
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), g = q * TAU; let x, y;
      if (d.id === 0) { const r = cos(g * 5) * 0.25 + 0.75; x = cos(g * 2) * r; y = sin(g * 2) * r; } else if (d.id === 1) { x = cos(g * 4) * q; y = sin(g * 4) * q; } else if (d.id === 2) { const e = q * 5, j = e | 0, f = e - j, p = m => [cos(m * 2 * TAU / 5 - PI / 2), sin(m * 2 * TAU / 5 - PI / 2)], [a, b] = [p(j), p(j + 1)]; x = mix(a[0], b[0], f); y = mix(a[1], b[1], f); } else if (d.id === 3) { x = sin(g * 3) * 0.95; y = sin(g * 4 + 0.6) * 0.95; } else { x = cos(g + 0.6) - sin(g + 0.6) ** 2 * 0.5; y = sin(g + 0.6) * cos(g + 0.6) * 0.95; }
      const up = d.id === 4 || d.id === 2; X[i] = d.x + (up ? x : x * A - y * B) * s; Y[i] = d.y + (up ? y : x * B + y * A) * s; const w = 0.5 + 0.5 * sin(q * 7 + d.a); for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(L.a[c], L.c[c], w) * 1.15 * out;
    }
    pen.stroke(n, 1.8 * this.fine, ease(d.t / 1.5) || 0.001);
  }

  start() {
    this.running = true; if (this.raf || document.hidden) return; this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop); const brisk = !this.gentle && (this.busy > 0 || this.t - this.born < 4 || this.pod.some(a => a.act)), dt = (now - this.last) / 1000; if (dt < (brisk ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)) return;
      this.last = now; this.slow = dt > 1 / 24 ? this.slow + 1 : max(0, this.slow - 1); if (this.slow > 24 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.dt = min(dt, 0.05); this.step(this.dt); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): everything drawn, the whale in the open. */
  renderStill() { this.born = this.t - 20; for (const a of [...this.pod, ...this.boats]) a.show = min(a.show, this.t - 6); const l = this.nextLeap; this.nextLeap = 99; for (let i = 0; i < 60; i++) this.step(1 / 30); this.nextLeap = l; this.render(); }

  destroy() {
    this.running = false; this.stop(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.removeEventListener('visibilitychange', this.onVis);
    this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.cam.free();
  }
}
