// Rangoli village: a courtyard seen from a rooftop, with a great powder rangoli on its red floor, open in the middle for
// the clock. When the tab opens it is laid ring by ring; every minute one ring is laid again in other powders, by the
// women who kneel round it. Round it the village lives: houses with tiled roofs, a great tree with a swing, a well,
// fields, animals, and people who draw water, chase, talk, shelter, light lamps and dance in a ring.
//
// The season changes the floor, the powders, the petals, the tree and the crop (palettes.js); the hour and the weather the
// light (light.js); India's festivals come on their real days. mandala.js draws the powders, shapes.js holds the turned
// parts everything is built of, village.js what stands, folk.js and beasts.js whoever moves, life.js what they do, sights.js
// the rare things, and kiln.js makes the picture (WebGL 2). This file is what happens.

import { parrot } from './beasts.js';
import { Kiln, LAMPS, PUSH } from './kiln.js';
import { cast, rehearse } from './life.js';
import { lightOf, lin } from './light.js';
import { layWheel, posy, R, RINGS, SPAN } from './mandala.js';
import { dress, P as POWDER } from './palettes.js';
import { SIGHTS } from './sights.js';
import { abs, bone, clamp, cos, floor, Heap, hypot, ID, lerp, max, min, move, near, PI, rngOf, sin, size, SKIN as K, TAU, turnX, turnY, turnZ } from './shapes.js';
import { PLACE, village, YARD } from './village.js';

const NRING = RINGS.length - 1, TILT = 0.69, LENS = Math.tan(0.215), FSPAN = YARD * 2 + 0.3, WARM = ['summer', 'hot', 'monsoon', 'spring', 'postmonsoon'];
const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details');
const sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return g; };

