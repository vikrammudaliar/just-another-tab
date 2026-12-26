// An Indian village in the nineties, seen from a rooftop at the end of its lane: a house with a terrace to sleep on, a yard
// where supper cooks over sticks, a verandah where the one television stands before the whole neighbourhood, the tea
// stall, the handpump, bulbs on poles, a banyan, and the fields running out to a railway, a highway and the hills.
//
// The hour decides what everyone is about (life.js) and how the light falls (light.js); the season, the crops, trees and
// what drifts down (seasons.js). shapes.js holds the turned parts everything is built of, things.js the household's things,
// village.js what stands, folk.js and beasts.js whoever moves, sights.js the rare moments, and kiln.js draws the picture and
// inks it (WebGL 2). This file is what happens.

import { egret, parrot } from './beasts.js';
import { Kiln, LAMPS } from './kiln.js';
import { apart, cast } from './life.js';
import { lightOf, lin, mix } from './light.js';
import { dress } from './seasons.js';
import { SIGHTS } from './sights.js';
import { abs, bone, clamp, cos, floor, Heap, hypot, ID, lerp, max, min, move, near, PI, rngOf, sin, size, SKIN as K, TAU, turnX, turnY, turnZ } from './shapes.js';
import { beam, dark, fire, lorry } from './things.js';
import { canal, PLACE, ROOF, village, way, YARDS } from './village.js';

const TILT = 0.384, EYE = [0, 10, 20], ROLL = [0.00126, -2], NEAR = 2, FAR = 200, TUNGSTEN = [4.4, 2.1, 0.68], FLAME = [4.6, 1.7, 0.42];
const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details');

