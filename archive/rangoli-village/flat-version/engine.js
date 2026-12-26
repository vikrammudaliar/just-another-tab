// Rangoli village: an Indian village laid in coloured powders and rice flour on a polished floor. A great rangoli as tall
// as the window stands behind it like a rising sun, open in the middle for the clock; when the tab opens it is laid ring by
// ring, white lines first and then the colours, and every minute one ring is swept up and laid again in other powders. In
// front of it is the lane: a house with a verandah, a well, a great tree with a swing, fields, animals, and the
// villagers, who draw water, plant and reap, carry pots, swing, talk, light lamps and dance.
//
// The season changes the floor, the powders, the petals, the tree, the crop and the work (palettes.js); the weather sends
// them for umbrellas, shawls and the fire; on India's festivals (Pongal, Holi, Onam, Navaratri, Diwali, on their real days)
// the village keeps them. mandala.js lays the rangoli, village.js what stands still, people.js and animals.js draw whoever
// moves, life.js says who is about and what they do, sights.js holds the rare things, and powder.js turns it all to grains
// under the light (WebGL 2). This file is what happens.

import { dress } from './palettes.js';
import { cast } from './life.js';
import { parrot } from './animals.js';
import { layWheel, moon, posy, RINGS, sun, wheel } from './mandala.js';
import { Powder } from './powder.js';
import { SIGHTS } from './sights.js';
import { crown, lampsOf, place, village } from './village.js';
import { PI, TAU, abs, at, clamp, cos, disc, ease, flame, flower, hex, hypot, lamp, lay, lerp, line, max, min, near, petal, rngOf, sin } from './pen.js';

const DONE = 9, NRING = RINGS.length - 1, PW = 48, PH = 30, WARM = ['summer', 'hot', 'monsoon', 'spring', 'postmonsoon'];
const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details');

export class Rangoli {
  static supported() { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.powder = new Powder(canvas); this.seed = (Date.now() ^ Math.random() * 1e9) >>> 0; this.r = rngOf(this.seed);
    this.set = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false, festival: null };
    this.t = this.r() * 40; this.dt = 0; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.seen = 0; this.quick = 0; this.hurry = 1; this.spin = 0; this.glint = 0;
    this.laid = Array.from({ length: NRING }, (_, i) => -0.55 - i * 0.42); this.shifts = Array(NRING).fill(0); this.minute = 0; this.queue = [];
    this.bits = []; this.posies = []; this.stains = []; this.birds = []; this.nextBirds = 6; this.shake = 0; this.pointer = null; this.push = new Float32Array(PW * PH * 3); this.pushed = 0; this.bolt = 0; this.bucket = 0; this.boom = 1.5;
    this.nextRare = this.r() < 1 / 12 ? 6 + this.r() * 8 : 180 + this.r() * 300;
    const spot = (e, f) => { const q = canvas.getBoundingClientRect(); f((e.clientX - q.left) / this.U, (e.clientY - q.top) / this.U); };
    this.onMove = e => spot(e, (x, y) => this.stir(x, y)); this.onDown = e => { if (!calm(e) && !e.button) spot(e, (x, y) => this.touch(x, y)); }; this.onVis = () => (document.hidden ? this.pause() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.pause(); }; this.onBack = () => { this.powder.setup(); this.arrange(); if (this.running) this.start(); else this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    this.resize();
  }

  /* ---------- laying it out ---------- */

