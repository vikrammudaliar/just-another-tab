// The clockwork: a tab that opens inside the movement of a great watch. The dial frames the page's clock and carries
// hands of its own (the hour, the minute and a ruby second hand) round its rim. The balance swings once a second, the pallets rock, and
// at every beat the escape wheel lets the great wheel on by two thirds of a tooth, so the wheels really keep the time.
// Behind them other trains run, fainter and fainter, into the light of the hour and the glow of the furnace.
//
// Wind-up animals live here, by season: a beetle, a hummingbird, an octopus, an owl, a dragonfly and a snail. Click one
// and it opens to show its works (they are silent otherwise). Click a wheel and its whole train runs; hold anywhere to
// wind the mainspring and let go to set everything racing; click the dial and the hands fly round; anywhere else lets off steam.
// Your pointer carries a small lantern. The weather is in the metal: beads of water, mist on the glass that you can
// wipe away, rime, sparks leaping between the wheels in a storm.
//
// metal.js is the workshop, forge.js the camera and light (WebGL 2), works.js the movement, creatures.js the animals
// and sights.js the rare things. This file is what happens.

import { M, RZ, S, Shape, T, TAU, catmull, clamp, ease, mix, rngOf } from './metal.js';
import { Forge, lamp, rgb } from './forge.js';
import { SEASON, VENTS, dialPicture, forgeAll, lightOf, metals, place, trains, turned } from './works.js';
import { POSE, SIZE, breed } from './creatures.js';
import { SIGHTS } from './sights.js';

const { sin, cos, max, min, PI, hypot, exp, floor, abs, atan2 } = Math;
export const VOICE = { beetle: 'brassbeetle', hummingbird: 'brassbird', octopus: 'brassoctopus', owl: 'brassowl', dragonfly: 'brassdragonfly', snail: 'brasssnail' };
export const PACE = TAU * 4 / 60;   // the great wheel's teeth pass at this many units a second: once round a minute
export const DIAL = 0.428;          // how far down the window the middle of the dial is; higher on a tall, narrow one, where the page's clock is too
const high = (W, H) => mix(0.335, DIAL, clamp((W / H - 0.6) / 0.6, 0, 1));
const near = (a, b) => (((a - b) % TAU) + TAU + PI) % TAU - PI;
const LEFT = [[-5.0, 2.1, 0.45], [-6.3, 1.9, 0.42], [-6.7, 0.7, 0.4], [-6.3, -1.5, 0.55], [-5.3, -2.8, 0.45], [-4.5, -1.6, 0.5], [-4.6, 0.4, 0.45], [-4.4, 1.6, 0.42]], RIGHT = [[4.7, 1.9, 0.42], [6.1, 2.1, 0.8], [6.7, 1.7, 1.15], [6.3, 0.3, 1.25], [5.7, -1.6, 0.75], [4.7, -2.9, 0.42], [4.45, -1.2, 0.45], [4.5, 0.9, 0.42]];
const FOIL = { sakura: ['#ff9ab8', '#ffd0dc'], plum: ['#d868a0', '#f0b8dc'], autumn: ['#e87820', '#d8a020', '#b83c18'], spring: ['#ff6a1c', '#ffae30'], postmonsoon: ['#ffc060'] };