export class Village {
  static supported() { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, seed?: number}} opts */
  constructor(canvas, { interactive = true, seed = (Date.now() ^ Math.random() * 1e9) >>> 0 } = {}) {
    this.canvas = canvas; this.kiln = new Kiln(canvas); this.seed = seed; this.r = rngOf(seed); this.live = new Heap();
    this.set = { time: 'night', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = this.r() * 40; this.raf = 0; this.last = 0; this.budget = 2.8e6; this.slow = 0; this.seen = 0; this.hurry = 1; this.power = 1; this.fuse = 1; this.static = 0;
    this.bits = []; this.toys = []; this.birds = []; this.nextBirds = 4; this.shake = 0; this.pointer = null; this.flash = 0; this.bucket = 0; this.people = []; this.meteor = null; this.nextMeteor = 9 + this.r() * 20; this.road = []; this.nextRoad = 0; this.lamps = [];
    this.nextRare = this.r() < 1 / 12 ? 6 + this.r() * 8 : 180 + this.r() * 300;
    const spot = (e, f) => { const q = canvas.getBoundingClientRect(); f(e.clientX - q.left, e.clientY - q.top); };
    this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); spot(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if (!calm(e) && !e.button) spot(e, (x, y) => this.poke(x, y)); }; this.onVis = () => (document.hidden ? this.pause() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.pause(); }; this.onBack = () => { this.kiln.setup(); this.key = null; this.arrange(); if (this.running) this.start(); else this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    const img = new Image(); img.src = new URL('./signs.webp', import.meta.url).href; this.signs = img.decode().then(() => { if (this.dead) return; this.kiln.art(img); if (!this.raf) this.render(); }).catch(() => {});
    this.resize();
  }

  /* ---------- the view ---------- */

  resize() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = max(2, Math.round(w * k)), ch = max(2, Math.round(h * k)); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.w = w; this.h = h; const a = w / h, L = this.lens = clamp(0.3 / a, 0.404, 0.62) * min(1, Math.sqrt(1.9 / a)), s = sin(TILT), c = cos(TILT), up = [0, c, -s], fw = [0, -s, -c], zz = (FAR + NEAR) / (FAR - NEAR), zw = -2 * FAR * NEAR / (FAR - NEAR), ty = -(up[1] * EYE[1] + up[2] * EYE[2]), tw = -(fw[1] * EYE[1] + fw[2] * EYE[2]);
    this.vp = [1 / (L * a), 0, 0, 0, 0, up[1] / L, zz * fw[1], fw[1], 0, up[2] / L, zz * fw[2], fw[2], 0, ty / L, zz * tw + zw, tw]; this.half = L * a * this.page(0, 0, 0)[2]; let y = h; for (let z = -20; z > -120; z -= 2) y = min(y, this.page(0, 0, z)[1]); this.hor = 1 - y / h; this.arrange();
  }
  /** Where a place in the village is on the page, in CSS pixels, and how far off. */
  page(x, y, z) { const m = this.vp, d = max(0, ROLL[1] - z), Y = y - ROLL[0] * d * d, w = m[7] * Y + m[11] * z + m[15]; return [(m[0] * x / w * 0.5 + 0.5) * this.w, (0.5 - (m[5] * Y + m[9] * z + m[13]) / w * 0.5) * this.h, w]; }
  /** How many pixels a metre is there. */
  metre(w) { return this.h / 2 / (this.lens * w); }
  /** The place on the ground (or at a height) under a point of the page, or null for the sky. */
  under(px, py, H = 0) { const X = px / this.w * 2 - 1, Y = 1 - py / this.h * 2, m = this.vp; if (1 - py / this.h > this.hor - 0.004) return null; let y = H, z = 0; for (let i = 0; i < 14; i++) { z = clamp((Y * (m[7] * y + m[15]) - m[5] * y - m[13]) / (m[9] - Y * m[11]), -90, 14); const d = max(0, ROLL[1] - z); y = lerp(y, H - ROLL[0] * d * d, 0.8); } return [X * (m[7] * y + m[11] * z + m[15]) / m[0], z]; }
  pan(o) { return clamp(this.page(o.x, o.y || 0, o.z)[0] / this.w); }
  /** Point the shadow map along the light. */
  aim() {
    const d = this.light.dir, X = clamp(this.half + 3, 15, 24), Z = 34, C = [0, 0, -3], l = hypot(d[0], d[2]) || 1, r = [d[2] / l, 0, -d[0] / l], u = [d[1] * r[2], d[2] * r[0] - d[0] * r[2], -d[1] * r[0]]; if (u[1] < 0) for (let i = 0; i < 3; i++) u[i] *= -1; const dot = v => v[0] * C[0] + v[1] * C[1] + v[2] * C[2];
    this.sm = [r[0] / X, u[0] / X, -d[0] / Z, 0, 0, u[1] / X, -d[1] / Z, 0, r[2] / X, u[2] / X, -d[2] / Z, 0, -dot(r) / X, -dot(u) / X, dot(d) / Z, 1];
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) { Object.assign(this.set, look); this.arrange(); if (!this.raf) this.render(); }
  arrange() {
    this.look = dress(this.set); const L = this.look; this.light = lightOf({ ...this.set, white: L.white }); this.aim(); if (!this.begun || !this.now) this.now = this.light;
    const key = [L.time, L.wx, L.season].join(); if (key === this.key) return; this.key = key;
    const h = new Heap(); this.place = village(h, L); this.kiln.load('still', h, true); if (this.rare && !SIGHTS[this.rare.id].when(this)) this.leave(); this.road = []; this.toys = []; this.birds = L.dark ? [] : this.birds; this.fuse = 1; this.static = 0;
    const c = this.cue; this.cue = null; this.people = cast(this, rngOf(this.seed + 7)); for (const p of this.people) p.tick(this, 0.001); const b = this.begun; this.begun = false; apart(this, 0); this.begun = b; this.cue = c;
  }

  /* ---------- what the villagers use ---------- */

  puff(x, y, z, n, cols, up = 2, [vx, vz] = [0, 0], wide = 1, g = -3.2, s = 1) { if (this.bits.length > 1100) return; for (let i = 0; i < n; i++) { const a = this.r() * TAU, v = this.r() * 1.1 * wide; this.bits.push({ kind: 'dot', x, y, z, vx: vx * (0.6 + this.r() * 0.6) + cos(a) * v, vy: up * (0.4 + this.r() * 0.8), vz: vz * (0.6 + this.r() * 0.6) + sin(a) * v, g, drag: 1.5, floor: y > ROOF && this.overA(x, z) ? ROOF + 0.15 : 0.01, t: 0, life: 0.8 + this.r() * 0.9, s: (0.016 + this.r() ** 3 * 0.05) * s, c: cols[floor(this.r() * cols.length)] }); } }
  overA(x, z) { return x < -4.7 && x > -12.6 && z < 0.2 && z > -4.9; }
  drops(x, y, z, n, up = 1.4, v = [0, 0], fl = 0.02) { for (let i = 0; i < n; i++) this.bits.push({ kind: 'drop', x: x + (this.r() - 0.5) * 0.05, y, z: z + (this.r() - 0.5) * 0.05, vx: v[0] + (this.r() - 0.5) * up * 0.7, vy: up * this.r(), vz: v[1] + (this.r() - 0.5) * up * 0.7, g: -9, floor: fl, t: 0, life: 0.9, s: 0.016 + this.r() * 0.016, c: this.r() < 0.4 ? 'chalk' : 'aqua' }); }
  splash(x, z) { this.drops(x, 0.05, z, 16, 3); }
  dust(x, z, n = 1, s = 1) { if (this.look.wet || this.look.white) return; for (let i = 0; i < min(n, 5); i++) this.bits.push({ kind: 'wisp', x: x + (this.r() - 0.5) * 0.5, y: 0.04, z: z + (this.r() - 0.5) * 0.4, vx: (this.r() - 0.5) * 0.7, vy: 0.12 + this.r() * 0.12, vz: (this.r() - 0.5) * 0.3, g: 0, drag: 0.8, t: 0, life: 1.3 + this.r() * 1.1, s: (0.32 + this.r() * 0.3) * (0.6 + s * 0.4), p: this.r(), c: this.look.dirt }); }
  ember(x, y, z) { this.bits.push({ kind: 'ember', x, y, z, vx: (this.r() - 0.5) * 0.4, vy: 0.8 + this.r() * 0.8, vz: (this.r() - 0.5) * 0.3, g: 0, t: 0, life: 1.2 + this.r(), s: 0.013 + this.r() * 0.012, c: 'orange' }); }
  petal(x, y, z, c, s = 1) { this.bits.push({ kind: 'petal', x, y, z, vx: 0, vy: -0.9 - this.r() * 0.5, vz: 0, g: 0, t: 0, life: 14, s: (0.1 + this.r() * 0.05) * s, c, a: this.r() * 6, w: 1 + this.r() * 2.4, floor: 0.015 + this.r() * 0.02 }); }
  /** A light that lasts one frame: where, its reach, how strong, its colour, what it does not shine below. */
  lamp(x, y, z, reach, a = 1, col = FLAME, base = -9) { this.lamps.push([x, y, z, reach, a, col, base]); }
  scare(o) { for (const p of this.people) if (p.d && !p.still && hypot(p.x - o.x, p.z - o.z) < 5) { p.glad = 1; p.hop?.(2.6); } }
  /** Pigeons, parrots or egrets go up. */
  flock(x, y, z, n, kind = 'pigeon') { for (let i = 0; i < n; i++) { const a = this.r() * TAU; this.birds.push({ kind, x: x + (this.r() - 0.5) * 2.4, y, z: z + (this.r() - 0.5) * 1.6, a, w: (this.r() - 0.5) * 0.5, v: 2.6 + this.r(), vy: 0.9 + this.r() * 0.6, p: this.r() * 6 }); } this.cue?.('flutter', this.pan({ x, z })); }
  drop(n, tips = this.place.tips, bears = this.look.bears) { const L = this.look; for (let i = 0; i < n; i++) { const p = tips[floor(this.r() * tips.length)] || [15, 3, -2], q = () => (this.r() - 0.5) * 1.7; if (L.white) this.puff(p[0] + q(), p[1] + 0.4, p[2] + q(), 3, ['snow'], 0.2); else if (bears === 'mango' && tips === this.place.mango && i < 3) this.bits.push({ kind: 'mango', x: p[0] + q(), y: p[1], z: p[2] + 0.6, vx: (this.r() - 0.7) * 1.2, vy: 0, vz: 0.5 + this.r(), g: -8, bounce: 0.35, t: 0, life: 8, s: 0.11, floor: 0.1, c: 'marigold' }); else this.petal(p[0] + q(), p[1] + 0.2, p[2] + q(), L.fall && tips === this.place.mango ? L.fall[floor(this.r() * L.fall.length)] : L.tree[1 + i % 2], 1.2); } }
  /** The lights go, or come back. */
  cut(off) { if ((this.fuse < 0.5) === off) return; this.fuse = off ? 0 : 1; this.cue?.(off ? 'aww' : 'hurray', 0.5); if (!off) for (const p of this.people) if (p.d && !p.asleep) { p.glad = 1.2; if (p.d.kid) p.hop(2.4); } }

  /* ---------- the pointer ---------- */

  stir(px, py) { const p = this.under(px, py); this.pointer = p ? { x: p[0], z: p[1], age: 0 } : null; }
  /** A click on the page, in CSS pixels. */
  poke(px, py) {
    if (!this.running) return; const pan = px / this.w, L = this.look, T = PLACE, hit = (x, y, z, s) => { const [a, b, w] = this.page(x, y, z); return hypot(px - a, (py - b) * 0.85) / (s * this.metre(w)); }, rare = this.rare, S = rare && SIGHTS[rare.id];
    if (S?.span && hit(rare.x, (rare.y || 0) + S.y, rare.z, S.span) < 1) { rare.poke = 1; return; }
    const who = this.people.filter(p => p.poke).map(p => [hit(p.x, p.y + p.tall * 0.5, p.z, max(p.span, p.tall * 0.42)), p]).filter(q => q[0] < 1).sort((a, b) => a[0] - b[0])[0]; if (who) { who[1].poke(this); return; }
    const g = this.under(px, py); if (!g || this.page(0, 0, g[1])[1] > py + 40) { this.shoot(px, py); return; } const [x, z] = g;
    if (hit(T.mango[0], 4, T.mango[1], 2.6) < 1 || hit(T.banyan[0], 5.6, T.banyan[1], 3.8) < 1) { const m = hit(T.mango[0], 4, T.mango[1], 2.6) < 1, t = m ? T.mango : T.banyan; this.shake = 1; this.cue?.('shake', pan); this.drop(m ? 22 : 16, m ? this.place.mango : this.place.tips); this.flock(t[0], 5, t[1], 6, L.dark ? 'pigeon' : 'parrot'); return; }
    if (hit(T.stall[0], 1.5, T.stall[1], 1.6) < 1) { this.cue?.('kettle', pan); this.steam = 1; this.puff(T.stall[0], 1.2, T.stall[1] + 0.5, 36, ['orange', 'pink', 'lime', 'yellow', 'chalk'], 3.6, [0, 0.4], 1.1, -7, 1.6); return; }
    if (hit(T.booth[0], 1.4, T.booth[1], 1.1) < 1) { this.cue?.('phone', pan); this.ring = 1.6; return; }
    for (const p of this.place.lamps) if (hit(...p.p, 0.5) < 1) { p.off = !p.off; this.cue?.('switch', pan); return; }
    if (hit(-8.6, ROOF + 0.4, -2.4, 3.4) < 1 || hit(9, 3.2, -3.3, 2.6) < 1 || hit(14, 5.6, -10.6, 2.6) < 1) { const o = this.under(px, py, 3.2) || g; this.flock(o[0], 3.7, o[1], 6); return; }
    if (z < -9) { if (abs(z - canal(x)) < 1.8) { this.cue?.('plop', pan); this.drops(x, 0, z, 30, 4.5); return; } this.flock(x, 0.5, z, 5, 'egret'); this.puff(x, 0.4, z, 14, L.crops, 2, [0, 0], 1.2); return; }
    this.play(x, z, pan);
  }
  /** On open ground: a wooden top set spinning, a paper plane, or marbles. */
  play(x, z, pan) { const n = this.toyed = ((this.toyed ?? floor(this.r() * 3)) + 1) % 3, r = this.r; if (this.toys.length > 8) this.toys.shift(); if (n === 0) this.toys.push({ kind: 'top', x, z, t: 0, life: 11, a: r() * 6, c: [['red', 'yellow', 'green'], ['violet', 'orange', 'chalk'], ['blue', 'marigold', 'pink']][floor(r() * 3)] }); else if (n === 1) this.toys.push({ kind: 'plane', x, z, y: 0.6, t: 0, life: 9, a: r() * TAU, w: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5) }); else for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r(), v = 0.7 + r() * 1.4; this.toys.push({ kind: 'marble', x, z, vx: cos(a) * v, vz: sin(a) * v, t: 0, life: 7 + r(), c: ['green', 'sky', 'orange', 'violet', 'red', 'teal', 'yellow'][i] }); } this.dust(x, z, 10); this.cue?.(['whirr', 'gust', 'marbles'][n], pan); }
  /** In the sky: a shooting star by night, a kite's tug or birds by day. */
  shoot(px, py) { const pan = px / this.w; if (this.now.stars > 0.25) { this.meteor = { x: (px / this.w - 0.5) * this.w / this.h + 0.1, y: 1 - py / this.h + 0.04, t: 0 }; this.cue?.('chime', pan, 0.6); } else { const d = px > this.w / 2 ? -1 : 1; for (let i = 0; i < 7; i++) this.birds.push({ kind: 'egret', x: (pan - 0.5) * 60 - d * abs(i - 3) * 1.1, y: 9.5 + (0.24 - py / this.h) * 34, z: -26 + (i - 3) * 1.3, a: d * PI / 2, w: 0, v: 4, vy: 0, p: r7(i) }); this.cue?.('flutter', pan); } }

  /* ---------- the rare things ---------- */

  sight(id) {
    const can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(this)); if (this.rare) this.leave(); const pick = id && SIGHTS[id] ? id : can[floor(this.r() * can.length)]; if (!pick) return;
    const S = SIGHTS[pick], q = this.rare = { id: pick, t: 0, len: S.len, d: this.r() < 0.5 ? 1 : -1, seed: this.r() * 1e9 | 0, x: 0, y: 0, z: 0, yaw: 0, R: S.wide || 0 }; S.make?.(this, q); S.step(this, q, 0, 0.001); this.cue?.('ting', 0.5); setTimeout(() => { if (this.rare === q && S.cue) this.cue?.(S.cue, this.pan(q), 0.6); }, 900);
  }
  leave() { SIGHTS[this.rare.id].leave?.(this); this.rare = null; this.nextRare = 180 + this.r() * 300; }
  thunder() { this.flash = 1; for (const p of this.people) if (p.d?.kid && !p.asleep) p.hop(2.4); }

  /* ---------- time passing ---------- */

  tick(dt) {
    this.begun = true; this.t += dt; const L = this.look, A = L.air, r = this.r, W = this.light; if (this.pointer) this.pointer.age += dt; this.hurry = near(this.hurry, L.wet ? 1.3 : A.dust ? 1.25 : 1, 1, dt); this.shake = max(0, this.shake - dt * 0.7); this.flash = max(0, this.flash - dt * 1.7); this.steam = max(0, (this.steam || 0) - dt * 0.25); this.ring = max(0, (this.ring || 0) - dt); this.power = near(this.power, this.fuse, this.fuse ? 14 : 22, dt); this.static = max(0, this.static - dt * 0.22);
    // the light moves over, it does not jump
    const k = 1 - Math.exp(-1.4 * dt); this.now = Object.fromEntries(Object.entries(W).map(([n, v]) => { const o = this.now[n]; return [n, n === 'dir' || !v || !o ? v : Array.isArray(v) ? v.map((q, i) => lerp(o[i], q, k)) : typeof v === 'number' ? lerp(o, v, k) : v]; }));
    for (const p of this.people) p.tick(this, dt); apart(this, dt); this.people = this.people.filter(p => !p.gone);
    if (L.fall && !L.wet && r() < dt * (1.6 + A.wind * 4)) this.drop(1, this.place.mango); const wind = A.wind * 2.2, H = this.half + 2, wide = H / 9, spot = () => [(r() * 2 - 1) * H, 7, r() * 19 - 10], sky = (n, f) => { this.bucket += dt * n * wide; while (this.bucket > 1) { this.bucket--; f(...spot()); } };
    if (L.wet) sky(560 * min(1.5, A.wet), (x, y, z) => this.bits.push({ kind: 'rain', x: x + wind * 0.4, y: 7, z, vx: -wind * 1.4, vy: -14 - r() * 3, vz: 0, g: 0, t: 0, life: 0.6, s: 0.35 + r() * 0.35, c: 'cloud', floor: 0.02 }));
    if (A.snow) sky(60, (x, y, z) => this.bits.push({ kind: 'flake', x, y: 6.5, z, vx: -wind * 0.4, vy: -0.95 - r() * 0.7, vz: 0, g: 0, sway: r() * 6 + 0.01, t: 0, life: 9, s: 0.026 + r() * 0.03, c: 'snow', floor: 0.01 }));
    if (A.dust) sky(70, (x, y, z) => this.bits.push({ kind: 'grit', x: -H - 1, y: r() * 4, z, vx: 9 + r() * 7, vy: (r() - 0.5) * 0.8, vz: (r() - 0.5), g: 0, t: 0, life: 3, s: 0.14 + r() * 0.3, c: ['ochre', 'straw', 'cream'][floor(r() * 3)] }));
    for (const b of this.bits) { b.t += dt; if (b.down) continue; if (b.drag) { const q = Math.exp(-b.drag * dt); b.vx *= q; b.vz *= q; b.vy *= Math.exp(-b.drag * 0.4 * dt); } b.vy += b.g * dt; const f = b.kind === 'petal' ? wind * 0.9 + sin(this.t * 2 + b.a) * 0.7 : b.sway ? sin(this.t * 1.4 + b.sway) * 0.5 : 0; b.x += (b.vx + f) * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.w) b.a += b.w * dt; const fl = b.floor ?? 0.01; if (b.y < fl && b.vy < 0) { if (b.bounce && b.vy < -1) { b.y = fl; b.vy *= -b.bounce; b.vx *= 0.7; b.vz *= 0.7; } else { b.y = fl; b.down = 1; b.t = 'rain ember drop'.includes(b.kind) ? b.life : max(b.t, b.life - (b.kind === 'petal' ? 6 : b.kind === 'mango' ? 5 : 0.5)); } } } this.bits = this.bits.filter(b => b.t < b.life);
    for (const o of this.toys) { o.t += dt; if (o.kind === 'marble') { const q = Math.exp(-0.9 * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.vx *= q; o.vz *= q; } else if (o.kind === 'top') { o.x += cos(o.t * 1.3 + o.a) * 0.12 * dt; o.z += sin(o.t * 1.3 + o.a) * 0.12 * dt; } else { o.a += o.w * dt; const v = o.t < 5.5 ? 2.3 : 0.6; if (o.y > 0.05) { o.x += sin(o.a) * v * dt; o.z += cos(o.a) * v * dt; } o.y = max(0.04, o.t < 1.1 ? 0.6 + o.t * 1.7 : 2.5 - (o.t - 1.1) * 0.46 + sin(o.t * 2.4) * 0.14); } } this.toys = this.toys.filter(o => o.t < o.life);
    // egrets over the fields and parrots to the trees by day, a shooting star by night, lorries on the highway at any hour
    if (!L.dark && !L.wet && !(A.veil > 0.4) && (this.nextBirds -= dt) < 0) { this.nextBirds = 11 + r() * 14; const d = r() < 0.5 ? 1 : -1, e = r() < 0.6, z = e ? -16 - r() * 14 : -8 + r() * 3, X = this.lens * this.w / this.h * this.page(0, 5, z)[2] + 4; for (let i = 0; i < 7; i++) this.birds.push({ kind: e ? 'egret' : 'parrot', x: -d * (X + abs(i - 3) * 0.9), y: (e ? 5 : 6) + r() * 0.4, z: z + (i - 3) * 0.95, a: d * PI / 2, w: (r() - 0.5) * 0.04, v: e ? 3.1 : 4.4, vy: 0, p: r() * 6 }); }
    for (const b of this.birds) { b.a += b.w * dt; b.x += sin(b.a) * b.v * dt; b.z += cos(b.a) * b.v * dt; b.y += b.vy * dt; b.p += dt * (b.kind === 'egret' ? 8 : b.vy > 0.2 ? 21 : 14); } this.birds = this.birds.filter(b => abs(b.x) < 60 && b.z < 12 && b.z > -60 && b.y < 17);
    if (this.meteor && (this.meteor.t += dt) > 1.1) this.meteor = null; if (this.now.stars > 0.6 && (this.nextMeteor -= dt) < 0) { this.nextMeteor = 16 + r() * 30; this.meteor = { x: (r() - 0.4) * this.w / this.h * 0.9, y: 0.9 + r() * 0.08, t: 0 }; }
    if ((this.nextRoad -= dt) < 0) { this.nextRoad = 1.6 + r() * 4.5; const d = r() < 0.5 ? 1 : -1; this.road.push({ d, x: -d * 78, v: 9 + r() * 5, bus: r() < 0.35, c: ['blue', 'maroon', 'teal', 'ochre', 'red', 'green'][floor(r() * 6)] }); } for (const q of this.road) q.x += q.d * q.v * dt; this.road = this.road.filter(q => abs(q.x) < 80);
    if (this.rare) { const q = this.rare; q.t += dt; const u = q.t / q.len; if (u >= 1) this.leave(); else SIGHTS[q.id].step(this, q, u, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
  }

  /* ---------- drawing ---------- */

  render() {
    if (this.kiln.gl.isContextLost()) return; const h = this.live, L = this.look, t = this.t, l = this.now, S = this.set, lit = this.lamps = []; h.clear();
    for (const p of this.people) p.draw(h, this); if (this.rare) SIGHTS[this.rare.id].draw(h, this, this.rare, this.rare.t / this.rare.len);
    for (const b of this.birds) { const m = turnX(turnY(move(ID, b.x, b.y + sin(t * 2 + b.p) * 0.05, b.z), b.a), -clamp(b.vy) * 0.5); if (b.kind === 'egret') egret(h, m, b.p); else parrot(h, m, b.p, 1.5, b.kind === 'pigeon'); }
    for (const q of this.road) lorry(h, turnY(move(ID, q.x, 0, -66 + q.x * 0.06 + q.d * 0.9), q.d * PI / 2), q.c, L.dark || L.air.veil > 0.5, q.bus);
    for (const o of this.toys) this.toy(h, o); this.motes(h); this.flies(h);
    this.kiln.load('live', h);
    const X = w => w[0] > -this.w * 0.12 && w[0] < this.w * 1.12, dull = L.white ? 0.42 : 1, el = l.lamp * this.power * dull, all = lit.map(q => [q, max(l.lamp, 0.16) * dull]); if (el > 0.02) for (const p of this.place.lamps) if (!p.off && X(this.page(...p.p))) all.push([[...p.p, p.r, p.a, TUNGSTEN, p.y ?? -9, p.to], el]); all.length = min(all.length, LAMPS); const pos = new Float32Array(LAMPS * 4), col = new Float32Array(LAMPS * 3), way_ = new Float32Array(LAMPS * 4); all.forEach(([[x, y, z, reach, a, c, base, to], k], i) => { pos.set([x, y, z, reach], i * 4); col.set(c.map(v => v * a * k), i * 3); way_.set([...(to || [0, 0, 0]), base], i * 4); });
    const dim = k => { const v = lin(k); return L.night ? v.map((q, i) => lerp(q, [0.035, 0.14, 0.13][i], 0.5)) : L.dark ? v.map(q => q * 0.8) : v.map((q, i) => lerp(q, [0.2, 0.2, 0.05][i], 0.42)); }; const fl = this.flash * (0.6 + 0.4 * sin(t * 60)), A = L.air, asp = this.w / this.h, hor = this.hor, disc = p => [p[0] * asp / 2 * 0.9, hor + (1 - hor) * p[1]], M = this.meteor, sunny = l.sunAt && disc(l.sunAt), moon = l.moonAt && disc(l.moonAt), narrow = min(1, asp / 1.1), phase = (S.moon?.lit ?? 1) * ((S.moon?.waxing ?? true) !== !!S.south ? 1 : -1), white = L.white;
    this.kiln.draw({ vp: this.vp, roll: ROLL, gust: this.shake * 1.2, power: this.power, static: max(this.static, this.power < 0.5 ? 1 : 0),
      light: { uSun: l.dir, uSunC: l.sun.map(v => v + fl * 1.2), uSkyC: l.sky.map(v => v * (1 - 0.12 * (1 - this.power))), uGndC: l.ground, uHaze: l.haze, uFar: L.night ? 0.017 : 0.0135, uEye: EYE, uLamp: pos, uLampC: col, uLampD: way_, uLamps: all.length, uT: t, uClouds: L.dark ? 0 : l.clouds * 0.7, uWet: l.wet, uSnow: l.snow, uWind: A.wind, uVeil: l.veil, uDusty: l.dusty, uSM: this.sm },
      land: { uYardA: YARDS.a, uYardB: YARDS.b, uRainy: A.wet ? min(1.4, A.wet) : 0, uWater: L.water, uChalk: L.wet || white ? 0 : 0.85, uFloor: lin(L.floor), uDirt: lin(L.dirt), uGrass: dim(L.grass[0]), uGrass2: dim(L.grass[1]), uCrop1: dim(L.crops[0]), uCrop2: dim(L.crops[1]), uCrop3: dim(L.crops[2]), uPool: l.top.map((v, i) => lerp(v, l.mid[i], 0.5)) },
      sky: { uHor: hor, uAsp: asp, uTop: l.top, uMid: l.mid, uLow: l.low, uCloudA: l.cloudA, uCloudB: l.cloudB, uHill1: lin(white ? '#6f8794' : '#2c5a4a').map((v, i) => v * (0.25 + l.sky[i] + l.sun[i] * 0.25)), uHill2: lin(white ? '#a9bccb' : '#3f6f7a').map((v, i) => v * (0.25 + l.sky[i] + l.sun[i] * 0.3)), uShade: 1, uStars: l.stars * (1 + 0.8 * (1 - this.power)), uCover: l.cover, uRainb: A.wx === 'rain' ? 0 : 0, uDisc: l.disc, uMoon: moon ? [...moon, 0.052 * narrow, phase || 0.02] : [0, 0, 0, 0], uSunP: sunny ? [...sunny, 0.04 * narrow, clamp(1 - A.grey * 1.4)] : [0, 0, 0, 0], uMeteor: M ? [M.x - M.t * 0.62, M.y - M.t * 0.235, 0, sin(clamp(M.t / 1.1) * PI)] : [0, 0, 0, 0] },
      last: { uExp: l.exposure, uGlow: L.dark ? 0.36 : 0.16, uLine: max(1, this.canvas.height / 1000), uSat: 1.16, uTopD: [white || A.snow ? 0.62 : 0.82, L.dark ? 0.6 : 0.5], uInk: L.dark ? [0.002, 0.005, 0.012] : [0.012, 0.006, 0.006], uCalm: [0.5, 0.36, 0.3 / max(0.6, asp / 1.6), L.dark ? 0.16 : 0.44], uFlash: [0.8, 0.85, 1, fl] }, cut: L.dark ? 0.9 : 1.6 });
  }
  toy(h, o) {
    const k = min(1, (o.life - o.t) * 2); if (o.kind === 'marble') { h.put('ball', size(move(ID, o.x, 0.055, o.z), 0.055 * k), lin(o.c), lin('chalk'), 0, { gloss: 1, glow: 0.15 }); dark(h, o.x, o.z, 0.08, 0.5); }
    else if (o.kind === 'top') { const w = clamp((o.t - 7.5) / 1.6), m = size(turnY(turnZ(move(turnY(move(ID, o.x, 0.015 + w * 0.12, o.z), o.t * 3), 0, 0, 0), 0.05 + w * 1.25), o.t * 40 * (1 - w)), 1.5 * k); h.put('cone', size(turnX(move(m, 0, 0.2, 0), PI), 0.13, 0.2, 0.13), lin(o.c[0]), lin(o.c[1]), K.stripes, { q: [0, 4, 0, 0], gloss: 0.7 }); h.put('ball', size(move(m, 0, 0.2, 0), 0.13, 0.07, 0.13), lin(o.c[2]), lin(o.c[1]), K.stripes, { q: [0, 0, 6, 0], gloss: 0.7 }); h.put('rod', bone(m, [0, 0.25, 0], [0, 0.33, 0], 0.016), lin('brown'), lin('brown')); dark(h, o.x, o.z, 0.2, 0.5); if (this.r() < 0.05 && !w) this.dust(o.x, o.z); }
    else { const m = turnZ(turnX(turnY(move(ID, o.x, o.y, o.z), o.a), o.y > 0.05 ? sin(o.t * 2.4) * 0.12 : 0), o.y > 0.05 ? -o.w * 0.5 : 0); for (const s of [-1, 1]) h.put('pennant', size(turnX(turnZ(move(m, s * 0.012, 0, -0.26), s * -0.12), -PI / 2), 0.42 * k, 0.62 * k, 0.4), lin('chalk'), lin('sky')); h.put('box', size(move(m, 0, -0.08, 0), 0.02, 0.09, 0.5 * k), lin('cotton'), lin('cotton')); dark(h, o.x, o.z, 0.2, 0.3); }
  }
  /** Fireflies in the warm months; they come to the pointer. */
  flies(h) { const L = this.look, t = this.t; if (!L.dark || !L.fine || L.white || L.cold || L.air.veil > 0.4) return; const p = this.pointer?.age < 4 ? this.pointer : null; for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, z = 8 - i * 1.15 + sin(t * 0.17 + i) * 1.5; let x = way(z) + s * (3.4 + i % 5 * 1.9) + sin(t * 0.23 + i * 1.7) * 1.6, Z = z; if (p && i % 3 === 0) { const q = this.lure = min(1, (this.lure || 0) + 0.002); x = lerp(x, p.x + sin(t * 1.1 + i) * 0.9, q); Z = lerp(z, p.z + cos(t * 0.9 + i) * 0.8, q); } else if (!p) this.lure = max(0, (this.lure || 0) - 0.001); const on = max(0, sin(t * 1.3 + i * 2.4)); if (on > 0.1) h.put('bead', size(move(ID, x, 0.8 + sin(t * 0.7 + i) * 0.45 + i % 4 * 0.25, Z), 0.028 + max(0, -z) * 0.0015), lin('#d9ef5a'), lin('yellow'), 0, { glow: 6 * on }); } }
  /** Drops, flakes, dust, petals, sparks. */
  motes(h) {
    for (const b of this.bits) { const q = b.t / b.life, c = lin(b.c), m = move(ID, b.x, b.y, b.z), k = min(1, (1 - q) * 4); if (b.kind === 'rain' || b.kind === 'flake' || b.kind === 'grit') { const [px, py] = this.page(b.x, b.y, b.z), d = hypot((px / this.w - 0.5) / 0.26, (py / this.h - 0.36) / 0.2); if (d < 1 && (b.id ??= this.r()) > 0.12) continue; }
      if (b.kind === 'rain') h.put('wisp', bone(m, [0, 0, 0], [b.vx / b.vy * b.s, b.s, 0], 0.024), c, c, K.streak, { glow: 0.6 }); else if (b.kind === 'wisp') { const g = b.s * (0.6 + q * 1.5); h.put('wisp', size(m, g * 2.1, g * 0.62, 1), mix(c, lin('cream'), 0.35), c, K.dust, { seed: b.p, glow: 0.5 * min(1, q * 6) * (1 - q) ** 1.2 }); } else if (b.kind === 'grit') h.put('wisp', bone(m, [0, 0, 0], [b.s * 1.6, 0, 0], 0.02), c, c, K.streak, { glow: 0.6 }); else if (b.kind === 'flake') h.put('grain', size(m, b.s * k), c, c, K.mote, { glow: 0.2 }); else if (b.kind === 'drop') h.put('bead', bone(m, [0, 0, 0], [b.vx * 0.02, b.vy * 0.02 + 0.001, b.vz * 0.02], b.s * k), c, c, K.mote, { gloss: 1, glow: 0.12 }); else if (b.kind === 'petal') h.put('leaf', size(turnZ(turnX(turnY(m, b.a), b.down ? 0 : sin(b.a * 1.7) * 1.1), b.down ? 0 : cos(b.a * 1.3) * 0.8), b.s * 0.95 * k, b.s, b.s * 1.5 * k), c, c, K.leaf, { seed: 0.5 }); else if (b.kind === 'mango') h.put('ball', size(m, b.s * k, b.s * 1.25 * k, b.s * k), c, c, 0, { gloss: 0.5 }); else if (b.kind === 'ember') h.put('bead', size(m, b.s * k), c, c, 0, { glow: 4 * k }); else h.put('bead', size(m, b.s * k), c, c, K.mote, { gloss: 0 }); }
  }

  /* ---------- the engine's switches ---------- */

  // up to 60 frames a second while someone is at it (and at first, to judge the card); 30 when they only watch
  goal(now) { return this.gentle ? 1 / 31 : !this.settled || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }
  start() {
    this.running = true; if (this.raf || this.dead || document.hidden) return; this.last = 0;
    const loop = now => { this.raf = requestAnimationFrame(loop); if (!this.last) { this.last = now; return; } const gap = (now - this.last) / 1000; if (gap < this.goal(now) - 0.002) return; this.last = now; this.pace(gap); this.tick(min(0.06, gap)); this.render(); }; this.raf = requestAnimationFrame(loop);
  }
  // on a slow card, a smaller picture: decided once or twice in the first seconds, never later
  pace(gap) { if (this.settled || ++this.seen < 14) return; if (gap > (this.gentle ? 0.055 : 0.045)) this.slow++; if (this.seen < 74) return; if (this.slow > 36 && this.cut !== 3) { this.cut = (this.cut || 0) + 1; this.budget = this.canvas.width * this.canvas.height * 0.55; this.seen = this.slow = 0; this.resize(); } else this.settled = true; }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.pause(); this.renderStill(); }
  renderStill() { if (!this.raf && !this.running && this.warmed !== this.key) { this.warmed = this.key; const c = this.cue; this.cue = null; for (let i = 0; i < 90; i++) this.tick(0.05); this.cue = c; } this.now = this.light; this.render(); }
  destroy() { this.dead = true; this.running = false; this.pause(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.removeEventListener('visibilitychange', this.onVis); this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.kiln.destroy(); }
}
const r7 = i => i * 1.7;
