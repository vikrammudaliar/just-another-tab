// Tiny city: a town small enough to stand on your desk. By day it is all white, like the model an architect makes, and by
// night all black; the colour is in the places people go to be happy. The square in the middle has four swimming
// pools, and the pools are the time: at each minute the water runs into its new shape, and the swimmers with it.
//
// Traffic keeps to its lane and stops at red, a train crosses on the viaduct, boats go along the canal, somebody is
// always playing something. When it rains out come the umbrellas; when the ponds freeze people skate.
// Click a building and colour pours over it; click a car, a tree, a boat, a walker, a duck, the train, the water.
//
// shapes.js is the bench the models are made at, town.js the plan, light.js the hours and weathers, lens.js the camera
// (WebGL 2), life.js the traffic and everybody in it, and sights.js the rare things. This file is what happens.

import { TAU, clamp, ease, mix, rgb, rngOf } from './shapes.js';
import { KERB, PITCH, RING, SQUARE, TURN, YEAR, plan, ringOf, toWorld } from './town.js';
import { lightOf } from './light.js';
import { EXPOSURES, Lens } from './lens.js';
import { MODELS, canalWay, clearOf, drive, lanes, railWay, roadY, shades, signal, walkRound } from './life.js';
import { SIGHTS } from './sights.js';

const { sin, cos, abs, max, min, PI, hypot, floor, sqrt, atan2, exp } = Math;
const LEFT = new Set(['cool', 'spring', 'hot', 'monsoon', 'postmonsoon']);   // where the seasons are India's, they drive on the left
const PLAIN = [[0.82, 0.82, 0.84, 0], [0.62, 0.64, 0.68, 0], [0.12, 0.13, 0.15, 0]], NONE = [0, 0, 0, 0], TOP = 0.16;
const near = (a, b) => (((a - b) % TAU) + TAU + PI) % TAU - PI;

/** The time as pools: how far every place is from the water's edge. @returns {{w: number, h: number, data: Uint8Array}} */
export function poolsOf(text, W, D, wide, deep, font = "500 200px 'Clock Fredoka', 'Fredoka', ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif") {
  const w = 384, h = 160, data = new Uint8Array(w * h).fill(255); if (!text) return { w, h, data };
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.font = font; g.textBaseline = 'alphabetic'; const m = g.measureText(text), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, d = g.measureText('0'), up = d.actualBoundingBoxAscent, kx = wide / (l + r) * w / (2 * W), ky = deep / up * h / (2 * D);
  g.setTransform(kx, 0, 0, ky, w / 2 - (r - l) / 2 * kx, h / 2 + up / 2 * ky); g.fillText(text, 0, 0); const px = g.getImageData(0, 0, w, h).data, sx = 2 * W / w, sy = 2 * D / h;
  // exact distances, along the rows and then down the columns
  const field = inside => { const f = new Float64Array(w * h); for (let i = 0; i < f.length; i++) f[i] = (px[i * 4 + 3] > 127) === inside ? 0 : 1e9; const line = (n, at, s) => { const v = [], z = [], q = new Float64Array(n); for (let i = 0; i < n; i++) q[i] = f[at(i)]; let k = 0; v[0] = 0; z[0] = -1e18; z[1] = 1e18; for (let i = 1; i < n; i++) { let x; for (;;) { const j = v[k]; x = ((q[i] + (i * s) ** 2) - (q[j] + (j * s) ** 2)) / (2 * s * s * (i - j)); if (x > z[k] || k === 0) break; k--; } if (x <= z[k]) { v[k] = i; } else { v[++k] = i; z[k] = x; } z[k + 1] = 1e18; if (k === 0) z[0] = -1e18; } k = 0; for (let i = 0; i < n; i++) { while (z[k + 1] < i) k++; f[at(i)] = ((i - v[k]) * s) ** 2 + q[v[k]]; } }; for (let y = 0; y < h; y++) line(w, i => y * w + i, sx); for (let x = 0; x < w; x++) line(h, i => i * w + x, sy); return f; };
  const out = field(true), inn = field(false); for (let i = 0; i < data.length; i++) data[i] = clamp(((sqrt(out[i]) - sqrt(inn[i])) - 0.045) / 2 + 0.5) * 255; return { w, h, data };
}