export class Clockwork {
  static supported() { return Forge.supported(); }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.forge = new Forge(canvas); this.make = fn => { const s = new Shape(); fn(s); return this.forge.shape(s); }; this.all = forgeAll(this.forge); this.kin = breed(this.make); this.parts = {};
    this.r = rngOf((Date.now() & 0xffff) + 17); this.trains = trains(); this.P = place(); this.pick = this.trains.flatMap(tr => tr.wheels.map(w => ({ w, tr }))).sort((a, b) => b.w.z - a.w.z);
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false }; this.off = null; this.t = 0; this.age = 0; this.raf = 0; this.last = 0; this.budget = 2.3e6; this.slow = 0; this.seen = 0;
    this.flash = 0; this.fly = 0; this.wound = 0; this.ratchet = 0; this.holding = null; this.swing = 1; this.loose = []; this.arcs = []; this.cast = []; this.lantern = [0, 0, 0]; this.lit = 0; this.cam = [0, 0]; this.vent = 4; this.beatAt = -1;
    this.pointer = { x: 0, y: 0, on: 0, wx: 0, wy: 0 }; this.rare = null; this.had = []; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300; this.wipe = null;
    const calm = e => e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details'), at = (e, fn) => { const q = canvas.getBoundingClientRect(); fn(e.clientX - q.left, e.clientY - q.top); };
    this.woke = -1e9; this.onMove = e => { this.woke = performance.now(); at(e, (x, y) => this.stir(x, y)); }; this.onDown = e => { this.woke = performance.now(); if (!calm(e) && !e.button) at(e, (x, y) => this.press(x, y)); }; this.onUp = () => this.letGo(); this.onVis = () => (document.hidden ? this.pause() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.pause(); }; this.onBack = () => { this.forge.setup(); this.measure(); if (this.running) this.start(); else this.render(); };
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); addEventListener('pointerup', this.onUp); addEventListener('pointercancel', this.onUp); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    for (const tr of this.trains) tr.v = 3 + this.r() * 2;   // it is just coming up to speed
    this.measure();   // painted at the first setLook, which follows at once
  }

  measure() {
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; } this.forge.size(cw, ch); this.W = w; this.H = h; this.k = k;
    // the dial is big enough for the clock and the search box, whatever the window's shape
    const box = clamp(w * 0.36, 300, 720) / 2; this.unit = min(clamp(hypot(box, h * 0.145) / 2.88, h / 9, h / 8.3), w / 8.2); this.hw = w / this.unit / 2; this.aim();
  }
  aim() { const [x, y] = this.cam; this.forge.aim([0.7 + x * 1.3, -1.1 + y * 1.0, 17], [0, 0, 0], this.unit * this.k, [this.W / 2 * this.k, this.H * high(this.W, this.H) * this.k]); }
  resize() { this.measure(); if (this.cast.length) this.settle(false); if (!this.raf) this.render(); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean, at?: number}} look */
  setLook(look) {
    const was = this.look, l = this.look = { ...was, ...look }; if (this.off === null) { this.off = l.at && abs(l.at - Date.now()) > 90000 ? l.at - Date.now() : 0; this.began = this.now(); }
    const fresh = !this.light || was.season !== l.season, face = [l.season, l.moon?.lit?.toFixed(2), l.moon?.waxing, l.south].join(); this.aimed = lightOf(l.time, l.wx, clamp(l.u ?? 0.5));
    if (!this.light || !this.raf) this.light = { ...this.aimed }; if (face !== this.face) { this.face = face; this.forge.setDial(dialPicture(l.season, l.moon || undefined, l.south)); this.metal = metals(l.season); }
    if (fresh) { this.settle(true); this.rare = null; this.air = []; } if (fresh || was.wx !== l.wx) this.weather(); if (!this.raf) this.render();
  }
  now() { return Date.now() + (this.off || 0); }

  /* ---------- who and what is there ---------- */

  settle(fresh) {
    const { r } = this, who = (SEASON[this.look.season] || SEASON.summer).who, edge = this.hw, right = who.includes('owl') && !who.includes('octopus');
    if (fresh) this.cast = who.map((kind, i) => ({ kind, id: r() * 9, i, x: 0, y: 0, z: 0.6, a: 0, s: 1, go: 0, open: 0, want: 0, wind: r() * 6, face: 0, look: [0, 0], blink: 0, nextBlink: 2 + r() * 4, head: 0, turn: 0, spin: 0, glow: 1, wait: 2 + r() * 3, vx: 0, vy: 0, flare: 0 }));
    for (const c of [...this.cast].sort((a, b) => (a.kind === 'hummingbird') - (b.kind === 'hummingbird'))) {   // the bird last: it perches where there is room
      if (c.kind === 'owl') Object.assign(c, { x: -min(5.75, edge - 1.05), y: 0.98, z: 0.55, s: 1.02 }); else if (c.kind === 'octopus') Object.assign(c, { x: min(5.95, edge - 1.1), y: -2.2, z: 0.95, s: 0.92 });
      else if (c.kind === 'snail') { c.s = 0.92; if (fresh) c.g = who.includes('octopus') || (who.includes('owl') && who.includes('beetle')) ? 3.62 : 5.35; } else if (c.kind === 'beetle') { c.s = 1.05; c.route = right ? RIGHT : LEFT; if (fresh) { c.q = right ? 0.15 : 4.4; c.placed = false; } }
      else if (c.kind === 'dragonfly') { c.s = 0.95; if (fresh) { const o = who.includes('octopus') ? -1 : 1; Object.assign(c, { x: o * min(5.4, edge - 1.2), y: who.includes('octopus') ? 2.6 : 2.2, z: 1.0, a: o > 0 ? 2.5 : 0.5 }); c.to = [c.x, c.y]; } } else if (c.kind === 'hummingbird') { c.s = 1.0; if (fresh) { c.hop = 0; this.perch(c); c.x = c.to[0]; c.y = c.to[1]; c.z = 1.05; c.face = c.dir > 0 ? 0 : PI; } }
      if (fresh) this.live(c, 0);
    }
  }
  weather() {
    const { r, hw } = this, l = this.look, foil = FOIL[l.season], add = (n, k, fn) => Array.from({ length: n }, () => ({ k, x: (r() * 2 - 1) * (hw + 1), y: r() * 10 - 5.4, z: -2 + r() * 5, ph: r() * TAU, w: 0.5 + r(), ...fn() })); const wide = clamp(hw / 7.2, 0.4, 1.6);
    this.air = [...add(70 * wide | 0, 'mote', () => ({ s: 0.012 + r() * 0.02 }))]; if (l.wx === 'snow') this.air.push(...add(75 * wide | 0, 'snow', () => ({ s: 0.05 + r() ** 2 * 0.14 }))); else if (l.wx === 'rain' || l.wx === 'storm') this.air.push(...add((l.wx === 'storm' ? 120 : 70) * wide | 0, 'rain', () => ({ s: 0.13 + r() * 0.14 }))); else if (l.wx === 'dust') this.air.push(...add(170 * wide | 0, 'grit', () => ({ s: 0.012 + r() * 0.03 }))); else if (foil) this.air.push(...add(15 * wide | 0, 'foil', () => ({ s: 0.09 + r() * 0.08, c: rgb(foil[r() * foil.length | 0]) })));
  }

  /* ---------- your hand ---------- */

  // where on the plane at height z a place in the window lies
  onto(x, y, z = 0) { const f = this.forge, o = f.spot([0, 0, z]), a = f.spot([1, 0, z]), b = f.spot([0, 1, z]), X = x * this.k - o[0], Y = y * this.k - o[1], ax = a[0] - o[0], ay = a[1] - o[1], bx = b[0] - o[0], by = b[1] - o[1], d = ax * by - ay * bx; return [(X * by - Y * bx) / d, (ax * Y - ay * X) / d]; }
  stir(x, y) { const P = this.pointer; if (this.wipe && P.on > 0.05) { const g = this.wipe.getContext('2d'), sx = this.wipe.width / this.W, sy = this.wipe.height / this.H; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 11; g.lineCap = 'round'; g.filter = 'blur(1.5px)'; g.beginPath(); g.moveTo(P.x * sx, P.y * sy); g.lineTo(x * sx, y * sy); g.stroke(); g.filter = 'none'; } P.x = x; P.y = y; P.on = 1; [P.wx, P.wy] = this.onto(x, y, 0.6); if (this.holding && hypot(x - this.holding.x, y - this.holding.y) > 40 && !this.holding.on) this.holding = null; }
  press(x, y) { this.stir(x, y); this.holding = { x, y, t: 0, on: false, at: performance.now() }; }
  letGo() {
    const h = this.holding; this.holding = null; if (!h) return; if (!h.on) { this.poke(h.x, h.y); return; }
    const p = this.wound; for (const tr of this.trains) tr.v += (2 + 9 * p) * (tr.wheels[0].z > -1 ? 1 : 0.7); this.swing = 1 + 0.5 * p; this.cue?.('whirr', 0.4, 0.5 + p * 0.6); for (const c of this.cast) c.zip = 1 + p; const w = this.P.wheels; for (const id of ['barrel', 'escape', 'crown', 'low3']) { const q = w[id], d = hypot(q.x, q.y); this.sparks(q.x / d * 4, q.y / d * 4, 0, 6 + 14 * p); }
  }
  poke(x, y) {
    const pan = x / this.W, f = this.forge; let hit = null, best = 1; for (const c of this.cast) { const [cx, cy, w] = f.spot([c.x, c.y + (c.kind === 'owl' ? 0.25 : 0), c.z]), d = hypot(x * this.k - cx, y * this.k - cy) / (SIZE[c.kind] * 1.15 * c.s * f.px / w); if (d < best) { best = d; hit = c; } }
    if (hit) { this.touch(hit, pan); return; }
    const [dx, dy] = this.onto(x, y, 0.2); if (hypot(dx, dy) < 3.8) { if (this.fly <= 0) this.fly = 1; this.cue?.('chime', pan); for (let i = 0; i < 12; i++) { const a = this.r() * TAU; this.spark(dx, dy, 0.4, cos(a) * 1.2, sin(a) * 1.2, 0.8, 0.5, [1, 0.8, 0.45], 0.6); } return; }
    for (const { w, tr } of this.pick) { const [a, b] = this.onto(x, y, w.z + 0.2); if (hypot(a - w.x, b - w.y) < (w.r + 0.06) * w.big) { tr.v += w.z > -1 ? 6.5 : 7.5; if (w.z > -1) this.swing = 1.35; this.sparks(a, b, w.z + 0.3, 12); this.cue?.('gear', pan, 0.9); return; } }
    const [a, b] = this.onto(x, y, 0.3); this.steam(a, b, 0.3, 10); this.cue?.('steam', pan, 0.8);
  }
  touch(c, pan) { c.want = 1; c.hold = c.kind === 'snail' ? 2.6 : 3.4; c.flare = 1; c.t0 = 0; this.cue?.(VOICE[c.kind], pan); if (c.kind === 'octopus') this.steam(c.x, c.y + 0.5, c.z, 14); if (c.kind === 'owl' && !c.turn) c.turn = 1; if (c.kind === 'hummingbird' || c.kind === 'dragonfly') c.loop = 1; const n = c.kind === 'snail' ? 6 : 12; for (let i = 0; i < n; i++) { const a = this.r() * TAU; this.spark(c.x, c.y, c.z + 0.3, cos(a) * 1.5, sin(a) * 1.5 + 0.6, 0.6, 0.6, [1, 0.72, 0.3], 0.7); } }
  thunder() {
    this.flash = 1; const { r } = this, W = this.pick.filter(q => q.w.z > -1 && abs(q.w.x) < this.hw).map(q => q.w), n = 2 + (r() * 2 | 0);
    for (let i = 0; i < n; i++) { const a = W[r() * W.length | 0], g = r() * TAU, A = [a.x + a.r * cos(g), a.y + a.r * sin(g)], h = g + (r() - 0.5) * 2.4, L = 1.4 + r() * 1.8; this.arcs.push({ a: A, b: [A[0] + L * cos(h), A[1] + L * sin(h)], t: -i * 0.13, life: 0.55 + r() * 0.35, next: 0, p: [] }); a.hot = 1; }
    for (const tr of this.trains) tr.v += 1.5; for (const c of this.cast) { c.flare = 0.7; if (c.kind === 'owl' || c.kind === 'octopus') c.blink = 1; }
  }

  /* ---------- sparks and steam ---------- */

  spark(x, y, z, vx, vy, vz, life, c = [1, 0.62, 0.22], k = 1) { if (this.loose.length < 420) this.loose.push({ k: 1, x, y, z, vx, vy, vz, t: 0, life, s: 0.05 * k + 0.02, g: -3.6, c, a: 3.5 }); }
  sparks(x, y, z, n) { const { r } = this; for (let i = 0; i < n; i++) { const a = r() * TAU, v = 0.6 + r() * 2.4; this.spark(x, y, z, cos(a) * v, sin(a) * v + 0.8, r() * 1.5, 0.35 + r() * 0.6); } }
  puff(x, y, z, vx, vy, s, life) { if (this.loose.length < 420) this.loose.push({ k: 2, x, y, z, vx: vx + (this.r() - 0.5) * 0.2, vy: vy + (this.r() - 0.5) * 0.1, vz: 0.08, t: 0, life: life * (0.7 + this.r() * 0.6), s, grow: s * 2.6, g: 0.12, rot: this.r() * TAU, a: 0.2 }); }
  steam(x, y, z, n) { for (let i = 0; i < n; i++) this.puff(x + (this.r() - 0.5) * 0.15, y + i * 0.035, z, (this.r() - 0.5) * 0.7, 0.9 + this.r() * 0.7, 0.13 + this.r() * 0.08, 1.8); }

  /* ---------- the animals go about ---------- */

  perch(c) { const w = this.P.wheels, list = [w.third, w.barrel, w.fourth, w.low, { x: this.P.bal[0], y: this.P.bal[1] }, w.crown, w.low3, w.escape].filter(q => abs(q.x) < this.hw - 0.2 && !this.cast.some(o => o !== c && hypot(o.x - q.x, o.y - q.y) < 1.7)), n = list.length, j = list[(c.hop = (c.hop + (c.i + 1)) % max(1, n))] || w.escape; c.dir = j.x < 0 ? (j.x < -5.4 ? -1 : 1) : j.x > 5.4 ? 1 : -1; if (abs(j.x) > this.hw - 1.6) c.dir = Math.sign(j.x); c.to = [j.x - c.dir * 1.13 * c.s, j.y - 0.28 * c.s]; }
  live(c, dt) {
    const { r, t, pointer: P } = this, zip = c.zip || 0; if (c.zip) c.zip *= exp(-dt * 0.5); c.wind += dt * (1.3 + 5 * c.open + 4 * zip); c.flare *= exp(-dt * 1.4); c.glow = this.glow * 0.75 + 0.3 + c.flare * 0.9; if (c.want && (c.hold -= dt) < 0) c.want = 0; c.open += (c.want - c.open) * min(1, dt * (c.want ? 6 : 3)); if (c.open < 0.003 && !c.want) c.open = 0;
    if ((c.nextBlink -= dt) < 0) { c.nextBlink = 2.5 + r() * 5; c.shut = 0.16; } c.shut = max(0, (c.shut || 0) - dt); c.blink += ((c.shut > 0 && !c.want ? 1 : 0) - c.blink) * min(1, dt * 22);
    const dx = P.wx - c.x, dy = P.wy - c.y, d = hypot(dx, dy), see = P.on > 0.05; c.look[0] += ((see ? clamp(dx / 4, -1, 1) : 0.6 * sin(t * 0.31 + c.id)) - c.look[0]) * min(1, dt * 3); c.look[1] += ((see ? clamp(dy / 4, -1, 1) : 0.4 * sin(t * 0.23 + c.id * 2)) - c.look[1]) * min(1, dt * 3);
    if (c.kind === 'beetle') {
      const n = c.route.length, at = q => { const i = floor(q), f = q - i, p = k => c.route[((i + k) % n + n) % n]; return [0, 1, 2].map(j => catmull(p(-1)[j], p(0)[j], p(1)[j], p(2)[j], f)); }, a = at(c.q), b = at(c.q + 0.02), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; c.wait -= dt; if (c.wait < -9) c.wait = 1.5 + r() * 1.5; const v = c.open > 0.1 ? 0 : (c.wait > 0 ? 0 : 0.5) * (1 + zip * 2) * (this.look.wx === 'snow' ? 0.7 : 1); c.pace = (c.pace || 0) + (v - (c.pace || 0)) * min(1, dt * 6); c.q = (c.q + c.pace * dt * 0.02 / l) % n; c.go += c.pace * dt * 1.5; const g = atan2(b[1] - a[1], b[0] - a[0]);
      if (!c.placed) { c.a = g; c.placed = true; } c.a += near(g, c.a) * min(1, dt * 4); const e = max(0.35, min(1, (this.hw - 0.75) / 6.7)); c.x = a[0] * (e < 1 ? e : 1); c.y = a[1]; c.z += (a[2] - c.z) * (dt ? min(1, dt * 4) : 1); if (c.want) c.a += dt * 1.2 * c.open;
    } else if (c.kind === 'snail') {
      const v = 0.05 * (1 + zip * 2) * (1 - c.open) * (0.65 + 0.35 * sin(c.go * 16)); c.g -= v * dt; c.go += v * dt * 4; const R = 4.03 + 0.4 * c.s; c.x = R * cos(c.g); c.y = R * sin(c.g); c.a = c.g - PI / 2; c.z = -0.05; if (c.want) c.sv = 9; c.sv = (c.sv || 0) * exp(-dt * 1.2); c.spin += c.sv * dt; if (!c.want && c.sv < 1.5) c.spin += near(0, c.spin) * min(1, dt * 3);
    } else if (c.kind === 'owl') {
      c.cock = 0.18 * sin(t * 0.37 + c.id) * (see ? 1.4 : 1); if (c.turn > 0) { c.turn = max(0, c.turn - dt / 1.7); } const want = clamp(c.look[0] * 1.15, -1.1, 1.3), step = Math.round(want * 5) / 5; c.neck = (c.neck || 0) + (step - (c.neck || 0)) * min(1, dt * 9); c.head = c.neck + TAU * ease(1 - c.turn) * (c.turn > 0 ? 1 : 0);
    } else if (c.kind === 'dragonfly') {
      if ((c.wait -= dt) < 0) { c.wait = 1.4 + r() * 3; const s = r() < 0.72 ? Math.sign(c.x) || 1 : -Math.sign(c.x || 1); c.to = [s * (4.3 + r() * max(0.2, min(2.6, this.hw - 5.2))), -2.6 + r() * 5.6]; if (this.hw < 5) c.to[0] = s * r() * (this.hw - 0.8); } if (see && d < 1.2 && !c.want) { c.to = [c.x - dx / (d || 1) * 2.2, clamp(c.y - dy / (d || 1) * 2.2, -3.4, 3)]; c.wait = 1.2; }
      const ex = c.to[0] - c.x, ey = c.to[1] - c.y; c.vx += (ex * 9 - c.vx * 4.6) * dt; c.vy += (ey * 9 - c.vy * 4.6) * dt; c.x += c.vx * dt; c.y += c.vy * dt; const v = hypot(c.vx, c.vy), g = v > 0.7 ? atan2(c.vy, c.vx) : c.a + 0.25 * sin(t * 0.7) * dt, dg = near(g, c.a); c.a += dg * min(1, dt * 7); c.bend = (c.bend || 0) + (-dg * 0.12 - (c.bend || 0)) * min(1, dt * 5); if (c.loop > 0) { c.loop = max(0, c.loop - dt / 1.1); c.roll = TAU * ease(1 - c.loop); c.a += dt * 3; } else c.roll = 0; c.z = 1.05;
    } else if (c.kind === 'hummingbird') {
      if ((c.wait -= dt) < 0) { c.wait = 3 + r() * 3.5; this.perch(c); } const ex = c.to[0] - c.x, ey = c.to[1] - c.y, far = hypot(ex, ey); c.vx += (ex * 7 - c.vx * 4.4) * dt; c.vy += (ey * 7 - c.vy * 4.4) * dt; c.x += c.vx * dt; c.y += c.vy * dt; const f = far > 1 ? (c.vx > 0 ? 0 : PI) : c.dir > 0 ? 0 : PI; c.face += (f - c.face) * min(1, dt * 7); c.tilt = -clamp(abs(c.vx) * 0.12, 0, 0.4) + (far < 0.4 ? 0.06 * sin(t * 5) : 0.2); if (c.loop > 0) { c.loop = max(0, c.loop - dt / 1.2); c.tilt += TAU * ease(1 - c.loop); c.y += dt * 1.2 * sin(c.loop * PI); } c.z = 1.1;
    }
  }

  sight(id) {
    const c = { dark: this.look.time === 'night' || this.look.time === 'dusk' }, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)); let pick = id && can.includes(id) ? id : null; if (!pick) { let left = can.filter(k => !this.had.includes(k)); if (!left.length) { this.had = []; left = can; } pick = left[floor(this.r() * left.length)]; }
    this.had.push(pick); this.parts[pick] ||= SIGHTS[pick].build(this.make); this.rare = { id: pick, t: 0, d: this.r() < 0.5 ? 1 : -1, a: this.r() * TAU, parts: this.parts[pick] }; this.cue?.('ting', 0.5);
  }

  step(dt) {
    const t = (this.t += dt), { r, pointer: P, hw } = this; this.age += dt; this.flash *= exp(-dt * 5); P.on = max(0, P.on - dt / 4); this.lit += ((P.on > 0 ? 1 : 0) - this.lit) * min(1, dt * 2.5); this.fly = max(0, this.fly - dt / 1.8); this.swing += (1 - this.swing) * min(1, dt * 0.5);
    const L = this.light, A = this.aimed, q = min(1, dt * 0.9); for (const k of Object.keys(A)) { if (typeof A[k] === 'number') L[k] += (A[k] - L[k]) * q; else if (A[k] && L[k]) L[k] = L[k].map((v, i) => v + (A[k][i] - v) * q); else if (A[k]) L[k] = A[k].slice(); }   // the weather comes on by degrees
    const g = [P.wx, P.wy].map((v, i) => clamp(v / [hw, 4.5][i], -1, 1) * (P.on > 0 ? 1 : 0)); this.cam[0] += (g[0] - this.cam[0]) * min(1, dt * 1.6); this.cam[1] += (g[1] - this.cam[1]) * min(1, dt * 1.6); this.lantern = [mix(this.lantern[0], P.wx, min(1, dt * 9)), mix(this.lantern[1], P.wy, min(1, dt * 9)), 1.7];
    const h = this.holding; if (h && (h.t = max(h.t + dt, (performance.now() - h.at) / 1000)) > 0.32) { h.on = true; this.wound = min(1, this.wound + dt * 0.42); if (this.wound < 1 && (h.next = (h.next ?? 0) - dt) < 0) { h.next = 0.11 + 0.05 * this.wound; this.click = (this.click || 0) + 1; this.cue?.('ratchet', 0.25, 0.7 + this.wound * 0.5); } } else if (!h) this.wound *= exp(-dt * 0.8); this.ratchet += ((this.click || 0) * TAU / 26 - this.ratchet) * min(1, dt * 30);
    for (const tr of this.trains) { tr.v *= exp(-dt * 0.85); if (tr.v < 0.02) tr.v = 0; tr.run += (tr.speed + tr.v) * dt; for (const w of tr.wheels) if (w.hot) w.hot = w.hot < 0.02 ? 0 : w.hot * exp(-dt * 1.6); } if (this.trains[0].v > 4 && r() < dt * 14) { const w = this.P.wheels, q = [w.barrel, w.escape, w.crown, w.third, w.low3][r() * 5 | 0], d = hypot(q.x, q.y); this.sparks(q.x / d * 4, q.y / d * 4, 0, 2); }
    for (const c of this.cast) this.live(c, dt);
    if ((this.vent -= dt) < 0) { this.vent = 5 + r() * 9; const v = VENTS[r() * VENTS.length | 0], x = Math.sign(v[0]) * min(abs(v[0]), hw - 0.3); for (let i = 0; i < 9; i++) this.puff(x, v[1] + i * 0.05, v[2], -Math.sign(x) * 0.5, 0.5 + r() * 0.4, 0.16, 2.6); }
    for (const p of this.loose) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k === 2) { p.vx *= exp(-dt * 0.9); p.vy *= exp(-dt * 0.7); p.s += p.grow * dt * exp(-p.t * 0.8); p.rot += dt * 0.3; } else if (p.vy < 0 && p.z < 0.1) { p.vy *= -0.35; p.vz = abs(p.vz) * 0.5; } } this.loose = this.loose.filter(p => p.t < p.life);
    for (const a of this.arcs) { a.t += dt; if (a.t > 0 && (a.next -= dt) < 0) { a.next = 0.05; const N = 64; let ox = 0, oy = 0; a.p = Array.from({ length: N }, (_, i) => { const u = i / (N - 1), k = sin(u * PI); ox += (r() - 0.5) * 0.17; oy += (r() - 0.5) * 0.17; return [mix(a.a[0], a.b[0], u) + ox * k, mix(a.a[1], a.b[1], u) + oy * k]; }); if (r() < 0.4) this.spark(...a.b, 0.4, (r() - 0.5) * 3, r() * 2, 1, 0.5, [0.6, 0.75, 1]); } } this.arcs = this.arcs.filter(a => a.t < a.life);
    for (const p of this.air) { const w = this.look.wx === 'dust' ? 3.2 : 0.12; if (p.k === 'mote') { p.x += (w * 0.6 + 0.1 * sin(t * 0.3 + p.ph)) * dt; p.y += (0.05 + 0.08 * sin(t * 0.4 + p.ph * 3)) * dt; } else if (p.k === 'snow') { p.y -= (0.35 + p.w * 0.35) * dt; p.x += 0.25 * sin(t * 0.8 + p.ph) * dt; } else if (p.k === 'rain') { p.y -= (8 + p.w * 4) * dt; p.x -= 0.8 * dt; } else if (p.k === 'grit') { p.x += (2.2 + p.w * 2.5) * dt; p.y += 0.5 * sin(t * 1.3 + p.ph) * dt; } else { p.y -= (0.3 + p.w * 0.25) * dt; p.x += (0.45 * sin(t * 0.7 + p.ph) + 0.12) * dt; } if (p.y < -5.6) { p.y = 4.6; p.x = (r() * 2 - 1) * (hw + 1); } if (p.y > 4.8) p.y = -5.5; if (p.x > hw + 1.4) p.x = -hw - 1.3; if (p.x < -hw - 1.4) p.x = hw + 1.3; }
    const foggy = max(L.mist, L.frost) > 0.25; if (foggy && !this.wipe) { this.wipe = document.createElement('canvas'); this.wipe.width = 192; this.wipe.height = 120; } if (this.wipe) { const g = this.wipe.getContext('2d'); if ((this.breath = (this.breath || 0) + dt) > 0.12) { this.breath = 0; g.fillStyle = 'rgba(0,0,0,.02)'; g.fillRect(0, 0, 192, 120); } this.forge.setWipe(this.wipe); if (!foggy) this.wipe = null; }
    if (this.rare) { this.rare.t += dt; if (this.rare.t > SIGHTS[this.rare.id].len) { this.rare = null; this.nextRare = 180 + r() * 300; } } else if ((this.nextRare -= dt) < 0) this.sight();
  }
  get glow() { return this.light?.glow ?? 0.5; }

  /* ---------- one picture ---------- */

  render(dt = 0) {
    if (!this.light) return; this.aim(); const f = this.forge, { all, P, t, r } = this, add = (s, m, o) => f.add(s, m, o), L = this.light;
    // the beat: twice a second something lets go, and everything moves on at once with a little recoil
    const now = this.now(), day = new Date(now), sec = (now - this.began) / 1000 + (this.began % 60000) / 1000, beat = floor(sec * 2), ph = (sec * 2 - beat) / 0.24, kick = ph >= 1 ? 1 : 1 - (1 - ph) ** 3 + 0.22 * sin(ph * PI) * (1 - ph), run = (beat + kick) / 2 * PACE + this.trains[0].run; if (beat !== this.beatAt) { if (this.beatAt >= 0 && this.raf) this.cue?.('escape', 0.72, beat % 2 ? 0.8 : 1); this.beatAt = beat; }
    this.trains.forEach((tr, i) => { for (const w of tr.wheels) { if (abs(w.x) - w.r * w.big > (this.hw + 0.5) * (1 - w.z / 17)) continue; const far = w.z < -4, k = w.z < -8 ? 0.45 : 0.3; add(all.wheel[w.id], M(T(w.x, w.y, w.z), RZ(turned(w, i ? tr.run : run)), S(w.big)), { far, tint: far ? [k, k, k] : undefined, hot: w.hot || 0 }); } });
    const esc = P.wheels.escape, eg = turned(esc, run), side = this.trains[0].v > 0.5 ? sin(eg * 15) : mix(beat % 2 ? -1 : 1, beat % 2 ? 1 : -1, clamp(kick)), bal = sin(sec * TAU) * 2.5 * this.swing; add(all.escape, M(T(...P.esc, -0.12), RZ(eg))); add(all.pallet, M(T(...P.pal, -0.1), RZ(-0.7 + 0.1 * side))); add(all.balance, M(T(...P.bal, 0.36), RZ(bal))); add(all.hair, T(...P.bal, 0.28), { twist: [bal, 0.27, 1.12] });
    const b = P.wheels.barrel, bg = turned(b, run); add(all.drum, M(T(b.x, b.y, b.z), RZ(bg))); add(all.spring, M(T(b.x, b.y, b.z + 0.26), RZ(bg)), { twist: [this.wound * 9 + 0.25 * sin(sec * PI * 2) * 0.2, 0.34, 1.52], hot: this.wound * 0.12 }); add(all.click, M(T(b.x, b.y, b.z + 0.52), RZ(this.ratchet)));
    add(all.frame); add(all.dial); const fl = ease(1 - this.fly) * (this.fly > 0 ? TAU : 0), m = day.getMinutes() + day.getSeconds() / 60, s0 = floor((now / 1000 + 1e-6) % 60 * 2) / 2 + clamp(ph) * 0.5 - 0.5; add(all.hour, RZ(-((day.getHours() % 12) + m / 60) / 12 * TAU - fl)); add(all.minute, RZ(-m / 60 * TAU - fl * 2)); add(all.second, RZ(-s0 / 60 * TAU + fl * 3));
    for (const c of this.cast) POSE[c.kind](add, this.kin, c, t); if (this.rare) SIGHTS[this.rare.id].draw(this, this.rare, this.rare.t / SIGHTS[this.rare.id].len, add, dt);
    // loose things
    const D = f.pts; let n = 0; const put = (x, y, z, s, c, a, k, rot = 0) => { if (n >= 899) return; D.set([x, y, z, s, c[0], c[1], c[2], a, k, rot], n++ * 10); }, warm = L.keyC.map(v => v * 0.3), pale = [0, 1, 2].map(i => L.keyC[i] * 0.1 + L.amb[6 + i] * 0.8 + L.win[i] * 0.09);
    for (const p of this.air) { if (p.k === 'mote') put(p.x, p.y, p.z, p.s, warm, 0.5 + 0.4 * sin(t * 1.1 + p.ph), 0); else if (p.k === 'snow') put(p.x, p.y, p.z, p.s, pale.map(v => v * 2.4), 0.85, 3, p.ph + t * (0.3 + p.w * 0.4)); else if (p.k === 'rain') put(p.x, p.y, p.z, p.s, pale.map(v => v * 1.6), 0.4, 5, 0.09); else if (p.k === 'grit') put(p.x, p.y, p.z, p.s, L.tintC || warm, 1.2, 0); else put(p.x, p.y, p.z, p.s, p.c.map((v, i) => v * (0.25 + L.keyC[i] * 0.45)), 1, 4, p.ph + t * p.w); }
    for (const p of this.loose) { const u = p.t / p.life; if (p.k === 1) put(p.x, p.y, p.z, p.s, p.c, p.a * (1 - u) ** 1.5, 1); else put(p.x, p.y, p.z, p.s, pale.map((v, i) => v * 1.3 + L.fireC[i] * 0.06), p.a * min(1, u * 6) * (1 - u), 2, p.rot); } for (const a of this.arcs) if (a.t > 0) for (const [x, y] of a.p) { put(x, y, 0.5, 0.05, [0.75, 0.88, 1.3], 5 * (1 - a.t / a.life), 1); put(x, y, 0.5, 0.26, [0.22, 0.34, 1], 0.13, 1); }
    // lights you carry, the storm's, the creatures' own
    const pt = new Float32Array(16), pc = new Float32Array(12), lampAt = (i, p, w, c) => { pt.set([...p, w], i * 4); pc.set(c, i * 3); }; lampAt(0, this.lantern, 0.55, lamp('#ffb468', this.lit * (1.5 + 1.8 * this.glow))); const arc = this.arcs.find(a => a.t > 0); if (arc) lampAt(1, [arc.a[0], arc.a[1], 1.0], 0.5, [4, 5.5, 9].map(v => v * (0.6 + r() * 0.6))); const bright = this.cast.reduce((a, c) => (c.open > a.open ? c : a), this.cast[0] || { open: 0 }); if (bright.open > 0.02) lampAt(2, [bright.x, bright.y, bright.z + 1.1], 0.8, lamp('#ffb050', 5 * bright.open)); if (this.wound > 0.03) lampAt(3, [b.x, b.y, 1.4], 0.5, lamp('#ff8030', 5 * this.wound));
    const up = this.raf ? ease(this.age / 1.3) : 1, fl2 = this.flash, tint = L.tintC; f.frame({ ...L, ...this.metal, t: t % 997, flash: fl2, reach: min(this.hw + 1.6, 13), pt, pc, focus: 0.35, dim: 1, live: this.raf, keyC: L.keyC.map((v, i) => v + fl2 * [2.2, 2.8, 4][i]), grade: [1, 1, 1].map(v => v * (0.1 + 0.9 * up)), mistC: tint && L.dust > 0.05 ? tint : L.mistC, tintC: null }, n);
  }

  /* ---------- running ---------- */

  // up to 60 frames a second while someone is at it (and at first, to judge the card); 30 when they only watch
  goal(now) { return this.gentle ? 1 / 31 : this.seen < 100 || this.holding || now - this.woke < 4000 ? 1 / 61 : 1 / 31; }
  start() {
    this.running = true; if (this.raf || document.hidden || this.forge.g.isContextLost()) return; this.last = 0;
    const tick = at => { this.raf = requestAnimationFrame(tick); const gap = this.last ? at - this.last : 16; if (this.last && gap < 1000 * this.goal(at) - 2) return; this.last = at; const dt = min(gap / 1000, 0.05); this.step(dt); this.render(dt);
      // a slower card gets fewer pixels, settled once near the start
      if (this.seen < 100 && gap < 400) { this.seen++; if (this.seen > 25) this.slow += gap; if (this.seen === 100 && this.slow / 75 > (this.gentle ? 45 : 23) && this.budget > 8e5) { this.budget *= 0.5; this.slow = this.seen = 0; this.measure(); } } };
    this.raf = requestAnimationFrame(tick);
  }
  pause() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.pause(); }
  renderStill() { this.trains.forEach(tr => { tr.v = 0; }); this.render(); }
  destroy() {
    this.stop(); removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp); document.removeEventListener('visibilitychange', this.onVis);
    this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.forge.destroy();
  }
}