  resize() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.k = k; this.U = h / 100; this.S = place(w / this.U); this.key = null; this.arrange();
  }
  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean, festival?: string|null}} look */
  setLook(look) { Object.assign(this.set, look); this.arrange(); if (!this.raf) this.render(); }

  sheet(w = this.canvas.width, h = this.canvas.height) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return g; }
  arrange() {
    const key = [this.set.time, this.set.wx, this.set.season, this.set.festival, this.canvas.width, this.canvas.height].join(); if (key === this.key) return;
    const first = !this.begun, was = this.look, px = this.U * this.k, sized = !this.wheelG || this.wheelG.canvas.width !== this.canvas.width || this.wheelG.canvas.height !== this.canvas.height; this.key = key; this.look = dress(this.set);
    this.W = wheel(this.canvas.width, this.canvas.height);
    if (sized || was?.rings.join() + was?.flower !== this.look.rings.join() + this.look.flower) { if (first || sized) { this.wheelG = this.sheet(); this.powder.set('was', null); if (!first) this.laid.fill(DONE); } else { this.powder.set('was', this.wheelG.canvas); this.laid = this.laid.map((_, i) => -0.5 - i * 0.42); } this.queue = []; this.wheelG.clearRect(0, 0, this.canvas.width, this.canvas.height); layWheel(this.wheelG, this.W, this.look, this.shifts); this.powder.set('now', this.wheelG.canvas); }
    const land = this.sheet(); land.scale(px, px); village(land, this.S, this.look); this.stars(land); this.powder.set('land', land.canvas); land.canvas.width = 1;
    const s = 66; this.crownG = this.sheet(Math.ceil(s * px), Math.ceil(s * px)); this.crownG.scale(px, px); this.crownG.translate(s / 2, s / 2); crown(this.crownG, this.look); this.crownSize = s;
    if (!this.folk || sized) this.folk = this.sheet(); this.lamps = lampsOf(this.S, this.look);
    const r = rngOf(this.seed + key.length); if (first || sized || was.time !== this.look.time || was.wx !== this.look.wx || was.season !== this.look.season || was.festival !== this.look.festival) { this.people = cast(this.S, this.look, r); for (const p of this.people) p.move(this, 0.001); this.stains = []; if (this.look.festival === 'holi') for (let i = 0; i < 16; i++) this.stain(r() * this.S.w, 85 + r() * 11, ['pink', 'yellow', 'sky', 'green', 'violet', 'orange'][i % 6], 1); }
    if (this.rare && !SIGHTS[this.rare.id].when(this)) this.leave();
    const f = hex(this.look.floor), tint = hex(this.look.hour.tint), k = this.look.hour.k, gr = this.look.air.grey; this.stone = f.map((v, i) => lerp(v, tint[i], k) / 255 * (1 - gr * 0.3)); this.amb = this.look.hour.amb.map((v, i) => lerp(v, (v * 0.8 + [0.72, 0.78, 0.9][i] * 0.2) * 0.8, gr)); if (first) { this.stoneNow = [...this.stone]; this.ambNow = [...this.amb]; }
  }
  stars(g) { if (!this.look.night || this.look.air.clouds || this.look.air.veil) return; const r = rngOf(9); for (let i = 0; i < 46; i++) { const x = r() * this.S.w, y = 3 + r() * 46; if (this.clear(x, y) < 1 || abs(x - this.S.mid) < 52 && hypot(x - this.S.mid, y - 40) < 53) continue; if (i % 4) disc(g, 'chalk', x, y, 0.22 + r() * 0.16); else { flower(g, x, y, 1.1, 'chalk', 'yellow', 5, r() * 3); } } }

  /** How clear of the clock and the search box a place is: 0 over them, 1 well away. */
  clear(x, y) { return clamp((hypot((x - this.S.mid) / 1.25, y - 38) - 25) / 9); }

  /* ---------- the great rangoli ---------- */

  /** Sweep up a ring and lay it again in the next powders (any ring, if i is not given). */
  relay(i = [1, 2, 3, 4, 5][Math.floor(this.r() * 5)]) { if (!this.queue.includes(i) && this.queue.length < 4) this.queue.push(i); }
  lay_(dt) {
    let busy = false; for (let i = 0; i < NRING; i++) if (this.laid[i] < 2.4) { this.laid[i] += dt; busy = true; }
    if (!busy) { if (this.queue.length) { const i = this.queue.shift(); this.powder.set('was', this.wheelG.canvas); this.shifts[i] = (this.shifts[i] + 1 + Math.floor(this.r() * 4)) % 6; this.wheelG.clearRect(0, 0, this.canvas.width, this.canvas.height); layWheel(this.wheelG, this.W, this.look, this.shifts); this.powder.set('now', this.wheelG.canvas); this.laid.fill(DONE); this.laid[i] = -0.5; } else if ((this.minute += dt) > 60) { this.minute = 0; this.relay(); } }
    else for (let i = 0; i < NRING; i++) if (this.laid[i] > 0 && this.laid[i] < 1.6 && this.r() < dt * 22) { const a = PI / 2 + (this.r() < 0.5 ? 1 : -1) * this.laid[i] / 1.5 * PI, d = lerp(RINGS[i], RINGS[i + 1], this.r()) * this.W.R / (this.U * this.k); const x = this.S.mid + cos(a) * d, y = 40 + sin(a) * d; if (y < 78) this.bits.push({ kind: 'dot', x: x + (this.r() - 0.5) * 2, y: y - 5, vx: 0, vy: 6, g: 60, t: 0, life: 0.34, s: 0.34, c: this.look.rings[Math.floor(this.r() * 6)] }); }
  }

  /* ---------- what the villagers use ---------- */

  puff(x, y, n, cols, vy = -5, vx = 0, wide = 1) { if (this.bits.length > 900) return; for (let i = 0; i < n; i++) { const a = this.r() * TAU, v = this.r() * 7 * wide; this.bits.push({ kind: 'dot', x, y, vx: vx + cos(a) * v, vy: vy + sin(a) * v, g: 9, drag: 1.6, t: 0, life: 0.9 + this.r() * 1.2, s: 0.22 + this.r() ** 3 * 0.9, c: cols[Math.floor(this.r() * cols.length)] }); } }
  stain(x, y, c, now) { this.stains.push({ x, y, c, s: 2.4 + this.r() * 3.4, t: now ? 1 : 0, seed: this.r() * 1e6 | 0 }); if (this.stains.length > 34) this.stains.shift(); }
  kolam(g, x, y, q) { g.save(); g.translate(x, y); g.scale(1, 0.42); posy(g, 0, 0, 7.4, this.look.rings, 8, q); g.restore(); }
  scare() { for (const p of this.people) { if (p.m) { p.glad = 2.4; } else if (p.jump !== undefined) p.jump = 1; } this.flock(this.S.crown[0], 40, 5); }
  flock(x, y, n) { for (let i = 0; i < n; i++) { const d = x > this.S.mid ? -1 : 1; this.birds.push({ x: x + (this.r() - 0.5) * 14, y: y + (this.r() - 0.5) * 10, d, vx: d * (15 + this.r() * 8), vy: -9 - this.r() * 7, p: this.r() * 6, s: 5.4 + this.r() * 1.6 }); } this.cue?.('flutter', x / this.S.w); }

  /* ---------- the pointer ---------- */

  stir(x, y) {
    const o = this.pointer; this.pointer = { x, y, age: 0 }; if (!o || !this.running) return; const dx = clamp(x - o.x, -7, 7), dy = clamp(y - o.y, -7, 7); if (hypot(dx, dy) < 0.05) return;
    const cx = x / this.S.w * PW, cy = y / 100 * PH; for (let j = max(0, Math.floor(cy - 2)); j <= min(PH - 1, cy + 2); j++) for (let i = max(0, Math.floor(cx - 2)); i <= min(PW - 1, cx + 2); i++) { const w = max(0, 1 - hypot(i + 0.5 - cx, j + 0.5 - cy) / 2) * 0.16, k = (j * PW + i) * 3; this.push[k] = clamp(this.push[k] + dx * w, -1, 1); this.push[k + 1] = clamp(this.push[k + 1] + dy * w, -1, 1); this.push[k + 2] = clamp(this.push[k + 2] + hypot(dx, dy) * w * 0.35, 0, 0.85); } this.pushed = 5;
  }
  /** A click, in the scene's units. */
  touch(x, y) {
    if (!this.running) return; const S = this.S, pan = x / S.w, rare = this.rare;
    if (rare && rare.id !== 'wheel' && rare.id !== 'petals' && hypot(x - rare.x, y - rare.y) < rare.R) { rare.poke = 1; return; }
    const hit = [...this.people].filter(p => p.hit(x, y) && !(p.wait > 0 && p.go === 'lane')).sort((a, b) => b.y - a.y || abs(a.x - x) - abs(b.x - x))[0]; if (hit) { hit.poke(this); return; }
    if (hypot((x - S.crown[0]) / 1.15, y - S.crown[1]) < 23) { this.shake = 1; this.cue?.('shake', pan); this.drop(16); this.flock(x, y, 4); return; }
    if (abs(x - S.well) < 8 && y > 60 && y < 85) { this.cue?.('plop', pan); this.puff(S.well, 76, 30, ['sky', 'aqua', 'chalk'], -16); return; }
    const d = hypot(x - S.mid, y - 40) / (this.W.R / (this.U * this.k)); if (rare?.id === 'wheel' && d > RINGS[0] && y < 80) { rare.poke = 1; return; }
    if (x < S.eave + 2 && y > 35 && y < 80) { this.cue?.('flutter', pan); this.puff(x, y, 26, ['orange', 'marigold', 'yellow', 'red'], -8); if (y < 53) this.flock(x, 35, 4); return; }
    if (d > RINGS[0] && d < RINGS[NRING] && y < 74) { this.relay(max(0, RINGS.findIndex(r => r > d) - 1)); this.cue?.('pour', pan); this.puff(x, y, 40, this.look.rings.slice(0, 4), -4, 0, 1.6); return; }
    this.cue?.('pour', pan); const c = this.look.rings, k = Math.floor(this.r() * 6); if (y > 72 || this.clear(x, y) > 0.9) { this.posies.push({ x, y, r: 5.4 + this.r() * 2.4, n: 6 + Math.floor(this.r() * 4), c: [c[k], c[(k + 1) % 6], c[(k + 3) % 6]], t: 0 }); if (this.posies.length > 9) this.posies[0].t = max(this.posies[0].t, 15); } else this.puff(x, y, 30, c, -4, 0, 1.4);
  }
  /** As a page does it: a click in CSS pixels. */
  poke(px, py) { this.touch(px / this.U, py / this.U); }
  drop(n) { const L = this.look, [x, y] = this.S.crown; for (let i = 0; i < n; i++) { const a = this.r() * TAU, d = Math.sqrt(this.r()) * 20; this.bits.push({ kind: L.bears === 'mango' && i < 3 ? 'mango' : L.white ? 'dot' : 'petal', x: x + cos(a) * d, y: y + sin(a) * d * 0.9, vx: (this.r() - 0.5) * 5, vy: 3 + this.r() * 4, g: L.bears === 'mango' && i < 3 ? 60 : 5, t: 0, life: 7, s: L.white ? 0.6 : 1 + this.r() * 0.5, c: L.white ? 'snow' : L.fall ? L.fall[i % L.fall.length] : L.tree[1 + i % 2], a: this.r() * 6, w: this.r() * 4 - 2, land: 84 + this.r() * 8 }); } }

  /* ---------- the rare things ---------- */

  sight(id) {
    const can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(this)); if (this.rare) this.leave(); const pick = id && SIGHTS[id] ? id : can[Math.floor(this.r() * can.length)]; if (!pick) return;
    const S = SIGHTS[pick], R = this.rare = { id: pick, t: 0, len: S.len, d: this.r() < 0.5 ? 1 : -1, seed: this.r() * 1e9 | 0, x: -99, y: 60, R: 0 }; S.make?.(this, R); S.step(this, R, 0, 0.001); this.cue?.('ting', 0.5); setTimeout(() => { if (this.rare === R && S.cue) this.cue?.(S.cue, clamp(R.x / this.S.w), 0.6); }, 900);
  }
  leave() { SIGHTS[this.rare.id].leave?.(this); this.rare = null; this.nextRare = 180 + this.r() * 300; }
  thunder() { this.bolt = 1; this.boltAt = this.S.mid + (this.r() < 0.5 ? -1 : 1) * (56 + this.r() * 14); for (const p of this.people) if (p.go === 'lane') p.glad = 0; this.flock(this.S.crown[0], 38, 3); }

  /* ---------- time passing ---------- */

  tick(dt) {
    this.begun = true; this.dt = dt; this.t += dt; const L = this.look, S = this.S, r = this.r; if (this.pointer) this.pointer.age += dt;
    this.quick = max(0, this.quick - dt * 0.16); this.hurry = near(this.hurry, L.wet ? 1.45 : L.air.dust ? 1.3 : 1, 1, dt); this.shake = max(0, this.shake - dt * 0.7); this.bolt = max(0, this.bolt - dt * 1.7); this.lay_(max(dt, this.gap || 0));
    for (let i = 0; i < 3; i++) { this.stoneNow[i] = near(this.stoneNow[i], this.stone[i], 1.2, dt); this.ambNow[i] = near(this.ambNow[i], this.amb[i], 1.2, dt); }
    for (const p of this.people) p.move(this, dt);
    // what falls from the tree, and the weather
    if (L.fall && !L.wet && r() < dt * (0.9 + L.air.wind * 4)) this.drop(1); const wind = L.air.wind * 10;
    if (L.wet) { this.bucket += dt * 90 * L.air.wet; while (this.bucket > 1) { this.bucket--; this.bits.push({ kind: 'rain', x: r() * (S.w + 20), y: -4, vx: -8 - wind, vy: 105 + r() * 30, g: 0, t: 0, life: 2, s: 2.4 + r() * 1.8, c: ['sky', 'aqua', 'blue', 'chalk'][Math.floor(r() * 4)], land: 70 + r() * 28 }); } }
    if (L.air.snow) { this.bucket += dt * 13; while (this.bucket > 1) { this.bucket--; this.bits.push({ kind: r() < 0.16 ? 'flake' : 'dot', x: r() * (S.w + 20) - 10, y: -3, vx: (r() - 0.5) * 3 + wind * 0.3, vy: 7 + r() * 6, g: 0, sway: r() * 6 + 0.01, t: 0, life: 14, s: 0.3 + r() * 0.4, c: 'snow', land: 74 + r() * 24 }); } }
    if (L.air.dust) { this.bucket += dt * 60; while (this.bucket > 1) { this.bucket--; this.bits.push({ kind: 'grit', x: -6, y: r() * 98, vx: 60 + r() * 50, vy: (r() - 0.5) * 8, g: 0, t: 0, life: 4, s: 1 + r() * 2, c: ['ochre', 'straw', 'cream'][Math.floor(r() * 3)] }); } }
    for (const b of this.bits) { b.t += dt; if (b.down) continue; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; } b.vy += (b.g || 0) * dt; b.x += (b.vx + (b.sway ? sin(this.t * 1.4 + b.sway) * 3 : 0) + (b.kind === 'petal' || b.kind === 'bloom' ? wind + sin(this.t * 2 + b.a) * 3 : 0)) * dt; b.y += b.vy * dt; if (b.w) b.a += b.w * dt; if (b.land && b.y > b.land) { b.down = 1; b.y = b.land; if (b.kind === 'rain') { b.t = b.life - 0.3; } else b.t = max(b.t, b.life - 3.4); } }
    this.bits = this.bits.filter(b => b.t < b.life && b.x > -20 && b.x < S.w + 30);
    for (const p of this.posies) p.t += dt; this.posies = this.posies.filter(p => p.t < 18); for (const s of this.stains) s.t = min(1, s.t + dt * 2);
    // parrots
    if (!L.dark && !L.wet && (this.nextBirds -= dt) < 0) { this.nextBirds = 22 + r() * 30; const d = r() < 0.5 ? 1 : -1, y = 8 + r() * 12; for (let i = 0; i < 4; i++) this.birds.push({ x: (d > 0 ? -8 : S.w + 8) - d * i * 7, y: y + abs(i - 1.5) * 3, d, vx: d * 17, vy: 0, p: r() * 6, s: 5.6 }); }
    for (const b of this.birds) { b.x += b.vx * dt; b.vy = near(b.vy, 0, 0.7, dt); b.y += b.vy * dt + sin(this.t * 2 + b.p) * dt; b.p += dt * 15; } this.birds = this.birds.filter(b => b.x > -24 && b.x < S.w + 24 && b.y > -12);
    // Diwali's rockets: each opens as a flower of powder
    if (L.festival === 'diwali' && L.dark && !L.wet && (this.boom -= dt) < 0) { this.boom = 1.4 + r() * 2.6; const x = r() < 0.5 ? S.mid - 50 - r() * 26 : S.mid + 34 + r() * 46; this.bits.push({ kind: 'rocket', x, y: 74, vx: (r() - 0.5) * 6, vy: -62, g: 26, t: 0, life: 1.25 + r() * 0.3, s: 1, c: 'yellow' }); }
    for (const b of this.bits) if (b.kind === 'rocket' && b.t + dt >= b.life) { this.burst(b.x, b.y); }
    if (this.rare) { const R = this.rare; R.t += dt; const q = R.t / R.len; if (q >= 1) this.leave(); else SIGHTS[R.id].step(this, R, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
    if (this.pushed > 0) { this.pushed -= dt; const k = Math.exp(-dt * 0.9), z = this.pushed <= 0 ? 0 : k; for (let i = 0; i < this.push.length; i++) this.push[i] *= z; }
  }
  burst(x, y) { const c = this.look.rings, a = c[Math.floor(this.r() * 6)], b = c[Math.floor(this.r() * 6)], n = 14; for (const [v, col, s, m] of [[30, a, 0.8, n], [22, 'yellow', 0.55, n], [15, b, 0.7, n], [30, 'chalk', 0.36, n * 2]]) for (let i = 0; i < m; i++) { const q = (i + (v === 22 ? 0.5 : 0)) / m * TAU; this.bits.push({ kind: 'spark', x, y, vx: cos(q) * v, vy: sin(q) * v, g: 5, drag: 1.7, t: 0, life: 1.7 + this.r() * 0.4, s, c: col }); } this.flares = (this.flares || []).filter(f => this.t - f.t < 1.6); this.flares.push({ x, y, t: this.t }); this.cue?.('pop', x / this.S.w); }

  /* ---------- drawing ---------- */

  render() {
    if (this.powder.gl.isContextLost()) return; const g = this.folk, L = this.look, S = this.S, px = this.U * this.k, t = this.t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.setTransform(px, 0, 0, px, 0, 0); g.globalAlpha = 1;
    this.sky(g); if (this.rare && SIGHTS[this.rare.id].back) SIGHTS[this.rare.id].draw(g, this, this.rare, this.rare.t / this.rare.len);
    // the tree's crown, moved by the wind
    const s = this.crownSize, sway = sin(t * 0.9) * (0.008 + L.air.wind * 0.016) + sin(t * 17) * 0.05 * this.shake; g.save(); g.translate(S.crown[0], S.crown[1] + 20); g.rotate(sway); g.drawImage(this.crownG.canvas, -s / 2, -s / 2 - 20, s, s); g.restore();
    for (const b of this.birds) if (this.clear(b.x, b.y) > 0.25) parrot(g, b.x, b.y, b.s, b.d, b.p, -0.12);
    for (const q of this.stains) { const r = rngOf(q.seed); g.globalAlpha = 0.85; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() ** 1.6 * q.s * 1.5 * q.t; disc(g, q.c, q.x + cos(a) * d, q.y + sin(a) * d * 0.42, (0.16 + r() * 0.7) * (1.2 - d / q.s / 2)); } } g.globalAlpha = 1;
    for (const p of this.posies) { g.globalAlpha = clamp((18 - p.t) / 3); const low = p.y > 80; g.save(); g.translate(p.x, p.y); if (low) g.scale(1, 0.5); posy(g, 0, 0, p.r, p.c, p.n, ease(p.t / 2.2)); g.restore(); } g.globalAlpha = 1;
    const lamps = []; if (L.dark || L.air.veil > 0.5 || L.air.wet > 1) { const all = this.lamps; for (const [x, y, w] of all) { lamp(g, x, y, w * 1.25); flame(g, x, y - w * 0.3, w * 1.3, t, x); } const n = all.length > 9 ? 9 : all.length; for (let i = 0; i < n; i++) { const [x, y] = all[Math.floor(i * all.length / n)]; lamps.push({ x, y: y - 1, r: all.length > 9 ? 40 : 26, a: 0.85 }); } lamps.push({ x: S.house + 29, y: 68, r: 30, a: 0.7 }); }
    if (L.night && !L.air.clouds) lamps.push({ x: this.orb[0], y: this.orb[1], r: 20, a: 0.6, c: [0.75, 0.8, 1] });
    const order = this.people.filter(p => !(p.go === 'lane' && p.wait > 0)).sort((a, b) => a.y - b.y); for (const p of order) { p.draw(g, this); if (p.light && (L.dark || p.light[2] > 30)) lamps.unshift({ x: p.x + p.light[0], y: p.y + p.light[1], r: p.light[2] * 1.4, a: 1 }); }
    if (this.rare) { const R = this.rare, D = SIGHTS[R.id]; if (!D.back) D.draw(g, this, R, R.t / R.len); if (L.dark && D.lights) lamps.unshift(...D.lights(this, R)); }
    this.weather(g); if (this.flares) for (const f of this.flares) if (t - f.t < 1.6) lamps.unshift({ x: f.x, y: f.y, r: 62, a: 0.9 * (1 - (t - f.t) / 1.6), c: [1, 0.7, 0.8] }); if (this.bolt > 0) lamps.unshift({ x: this.boltAt, y: 30, r: 180, a: this.bolt * 1.6, c: [0.9, 0.9, 1] });
    if (L.night && L.fine && WARM.includes(L.season) && !L.festival) for (let i = 0; i < 9; i++) { const x = S.mid + 20 + sin(t * 0.21 + i * 2.1) * 44 + i * 4, y = 74 + sin(t * 0.33 + i * 1.7) * 9, on = max(0, sin(t * 1.3 + i * 2.4)); if (on > 0.2) { disc(g, 'yellow', x, y, 0.42 * on); lamps.push({ x, y, r: 8, a: on * 0.6, c: [0.8, 1, 0.3] }); } }
    if (this.pushed > -1) { const b = this.pushB || (this.pushB = new Uint8Array(PW * PH * 4)); for (let i = 0; i < PW * PH; i++) { b[i * 4] = 127.5 + this.push[i * 3] * 127; b[i * 4 + 1] = 127.5 + this.push[i * 3 + 1] * 127; b[i * 4 + 2] = this.push[i * 3 + 2] * 255; } this.powder.set('push', b, PW, PH); if (this.pushed <= 0) this.pushed = -2; }
    this.powder.set('folk', g.canvas); const A = L.air, glow = L.hour.lamp || 0.25;
    this.powder.draw({ grain: max(1, 1.45 * this.k), t, spin: this.spin, petals: this.look.flower === 'pookalam' ? 8 : 12, glint: this.glint, wet: A.wet || 0, veil: A.veil || 0, dusty: A.dust ? 1 : 0, wheel: [this.W.x, this.W.y, this.W.R], stone: this.stoneNow, amb: this.ambNow, veilCol: A.veilCol || '#ffffff', laid: this.laid, lamps: lamps.map(l => ({ ...l, x: l.x * px, y: l.y * px, r: l.r * px, a: l.a * glow })) });
  }

  sky(g) {
    const L = this.look, S = this.S, { u = 0.5, time } = this.set, t = this.t, th = time === 'dawn' ? lerp(0.02, 0.62, u) : time === 'dusk' ? lerp(PI - 0.62, PI - 0.02, u) : lerp(0.62, PI - 0.62, u), dirn = this.set.south ? -1 : 1, big = this.W.R / (this.U * this.k) / 47, x = S.mid - cos(th) * 37 * big * dirn, y = 41 - sin(th) * 32.5 * big, dull = L.air.wet || L.air.veil > 0.5 ? 0.35 : L.air.clouds ? 0.8 : 1; g.globalAlpha = dull; this.orb = [x, y];
    if (L.night) moon(g, x, y, 5.6, this.set.moon, this.set.south, t * 0.05); else sun(g, x, y, time === 'day' ? 6 : 6.8, t * 0.12, time !== 'day'); g.globalAlpha = 1;
    for (let i = 0; i < L.air.clouds; i++) { const w = S.w + 50, cx = ((i * 61 + t * (1.2 + i * 0.3) + 20) % w) - 25, cy = 18 + (i * 37 % 3) * 5, a = clamp((abs(cx - S.mid) - 30) / 12); if (a <= 0) continue; g.globalAlpha = a; const c = L.wet ? ['stone', 'cloud'] : ['cloud', 'snow'], s = 1 + (i % 2) * 0.25; for (const [dx, dy, r] of [[-8, 1, 3.4], [8, 1, 3.6], [-3.6, -1.6, 4.6], [3.4, -1.2, 4.8]]) disc(g, c[0], cx + dx * s, cy + dy * s, r * s, 0.4); lay(g, c[0], 0, () => g.roundRect(cx - 10 * s, cy, 20 * s, 4.6 * s, 2.2 * s)); for (const [dx, dy, r] of [[-3.6, -1.6, 3], [3.4, -1.2, 3.2], [-8, 1, 2], [8, 1, 2.1]]) line(g, L.wet ? 'blue' : 'sky', 0.4, () => { g.arc(cx + dx * s, cy + dy * s, r * s, 0.4, 5.2); g.arc(cx + dx * s + 0.4, cy + dy * s, r * 0.45 * s, 5.2, 0.6, true); }); } g.globalAlpha = 1;
    if (this.bolt > 0) { const r = rngOf(this.boltAt * 100 | 0); let bx = this.boltAt, by = 12; const p = [[bx, by]]; while (by < 66) { bx += (r() - 0.5) * 11; by += 5 + r() * 5; p.push([bx, by]); } for (const [c, w] of [['chalk', 1.9], ['yellow', 1.1]]) line(g, c, w * min(1, this.bolt * 2), () => p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q))); }
  }

  weather(g) {
    for (const b of this.bits) {
      const q = b.t / b.life, c = b.kind === 'rain' || b.kind === 'dot' && b.c === 'snow' ? 0.18 + 0.82 * this.clear(b.x, b.y) : b.kind === 'petal' || b.kind === 'bloom' || b.kind === 'grit' ? 0.3 + 0.7 * this.clear(b.x, b.y) : 1; g.globalAlpha = c * clamp((1 - q) * (b.kind === 'dot' ? 2 : 4));
      if (b.kind === 'rain') { if (b.down) { g.globalAlpha *= 0.8; line(g, b.c, 0.22, () => g.ellipse(b.x, b.y, 0.4 + (1 - (b.life - b.t) / 0.3) * 1.8, 0.2 + (1 - (b.life - b.t) / 0.3) * 0.7, 0, 0, TAU)); } else line(g, b.c, 0.3, () => { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx / b.vy * b.s, b.y - b.s); }); }
      else if (b.kind === 'grit') line(g, b.c, 0.22, () => { g.moveTo(b.x, b.y); g.lineTo(b.x - b.s * 2, b.y); });
      else if (b.kind === 'petal') at(g, b.x, b.y, b.a, [1, b.down ? 0.5 : 0.55 + 0.45 * abs(sin(b.a * 1.7))], () => lay(g, b.c, 0.18, () => petal(g, b.s * 1.9, b.s * 1.1, 0.55)));
      else if (b.kind === 'bloom') flower(g, b.x, b.y, b.s * 1.2, b.c, 'yellow', 5, b.a);
      else if (b.kind === 'mango') { disc(g, 'marigold', b.x, b.y, 1.5, 0.24); disc(g, 'red', b.x - 0.5, b.y - 0.4, 0.6); }
      else if (b.kind === 'flake') flower(g, b.x, b.y, b.s * 2.2, 'snow', 'sky', 6, b.sway);
      else if (b.kind === 'rocket') { disc(g, 'chalk', b.x, b.y, 0.6); line(g, 'marigold', 0.4, () => { g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); }); }
      else disc(g, b.c, b.x, b.y, b.s * (b.kind === 'spark' ? 1.2 - q * 0.6 : 1));
    } g.globalAlpha = 1;
  }

  /* ---------- the engine's switches ---------- */

  start() {
    this.running = true; if (this.raf || this.dead || document.hidden) return; this.last = 0;
    const loop = now => { this.raf = requestAnimationFrame(loop); if (!this.last) { this.last = now; return; } const gap = (now - this.last) / 1000; if (gap < 1 / 42) return; this.last = now; this.pace(gap); this.gap = min(0.3, gap); this.tick(min(0.06, gap)); this.render(); }; this.raf = requestAnimationFrame(loop);
  }
  // on a slow card, a smaller picture: decided once or twice in the first seconds, never later
  pace(gap) { if (this.settled || ++this.seen < 14) return; if (gap > 0.045) this.slow++; if (this.seen < 74) return; if (this.slow > 36 && this.cut !== 2) { this.cut = (this.cut || 0) + 1; this.budget = this.canvas.width * this.canvas.height * 0.55; this.seen = this.slow = 0; const l = this.laid, p = this.people; this.resize(); this.laid = l; this.people = p; } else this.settled = true; }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.pause(); this.renderStill(); }
  renderStill() { if (!this.raf && !this.running && this.warmed !== this.key) { this.warmed = this.key; const c = this.cue; this.cue = null; for (let i = 0; i < 50; i++) this.tick(0.05); this.cue = c; } this.laid.fill(DONE); this.stoneNow = [...this.stone]; this.ambNow = [...this.amb]; for (const p of this.people) if (p.laid !== undefined) p.laid = 1; this.render(); }
  destroy() { this.dead = true; this.running = false; this.pause(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.removeEventListener('visibilitychange', this.onVis); this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.powder.destroy(); }
}