export class Rangoli {
  static supported() { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, seed?: number}} opts */
  constructor(canvas, { interactive = true, seed = (Date.now() ^ Math.random() * 1e9) >>> 0 } = {}) {
    this.canvas = canvas; this.kiln = new Kiln(canvas); this.seed = seed; this.r = rngOf(seed); this.live = new Heap();
    this.set = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false, festival: null };
    this.t = this.r() * 40; this.raf = 0; this.last = 0; this.budget = 2.8e6; this.slow = 0; this.seen = 0; this.hurry = 1; this.tempo = 1.9; this.spin = 0;
    this.laid = Array.from({ length: NRING }, (_, i) => -0.15 - i * 0.42); this.shifts = Array(NRING).fill(0); this.hands = 12; this.queue = []; this.minute = 38; this.work = null;
    this.bits = []; this.posies = []; this.stains = []; this.birds = []; this.nextBirds = 3; this.shake = 0; this.pointer = null; this.pushes = new Float32Array(PUSH * PUSH * 3); this.pushed = 0; this.flash = 0; this.bucket = 0; this.boom = 1.2; this.flares = []; this.people = [];
    this.nextRare = this.r() < 1 / 12 ? 6 + this.r() * 8 : 180 + this.r() * 300;
    const spot = (e, f) => { const q = canvas.getBoundingClientRect(); f(e.clientX - q.left, e.clientY - q.top); };
    this.onMove = e => spot(e, (x, y) => this.stir(x, y)); this.onDown = e => { if (!calm(e) && !e.button) spot(e, (x, y) => this.poke(x, y)); }; this.onVis = () => (document.hidden ? this.pause() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.pause(); }; this.onBack = () => { this.kiln.setup(); this.key = this.powders = null; this.arrange(); if (this.running) this.start(); else this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    this.resize();
  }

  /* ---------- the view ---------- */

  resize() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = max(2, Math.round(w * k)), ch = max(2, Math.round(h * k)); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    // looking down at the courtyard, its middle where the clock is; far enough back that the rangoli fits
    this.w = w; this.h = h; const a = w / h, u = min(0.1, 0.092 * a), D = 1 / (2 * LENS * u), s = sin(TILT), c = cos(TILT); this.unit = u * h; this.eye = [0, D * s, D * c]; this.half = a / 2 / u / 1.12;
    const n = D * 0.45, f = D * 2.6, zz = (f + n) / (f - n), zw = -2 * f * n / (f - n), up = [0, c, -s], fw = [0, -s, -c], SHIFT = 0.2, ty = -(up[1] * this.eye[1] + up[2] * this.eye[2]), tw = -(fw[1] * this.eye[1] + fw[2] * this.eye[2]);
    this.vp = [1 / (LENS * a), 0, 0, 0, 0, up[1] / LENS + SHIFT * fw[1], zz * fw[1], fw[1], 0, up[2] / LENS + SHIFT * fw[2], zz * fw[2], fw[2], 0, ty / LENS + SHIFT * tw, zz * tw + zw, tw]; this.arrange(); this.aim();
  }
  /** Where a place in the courtyard is on the page, in CSS pixels. */
  page(x, y, z) { const m = this.vp, w = m[7] * y + m[11] * z + m[15]; return [(m[0] * x / w * 0.5 + 0.5) * this.w, (0.5 - (m[5] * y + m[9] * z + m[13]) / w * 0.5) * this.h, w]; }
  /** The place on the floor under a point of the page. */
  under(px, py) { const X = px / this.w * 2 - 1, Y = 1 - py / this.h * 2, m = this.vp, z = (Y * m[15] - m[13]) / (m[9] - Y * m[11]), w = m[11] * z + m[15]; return [X * w / m[0], z]; }
  pan(o) { return clamp(this.page(o.x, 0, o.z)[0] / this.w); }
  /** Point the shadow map along the light. */
  aim() {
    const d = this.light.dir, X = max(12.5, this.half + 3), Z = 26, l = hypot(d[0], d[2]) || 1, r = [d[2] / l, 0, -d[0] / l], u = [d[1] * r[2], d[2] * r[0] - d[0] * r[2], -d[1] * r[0]]; if (u[1] < 0) for (let i = 0; i < 3; i++) u[i] *= -1;
    this.sm = [r[0] / X, u[0] / X, -d[0] / Z, 0, 0, u[1] / X, -d[1] / Z, 0, r[2] / X, u[2] / X, -d[2] / Z, 0, 0, 0, 0, 1];
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean, festival?: string|null}} look */
  setLook(look) { Object.assign(this.set, look); this.arrange(); if (!this.raf) this.render(); }
  arrange() {
    this.look = dress(this.set); const L = this.look; this.light = lightOf({ ...this.set, white: L.white }); if (this.sm) this.aim(); if (!this.begun || !this.now) this.now = { stone: lin(L.floor), light: this.light };
    const key = [L.time, L.wx, L.season, L.festival].join(); if (key === this.key) return; const first = !this.begun, powders = L.rings.join() + L.flower + L.inner; this.key = key;
    if (powders !== this.powders) { this.wheel = this.wheel || sheet(2048); if (!first && this.powders) { this.kiln.swap(); this.laid = this.laid.map((_, i) => -0.1 - i * 0.3); this.hands = 12; this.work = null; this.queue = []; } this.powders = powders; layWheel(this.wheel, L, this.shifts); this.kiln.set('now', this.wheel.canvas); }
    const h = new Heap(); this.place = village(h, L); this.kiln.load('still', h, true); this.border(); this.stains = [];
    const r = rngOf(this.seed + 7); this.people = cast(L, r); rehearse(this); const c = this.cue; this.cue = null; for (const p of this.people) p.tick(this, 0.001); this.cue = c; if (L.festival === 'holi') for (let i = 0; i < 26; i++) { const a = r() * TAU, q = 5.6 + r() * 1.9; this.stain(sin(a) * q, cos(a) * q, ['pink', 'yellow', 'sky', 'green', 'violet', 'orange'][i % 6], 1); }
    if (this.rare && !SIGHTS[this.rare.id].when(this)) this.leave(); this.birds = L.dark ? [] : this.birds; this.sheetOld = true;
  }
  /** The line of rice flour round the courtyard's edge, which stays; open at the front, where the page's words are. */
  border() {
    const g = this.edge = this.edge || sheet(1536), n = g.canvas.width, k = n / FSPAN, L = this.look, m = 66; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.setTransform(k, 0, 0, k, n / 2, n / 2); const chalk = POWDER.chalk, q = 7.85, gap = 1.1;
    g.strokeStyle = chalk; g.lineWidth = 0.035; for (const r of [q - 0.16, q + 0.2]) { g.beginPath(); g.arc(0, 0, r, PI * 0.5 + gap, PI * 2.5 - gap); g.stroke(); }
    for (let i = 0; i < m; i++) { const a = i / m * TAU; if (abs(a - PI) < gap) continue; g.save(); g.rotate(a); g.translate(0, -q); g.fillStyle = POWDER[L.rings[i % 2 ? 0 : 2]]; g.beginPath(); g.moveTo(-0.3, 0.13); g.quadraticCurveTo(-0.13, -0.02, 0, -0.17); g.quadraticCurveTo(0.13, -0.02, 0.3, 0.13); g.fill(); g.strokeStyle = chalk; g.lineWidth = 0.026; g.stroke(); g.fillStyle = chalk; g.beginPath(); g.arc(0, 0.04, 0.036, 0, TAU); g.fill(); g.beginPath(); g.arc(0.36, -0.1, 0.034, 0, TAU); g.fill(); g.restore(); }
  }
  /** Everything laid by hand since: the flowers you clicked, and Holi's colours. */
  floorSheet() {
    const g = this.floor = this.floor || sheet(1536), n = g.canvas.width, k = n / FSPAN; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.drawImage(this.edge.canvas, 0, 0); g.setTransform(k, 0, 0, k, n / 2, n / 2);
    for (const s of this.stains) { const r = rngOf(s.seed); g.fillStyle = POWDER[s.c]; for (let i = 0; i < 40; i++) { const a = r() * TAU, d = r() ** 1.5 * s.s * s.t; g.globalAlpha = 0.45 + r() * 0.5; g.beginPath(); g.arc(s.x + cos(a) * d, s.z + sin(a) * d, (0.02 + r() * 0.12) * (1.15 - d / s.s * 0.8), 0, TAU); g.fill(); } } g.globalAlpha = 1;
    for (const p of this.posies) { g.globalAlpha = clamp((26 - p.t) / 3); posy(g, p.x, p.z, p.r, p.c, p.n, clamp(p.t / 2.2)); } g.globalAlpha = 1; this.kiln.set('floor', g.canvas);
  }

  /* ---------- the great rangoli ---------- */

  /** Lay a ring again in the next powders: one of the three outer ones if none is named. */
  relay(i = 3 + floor(this.r() * 3)) { if (!this.queue.includes(i) && this.queue.length < 4) this.queue.push(i); }
  laying(dt) {
    let busy = false; if (!this.work) for (let i = 0; i < NRING; i++) if (this.laid[i] < 1) { this.laid[i] += dt / 1.5; busy = true; if (this.laid[i] > 0 && this.laid[i] < 1) for (let k = 0; k < 2; k++) if (this.r() < dt * 26) { const a = (floor(this.r() * 12) - 0.5 + this.laid[i]) / 12 * TAU, d = lerp(RINGS[i], RINGS[i + 1], this.r()) * R; this.bits.push({ kind: 'dot', x: sin(a) * d, y: 0.5 + this.r() * 0.5, z: cos(a) * d, vx: 0, vy: -1, vz: 0, g: -6, t: 0, life: 0.5, s: 0.02, c: this.look.rings[floor(this.r() * 6)] }); } }
    const w = this.work; if (w) { busy = true; w.wait += dt; const hands = this.people.filter(p => p.job === 'layer'); if (!w.on && (!hands.length || hands.every(p => p.ready) || w.wait > 9)) w.on = true; if (w.on) { w.q += dt / (hands.length && !w.fast ? 11 : 2.2); this.laid[w.i] = w.q; if (w.q >= 1) { this.laid[w.i] = 1; this.work = null; for (const p of hands) p.ready = false; } } }
    if (busy) return; if (this.queue.length) { const i = this.queue.shift(), hands = this.people.some(p => p.job === 'layer') && i > 2; this.kiln.swap(); this.shifts[i] = (this.shifts[i] + 1 + floor(this.r() * 4)) % 6; layWheel(this.wheel, this.look, this.shifts); this.kiln.set('now', this.wheel.canvas); this.laid.fill(1); this.laid[i] = 0; this.hands = hands ? 4 : 12; this.work = { i, r: min(RINGS[i + 1], 1.1) * R, q: 0, on: !hands, wait: 0, fast: !hands }; } else if ((this.minute += dt) > 60) { this.minute = 0; this.relay(); }
  }

  /* ---------- what the villagers use ---------- */

  puff(x, y, z, n, cols, up = 2, [vx, vz] = [0, 0], wide = 1, g = -3.2) { if (this.bits.length > 1100) return; for (let i = 0; i < n; i++) { const a = this.r() * TAU, v = this.r() * 1.1 * wide; this.bits.push({ kind: 'dot', x, y, z, vx: vx * (0.6 + this.r() * 0.6) + cos(a) * v, vy: up * (0.4 + this.r() * 0.8), vz: vz * (0.6 + this.r() * 0.6) + sin(a) * v, g, drag: 1.5, t: 0, life: 1 + this.r() * 1.1, s: 0.016 + this.r() ** 3 * 0.07, c: cols[floor(this.r() * cols.length)] }); } }
  sprinkle(p, c, a) { this.bits.push({ kind: 'dot', x: p[0] - sin(a) * 0.06 + (this.r() - 0.5) * 0.05, y: p[1], z: p[2] - cos(a) * 0.06 + (this.r() - 0.5) * 0.05, vx: -sin(a) * 0.5, vy: 0, vz: -cos(a) * 0.5, g: -7, t: 0, life: 0.42, s: 0.016, c }); }
  stain(x, z, c, now) { if (hypot(x, z) > YARD - 0.4) return; this.stains.push({ x, z, c, s: 0.35 + this.r() * 0.6, t: now ? 1 : 0, seed: this.r() * 1e6 | 0 }); if (this.stains.length > 46) this.stains.shift(); this.sheetOld = true; }
  splash(x, z) { this.puff(x, 0.05, z, 16, ['sky', 'cloud', 'aqua'], 2.2, [0, 0], 1.2, -8); }
  ember(x, y, z) { this.bits.push({ kind: 'ember', x, y, z, vx: (this.r() - 0.5) * 0.4, vy: 0.8 + this.r() * 0.8, vz: (this.r() - 0.5) * 0.3, g: 0, t: 0, life: 1.4 + this.r(), s: 0.02 + this.r() * 0.018, c: 'marigold' }); }
  petal(x, y, z, c, s = 1) { this.bits.push({ kind: 'petal', x, y, z, vx: 0, vy: -0.9 - this.r() * 0.5, vz: 0, g: 0, t: 0, life: 14, s: (0.1 + this.r() * 0.05) * s, c, a: this.r() * 6, w: 1 + this.r() * 2.4, floor: 0.015 + this.r() * 0.02 }); }
  /** A light that lasts one frame. */
  lamp(x, y, z, reach, a = 1, col) { this.lamps.push([x, y, z, reach, a, col]); }
  scare(o) { for (const p of this.people) { if (p.d) { if (!p.still && hypot(p.x - o.x, p.z - o.z) < 5) { p.glad = 1; p.hop(2.6); } } else p.hop(1.6); } this.flock(PLACE.tree[0], 3.5, 0, 6); }
  flock(x, y, z, n) { for (let i = 0; i < n; i++) { const a = this.r() * TAU; this.birds.push({ x: x + (this.r() - 0.5) * 2, y, z: z + (this.r() - 0.5) * 2, a, w: (this.r() - 0.5) * 0.5, v: 2.6 + this.r(), vy: 0.7 + this.r() * 0.5, p: this.r() * 6 }); } this.cue?.('flutter', this.pan({ x, z })); }
  drop(n) { const L = this.look; for (let i = 0; i < n; i++) { const p = this.place.tips[floor(this.r() * this.place.tips.length)] || [8, 3, 0], q = () => (this.r() - 0.5) * 1.7; if (L.white) this.puff(p[0] + q(), p[1] + 0.4, p[2] + q(), 3, ['snow'], 0.2); else if (L.bears === 'mango' && n > 3 && i < 3) this.bits.push({ kind: 'mango', x: p[0] + q(), y: p[1], z: p[2] + 0.6, vx: (this.r() - 0.7) * 1.2, vy: 0, vz: 0.5 + this.r(), g: -8, bounce: 0.35, t: 0, life: 8, s: 0.11, floor: 0.1, c: 'marigold' }); else this.petal(p[0] + q(), p[1] + 0.2, p[2] + q(), L.fall ? L.fall[floor(this.r() * L.fall.length)] : L.tree[1 + i % 2], 1.3); } }

  /* ---------- the pointer ---------- */

  stir(px, py) {
    const [x, z] = this.under(px, py), o = this.pointer; this.pointer = { x, z, age: 0 }; if (!o || !this.running || hypot(x, z) > 6.6) return; const dx = clamp(x - o.x, -0.6, 0.6), dz = clamp(z - o.z, -0.6, 0.6), v = hypot(dx, dz); if (v < 0.01) return;
    const cx = (x / 13 + 0.5) * PUSH, cz = (z / 13 + 0.5) * PUSH, W = 2.4; for (let j = max(0, floor(cz - W)); j <= min(PUSH - 1, cz + W); j++) for (let i = max(0, floor(cx - W)); i <= min(PUSH - 1, cx + W); i++) { const w = max(0, 1 - hypot(i + 0.5 - cx, j + 0.5 - cz) / W), k = (j * PUSH + i) * 3; this.pushes[k] = clamp(this.pushes[k] + dx * w * 1.5, -1, 1); this.pushes[k + 1] = clamp(this.pushes[k + 1] + dz * w * 1.5, -1, 1); this.pushes[k + 2] = clamp(this.pushes[k + 2] + v * w * 1.3, 0, 0.8); } this.pushed = 7;
    const d = hypot(x, z); if (d > RINGS[0] * R && d < RINGS[5] * R && this.r() < v * 5) this.puff(x, 0.04, z, 3, this.look.rings, 0.8, [dx * 2, dz * 2], 0.5);
  }
  /** A click on the page, in CSS pixels. */
  poke(px, py) {
    if (!this.running) return; const pan = px / this.w, [x, z] = this.under(px, py), L = this.look, hit = (o, y, s) => { const [a, b, w] = this.page(o.x, y, o.z); return hypot(px - a, (py - b) * 0.85) / (s * this.unit * this.page(0, 0, 0)[2] / w); }, near_ = (p, y, s) => hit({ x: p[0], z: p[1] }, y, s) < 1, rare = this.rare, S = rare && SIGHTS[rare.id];
    if (S?.span && hit(rare, S.y, S.span) < 1) { rare.poke = 1; return; }
    const who = this.people.map(p => [hit(p, p.y + p.tall * 0.5, max(p.span, p.tall * 0.42)), p]).filter(q => q[0] < 1).sort((a, b) => a[0] - b[0])[0]; if (who) { who[1].poke(this); return; }
    if (near_(PLACE.tree, 3.4, 2.5)) { this.shake = 1; this.cue?.('shake', pan); this.drop(22); this.flock(PLACE.tree[0], 3.6, 0, 5); return; }
    if (near_(PLACE.well, 0.7, 1.1)) { this.cue?.('plop', pan); this.puff(PLACE.well[0], 0.7, PLACE.well[1], 40, ['sky', 'aqua', 'cloud'], 4.2, [0, 0], 0.8, -8); return; }
    if (near_(PLACE.house, 2.6, 2.2)) { this.cue?.('flutter', pan); this.flock(PLACE.house[0] + 1, 3.4, PLACE.house[1], 5); return; }
    if (near_(PLACE.cart, 0.9, 1)) { this.cue?.('cowbells', pan); this.puff(PLACE.cart[0], 1.1, PLACE.cart[1], 50, ['orange', 'marigold', 'pink', 'yellow'], 3.4); return; }
    if (near_(PLACE.tulsi, 0.7, 0.8)) { this.cue?.('chime', pan); for (let i = 0; i < 14; i++) this.ember(PLACE.tulsi[0] + (this.r() - 0.5) * 0.6, 0.9, PLACE.tulsi[1]); return; }
    const d = hypot(x, z) / R; this.cue?.('pour', pan); if (rare?.id === 'wheel' && d > RINGS[0] && d < RINGS[NRING]) { rare.poke = 1; }
    if (d > RINGS[0] && d < RINGS[NRING - 1] + 0.02) { const i = max(0, RINGS.findIndex(q => q > d) - 1); this.puff(x, 0.05, z, 90, L.rings.slice(0, 5), 3.4, [0, 0], 1.5); this.scatter(x, z); if (!this.work) this.queue.unshift(i); else this.relay(i); return; }
    const c = L.rings, k = floor(this.r() * 6); this.puff(x, 0.05, z, 16, [c[k], c[(k + 1) % 6]], 1.6, [0, 0], 0.6); if (hypot(x, z) < YARD - 0.7) { this.posies.push({ x, z, r: 0.5 + this.r() * 0.22, n: 6 + floor(this.r() * 4), c: [c[k], c[(k + 1) % 6], c[(k + 3) % 6]], t: 0 }); if (this.posies.length > 9) this.posies[0].t = max(this.posies[0].t, 23); this.sheetOld = true; }
  }
  /** Blow the powder outward from a place. */
  scatter(x, z) { for (let j = 0; j < PUSH; j++) for (let i = 0; i < PUSH; i++) { const dx = ((i + 0.5) / PUSH - 0.5) * 13 - x, dz = ((j + 0.5) / PUSH - 0.5) * 13 - z, d = hypot(dx, dz), w = max(0, 1 - d / 1.1); if (w) { const k = (j * PUSH + i) * 3; this.pushes[k] = clamp(this.pushes[k] + dx / (d + 0.1) * w * 0.8, -1, 1); this.pushes[k + 1] = clamp(this.pushes[k + 1] + dz / (d + 0.1) * w * 0.8, -1, 1); this.pushes[k + 2] = clamp(this.pushes[k + 2] + w * 0.9, 0, 0.9); } } this.pushed = 7; }

  /* ---------- the rare things ---------- */

  sight(id) {
    const can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(this)); if (this.rare) this.leave(); const pick = id && SIGHTS[id] ? id : can[floor(this.r() * can.length)]; if (!pick) return;
    const S = SIGHTS[pick], q = this.rare = { id: pick, t: 0, len: S.len, d: this.r() < 0.5 ? 1 : -1, seed: this.r() * 1e9 | 0, x: 0, z: 0, yaw: 0, R: S.span * 1.15 }; S.make?.(this, q); S.step(this, q, 0, 0.001); this.cue?.('ting', 0.5); setTimeout(() => { if (this.rare === q && S.cue) this.cue?.(S.cue, this.pan(q), 0.6); }, 900);
  }
  leave() { SIGHTS[this.rare.id].leave?.(this); this.rare = null; this.nextRare = 180 + this.r() * 300; }
  thunder() { this.flash = 1; for (const p of this.people) if (p.d?.kid) p.hop(2.4); this.flock(PLACE.tree[0], 3.6, 0, 3); }

  /* ---------- time passing ---------- */

  tick(dt) {
    this.begun = true; this.t += dt; const L = this.look, A = L.air, r = this.r, N = this.now, W = this.light; if (this.pointer) this.pointer.age += dt; this.hurry = near(this.hurry, L.wet ? 1.3 : A.dust ? 1.25 : 1, 1, dt); this.shake = max(0, this.shake - dt * 0.7); this.flash = max(0, this.flash - dt * 1.7); this.laying(max(dt, this.gap || 0));
    // the light moves over, it does not jump
    const k = 1 - Math.exp(-1.4 * dt), go = (a, b) => (Array.isArray(b) ? b.map((v, i) => lerp(a[i], v, k)) : typeof b === 'number' ? lerp(a, b, k) : b); N.stone = go(N.stone, lin(L.floor)); N.light = Object.fromEntries(Object.entries(W).map(([n, v]) => [n, n === 'dir' ? v : go(N.light[n], v)]));
    for (const p of this.people) p.tick(this, dt);
    if (L.fall && !L.wet && r() < dt * (1.2 + A.wind * 4)) this.drop(1); const wind = A.wind * 2.2, H = this.half + 1.5, wide = H / 8, spot = () => [(r() * 2 - 1) * H, 6, r() * 16 - 8.5], sky = (n, f) => { this.bucket += dt * n * wide; while (this.bucket > 1) { this.bucket--; f(...spot()); } };
    if (L.wet) sky(620 * min(1.5, A.wet), (x, y, z) => this.bits.push({ kind: 'rain', x: x + wind * 0.4, y: 5, z, vx: -wind * 1.4, vy: -13 - r() * 3, vz: 0, g: 0, t: 0, life: 0.6, s: 0.3 + r() * 0.3, c: 'cloud', floor: 0.02 }));
    if (A.snow) sky(52, (x, y, z) => this.bits.push({ kind: 'flake', x, y: 5.5, z, vx: -wind * 0.4, vy: -0.85 - r() * 0.7, vz: 0, g: 0, sway: r() * 6 + 0.01, t: 0, life: 9, s: 0.022 + r() * 0.03, c: 'snow', floor: 0.01 }));
    if (A.dust) sky(70, (x, y, z) => this.bits.push({ kind: 'grit', x: -H - 1, y: r() * 3, z, vx: 9 + r() * 7, vy: (r() - 0.5) * 0.8, vz: (r() - 0.5), g: 0, t: 0, life: 2.6, s: 0.12 + r() * 0.3, c: ['ochre', 'straw', 'cream'][floor(r() * 3)] }));
    for (const b of this.bits) { b.t += dt; if (b.down) continue; if (b.drag) { const q = Math.exp(-b.drag * dt); b.vx *= q; b.vz *= q; b.vy *= Math.exp(-b.drag * 0.4 * dt); } b.vy += b.g * dt; const f = b.kind === 'petal' ? wind * 0.9 + sin(this.t * 2 + b.a) * 0.7 : b.sway ? sin(this.t * 1.4 + b.sway) * 0.5 : 0; b.x += (b.vx + f) * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.w) b.a += b.w * dt; const fl = b.floor ?? 0.01; if (b.y < fl && b.vy < 0) { if (b.bounce && b.vy < -1) { b.y = fl; b.vy *= -b.bounce; b.vx *= 0.7; b.vz *= 0.7; } else { b.y = fl; b.down = 1; if (b.kind === 'rain' || b.kind === 'ember') b.t = b.life; else b.t = max(b.t, b.life - (b.kind === 'petal' ? 6 : b.kind === 'mango' ? 5 : 0.9)); } } }
    this.bits = this.bits.filter(b => { if (b.t < b.life) return true; if (b.kind === 'rocket') this.burst(b.x, b.y, b.z); return false; });
    if (this.posies.length) { for (const p of this.posies) { if (p.t < 2.4 || p.t > 23) this.sheetOld = true; p.t += dt; } this.posies = this.posies.filter(p => p.t < 26); } for (const s of this.stains) if (s.t < 1) { s.t = min(1, s.t + dt * 2.5); this.sheetOld = true; }
    // parrots
    if (!L.dark && !L.wet && !A.veil && (this.nextBirds -= dt) < 0) { this.nextBirds = 14 + r() * 18; const d = r() < 0.5 ? 1 : -1, z = -3 + r() * 6; for (let i = 0; i < 5; i++) this.birds.push({ x: -d * (H + 1 + abs(i - 2) * 0.7), y: 3 + r() * 0.3, z: z + (i - 2) * 0.75, a: d * PI / 2, w: (r() - 0.5) * 0.05, v: 2.9, vy: 0, p: r() * 6 }); }
    for (const b of this.birds) { b.a += b.w * dt; b.x += sin(b.a) * b.v * dt; b.z += cos(b.a) * b.v * dt; b.y += b.vy * dt; b.p += dt * (b.vy > 0.2 ? 19 : 13); } this.birds = this.birds.filter(b => abs(b.x) < H + 5 && abs(b.z) < 12 && b.y < 9);
    if (L.festival === 'diwali' && L.dark && !L.wet && (this.boom -= dt) < 0) { this.boom = 1.1 + r() * 2.2; const s = r() < 0.5 ? -1 : 1; this.bits.push({ kind: 'rocket', x: s * lerp(5.6, min(9, H), r()), y: 0.2, z: -4 - r() * 2, vx: (r() - 0.5) * 0.8, vy: 5.2, vz: 1, g: -2.2, t: 0, life: 0.85 + r() * 0.2, s: 0.05, c: 'yellow' }); }
    if (this.rare) { const q = this.rare; q.t += dt; const u = q.t / q.len; if (u >= 1) this.leave(); else SIGHTS[q.id].step(this, q, u, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
    if (this.pushed > 0) { this.pushed -= dt; const q = this.pushed <= 0 ? 0 : Math.exp(-dt * 0.8); for (let i = 0; i < this.pushes.length; i++) this.pushes[i] *= q; this.pushOld = true; }
  }
  burst(x, y, z) { const c = this.look.rings, a = c[floor(this.r() * 6)], b = c[floor(this.r() * 6)]; for (const [v, col, n] of [[3.6, a, 60], [2.2, 'yellow', 34], [1.3, b, 20]]) for (let i = 0; i < n; i++) { const p = this.r() * TAU, q = Math.acos(1 - 2 * (i + 0.5) / n); this.bits.push({ kind: 'spark', x, y, z, vx: cos(p) * sin(q) * v, vy: cos(q) * v + 0.3, vz: sin(p) * sin(q) * v, g: -1.3, drag: 1.5, t: 0, life: 1.3 + this.r() * 0.6, s: 0.035, c: col, floor: -9 }); } this.flares = this.flares.filter(f => this.t - f.t < 1.4); this.flares.push({ x, y, z, t: this.t, c: lin(a) }); this.cue?.('pop', this.pan({ x, z })); }

  /* ---------- drawing ---------- */

  render() {
    if (this.kiln.gl.isContextLost()) return; const h = this.live, L = this.look, t = this.t, l = this.now.light, moving = this.lamps = []; h.clear(); if (this.sheetOld) { this.sheetOld = false; this.floorSheet(); }
    if (this.pushOld) { this.pushOld = false; const b = this.pushB || (this.pushB = new Uint8Array(PUSH * PUSH * 4)); for (let i = 0; i < PUSH * PUSH; i++) { b[i * 4] = 127.5 + this.pushes[i * 3] * 127; b[i * 4 + 1] = 127.5 + this.pushes[i * 3 + 1] * 127; b[i * 4 + 2] = this.pushes[i * 3 + 2] * 255; } this.kiln.push(b); }
    for (const p of this.people) p.draw(h, this); if (this.rare) SIGHTS[this.rare.id].draw(h, this, this.rare, this.rare.t / this.rare.len);
    for (const b of this.birds) { const up = clamp(b.vy); parrot(h, turnX(turnY(move(ID, b.x, b.y + sin(t * 2 + b.p) * 0.05, b.z), b.a), -up * 0.5), b.p, 1.25); }
    this.motes(h); for (const f of this.flares) { const q = (t - f.t) / 1.4; if (q < 1) this.lamp(f.x, f.y, f.z, 11, 1.5 * (1 - q) ** 2, f.c.map(v => v * 2.4 + 0.3)); }
    if (L.night && L.fine && WARM.includes(L.season) && !L.festival) for (let i = 0; i < 16; i++) { const a = i * 2.4 + sin(t * 0.13 + i) * 0.6, q = 6.3 + sin(t * 0.2 + i * 1.7) * 1.5 + i % 3 * 1.6, on = max(0, sin(t * 1.4 + i * 2.4)); if (on > 0.1) h.put('bead', size(move(ID, sin(a) * q, 0.7 + sin(t * 0.7 + i) * 0.4, cos(a) * q * 0.9), 0.026), lin('lime'), lin('yellow'), 0, { glow: 5 * on }); }
    this.kiln.load('live', h);
    const all = [...moving, ...(l.lamp > 0.02 ? this.place.lamps.map(q => [q[0], q[1], q[2], q[3] * (1 + 0.04 * sin(t * 11 + q[0] * 5)), q[4] === 'door' ? 1.1 : 0.85]) : [])].slice(0, LAMPS), pos = new Float32Array(LAMPS * 4), col = new Float32Array(LAMPS * 3), power = max(l.lamp, 0.12); all.forEach(([x, y, z, reach, a, c], i) => { pos.set([x, y, z, reach], i * 4); col.set((c || [4.2, 1.9, 0.55]).map(v => v * a * (c ? 1 : power)), i * 3); });
    const fl = this.flash * (0.6 + 0.4 * sin(t * 60)), A = L.air, y = L.land, dry = ['hot', 'autumn', 'spring', 'cool'].includes(L.season);
    this.kiln.draw({ vp: this.vp, gust: this.shake * 1.2, exposure: l.exposure, glow: L.dark ? 0.34 : 0.2, cut: L.dark ? 0.95 : 1.5, top: L.white || A.snow ? 0.32 : A.veil ? 0.55 : 0.8, flash: [0.8, 0.85, 1, fl],
      light: { uSun: l.dir, uSunC: l.sun.map(v => v + fl * 1.2), uSkyC: l.sky, uGndC: l.ground, uEye: this.eye, uLamp: pos, uLampC: col, uLamps: all.length, uT: t, uClouds: l.clouds * 0.75, uWet: l.wet, uSnow: l.snow, uWind: A.wind, uVeil: l.veil, uDusty: l.dusty, uSM: this.sm },
      floor: { uLaid: this.laid.map(v => clamp(v)), uRings: RINGS, uR: R, uSpin: this.spin, uSpan: SPAN, uFSpan: FSPAN, uHands: this.hands, uYard: YARD, uRainy: A.wet ? min(1.4, A.wet) : 0, uStone: this.now.stone, uDirt: lin(dry ? '#a8713f' : '#8a5a34'), uGrass: lin(y[0]), uEdge: lin(y[1]), uTrim: lin('#c98a5a') } });
  }
  /** Drops, flakes, dust, petals, powder, sparks. */
  motes(h) {
    for (const b of this.bits) { const q = b.t / b.life, c = lin(b.c), m = move(ID, b.x, b.y, b.z), k = min(1, (1 - q) * 4), quiet = b.kind === 'rain' || b.kind === 'flake' || b.kind === 'grit'; if (quiet) { const [px, py] = this.page(b.x, b.y, b.z), d = hypot((px - this.w / 2) / this.unit / 3.4, (py - this.h * 0.38) / this.unit / 2); if (d < 1 && (b.id ??= this.r()) > 0.1) continue; }
      if (b.kind === 'rain') h.put('rod', bone(m, [0, 0, 0], [b.vx / b.vy * b.s, b.s, 0], 0.0085), c, c, 0, { glow: this.look.dark ? 0.12 : 0.3 }); else if (b.kind === 'grit') h.put('rod', bone(m, [0, 0, 0], [b.s, 0, 0], 0.008), c, c); else if (b.kind === 'flake') h.put('grain', size(m, b.s * k), c, c, 0, { glow: 0.15 }); else if (b.kind === 'petal') h.put('leaf', size(turnZ(turnX(turnY(m, b.a), b.down ? 0 : sin(b.a * 1.7) * 1.1), b.down ? 0 : cos(b.a * 1.3) * 0.8), b.s * 0.95 * k, b.s, b.s * 1.5 * k), c, c, K.leaf, { seed: 0.5 }); else if (b.kind === 'mango') h.put('ball', size(m, b.s * k, b.s * 1.25 * k, b.s * k), c, c, 0, { gloss: 0.5 });
      else if (b.kind === 'ember') h.put('bead', size(m, b.s * k), c, c, 0, { glow: 4 * k }); else if (b.kind === 'rocket' || b.kind === 'spark') h.put('bead', b.kind === 'spark' ? bone(m, [0, 0, 0], [-b.vx * 0.07, -b.vy * 0.07 + 1e-3, -b.vz * 0.07], b.s * k) : size(m, b.s, b.s * 3, b.s), c, c, 0, { glow: 5 * k }); else h.put('grain', size(turnZ(m, b.s * 90), b.s * k), c, c, 0, { gloss: 0 }); }
  }

  /* ---------- the engine's switches ---------- */

  start() {
    this.running = true; if (this.raf || this.dead || document.hidden) return; this.last = 0;
    const loop = now => { this.raf = requestAnimationFrame(loop); if (!this.last) { this.last = now; return; } const gap = (now - this.last) / 1000; if (gap < 1 / 66) return; this.last = now; this.pace(gap); this.gap = min(0.3, gap); this.tick(min(0.06, gap)); this.render(); }; this.raf = requestAnimationFrame(loop);
  }
  // on a slow card, a smaller picture: decided once or twice in the first seconds, never later
  pace(gap) { if (this.settled || ++this.seen < 14) return; if (gap > 0.045) this.slow++; if (this.seen < 74) return; if (this.slow > 36 && this.cut !== 3) { this.cut = (this.cut || 0) + 1; this.budget = this.canvas.width * this.canvas.height * 0.55; this.seen = this.slow = 0; this.resize(); } else this.settled = true; }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.pause(); this.renderStill(); }
  renderStill() { if (!this.raf && !this.running && this.warmed !== this.key) { this.warmed = this.key; const c = this.cue; this.cue = null; for (let i = 0; i < 90; i++) this.tick(0.05); this.cue = c; } if (!this.work) this.laid.fill(1); this.now = { stone: lin(this.look.floor), light: this.light }; this.render(); }
  destroy() { this.dead = true; this.running = false; this.pause(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.removeEventListener('visibilitychange', this.onVis); this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.kiln.destroy(); }
}