export class TinyCity {
  static supported() { return Lens.supported(); }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, clockRect?: () => object|null}} opts */
  constructor(canvas, { interactive = true, clockRect = null } = {}) {
    this.canvas = canvas; this.lens = new Lens(canvas); for (const [k, f] of Object.entries(MODELS)) this.lens.kind(k, f()); // the clock's box within the canvas, wherever on the page that is; none if the page has no clock to measure
    this.clockRect = () => { const q = clockRect?.(); if (!q || !(q.width > 8 && q.height > 4)) return null; const c = canvas.getBoundingClientRect(), left = q.left - c.left, top = q.top - c.top; return { left, top, right: left + q.width, bottom: top + q.height, width: q.width, height: q.height }; };
    this.ownsClock = true; this.shown = true; this.text = ''; this.r = rngOf((Date.now() & 0xffff) + 5);
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true } }; this.t = this.r() * 60; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.seen = 0; this.flash = 0; this.morph = 1; this.wind = 0; this.hush = 0;
    this.rings = []; this.spills = []; this.bits = []; this.jumps = []; this.pointer = { x: 0, y: 0, on: 0, wx: 0, wz: 0 }; this.rare = null; this.had = []; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300; this.pic = 0;
    const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details'), at = (e, fn) => { const q = canvas.getBoundingClientRect(); fn(e.clientX - q.left, e.clientY - q.top); };
    this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); at(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if (!calm(e) && !e.button) at(e, (x, y) => this.poke(x, y)); }; this.onVis = () => (document.hidden ? this.pause() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.pause(); }; this.onBack = () => { this.lens.setup(); this.town = null; this.arrange(); if (this.running) this.start(); else this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
  }

  /* ---------- the window ---------- */

  measure() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k); if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k; const box = this.clockRect?.() || null, unit = this.unit = min(h / 34.6, w / 27.4), cy = this.cy = clamp(box ? box.bottom + h * 0.026 : h * 0.375, h * 0.24, h * 0.5); return this.lens.view(cw, ch, unit * k, cw / 2, cy * k);
  }
  /** Build the town if the window shows more of it than there is, and put the pools where the clock is. */
  arrange() {
    const moved = this.measure(), { lens, W, H, unit, cy, look } = this, half = W / 2 / unit, z0 = -cy / unit / 0.7 - 2, z1 = (H - cy) / unit / 0.7 + 1, T = this.town;
    if (!T || T.season !== look.season || T.half < half || T.z0 > z0 || T.z1 < z1) { const p = plan({ w: half + 1, z0, z1, season: look.season }), w = half + 8; this.town = { ...p, season: look.season, half: half + 1, z0, z1, box: [-w, z0 - 6, 2 * w, z1 - z0 + 12] }; lens.setTown(this.town); this.people(); }
    if (moved || !T || T !== this.town) this.develop();
    this.lay();
  }
  resize() { this.arrange(); if (!this.raf) this.render(); }
  develop(soft = false) { this.light = lightOf(this.look, this.town.year); this.light.bake.all = this.light; this.fade = soft && this.raf ? 1 : 0; this.lens.begin(this.light.bake); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object}} look */
  setLook(look) {
    const was = this.look, l = this.look = { ...was, ...look }, first = !this.town, key = q => [q.time, q.wx, q.season, q.moon?.lit?.toFixed(1)].join(); if (first || was.season !== l.season) this.arrange(); else if (key(was) !== key(l)) { this.develop(true); this.mood(); } else if (abs((this.lit ?? 9) - l.u) > 0.03) this.develop();
    this.lit = this.light ? l.u : 9; if (was.season !== l.season && !first) this.leave(); if (!this.raf) this.render();
  }

  /* ---------- the time ---------- */

  setTime(text) { if (text === this.text) return; this.text = text; this.lay(true); if (!this.raf) this.render(); }
  setClockVisible(on) { if (on === this.shown) return; this.shown = on; this.lay(true); if (!this.raf) this.render(); }
  // the pools lie where the page's digits would be, drawn out so that they look upright from here, and in a very wide
  // or very narrow window they are sized to the square rather than to the page
  lay(flow = false) {
    if (!this.town) return; const { lens, k, W, unit, cy } = this, b = { ...(this.clockRect?.() || { left: W / 2 - 6 * unit, right: W / 2 + 6 * unit, top: cy - 4.4 * unit, bottom: cy - 0.5 * unit }) }, tall = b.bottom - b.top, fit = clamp(tall, 3.4 * unit, 4.1 * unit) / max(1, tall), mid = (b.left + b.right) / 2, wideHalf = (b.right - b.left) / 2 * fit; b.top = b.bottom - tall * fit; b.left = mid - wideHalf; b.right = mid + wideHalf; const grow = 0.07 * (b.bottom - b.top), mx = (b.left + b.right) / 2 * k, a = lens.ground(mx, (b.top - grow) * k, TOP), c = lens.ground(mx, (b.bottom + grow) * k, TOP), my = (b.top + b.bottom) / 2 * k, l = lens.ground(b.left * k, my, TOP), r = lens.ground(b.right * k, my, TOP), z = (a[1] + c[1]) / 2, deep = c[1] - a[1], wide = (r[0] - l[0]) * 1.04;
    const key = [this.text, this.shown, z.toFixed(2), deep.toFixed(2), wide.toFixed(2), document.fonts?.check?.("500 20px 'Clock Fredoka'")].join(); if (key === this.laid) return; this.laid = key; this.place = [z, wide / 2 + 1, deep / 2 + 1, 1];
    const next = poolsOf(this.shown ? this.text : '', this.place[1], this.place[2], wide, deep); if (flow && this.raf && this.pools) { this.lens.setSign(0, this.pools); this.morph = 0; if (this.shown) this.cue?.('wash', 0.5, 0.4); } else { this.lens.setSign(0, next); this.morph = 1; } this.lens.setSign(1, next); this.pools = next; this.dive();
  }
  /** How far a place is from the pools' edge; below 0 it is in the water. */
  wet(x, z) { const P = this.pools, [zc, hw, hd] = this.place || []; if (!P || !P.data) return 1; const u = floor((x / hw * 0.5 + 0.5) * P.w), v = floor(((z - zc) / hd * 0.5 + 0.5) * P.h); return u < 0 || v < 0 || u >= P.w || v >= P.h ? 1 : (P.data[v * P.w + u] / 255 - 0.5) * 2; }
  dip() { if (!this.place) return null; const [zc, hw, hd] = this.place; for (let i = 0; i < 300; i++) { const x = (this.r() * 2 - 1) * hw, z = zc + (this.r() * 2 - 1) * hd; if (this.wet(x, z) < -0.17) return [x, z]; } return null; }
  dive() { if (!this.bathers) return; for (const b of this.bathers) if (this.wet(b.x, b.z) > -0.1) { const p = this.dip(); if (p) [b.x, b.z] = p; b.hid = !p; } else b.hid = false; }

  /* ---------- who is about ---------- */

  someone(o = {}) { const { r, C } = this, c = r() < 0.72 ? C.gay[floor(r() * C.gay.length)] : [[0.8, 0.8, 0.8], [0.1, 0.12, 0.2], [0.35, 0.4, 0.5]][floor(r() * 3)]; return { c: [...c, r() ** 0.8], ph: r() * TAU, v: 0.42 + r() * 0.25, id: r() * 9, up: 0, wave: 0, brolly: C.gay[floor(r() * C.gay.length)], ...o }; }
  people() {
    const { r, town: T } = this, C = this.C = shades(T.year), { half, z0, z1 } = T, seen = (x, z) => abs(x) < half + 1.5 && z > z0 - 1 && z < z1 + 2, pick = a => a[floor(r() * a.length)];
    this.trees = T.trees.map(t => ({ ...t, c: [...rgb(t.c), 0], shake: 0 })); const side = LEFT.has(T.season) ? -1 : 1, reach = hypot(half + 3, max(-z0, z1) + 3);
    // traffic, on the lanes that come into view
    this.cars = []; let id = 0; for (const way of lanes(reach, side)) { let any = false; for (let s = 0; s < way.len; s += 2) { const p = way.at(s); if (seen(p[0], p[1])) { any = true; break; } } if (!any) continue; for (let s = 2 + r() * 9; s < way.len - 3; s += 9 + r() * 14) { const k = r(), kind = k < 0.56 ? 'car' : k < 0.7 ? 'taxi' : k < 0.82 ? 'van' : k < 0.92 ? 'bus' : 'truck', c = kind === 'taxi' ? [1, 0.62, 0.02, 0] : kind === 'bus' ? [...C.gay[0], 0] : r() < 0.42 ? [...pick(C.gay), 0] : pick(PLAIN); const len = { bus: 2.06, truck: 1.7, van: 1.12 }[kind] || 1; if (clearOf(way, s, len)) this.cars.push({ way, s, v: 1.6, top: 1.9 + r() * 0.8, len, kind, c, id: id++, wait: 0, hop: 0 }); } }
    this.lights = []; const n = Math.ceil(reach / PITCH); for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) { const p = (i + 0.5) * PITCH, q = (j + 0.5) * PITCH, [x, z] = toWorld(p, q); if (j === 1 || !seen(x, z) || ringOf(x, z, RING + 0.5) < 1) continue; for (const [a, b, axis] of [[-1.5, 1.5 * side, 'p'], [1.5, -1.5 * side, 'p'], [1.5 * side, 1.5, 'q'], [-1.5 * side, -1.5, 'q']]) { const [X, Z] = toWorld(p + a, q + b); this.lights.push({ x: X, z: Z, axis }); } }
    // walkers round the blocks and the square, and some with a dog
    this.walkers = []; for (const w of T.walks) if (seen(w.x, w.z)) { const way = walkRound(w); for (let i = 0; i < 5; i++) this.walkers.push(this.someone({ way, s: r() * way.len, d: r() < 0.5 ? 1 : -1, off: (r() - 0.5) * 0.3, y: KERB, dog: r() < 0.12 ? pick([[0.45, 0.25, 0.12, 0], [0.8, 0.75, 0.68, 0], [0.12, 0.1, 0.1, 0]]) : null })); }
    for (let i = 0; i < 20; i++) this.walkers.push(this.someone({ g: r() * TAU, k: 0.8 + r() * 0.13, d: r() < 0.5 ? 1 : -1, y: TOP, dog: i % 7 === 0 ? [0.45, 0.25, 0.12, 0] : null }));
    this.bathers = Array.from({ length: 11 }, (_, i) => this.someone({ x: 99, z: 0, a: r() * TAU, float: i % 4 === 3, v: 0.25 + r() * 0.2 }));
    this.laps = T.pools.filter(p => seen(p.x, p.z)).flatMap(p => Array.from({ length: p.lanes ? p.lanes : r() < 0.6 ? 1 : 0 }, (_, i) => this.someone({ p, lane: p.lanes ? (i + 0.5) / p.lanes - 0.5 : 0, q: r() * 2, float: !p.lanes && r() < 0.6 })));
    this.ducks = T.ponds.filter(p => seen(p.x, p.z)).flatMap(p => Array.from({ length: 5 }, (_, i) => ({ p, g: r() * TAU, k: 0.35 + r() * 0.3, d: i % 2 ? 1 : -1, c: i === 0 ? [1, 0.7, 0.05, 0] : [0.85, 0.85, 0.85, 0], s: i === 0 ? 1.2 : 0.9, x: 0, z: 0, a: 0 })));
    this.strollers = T.ponds.filter(p => seen(p.x, p.z)).flatMap(p => Array.from({ length: 5 }, () => this.someone({ p, g: r() * TAU, d: r() < 0.5 ? 1 : -1 })));
    this.games = T.games.filter(g => seen(g.x, g.z)).map(g => ({ ...g, ball: { u: 0, v: 0, y: 0, vu: 0, vv: 0, vy: 0 }, team: Array.from({ length: { football: 12, basket: 6, tennis: 2, play: 6, crowd: floor(g.w * g.d * 1.1) }[g.kind] }, (_, i) => this.someone({ u: (r() - 0.5) * g.w, v: (r() - 0.5) * g.d, i, c: g.kind === 'football' || g.kind === 'basket' ? [...C.gay[i % 2 ? 0 : 2], r()] : [...pick(C.gay), r()] })) }));
    const canal = [canalWay(side), canalWay(-side)]; this.boats = Array.from({ length: 7 }, (_, i) => ({ way: canal[i % 2], dir: i % 2 ? -1 : 1, s: (i * 19 + r() * 9) % 138, v: 0.55 + r() * 0.4, kind: i % 3 === 1 ? 'sail' : 'boat', c: [...C.gay[i % C.gay.length], 0], kick: 0 }));
    this.rail = railWay(); this.train = { s: 38 + r() * 20, dir: 1, v: 6.4, wait: 0, c: [...C.gay[0], 0] }; this.birds = Array.from({ length: 16 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (7.6 + r() * 2), z: 3.6 + r() * 1.6, y: TOP, a: r() * TAU, home: i % 2 ? 1 : -1, fly: 0, ph: r() * TAU, c: i % 5 ? [0.55, 0.57, 0.62, 0] : [0.85, 0.85, 0.85, 0] }));
    this.wisps = Array.from({ length: 5 }, (_, i) => ({ x: (i / 5 - 0.5) * 2 * half + r() * 5, z: i % 2 ? z0 + 5 + r() * 3 : 15 + r() * 8, s: 0.8 + r() * 0.7, y: 6.4 + r() })); this.rings = []; this.dive(); this.mood();
  }
  mood() { const { wx, season, time } = this.look, wet = wx === 'rain' || wx === 'storm'; this.wetOut = wet; this.cold = !!this.town.year.ice || wx === 'snow'; this.few = (time === 'night' ? 0.55 : time === 'dawn' ? 0.6 : 1) * (wx === 'storm' || wx === 'dust' ? 0.4 : wet ? 0.7 : 1); this.outdoor = !wet && wx !== 'snow' && wx !== 'dust'; this.festive = season === 'winter' || season === 'postmonsoon'; const C = this.C, snow = { kind: 1, n: 900, v: [0.75, 0.35, 2.1, 0.95], cols: [0.95, 0.97, 1, 1, 1, 1, 0.9, 0.94, 1] }, night = time === 'night', W = clamp(this.town.box[2] / 70, 0.4, 2), fall = this.town.year; let f = null;
    if (wet) f = { kind: 0, n: wx === 'storm' ? 900 : 520, v: [15, wx === 'storm' ? 4.5 : 1.4, 0.75, night ? 0.22 : 0.6], cols: night ? [0.5, 0.6, 0.75, 0.5, 0.6, 0.75, 0.5, 0.6, 0.75] : [0.8, 0.85, 0.92, 0.8, 0.85, 0.92, 0.7, 0.76, 0.86] }; else if (wx === 'snow') f = snow; else if (wx === 'dust') f = { kind: 1, n: 700, v: [0.35, 5, 1.1, 0.5], cols: [0.75, 0.5, 0.24, 0.6, 0.4, 0.2, 0.85, 0.65, 0.4] }; else if (fall.fall) { const c = rgb(fall.fall), d = C.trees[0], k = night ? 0.3 : 0.9; f = { kind: 2, n: 110, v: [0.5, 0.55, 2.6, 1], cols: [...c, ...d, ...C.trees[1]].map(v => v * k) }; } this.fall = f && { ...f, n: Math.round(f.n * W * (this.look.wx === 'fog' ? 0.3 : 1)) }; }

  /* ---------- your hand ---------- */

  stir(x, y) {
    const P = this.pointer, [wx, wz] = this.lens.stage ? this.lens.ground(x * this.k, y * this.k, 0.1) : [0, 0], d = hypot(wx - P.wx, wz - P.wz); if (P.on > 0 && d > 0.45 && this.isWater(wx, wz)) this.ring(wx, wz, 0.55); if (P.on > 0 && d > 0.1) for (const t of this.trees || []) if (abs(t.x - wx) < 0.7 && abs(t.z - wz - 0.8) < 0.8) t.shake = max(t.shake, 0.25);
    if (P.on > 0 && d < 0.25) { P.on = 1; return; } P.x = x; P.y = y; P.wx = wx; P.wz = wz; P.on = 1;
  }
  isWater(x, z) { if (this.wet(x, z) < 0) return 'pools'; for (const p of this.town?.ponds || []) if (hypot((x - p.x) / p.rx, (z - p.z) / p.rz) < 0.95) return p; for (const p of this.town?.pools || []) { const c = cos(TURN), s = sin(TURN), dx = x - p.x, dz = z - p.z, u = dx * c - dz * s, v = dx * s + dz * c; if (p.y < 0.5 && abs(u) < p.w / 2 && abs(v) < p.d / 2) return p; } const q = x * sin(TURN) + z * cos(TURN) - PITCH * 1.5; return abs(q) < 1.7 && ringOf(x, z, RING) > 1 ? 'canal' : null; }
  ring(x, z, k = 1) { this.rings.push({ x, z, t: 0, k }); if (this.rings.length > 16) this.rings.shift(); }
  splash(x, y, z, n = 14, c = null) { const r = this.r; for (let i = 0; i < n; i++) { const g = r() * TAU, v = 0.4 + r() * 1.2; this.bits.push({ x, y, z, vx: cos(g) * v, vz: sin(g) * v, vy: 1.8 + r() * 2.6, t: 0, life: 1.2, c: c || [0.45, 0.88, 0.98, 0], s: 0.6 + r() * 0.8, g: 7 }); } if (this.bits.length > 260) this.bits.splice(0, this.bits.length - 260); }
  /** Where a click lands on the town: the nearest wall or roof along the line of sight, or the ground. */
  touchdown(px, py) {
    const { o, d } = this.lens.ray(px * this.k, py * this.k), C = cos(TURN), S = sin(TURN); let t = -o[1] / d[1] + 0.05 / d[1], hit = null; for (const b of this.town.solids) { const ox = o[0] - b.x, oz = o[2] - b.z, O = [ox * C - oz * S, o[1], ox * S + oz * C], D = [d[0] * C - d[2] * S, d[1], d[0] * S + d[2] * C], lo = [-b.w / 2, 0, -b.d / 2], hi = [b.w / 2, b.h, b.d / 2]; let a = 0, e = t; for (let i = 0; i < 3; i++) { let p = (lo[i] - O[i]) / D[i], q = (hi[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; a = max(a, p); e = min(e, q); } if (a < e && a < t) { t = a; hit = b; } } return { x: o[0] + d[0] * t, y: o[1] + d[1] * t, z: o[2] + d[2] * t, hit };
  }
  poke(x, y) {
    if (!this.town || !this.lens.baked) return; const { k, r, unit: U } = this, pan = x / this.W, X = x * k, Y = y * k; let best = 1, what = null; const test = (o, wx, wy, wz, R, fn) => { const [a, b] = this.lens.spot(wx, wy, wz), d = hypot(a - X, b - Y) / (max(R * U, 11) * k); if (d < best) { best = d; what = () => fn(o); } };
    const R = this.rare; if (R && R.x !== undefined) test(R, R.x, R.y, R.z, R.R || 2, o => { o.poke = 1; this.cue?.(SIGHTS[o.id].cue || 'tinkle', pan); });
    for (const c of this.cars) test(c, c.x, 0.25, c.z, c.len * 0.55, o => { o.hop = 1; o.hurry = 2.5; o.wait = 9; this.cue?.('beep', pan); });
    for (const w of [...this.walkers, ...this.strollers]) if (w.x !== undefined && !w.hid) test(w, w.x, w.y + 0.25, w.z, 0.28, o => { o.up = 1; o.wave = 2.4; this.cue?.('blip', pan); });
    for (const b of this.boats) test(b, b.x, 0, b.z, 0.65, o => { o.kick = 1; this.cue?.('tinkle', pan); this.splash(o.x, -0.35, o.z, 10); this.ring(o.x, o.z, 1.3); }); for (const b of this.ducks) test(b, b.x, 0.15, b.z, 0.25, o => { o.dash = 1; this.cue?.('duck', pan); this.ring(o.x, o.z); });
    for (const b of this.train.at || []) test(b, b[0], b[1] + 0.35, b[2], 1.2, () => { this.train.toot = 1; this.train.v = 11; this.cue?.('toot', pan); });
    for (const t of this.trees) test(t, t.x, t.y + 0.75 * t.s, t.z, 0.42 * t.s, o => { o.shake = 1; this.cue?.('shake', pan, 0.35); for (let i = 0; i < 9; i++) this.bits.push({ x: o.x + (r() - 0.5) * 0.6, y: o.y + 0.7 * o.s + r() * 0.4, z: o.z + (r() - 0.5) * 0.6, vx: (r() - 0.5) * 0.8, vy: 0.5 + r(), vz: (r() - 0.5) * 0.8, t: 0, life: 2.6, c: this.cold && r() < 0.7 ? [0.95, 0.96, 1, 0] : o.c, s: 0.55 + r() * 0.5, g: 1.1 }); if (r() < 0.6) this.flush(o.x, o.y + o.s, o.z); });
    for (const w of this.town.wheels) test(w, w.x, w.y, w.z, 1.9, () => { this.spin = 1; this.cue?.('chime', pan); }); for (const m of this.town.mills) test(m, m.x, m.y, m.z, 0.9, () => { this.gale = 1; this.cue?.('gust', pan); });
    if (what) { what(); return; }
    const at = this.touchdown(x, y), water = !at.hit && this.isWater(at.x, at.z);
    if (water) { if (water === 'pools') { this.jumps.push(this.someone({ x: at.x, z: at.z, t: 0, a: r() * TAU, dx: (r() < 0.5 ? 1 : -1) * 1.1 })); if (this.jumps.length > 8) this.jumps.shift(); return; } this.ring(at.x, at.z, 1.2); this.splash(at.x, water === 'canal' ? -0.4 : 0.1, at.z); this.cue?.('plop', pan); if (water.rx && this.ducks.length < 30) this.ducks.push({ p: water, g: atan2((at.z - water.z) / water.rz, (at.x - water.x) / water.rx), k: 0.5, d: 1, c: [1, 0.72, 0.03, 0], s: 1.2, x: at.x, z: at.z, a: 0, dash: 1 }); return; }
    const G = this.C.gay, c = G[this.pic++ % G.length]; this.spills.push({ x: at.x, y: max(at.y, 0.1), z: at.z, t: 0.01, c }); if (this.spills.length > 8) this.spills.shift(); this.splash(at.x, at.y + 0.1, at.z, 12, [...c, 0]); this.cue?.('paint', pan);
  }
  flush(x, y, z) { const r = this.r; for (let i = 0; i < 4; i++) this.birds.push({ x, y, z, a: r() * TAU, home: 0, fly: 4, ph: r() * TAU, c: [0.55, 0.57, 0.62, 0], gone: 5 }); if (this.birds.length > 60) this.birds.splice(16, 4); }
  thunder() { this.flash = 1; for (const b of this.birds) b.fly = max(b.fly, 2); }

  sight(id) {
    const c = { night: this.look.time === 'night', dark: this.look.time !== 'day', fine: !this.wetOut && this.look.wx !== 'fog', cold: this.cold }, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)); if (!can.length || !this.town) return; let pick = can.includes(id) ? id : null; if (!pick) { let left = can.filter(k => !this.had.includes(k)); if (!left.length) { this.had = []; left = can; } pick = left[floor(this.r() * left.length)]; }
    this.had.push(pick); const S = SIGHTS[pick]; for (const [k, f] of Object.entries(S.models || {})) if (!this.lens.kinds[k]) this.lens.kind(k, f()); this.rare = { id: pick, t: 0, d: this.r() < 0.5 ? 1 : -1 }; S.make?.(this, this.rare); this.cue?.('ting', 0.5);
  }
  leave() { this.rare = null; this.hush = 0; this.nextRare = 180 + this.r() * 300; }

  /* ---------- one step ---------- */

  step(dt) {
    const t = (this.t += dt), { r, pointer: P } = this; this.flash *= exp(-dt * 5); P.on = max(0, P.on - dt / 1.5); if (this.morph < 1) { this.morph = min(1, this.morph + dt / 2.6); if (this.morph === 1) this.lens.setSign(0, this.pools); } this.spin = max(0, (this.spin || 0) - dt / 5); this.gale = max(0, (this.gale || 0) - dt / 4); this.turnW = (this.turnW || 0) + dt * (0.16 + this.spin * 1.6); this.turnM = (this.turnM || 0) + dt * (0.5 + this.light.wind * 14 + this.gale * 7);
    this.wind += (this.light.wind + this.gale * 0.1 - this.wind) * min(1, dt); drive(this.cars, t, dt, this.look.wx === 'snow' || this.look.wx === 'fog' ? 0.7 : 1); for (const c of this.cars) { c.hop = max(0, c.hop - dt * 1.7); if (c.again) { c.again = false; if (c.kind === 'car' && r() < 0.5) c.c = r() < 0.42 ? [...this.C.gay[floor(r() * this.C.gay.length)], 0] : PLAIN[floor(r() * 3)]; } }
    const stroll = w => { w.up = max(0, w.up - dt * 1.6); w.wave = max(0, w.wave - dt); const go = w.wave > 0 ? 0 : w.v * (this.wetOut ? 1.5 : 1); w.ph += go * dt * 15; return go * dt; };
    for (const w of this.walkers) { const go = stroll(w); if (w.way) { w.s += go * w.d; const p = w.way.at(w.s); w.x = p[0] + sin(p[2]) * w.off; w.z = p[1] + cos(p[2]) * w.off; w.a = p[2] + (w.d < 0 ? PI : 0); w.y = KERB; if (ringOf(w.x, w.z, RING) < 1) w.y = 0.07; } else { w.g += go * w.d / 11; const A = SQUARE[0] * w.k, B = SQUARE[1] * w.k; w.x = cos(w.g) * A; w.z = sin(w.g) * B; w.a = atan2(-cos(w.g) * B * w.d, -sin(w.g) * A * w.d); } }
    for (const w of this.strollers) { const go = stroll(w), k = [w.p.rx + 0.3, w.p.rz + 0.3]; w.g += go * w.d / k[0]; if (this.cold && this.town.year.ice) { w.skate = true; const q = 0.45 + 0.3 * sin(w.id * 3); w.g += dt * w.d * 0.55; w.x = w.p.x + cos(w.g) * w.p.rx * q; w.z = w.p.z + sin(w.g) * w.p.rz * q; w.y = w.p.y; w.a = atan2(-cos(w.g) * w.d, -sin(w.g) * w.d); } else { w.x = w.p.x + cos(w.g) * k[0]; w.z = w.p.z + sin(w.g) * k[1]; w.y = 0.12; w.a = atan2(-cos(w.g) * k[1] * w.d, -sin(w.g) * k[0] * w.d); } }
    for (const b of this.bathers) if (!b.hid) { const v = b.float ? 0.08 : b.v; let x = b.x + cos(b.a) * v * dt, z = b.z - sin(b.a) * v * dt; if (this.wet(x + cos(b.a) * 0.12, z - sin(b.a) * 0.12) > -0.15) { b.a += (b.turn ||= r() < 0.5 ? 1 : -1) * dt * 5; if (this.wet(b.x, b.z) > -0.1) { let g = b.a, m = 9; for (let i = 0; i < 8; i++) { const h = i / 8 * TAU, q = this.wet(b.x + cos(h) * 0.2, b.z - sin(h) * 0.2); if (q < m) { m = q; g = h; } } b.x += cos(g) * dt * 0.5; b.z -= sin(g) * dt * 0.5; if (this.wet(b.x, b.z) > 0.12) { const p = this.dip(); if (p) [b.x, b.z] = p; } } } else { b.x = x; b.z = z; b.turn = 0; b.a += sin(t * 0.5 + b.id) * dt * 0.4; } b.ph += dt * (b.float ? 0.5 : 6); if (!b.float && r() < dt * 0.7) this.ring(b.x, b.z, 0.4); }
    for (const j of this.jumps) { const was = j.t; j.t += dt / 0.75; if (was < 1 && j.t >= 1) { this.ring(j.x, j.z, 1.5); this.splash(j.x, TOP, j.z, 22); this.cue?.('plop', 0.5 + j.x / 40); if (this.bathers.length < 22) this.bathers.push({ ...j, float: false }); } } this.jumps = this.jumps.filter(j => j.t < 1);
    for (const l of this.laps) { l.q += dt * l.v * (l.float ? 0.12 : 1) / l.p.w * 1.6; l.ph += dt * 7; }
    for (const d of this.ducks) { d.dash = max(0, (d.dash || 0) - dt * 0.8); const curious = P.on > 0 && hypot(P.wx - d.p.x, P.wz - d.p.z) < d.p.rx * 1.2; d.g += dt * d.d * (0.12 + d.dash * 1.4); let tx = d.p.x + cos(d.g) * d.p.rx * d.k, tz = d.p.z + sin(d.g) * d.p.rz * d.k; if (curious) { const q = hypot((P.wx - d.p.x) / d.p.rx, (P.wz - d.p.z) / d.p.rz), k = q > 0.7 ? 0.7 / q : 1; tx = d.p.x + (P.wx - d.p.x) * k + sin(d.g * 9) * 0.3; tz = d.p.z + (P.wz - d.p.z) * k + cos(d.g * 7) * 0.25; } if (!d.x) { d.x = tx; d.z = tz; } const dx = tx - d.x, dz = tz - d.z, q = hypot(dx, dz), v = min(q, (0.3 + d.dash * 1.2 + (curious ? 0.35 : 0)) * dt * 2); if (q > 0.01) { d.x += dx / q * v; d.z += dz / q * v; d.a += near(atan2(-dz, dx), d.a) * min(1, dt * 5); } if (r() < dt * 0.25) this.ring(d.x, d.z, 0.35); }
    for (const b of this.boats) { b.kick = max(0, b.kick - dt * 0.6); b.s = (b.s + b.v * (1 + b.kick * 3) * dt * b.dir + 139) % 139; const p = b.way.at(b.s); b.x = p[0]; b.z = p[1]; b.a = p[2] + (b.dir < 0 ? PI : 0); if (r() < dt * 0.9) this.ring(b.x - cos(b.a) * 0.5, b.z + sin(b.a) * 0.5, 0.5); }
    const T = this.train; T.v += (6.4 - T.v) * dt * 0.7; T.toot = max(0, (T.toot || 0) - dt); if ((T.wait -= dt) <= 0) { T.s += T.v * dt * T.dir; if (T.s > this.rail.len + 18 || T.s < -18) { T.dir *= -1; T.wait = 3 + r() * 6; } }
    for (const b of this.birds) { const scare = P.on > 0.7 && hypot(P.wx - b.x, P.wz - b.z) < 1.5 && b.fly <= 0; if (scare) { b.fly = 2.5 + r() * 2; if (r() < 0.25) this.cue?.('flutter', 0.5 + b.x / 40); } if (b.gone && (b.gone -= dt) < 0) b.dead = true; if (b.fly > 0 || b.y > TOP + 0.02) { b.fly -= dt; b.ph += dt * 26; const back = b.fly <= 0 && b.home; if (back) { const hx = b.home * 8.6 - b.x, hz = 4.3 - b.z; b.a += near(atan2(-hz, hx), b.a) * dt * 3; if (hypot(hx, hz) < 1.6) b.y = max(TOP, b.y - dt * 1.6); } else { b.a += sin(t * 1.3 + b.ph * 0.01) * dt * 1.6; b.y += (3 - b.y) * dt * 0.9; } b.x += cos(b.a) * 2.7 * dt; b.z -= sin(b.a) * 2.7 * dt; } else { b.y = TOP; if (r() < dt * 0.5) b.a += (r() - 0.5) * 2; if (sin(t * 2 + b.ph) > 0.7) { b.x += cos(b.a) * 0.3 * dt; b.z -= sin(b.a) * 0.3 * dt; } if (hypot(b.x - b.home * 8.6, b.z - 4.3) > 1.7) b.a = atan2(b.z - 4.3, b.home * 8.6 - b.x); } } this.birds = this.birds.filter(b => !b.dead);
    if (this.outdoor) for (const g of this.games) this.play(g, dt);
    for (const s of this.trees) s.shake *= exp(-dt * 2.2); for (const q of this.rings) q.t += dt; this.rings = this.rings.filter(q => q.t < 3.4); for (const s of this.spills) s.t += dt; this.spills = this.spills.filter(s => s.t < 11); for (const b of this.bits) { b.t += dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.08 && b.g < 3) { b.y = 0.08; b.vx = b.vz = b.vy = 0; } } this.bits = this.bits.filter(b => b.t < b.life && b.y > -0.5);
    for (const w of this.wisps) { w.x += dt * (0.35 + this.light.wind * 9); if (w.x > this.town.half + 6) w.x = -this.town.half - 6; }
    if (this.rare) { const S = SIGHTS[this.rare.id]; this.rare.t += dt; const q = this.rare.t / S.len; if (q >= 1) this.leave(); else S.step?.(this, this.rare, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
  }
  // a game goes on by itself: whoever is nearest goes for the ball
  play(g, dt) {
    const { r, t } = this, b = g.ball, lim = (v, a) => clamp(v, -a / 2, a / 2);
    if (g.kind === 'football' || g.kind === 'basket') { let who = null, m = 9; for (const p of g.team) { const d = hypot(p.u - b.u, p.v - b.v); if (d < m) { m = d; who = p; } } g.rest = (g.rest || 0) - dt; if (m < 0.2 && b.y < 0.5 && g.rest < 0) { const side = who.i % 2 ? 1 : -1, far = r() < 0.3, mate = g.team[(who.i + 2 * (1 + floor(r() * (g.team.length / 2 - 1)))) % g.team.length], tu = far ? side * g.w * 0.52 : mate.u, tv = far ? 0 : mate.v, T = g.kind === 'basket' ? 0.8 : 0.65 + r() * 0.5; b.vu = (tu - b.u) / T; b.vv = (tv - b.v) / T; b.vy = T * 2.6 * (g.kind === 'basket' ? 1.15 : r()); g.rest = 0.45; who.up = 0.5; }
      b.u = lim(b.u + b.vu * dt, g.w * 1.05); b.v = lim(b.v + b.vv * dt, g.d); b.y += b.vy * dt; b.vy -= 5.2 * dt; if (b.y < 0) { b.y = 0; b.vy = abs(b.vy) * 0.6; b.vu *= 0.8; b.vv *= 0.8; } b.vu *= 1 - dt * 0.5; b.vv *= 1 - dt * 0.5;
      for (const p of g.team) { const chase = p === who, h = (p.i % 2 ? -1 : 1) * 0.12 * g.w, tu = chase ? b.u : lim(b.u * 0.45 + h + sin(p.id * 5 + t * 0.2) * g.w * 0.32, g.w), tv = chase ? b.v : lim(cos(p.id * 7 + t * 0.17) * g.d * 0.5, g.d), du = tu - p.u, dv = tv - p.v, d = hypot(du, dv), v = min(d, (chase ? 1.5 : 0.8) * dt); if (d > 0.05) { p.u += du / d * v; p.v += dv / d * v; p.a = atan2(-dv, du); p.run = 1; p.ph += v * 15; } else p.run = 0; p.up = max(0, p.up - dt * 1.8); } }
    else if (g.kind === 'tennis') { g.q = (g.q ?? 0) + dt / 1.1; const n = floor(g.q), q = g.q - n, s = n % 2 ? 1 : -1, lane = k => sin(k * 2.4) * g.d * 0.34; b.u = mix(-s, s, q) * g.w * 0.45; b.v = mix(lane(n), lane(n + 1), q); b.y = 0.25 + sin(q * PI) * 0.55; g.team.forEach((p, i) => { const mine = i ? 1 : -1, k = mine === s ? n + 1 : n + 2, tv = lane(k); p.u = mine * g.w * 0.49; const dv = tv - p.v; p.v += clamp(dv, -1.2 * dt, 1.2 * dt); p.run = abs(dv) > 0.05 ? 1 : 0; p.ph += dt * 12 * p.run; p.a = i ? PI : 0; p.wave = 0; }); }
    else for (const p of g.team) { if ((p.wait = (p.wait ?? r() * 4) - dt) < 0) { p.wait = 1.5 + r() * 5; p.tu = (r() - 0.5) * g.w; p.tv = (r() - 0.5) * g.d; } const du = (p.tu ?? p.u) - p.u, dv = (p.tv ?? p.v) - p.v, d = hypot(du, dv), v = min(d, (g.kind === 'play' ? 0.9 : 0.35) * dt); if (d > 0.05) { p.u += du / d * v; p.v += dv / d * v; p.a = atan2(-dv, du); p.run = 1; p.ph += v * 16; } else { p.run = 0; if (g.kind === 'play') p.up = abs(sin(t * 5 + p.id)) * 0.5; } if (p.run) p.up = 0; }
  }

  /* ---------- one frame ---------- */

  render() {
    const L = this.lens; if (!this.town || !L.stage) return; if (L.fresh) { const was = L.baked, n = this.raf ? (this.dt > 0.05 ? 2 : 4) : 1; if (was && this.fade && was !== L.fresh && L.fresh.i + n >= EXPOSURES) this.dissolve(); L.expose(was ? n : this.raf ? 8 : 20); } if (!L.baked) L.expose(8); this.show();
  }
  // the hour turns: the old picture fades over the new one
  dissolve() {
    this.fade = 0; this.show(); const c = document.createElement('canvas'); c.width = this.canvas.width; c.height = this.canvas.height; c.getContext('2d').drawImage(this.canvas, 0, 0); c.className = 'layer'; Object.assign(c.style, { position: 'absolute', left: 0, top: 0, width: this.W + 'px', height: this.H + 'px', transition: 'opacity 1.4s', pointerEvents: 'none' });
    this.canvas.after(c); setTimeout(() => { c.style.opacity = 0; }, 60); setTimeout(() => c.remove(), 1700);
  }

  show() {
    const { lens: L, t, C, look } = this, l = L.baked.light.all, night = l.night, glow = l.dark, lampsOn = glow > 0.3 ? glow : 0, shadows = [], beams = [], half = this.town.half + 2, z0 = this.town.z0 - 2, z1 = this.town.z1 + 3, on = (x, z) => abs(x) < half && z > z0 && z < z1;
    const soft = (x, y, z, a, w, d, k = 0.5) => shadows.push(x, y, z, a, w, d, k, 0), put = (...a) => L.put(...a), body = (p, x, y, z, a, run = 1, extra = {}) => { const h = p.up > 0 ? sin(min(1, p.up) * PI) * 0.3 : 0, wave = p.wave > 0 ? 0.8 + 0.25 * sin(t * 13) : 0; put('person', x, y + h, z, a, 0.98, p.c, [p.ph, run, 0, wave]); soft(x, y + 0.012, z, 0, 0.15, 0.13, 0.45); if (extra.brolly) put('umbrella', x, y + h, z, a, 1.15, [...p.brolly, 0], [0, 0, glow * 0.12, 0]); };
    for (const s of this.trees) if (on(s.x, s.z)) { put('tree' + s.k, s.x, s.y, s.z, s.ph, s.s, s.c, [s.ph, 0, 0, s.shake]); soft(s.x, s.y + 0.02, s.z, 0, 0.5 * s.s, 0.44 * s.s, 0.42); }
    for (const c of this.cars) if (on(c.x, c.z)) { const y = roadY(c.x, c.z), h = c.hop > 0 ? abs(sin(c.hop * PI * 2)) * 0.28 * c.hop : 0; put(c.kind, c.x, y + h, c.z, c.a, 1, c.c, [0, 0, 0, 0], h * 0.4); soft(c.x, y + 0.012, c.z, c.a, c.len * 0.62, 0.36, 0.62); if (lampsOn) beams.push(c.x + c.fx * (c.len / 2 + 0.95), y + 0.02, c.z + c.fz * (c.len / 2 + 0.95), c.a, 1, 0.72, 1.25, 0); }
    for (const q of this.lights) { put('post', q.x, KERB, q.z, 0.6, 1, [0.5, 0.5, 0.5, 0]); const s = signal(q.axis, t); put('bulb', q.x + 0.04, KERB + 0.8 + s * 0.065, q.z + 0.07, 0, 0.62, [[1, 0.06, 0.04, 0], [1, 0.6, 0.02, 0], [0.05, 0.95, 0.3, 0]][s], [0, 0, 1.2 + lampsOn, 0]); }
    this.walkers.forEach((w, i) => { w.hid = (i * 0.618) % 1 > this.few; if (w.hid || w.x === undefined || !on(w.x, w.z)) return; body(w, w.x, w.y, w.z, w.a, w.wave > 0 ? 0 : 1, { brolly: this.wetOut && w.wave <= 0 }); if (w.dog) { const x = w.x + cos(w.a) * 0.32 + sin(w.a) * 0.12, z = w.z - sin(w.a) * 0.32 + cos(w.a) * 0.12; put('dog', x, w.y, z, w.a, 1, w.dog, [w.ph * 1.6, w.wave > 0 ? 0 : 1, 0, 0]); soft(x, w.y + 0.012, z, w.a, 0.15, 0.08, 0.4); } });
    for (const w of this.strollers) if (on(w.x, w.z)) body(w, w.x, w.y, w.z, w.a, w.wave > 0 ? 0 : w.skate ? 0.6 : 1, { brolly: this.wetOut });
    for (const g of this.games) { if (!this.outdoor) continue; const c = cos(TURN), s = sin(TURN), at = (u, v) => [g.x + c * u + s * v, g.z - s * u + c * v]; for (const p of g.team) { const [x, z] = at(p.u, p.v); body(p, x, g.y, z, (p.a || 0) + TURN, p.run || 0); } if (g.kind !== 'play' && g.kind !== 'crowd') { const [x, z] = at(g.ball.u, g.ball.v), k = g.kind === 'tennis' ? 0.6 : 1.15; put('ball', x, g.y + g.ball.y, z, 0, k, g.kind === 'basket' ? [1, 0.35, 0.03, 0] : g.kind === 'tennis' ? [0.8, 1, 0.1, 0] : [0.95, 0.95, 0.95, 0]); soft(x, g.y + 0.012, z, 0, 0.09, 0.08, 0.5); } }
    const bathe = this.shown && this.text ? 1 : 0; if (bathe) for (const b of this.bathers) if (!b.hid && !(b.x > 90)) put(b.float ? 'floater' : 'swimmer', b.x, TOP - 0.05 + sin(t * 1.7 + b.id) * 0.012, b.z, b.a, b.float ? 1.3 : 1.45, b.c, [b.ph, b.float ? 0 : 1.6, 0.3 * glow, 0]); for (const j of this.jumps) { const q = j.t; put('person', j.x - j.dx * (1 - q), TOP + sin(q * PI) * 1.25 + (1 - q) * 0.1, j.z, j.dx > 0 ? 0 : PI, 1, j.c, [0, 0, 0, 0.9], -q * 5.6); }
    if (this.outdoor && !this.cold) for (const p of this.laps) { const c = cos(TURN), s = sin(TURN), q = p.q % 2, u = (q < 1 ? q : 2 - q) - 0.5, U = u * (p.p.w - 0.5), V = p.lane * p.p.d; put(p.float ? 'floater' : 'swimmer', p.p.x + c * U + s * V, p.p.y - 0.01, p.p.z - s * U + c * V, TURN + (p.float ? p.ph * 0.05 : q < 1 ? 0 : PI), 1.2, p.c, [p.ph, p.float ? 0 : 1.6, 0.25 * glow, 0]); }
    if (this.outdoor && !night && !this.cold) this.town.seats.forEach((q, i) => { if (i % 3 !== 1) put('person', q.x, TOP + 0.14, q.z + 0.16, PI / 2 - 0.1, 0.9, [...C.gay[i % C.gay.length], (i * 0.37) % 1], NONE, 1.35); });
    const ice = this.town.year.ice; if (!ice) for (const d of this.ducks) if (on(d.x, d.z)) put('duck', d.x, d.p.y + 0.01 * sin(t * 2 + d.g), d.z, d.a, d.s, d.c); for (const b of this.boats) if (on(b.x, b.z)) { put(b.kind, b.x, -0.4 + sin(t * 1.4 + b.s) * 0.012, b.z, b.a, 1.15, b.c, [0, 0, b.kick * 0.3, 0], sin(t * 1.1 + b.s) * 0.02 + b.kick * 0.1, b.kind === 'sail' ? 0.1 + this.wind : sin(t * 1.6 + b.s) * 0.03); }
    const T = this.train; T.at = []; for (let i = 0; i < 6; i++) { const s = T.s - T.dir * (i === 0 ? 0 : i === 5 ? 13.9 : 2.05 + (i - 1) * 3.12 + 0), p = this.rail.at(clamp(s, 0, this.rail.len - 0.3)); if (s < 0 || s > this.rail.len - 0.3) continue; const a = p[2] + (T.dir < 0 ? PI : 0) + (i === 5 ? PI : 0); put(i === 0 || i === 5 ? 'nose' : 'coach', p[0], this.rail.y, p[1], a, 1, T.c, NONE); T.at.push([p[0], this.rail.y, p[1]]); if (T.toot && i === 0 && this.r() < 0.4) this.bits.push({ x: p[0], y: this.rail.y + 0.9, z: p[1], vx: 0, vy: 1.4, vz: 0, t: 0, life: 0.9, c: [0.9, 0.9, 0.9, 0], s: 1.6, g: 0 }); }
    for (const b of this.birds) { put('bird', b.x, b.y, b.z, b.a, 1, b.c); if (b.y > TOP + 0.03) { const f = sin(b.ph) * 0.9; put('wing', b.x, b.y + 0.09, b.z, b.a, 1.2, b.c, NONE, 0, -f); put('wing', b.x, b.y + 0.09, b.z, b.a + PI, 1.2, b.c, NONE, 0, -f); } else soft(b.x, TOP + 0.012, b.z, b.a, 0.1, 0.06, 0.4); }
    for (const m of this.town.mills) put('sails', m.x + sin(TURN) * 0.62, m.y, m.z + cos(TURN) * 0.62, TURN, 0.95, NONE, NONE, this.turnM);
    for (const w of this.town.wheels) { put('rim', w.x, w.y, w.z, TURN, 1, NONE, NONE, this.turnW); for (let i = 0; i < 8; i++) { const g = this.turnW + i / 8 * TAU, u = cos(g) * 1.9; put('cabin', w.x + cos(TURN) * u, w.y + sin(g) * 1.9 + 0.05, w.z - sin(TURN) * u, TURN, 0.95, [...C.gay[i % C.gay.length], 0], [0, 0, glow * 0.5, 0]); if (lampsOn) for (const e of [0.12, 0.26]) { const h = g + e * PI, v = cos(h) * 1.92; put('bulb', w.x + cos(TURN) * v, w.y + sin(h) * 1.92, w.z - sin(TURN) * v, 0, 0.7, [...C.gay[(i + 1) % C.gay.length], 0], [0, 0, 2.2, 0]); } } }
    for (const c of this.town.cranes) { const a = 0.4 + 1.25 * sin(t * 0.11), d = 1.7 + 0.7 * sin(t * 0.17), h = 2.1 + 0.8 * sin(t * 0.23), x = c.x + cos(a) * d, z = c.z - sin(a) * d; put('jib', c.x, c.y, c.z, a); put('load', x, c.y + 0.45 - h, z, a, 1, [...C.gay[0], 0], NONE, 0, 0, h); if (lampsOn) put('bulb', c.x, c.y + 1.05, c.z, 0, 0.8, [1, 0.05, 0.05, 0], [0, 0, sin(t * 3) > 0 ? 4 : 0.2, 0]); }
    for (const p of this.town.parked) if (on(p.x, p.z)) { put('car', p.x, p.y, p.z, -p.a + PI, 1, p.c < 0.35 ? [...C.gay[floor(p.c * 9) % C.gay.length], 0] : PLAIN[floor(p.c * 7) % 3]); soft(p.x, p.y + 0.012, p.z, -p.a, 0.6, 0.35, 0.6); }
    if (this.festive) for (let i = 0; i < 88; i++) { const g = (i + 20.5) / 88 * TAU, q = (i % 11) / 11, y = 0.98 - sin(q * PI) * 0.3, c = C.gay[i % C.gay.length]; put('bulb', cos(g) * (SQUARE[0] - 0.38), TOP + y, sin(g) * (SQUARE[1] - 0.38), 0, 0.85, [...c, 0], [0, 0, lampsOn * (1.6 + sin(t * 2 + i * 1.3)), 0]); }
    if (this.cold && (ice || look.wx === 'snow')) for (const [x, z, a] of [[-9.6, 3.9, -0.9], [9.9, 3.2, -2.2], [-14.2, 11.6, -1.2]]) { put('snowman', x, z > 9 ? KERB : TOP, z, a, 1.15, [...C.gay[0], 0]); soft(x, TOP + 0.012, z, 0, 0.26, 0.22, 0.4); }
    if (look.wx === 'cloudy' || look.wx === 'rain' || look.wx === 'storm') for (const w of this.wisps) put('cloud', w.x, w.y, w.z, 0, w.s, NONE, [0, 0, 0, 0]);
    for (const b of this.bits) put('drop', b.x, b.y, b.z, 0, b.s * (1 - (b.t / b.life) ** 3), b.c, [0, 0, 0.3 * glow, 0]);
    if (this.rare) SIGHTS[this.rare.id].draw(this, this.rare, this.rare.t / SIGHTS[this.rare.id].len, put, soft, glow);
    const rings = new Float32Array(64), paint = new Float32Array(32), paintCol = new Float32Array(24); this.rings.forEach((q, i) => rings.set([q.x, q.z, q.t, q.k], i * 4)); this.spills.forEach((s, i) => { paint.set([s.x, s.y, s.z, s.t], i * 4); paintCol.set(s.c, i * 3); }); const m = ease(this.morph), snow = L.baked.light.snow, white = mix(0.8, 0.88, snow * 0.8) * (night ? 0.044 : 1);
    L.draw({ ...l, t, wind: this.wind, flash: this.flash * (night ? 1.6 : 0.5), white: [white, white, white], sign: this.place || [0, 8, 2.5, 1], morph: [m, sin(this.morph * PI)], rings, paint, paintCol, shadows, beams, beam: lampsOn * 0.24, fall: this.fall, tilt: [0.17, 0.77, 1.15, 0] });
  }

  // up to 60 frames a second while someone is at it (and at first, to judge the card); 30 when they only watch
  goal(now) { return this.gentle ? 1 / 31 : !this.settled || this.lens.fresh || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }
  start() {
    this.running = true; if (this.raf || document.hidden || !this.town) return; this.last = performance.now();
    const tick = now => { this.raf = requestAnimationFrame(tick); const gap = (now - this.last) / 1000; if (gap < this.goal(now) - 0.002) return; this.last = now; const dt = this.dt = min(gap, 0.08); this.step(dt); this.render(); this.pace(gap); }; this.raf = requestAnimationFrame(tick);
  }
  // on a slow card, a smaller picture: decided once or twice in the first seconds, never later
  pace(gap) { if (this.settled || this.lens.fresh || document.hidden) return; this.seen++; if (this.seen < 12) return; if (gap > (this.gentle ? 0.05 : 0.028)) this.slow++; if (this.seen < 72) return; if (this.slow > 36 && this.cut !== 2) { this.cut = (this.cut || 0) + 1; this.budget = this.canvas.width * this.canvas.height * 0.55; this.seen = this.slow = 0; this.arrange(); } else this.settled = true; }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.pause(); }
  renderStill() { this.pause(); if (this.town && !this.walkers[0].a) this.step(1 / 60); this.render(); const more = () => { if (this.raf || this.dead || !this.lens.fresh) return; this.lens.expose(4); if (!this.lens.fresh) this.show(); else this.idle = setTimeout(more, 16); }; clearTimeout(this.idle); this.idle = setTimeout(more, 30); }
  destroy() { this.dead = true; this.stop(); clearTimeout(this.idle); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.removeEventListener('visibilitychange', this.onVis); this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.lens.destroy(); }
}
