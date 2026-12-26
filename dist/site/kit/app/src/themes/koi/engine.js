// A koi pond, looked straight down into. The water is real enough to play with: every drop, tail and fingertip sends out
// ripples that cross and bounce off the banks, bend the fish beneath them and throw a moving net of light on the pebbles
// (water.js). The koi are stocked afresh in every tab, start somewhere new, and dive when they pass under the clock
// (koi.js). Click the water and food drops in; click a koi and it leaps; lotuses open, frogs hop, lily pads dip. Hold the
// pointer still and the koi gather under it. Rain, snow, storms and dust all reach the water; at night the moon lies on
// it and the koi glow, trailing light. Each season has its own water, its own flowers afloat and its own boughs over the
// bank, seen only in the reflection. Now and then something rare passes (sights.js).

import { GL, COMMON, Batch } from './gl.js';
import { Water } from './water.js';
import { HOURS, SKIES, SEASONS, rgb } from './palettes.js';
import { Mesh, LAYOUT, VS, FS, wrap, hatch, choose, place, follow, bend, at, shape } from './koi.js';
import { UV, paintSheet, paintBoughs } from './sheet.js';
import { SIGHTS } from './sights.js';

const { sin, cos, PI, max, min, hypot, atan2, sqrt, exp, abs, floor } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
const SIZES = { plum: 0.028, sakura: 0.029, maple: 0.046, peepal: 0.05, palash: 0.042, gulmohar: 0.034, parijat: 0.032, neem: 0.036 };
const LEAVES = new Set(['maple', 'peepal', 'neem']);

const PIC_VS = `${COMMON}
in vec2 pos, uv; in vec4 tint; in vec2 how; uniform sampler2D sheet; uniform vec2 cell; out vec2 q; out vec4 c; out float kind, tilt;
float h(vec2 u){ return textureLod(sheet, u, 0.).r; }
void main(){ vec2 p = pos; tilt = 0.; if (how.y > 0.) { vec2 u = vec2(p.x / W.x, 1. - p.y / W.y), g = vec2(h(u + vec2(cell.x * 2., 0)) - h(u - vec2(cell.x * 2., 0)), h(u - vec2(0, cell.y * 2.)) - h(u + vec2(0, cell.y * 2.))); p -= clamp(g * 7., -1., 1.) * how.y * 7. * S; tilt = clamp(dot(g, vec2(.6, .8)) * 2.2, -.4, .5) * how.y; }
  q = uv; c = tint; kind = how.x; gl_Position = vec4(p.x / W.x * 2. - 1., 1. - p.y / W.y * 2., 0, 1); }`;
const PIC_FS = `${COMMON}
in vec2 q; in vec4 c; in float kind, tilt; out vec4 o; uniform sampler2D pics; uniform vec3 sun, all; uniform float ghost;
void main(){ vec4 s = texture(pics, q, -.6); if (ghost > .5) { o = vec4(s.a * c.a); return; } vec3 l = kind < .5 ? all * .74 + sun * (.40 + tilt) : vec3(1); o = vec4(s.rgb * c.rgb * l, kind > 1.5 ? 0. : s.a * c.a); }`;

export class KoiPond {
  static supported() { return GL.ok(); }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.fresh(); this.budget = 2.6e6;
    this.onMove = e => this.move(e.clientX, e.clientY);
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) this.pulse(1, e.clientX, e.clientY); };
    this.onLeave = () => { this.pointer.on = false; };
    this.onVis = () => { if (document.hidden) this.halt(); else if (this.running) this.start(); };
    this.onLost = e => { e.preventDefault(); this.lost = true; this.halt(); };
    this.onBack = () => { this.lost = false; this.open(); this.resize(); if (this.running) this.start(); };
    this.open();
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); document.documentElement.addEventListener('pointerleave', this.onLeave); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    this.resize();
  }
  /** everything that needs no canvas: the pond before anything is in it */
  fresh() {
    Object.assign(this, { r: Math.random, look: { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true } }, t: 0, flash: 0, fish: [], pads: [], lotus: [], drifters: [], pellets: [], spray: [], frogs: [], flies: [], striders: [], diyas: [], glows: [], flakes: [], streaks: [], rain: 0, snow: 0, fall: 0, gust: 0, wind: 0, owed: 0, raf: 0, running: false, rare: null, had: [], pointer: { x: -1, y: -1, on: false, lastMove: -99 }, C: null });
    this.t = this.r() * 400; this.nextRare = this.r() < 1 / 12 ? 5 + this.r() * 5 : 180 + this.r() * 300;
  }
  open() {   // the graphics card's side: programs, and nothing on it yet
    const gl = this.gl = new GL(this.canvas); this.water = new Water(gl); this.batch = new Batch(gl); this.mesh = new Mesh(); this.pic = gl.program(PIC_VS, PIC_FS, ['pos', 'uv', 'tint', 'how']); this.body = gl.program(VS, FS, LAYOUT.map(l => l[0])); this.bodies = gl.shape(LAYOUT); gl.g.bufferData(gl.g.ARRAY_BUFFER, this.mesh.a.byteLength, gl.g.DYNAMIC_DRAW);
    this.sheet = this.sky = null; this.painted = this.boughs = this.laid = '';
  }

  resize() {
    if (this.lost) return;
    const q = this.canvas.getBoundingClientRect(), w = max(1, q.width || innerWidth), h = max(1, q.height || innerHeight), k = min(2, devicePixelRatio || 1, sqrt(this.budget / (w * h))), cw = max(8, Math.round(w * k)), ch = max(8, Math.round(h * k)), ow = this.W, oh = this.H;
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.measure(w, h); this.water.size(w, h, cw, ch, this.S); this.laid = '';
    if (ow && (ow !== w || oh !== h)) { for (const f of this.fish) place(f, f.pts[0] * w / ow, f.pts[1] * h / oh, f.h); for (const l of [this.drifters, this.diyas, this.striders, this.glows]) for (const d of l) { d.x *= w / ow; d.y *= h / oh; } this.plant(); }
    if (!this.fish.length) this.stock();
    this.dress(); if (!this.raf) this.render();
  }
  measure(w, h) {
    this.W = w; this.H = h; this.M = min(w, h * 1.25, 1400); this.S = this.M / 810; const m = w / 2, small = w < 700;
    // where the page's words are: the clock and search box, then the corners and the shelf
    this.words = [[m - min(330, w * 0.42), h * 0.2, m + min(330, w * 0.42), h * 0.56], [0, 0, small ? w * 0.6 : 390, 92], [w - (small ? 120 : 400), 0, w, 92], [0, h - 92, small ? 150 : 270, h], [m - 230, h - 118, m + 230, h], [w - (small ? 130 : 280), h - 82, w, h]];
  }
  /** is this place under the page's words, give or take? */
  worded(x, y, pad = 0) { return this.words.some(([a, b, c, d]) => x > a - pad && x < c + pad && y > b - pad && y < d + pad); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: number | {lit: number, waxing: boolean}}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season].join(), was = key(); Object.assign(this.look, look); if (typeof this.look.moon === 'number') this.look.moon = { lit: this.look.moon, waxing: true };
    if (key() !== was || !this.C) this.dress(); if (!this.raf) { this.C = this.goal(); this.render(); }
  }
  get conditions() { const { time, wx, season } = this.look; return { night: time === 'night', fine: wx === 'clear' || wx === 'cloudy' || wx === 'haze', wet: wx === 'rain' || wx === 'storm', ice: season === 'winter' || wx === 'snow', warm: ['summer', 'hot', 'monsoon', 'postmonsoon'].includes(season) }; }

  // ---- stocking and planting ----
  stock() {
    const r = this.r, placed = [], count = clamp(Math.round(this.W * this.H / (this.M * this.M) * 5.4), 6, 11), big = [0.3, 0.27, 0.25, 0.235, 0.22, 0.21, 0.2, 0.18, 0.165, 0.15, 0.14], fancy = floor(r() * 4) + 1;
    this.fish = choose(count, r).map((kind, i) => {
      const f = hatch(kind, this.M * big[(i * 4 + 1) % count] * (0.93 + r() * 0.14), r, { butterfly: i === fancy || (i === fancy + 3 && r() < 0.5) }); let x = 0, y = 0;
      for (let k = 0; k < 90; k++) { x = this.W * (0.06 + r() * 0.88); y = this.H * (0.12 + r() * 0.78); if (!this.worded(x, y, k < 60 ? f.L * 0.4 : 10) && !placed.some(p => hypot(p[0] - x, p[1] - y) < (f.L + p[2]) * (k < 60 ? 0.6 : 0.35))) break; }
      placed.push([x, y, f.L]); const side = r() < 0.5 ? 1 : -1;   // swimming round the pond, not at the words in the middle
      place(f, x, y, atan2(y - this.H * 0.45, x - this.W / 2) + side * PI / 2 + (r() - 0.5) * 0.7); f.v = 0.04 * this.M; f.side = side; return f;
    });
  }
  plant() {
    const { W, H, M, r } = this, P = SEASONS[this.look.season] || SEASONS.summer; this.pads = []; this.lotus = [];
    const groups = [[0.05, 0.40], [0.93, 0.42], [0.13, 0.76], [0.88, 0.76], [0.29, 0.86], [0.71, 0.85], [0.44, 0.02], [0.60, 0.04]].map(g => [...g, r()]).sort((a, b) => a[2] - b[2]).slice(0, 3 + floor(P.pads / 4));
    for (let i = 0, tries = 0; i < P.pads && tries < 500; tries++) {
      const g = groups[i % max(1, groups.length)], big = i < P.pads * (P.big || 0), q = M * (big ? 0.085 + r() * 0.03 : 0.036 + r() * 0.036), d = sqrt(r()) * M * 0.2, a = r() * TAU, x = g[0] * W + cos(a) * d * 1.2, y = g[1] * H + sin(a) * d;
      if (x < -q * 0.4 || x > W + q * 0.4 || y < -q * 0.4 || y > H + q * 0.4 || this.worded(x, y, q * 0.9) || (x > W * 0.72 - q && x < W * 0.88 + q && y > H * 0.1 - q && y < H * 0.34 + q) || this.pads.some(p => hypot(p.x - x, p.y - y) < (p.r + q) * 0.96)) continue;
      this.pads.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r: q, rot: r() * TAU, sway: r() * TAU, s: big ? 'pad3' : `pad${floor(r() * 3)}`, big, dip: 0, dips: 0, beads: [] }); i++;
    }
    if (P.lotus) { const [odds, cols] = P.lotus; for (const p of this.pads) { if (r() > odds || this.lotus.length > 6) continue; const a = r() * TAU, q = M * (0.040 + r() * 0.018), d = p.r * (p.big ? 1 : 0.75) + q * 0.35, x = p.x + cos(a) * d, y = p.y + sin(a) * d; if (this.worded(x, y, q) || x < q || x > W - q || y < q || y > H - q || this.lotus.some(l => hypot(l.x - x, l.y - y) < q * 2.4)) continue; this.lotus.push({ x, y, dx: x - p.x, dy: y - p.y, pad: p, r: q, rot: r() * TAU, c: rgb(cols[floor(r() * cols.length)]), open: 0, held: 0, glow: 0 }); } for (const l of this.lotus) l.open = this.bloom(l); }
  }
  bloom(l) { const n = { dawn: 0.7, day: 1, dusk: 0.5, night: 0.14 }[this.look.time] * (this.conditions.wet ? 0.7 : 1); return l.held > 0 ? (n > 0.5 ? 0.1 : 1) : n; }
  drifter(anywhere, D) { const r = this.r, [kind, , cols] = D; return { kind, x: r() * this.W * 1.1 - this.W * 0.05, y: r() * this.H, rot: r() * TAU, spin: (r() - 0.5) * 0.5, vx: 0, vy: 0, s: SIZES[kind] * (0.8 + r() * 0.45), c: rgb(cols[floor(r() * cols.length)]), up: anywhere ? 0 : 1, ph: r() * TAU }; }

  /** everything that changes with the light, the weather or the season */
  dress() {
    const { season, wx, time } = this.look, P = SEASONS[season] || SEASONS.summer, r = this.r, { W, H, M } = this, c = this.conditions, night = c.night; if (!W) return;
    if (this.gl && !this.lost) {
      if (this.painted !== season) { this.painted = season; this.sheet = this.gl.picture(paintSheet(season, r), this.sheet); }
      const b = [season, night, Math.round(W / H * 20)].join(); if (this.boughs !== b) { this.boughs = b; this.sky = this.gl.picture(paintBoughs(season, W / H, night, r), this.sky); }
      const l = [!!P.ice].join(); if (this.laid !== l) { this.laid = l; this.seed = this.seed || r() * 60; this.water.lay(this.seed, !!P.ice); }
    }
    if (this.planted !== season) { this.planted = season; this.plant(); this.drifters = P.drift ? Array.from({ length: P.drift[1] }, () => this.drifter(true, P.drift)) : []; this.frogs = []; this.striders = []; this.flies = []; this.rare = null; }
    const bare = this.pads.filter(p => p.r > M * 0.042 && !this.frogs.some(f => f.pad === p));
    if (!this.frogs.length) this.frogs = bare.slice(0, P.frogs || 0).map(pad => ({ pad, x: pad.x, y: pad.y, rot: r() * TAU, wait: 6 + r() * 20, hop: null, away: 0, puff: 0 }));
    const day = !night && c.fine && !c.ice; if (day && c.warm) { if (!this.striders.length) this.striders = Array.from({ length: 5 }, () => ({ x: r() * W, y: H * (0.6 + r() * 0.35), rot: r() * TAU, v: 0, wait: r() * 2 })); } else this.striders = [];
    if (day && (c.warm || season === 'autumn' || season === 'spring')) { if (!this.flies.length) this.flies = [['#d8402c', 0.7], ['#3f9ad0', 0.3]].slice(0, 1 + (r() < 0.5)).map(([col], i) => ({ x: W * (0.2 + 0.6 * r()), y: H * 0.7, vx: 0, vy: 0, rot: 0, c: rgb(col), up: 1, wait: 0, to: null, ph: i })); } else this.flies = [];
    this.diyas = P.diyas && night ? (this.diyas.length ? this.diyas : Array.from({ length: P.diyas }, () => { let x, y, k = 0; do { x = W * (0.05 + r() * 0.9); y = H * (0.14 + r() * 0.78); } while (this.worded(x, y, 20) && ++k < 40); return { x, y, vx: 0, vy: 0, rot: r() * TAU, ph: r() * TAU, hot: 0 }; })) : [];
    this.glows = night && c.warm && c.fine ? (this.glows.length ? this.glows : Array.from({ length: 18 }, () => ({ x: r() * W, y: r() * H, a: r() * TAU, ph: r() * TAU, p: 2.6 + r() * 2.6 }))) : [];
    this.streaks = c.wet ? Array.from({ length: wx === 'storm' ? 130 : 70 }, () => ({ x: r() * (W + 300) - 150, y: r() * H, l: 0.05 + r() * 0.07, v: 1.3 + r() * 0.7, a: 0.1 + r() * 0.2 })) : [];
    this.flakes = wx === 'snow' ? Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, h: r(), s: 0.6 + r() * 0.9, ph: r() * TAU })) : [];
    for (const p of this.pads) p.beads = Array.from({ length: c.wet ? 7 : (time === 'dawn' || wx === 'fog') && !c.ice ? 5 : r() < 0.35 ? 2 : 0 }, () => ({ a: 0.6 + r() * 5, d: 0.2 + r() * 0.6, s: 0.5 + r() * 0.9, vx: 0, vy: 0 }));
    if (this.rare && !SIGHTS[this.rare.id].when(c)) this.rare = null;
    if (!this.C || !this.raf) this.C = this.goal();
  }
  goal() {
    const L = this.look, h = HOURS[L.time] || HOURS.day, k = SKIES[L.wx] || SKIES.clear, w = (SEASONS[L.season] || SEASONS.summer).water, d = k.dim, grey = c => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(x => (x + (m - x) * k.grey * 0.75) * d); };
    return { deep: h.deep.map((x, i) => x * w[i] * d), shallow: h.shallow.map((x, i) => x * w[i] * d), sun: grey(h.sun).map(x => x * (1 - k.grey * 0.35)), all: grey(h.all).map(x => x * (1 + k.grey * 0.12)), high: grey(h.high), low: grey(h.low), mirror: h.mirror * (1 + k.grey * 0.5), net: h.net * k.net, glow: h.glow, night: L.time === 'night' ? 1 : 0, grey: k.grey, wind: k.wind, veil: k.veil || [0.8, 0.85, 0.87, L.time === 'dawn' && ['cool', 'winter', 'plum'].includes(L.season) ? 0.2 : 0], moon: L.time === 'night' && this.conditions.fine ? (L.wx === 'clear' ? 1 : 0.5) : 0 };
  }

  // ---- what you do ----
  move(x, y) {
    const q = this.canvas.getBoundingClientRect(), p = this.pointer, px = x - q.left, py = y - q.top, d = p.on ? hypot(px - p.x, py - p.y) : 0;
    if (d > 1.5) { const n = min(6, 1 + floor(d / (12 * this.S))); for (let i = 1; i <= n; i++) this.water.poke(p.x + (px - p.x) * i / n, p.y + (py - p.y) * i / n, 11 * this.S, min(0.2, 0.03 + d * 0.003) / sqrt(n)); this.stir(px, py, (px - p.x) * 1.6, (py - p.y) * 1.6); }
    Object.assign(p, { x: px, y: py, on: true, lastMove: this.t });
  }
  // moving water carries what floats on it
  stir(x, y, vx, vy, R = this.M * 0.07) { for (const l of [this.drifters, this.diyas, this.pads]) for (const d of l) { if (d.up > 0) continue; const k = 1 - hypot(d.x - x, d.y - y) / (R + (d.r || 0)); if (k > 0) { const m = d.r ? 0.35 : 1; d.vx += clamp(vx, -60, 60) * k * m; d.vy += clamp(vy, -60, 60) * k * m; } } }
  push(x, y, power, R = this.M * 0.16) { for (const l of [this.drifters, this.diyas, this.pads]) for (const d of l) { const dx = d.x - x, dy = d.y - y, q = hypot(dx, dy) || 1, k = 1 - q / R; if (k > 0) { d.vx += dx / q * k * power * (d.r ? 0.4 : 1); d.vy += dy / q * k * power * (d.r ? 0.4 : 1); } } }
  /** keep something small off the pads; something heavy shoulders them aside instead */
  around(b, R, dt) { for (const p of this.pads) { const dx = b.x - p.x, dy = b.y - p.y, q = hypot(dx, dy) || 1, o = p.r + R - q; if (o > 0) { const k = o * min(1, dt * 5); b.x += dx / q * k * 0.4; b.y += (dy / q || 1) * k + (abs(dy) < p.r * 0.3 ? (dy < 0 ? -1 : 1) * 14 * dt : 0); } } }
  shoulder(x, y, R, dt) { for (const p of this.pads) { const dx = p.x - x, dy = p.y - y, q = hypot(dx, dy) || 1, o = p.r + R - q; if (o > 0) { p.vx += dx / q * o * 9 * dt; p.vy += (dy / q || 1) * o * 9 * dt; p.x += dx / q * o * dt * 2; p.y += dy / q * o * dt * 2; } } }
  splash(x, y, n = 12, big = 1) { const r = this.r; for (let i = 0; i < n && this.spray.length < 160; i++) { const a = r() * TAU, v = this.M * (0.05 + r() * 0.13) * big; this.spray.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, h: 0, vh: this.M * (0.18 + r() * 0.28) * big, s: this.M * (0.004 + r() * 0.006) }); } }

  /** A click: whatever is there answers, and open water gets food. Without a place, a jolt (thunder) that sends the koi down. */
  pulse(strength = 1, cx, cy) {
    if (cx == null) { if (strength > 1) for (const f of this.fish) { f.startle = 1; f.h += (this.r() - 0.5); } return; }
    const q = this.canvas.getBoundingClientRect(), x = cx - q.left, y = cy - q.top, { M, S, r, W } = this, pan = x / W, near = (o, R) => hypot(o.x - x, o.y - y) < R; Object.assign(this.pointer, { x, y, on: true, lastMove: this.t });
    if (this.rare?.hits) { const i = this.rare.hits.findIndex(([a, b, R]) => hypot(a - x, b - y) < R), small = this.rare.id !== 'stars'; if (i >= 0 && small) { this.rare.poke = 1; this.rare.which = i; this.cue?.(SIGHTS[this.rare.id].cue, pan, 1); return; } if (i >= 0) { this.rare.poke = 1; this.cue?.('tinkle', pan); } }
    for (const f of this.flies) if (near(f, M * 0.045)) { f.wait = 0; f.to = null; f.vx += (r() - 0.5) * M * 1.6; f.vy -= M * 0.8; this.cue?.('hummingbird', pan, 0.6); return; }
    for (const f of this.frogs) if (!f.away && near(f, M * 0.045)) { f.puff = 1; f.wait = 0.9; this.cue?.('frog', pan, 1); return; }
    for (const l of this.lotus) if (near(l, l.r)) { l.held = l.held > 0 ? 0 : 9; l.glow = 1; this.water.poke(l.x, l.y, l.r * 0.7, 0.3); this.cue?.('tinkle', pan); return; }
    for (const d of this.diyas) if (near(d, M * 0.04)) { d.hot = 1; this.water.poke(d.x, d.y, 16 * S, 0.35); this.cue?.('chime', pan); return; }
    let koi = null, close = 1; for (const f of this.fish) { if (f.leap || f.z > 0.9) continue; for (let u = 0; u <= 1; u += 0.1) { const p = at(f, u), k = hypot(p[0] - x, p[1] - y) / max(p[4] * 1.5, 13); if (k < close) { close = k; koi = f; } } }
    for (const p of this.pads) if (hypot(p.x - x, p.y - y) < p.r) { p.dips = 1; this.water.poke(p.x, p.y, p.r * 0.8, 0.55); const a = atan2(p.y - y, p.x - x); p.vx += cos(a) * 26; p.vy += sin(a) * 26; for (const b of p.beads) { b.vx += (r() - 0.5) * 3; b.vy += (r() - 0.5) * 3; } this.cue?.('drip', pan); return; }
    if (koi) { this.leapUp(koi); return; }
    for (let i = 0; i < 6 && this.pellets.length < 30; i++) { const a = r() * TAU, d = sqrt(r()) * 26 * S; this.pellets.push({ x: x + cos(a) * d, y: y + sin(a) * d, vx: cos(a) * 9, vy: sin(a) * 9, up: 0.5 + r() * 0.5, age: 0, s: 0.8 + r() * 0.5 }); }
    this.water.poke(x, y, 13 * S, 0.55); this.push(x, y, 24); this.cue?.('plop', pan);
  }
  leapUp(f) { f.leap = 0.001; f.leapFrom = 0; f.v = max(f.v, this.M * 0.14); this.water.poke(f.pts[0], f.pts[1], f.L * 0.14, 0.9); this.splash(f.pts[0], f.pts[1], 14); this.push(f.pts[0], f.pts[1], 36); for (const o of this.fish) if (o !== f && hypot(o.pts[0] - f.pts[0], o.pts[1] - f.pts[1]) < this.M * 0.25) o.startle = max(o.startle, 0.45); this.cue?.('plop', f.pts[0] / this.W); }
  thunder() { this.pulse(1.3); this.flash = 1; }
  /** Call a rare sighting now. @param {string} [id] one of SIGHTS; left out, one that suits the hour and has not been yet */
  sight(id) {
    const c = this.conditions, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)), left = can.filter(k => !this.had.includes(k)), from = left.length ? left : can, pick = id && SIGHTS[id] ? id : from[floor(this.r() * from.length)]; this.nextRare = 180 + this.r() * 300; if (!pick) return;
    this.had = left.length ? [...this.had, pick] : [pick]; this.rare = { id: pick, t: 0, d: this.r() < 0.5 ? 1 : -1, hits: [] }; SIGHTS[pick].make(this, this.rare); this.cue?.('ting', 0.5);
  }

  // ---- time passing ----
  step(dt) {
    const { W, H, M, S, r, look: L } = this, t = (this.t += dt), wx = L.wx, c = this.conditions; this.flash *= exp(-dt * 5); this.owed += dt;
    if (this.C && this.raf) { const G = this.goal(), k = 1 - exp(-dt * 1.6); for (const n in G) this.C[n] = Array.isArray(G[n]) ? G[n].map((x, i) => this.C[n][i] + (x - this.C[n][i]) * k) : this.C[n] + (G[n] - this.C[n]) * k; } else this.C = this.C || this.goal();
    this.wind += ((SKIES[wx] || SKIES.clear).wind - this.wind) * min(1, dt);
    for (const f of this.fish) this.swim(f, dt);
    if (this.rare) { const Q = SIGHTS[this.rare.id]; this.rare.t += dt; const q = this.rare.t / Q.len; if (q >= 1) this.rare = null; else Q.step(this, this.rare, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
    // food falls, floats, and is found
    for (const q of this.pellets) { if (q.up > 0) { q.up -= dt * 3.2; if (q.up <= 0) this.water.poke(q.x, q.y, 6 * S, 0.3); } else { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.985; q.vy *= 0.985; } } this.pellets = this.pellets.filter(q => q.age < 26);
    for (const p of this.spray) { p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; p.vh -= M * 1.5 * dt; if (p.h < 0 && r() < 0.4) this.water.poke(p.x, p.y, 5 * S, 0.16); } this.spray = this.spray.filter(p => p.h >= 0);
    // what floats: pads on their stalks, petals and lamps on the slow round of the pond
    const wind = 3 + this.wind * 13;
    for (const p of this.pads) { p.vx += ((p.hx + sin(t * 0.31 + p.sway) * 5 * S + this.wind * 9 * sin(t * 1.4 + p.hx * 0.01) - p.x) * 1.4 - p.vx * 1.5) * dt; p.vy += ((p.hy + cos(t * 0.27 + p.sway) * 4 * S - p.y) * 1.4 - p.vy * 1.5) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.turn = sin(t * 0.16 + p.sway) * 0.05 + p.vx * 0.003; p.dips = max(0, p.dips - dt * 0.8); p.dip = sin(p.dips * PI * 5) * p.dips * 0.09; for (const b of p.beads) { b.vx -= b.vx * dt * 1.4; b.vy -= b.vy * dt * 1.4; b.a += b.vx * dt; b.d = clamp(b.d + b.vy * dt * 0.4, 0.12, 0.84); } }
    for (const l of this.lotus) { l.x = l.pad.x + l.dx; l.y = l.pad.y + l.dy; l.held = max(0, l.held - dt); l.glow = max(0, l.glow - dt * 0.35); l.open += (this.bloom(l) - l.open) * (1 - exp(-dt * 1.1)); }
    for (const d of [...this.drifters, ...this.diyas]) {
      if (d.up > 0) { d.up -= dt * 0.24; d.x += (sin(t * 1.9 + d.ph) * 26 + wind * 4) * dt; d.rot += dt * 1.4; if (d.up <= 0) { d.up = 0; this.water.poke(d.x, d.y, 7 * S, 0.14); } continue; }
      const cx = -(d.y - H / 2) * 0.006 + wind, cy = (d.x - W / 2) * 0.006 + wind * 0.25, k = min(1, dt * 0.8); d.vx += (cx - d.vx) * k; d.vy += (cy - d.vy) * k; for (const p of this.pads) { const dx = d.x - p.x, dy = d.y - p.y, q = hypot(dx, dy) || 1, o = p.r * 1.04 + (d.hot !== undefined ? 14 * S : 4) - q; if (o > 0) { d.x += dx / q * o * min(1, dt * 4); d.y += dy / q * o * min(1, dt * 4); } }
      d.x += d.vx * dt; d.y += d.vy * dt; d.rot += ((d.spin || 0.05) * 0.4 + d.vx * 0.006) * dt; if (d.hot > 0) d.hot = max(0, d.hot - dt * 0.4); const m = 30 * S; if (d.x > W + m) d.x = -m; if (d.x < -m) d.x = W + m; if (d.y > H + m) d.y = -m; if (d.y < -m) d.y = H + m;
    }
    const D = (SEASONS[L.season] || SEASONS.summer).drift; if (D && (this.fall -= dt * (1 + this.wind * 4)) < 0) { this.fall = 1.4 + r() * 3.5; if (this.drifters.length > D[1] * 1.3) this.drifters.shift(); this.drifters.push(this.drifter(false, D)); }
    for (const f of this.frogs) this.frog(f, dt);
    for (const s of this.striders) { const p = this.pointer, fear = p.on && hypot(p.x - s.x, p.y - s.y) < M * 0.09; if ((s.wait -= dt) < 0 || (fear && s.v < 20)) { s.wait = 0.5 + r() * 2.6; s.rot = fear ? atan2(s.y - p.y, s.x - p.x) : s.rot + (r() - 0.5) * 1.7; if (s.x < 40) s.rot = 0; if (s.x > W - 40) s.rot = PI; if (s.y < H * 0.3) s.rot = PI / 2; if (s.y > H - 40) s.rot = -PI / 2; s.v = M * (0.12 + r() * 0.14); this.water.poke(s.x, s.y, 6 * S, 0.16); } s.v *= exp(-dt * 2.4); s.x += cos(s.rot) * s.v * dt; s.y += sin(s.rot) * s.v * dt; }
    for (const f of this.flies) this.dart(f, dt);
    for (const g of this.glows) { g.a += (r() - 0.5) * dt * 5; g.x = (g.x + cos(g.a) * 16 * dt + W) % W; g.y = (g.y + sin(g.a) * 12 * dt + H) % H; }
    // the weather reaches the water
    if (c.wet) { this.rain += dt * (wx === 'storm' ? 85 : 38) * min(1.6, W * H / 1.1e6); while (this.rain > 1) { this.rain--; const x = r() * W, y = r() * H, p = this.pads.find(p => hypot(p.x - x, p.y - y) < p.r); if (p) { p.dips = max(p.dips, 0.16); for (const b of p.beads) { b.vx += (r() - 0.5) * 0.7; b.vy += (r() - 0.5) * 0.5; } } else this.water.poke(x, y, (5 + r() * 4) * S, 0.8 + r() * 0.8); if (r() < 0.5 && this.spray.length < 110) for (let i = 0; i < 3; i++) this.spray.push({ x, y, vx: (r() - 0.5) * 60, vy: (r() - 0.5) * 60, h: 0, vh: M * (0.1 + r() * 0.12), s: M * 0.0034 }); } }
    const sl = wx === 'storm' ? 0.3 : 0.16; for (const s of this.streaks) { s.y += s.v * H * dt; s.x += s.v * H * sl * dt; if (s.y > H + s.l * M) { s.y = -r() * 80; s.x = r() * (W + 300) - 260; } }
    for (const f of this.flakes) { f.h -= dt * 0.2; f.x += (sin(t * 0.9 + f.ph) * 12 + 6 + this.wind * 40) * dt; f.y += 9 * dt; if (f.h < 0) { this.water.poke(f.x, f.y, 4.5 * S, 0.1); f.h = 1; f.x = r() * W; f.y = r() * H; } }
    if (this.wind > 0.5 && (this.gust -= dt) < 0) { this.gust = 0.12; this.gx = ((this.gx ?? r() * W) + M * 0.045); if (this.gx > W * 1.1 || r() < 0.03) { this.gx = r() * W * 0.8; this.gy = r() * H; } for (let i = 0; i < 4; i++) this.water.poke(this.gx + (r() - 0.5) * M * 0.16, this.gy + (r() - 0.5) * M * 0.12, (6 + r() * 6) * S, 0.12); }
  }

  swim(f, dt) {
    const { W, H, M, S, r, t, pointer: p } = this, hx = f.pts[0], hy = f.pts[1], cold = (SEASONS[this.look.season] || SEASONS.summer).slow || 1;
    if (f.leap) {   // in the air, and down again
      f.leap += dt / 0.95; f.pts[0] += cos(f.h) * M * 0.24 * dt; f.pts[1] += sin(f.h) * M * 0.24 * dt; follow(f); f.phase += dt * 11; bend(f, M);
      if (f.leap >= 1) { f.leap = 0; f.z = 0.02; f.zt = 0.6; f.v = M * 0.12; const [x, y] = [f.pts[2], f.pts[3]]; this.water.poke(x, y, f.L * 0.2, 1.1); this.water.poke(x, y, f.L * 0.09, 0.8); this.splash(x, y, 26, 1.25); this.push(x, y, 55); this.cue?.('plop', x / W); } return;
    }
    f.wander = clamp(f.wander * exp(-dt * 0.35) + (r() - 0.5) * dt * 2.6, -1, 1); if ((f.bored -= dt) < 0) { f.bored = 5 + r() * 12; f.zt = 0.12 + r() * 0.6; f.dash = r() < 0.35 ? 1 : 0; if (r() < 0.2) f.side *= -1; }
    f.dash = max(0, (f.dash || 0) - dt * 0.7); let dx = cos(f.h), dy = sin(f.h), want = M * 0.045 * cold * (0.75 + 0.45 * sin(t * 0.21 + f.seed) + f.dash * 1.8), turn = 0.95;
    const m = M * 0.12; if (hx < m) dx += (m - hx) / m * 2.2; if (hx > W - m) dx -= (hx - W + m) / m * 2.2; if (hy < m) dy += (m - hy) / m * 2.2; if (hy > H - m) dy -= (hy - H + m) / m * 2.2;
    for (const o of this.fish) { if (o === f || o.leap) continue; const ox = hx - o.pts[0], oy = hy - o.pts[1], d = hypot(ox, oy) || 1, k = (f.L + o.L) * 0.38; if (d < k) { dx += ox / d * 1.1 * (1 - d / k); dy += oy / d * 1.1 * (1 - d / k); } }
    let food = null, near = M * 0.75; for (const q of this.pellets) { if (q.up > 0) continue; const d = hypot(q.x - hx, q.y - hy); if (d < near) { near = d; food = q; } }
    const still = p.on && t - p.lastMove > 0.6 && t - p.lastMove < 40, pd = hypot(p.x - hx, p.y - hy) || 1; let z = f.zt;
    if (food) {
      dx += (food.x - hx) / near * 2.6; dy += (food.y - hy) / near * 2.6; want = M * (near < f.L * 0.5 ? 0.09 : 0.17); turn = 2.7; z = near < f.L * 1.2 ? 0 : 0.15;
      if (near < max(9 * S, f.L * 0.07)) { this.pellets.splice(this.pellets.indexOf(food), 1); this.water.poke(hx, hy, f.L * 0.055, 0.5); f.gulp = 0.4; }
    } else if (still && pd < M * 0.45) {
      dx += (p.x - hx) / pd * 1.2; dy += (p.y - hy) / pd * 1.2; z = 0.05; turn = 1.5; want = pd < M * 0.09 ? M * 0.022 : M * 0.075; if (pd < M * 0.1 && (f.nibble -= dt) < 0) { f.nibble = 0.7 + r() * 1.6; this.water.poke(hx, hy, f.L * 0.05, 0.36); }
    } else {
      // round the pond rather than across the words, and deep when it does pass under them
      const cx = W / 2, cy = H * 0.42, ex = (hx - cx) / (W * 0.4), ey = (hy - cy) / (H * 0.42), e = hypot(ex, ey) || 1, pull = 0.3 * f.side; dx += -ey / e * pull * (W / H > 1 ? 1.3 : 0.8); dy += ex / e * pull; if (e < 0.95) { dx += ex / e * (0.95 - e) * 1.3; dy += ey / e * (0.95 - e) * 1.3; }
    }
    const ax = hx + cos(f.h) * M * 0.05, ay = hy + sin(f.h) * M * 0.05; if (this.worded(ax, ay, 14) || this.worded(f.pts[f.n], f.pts[f.n + 1], 6)) z = max(z, food ? 0.55 : 0.95);
    if (f.startle > 0) { f.startle -= dt * 0.5; want = max(want, M * 0.34 * f.startle); turn = 2.6; z = max(z, 0.9); } if (f.gulp > 0) { f.gulp -= dt; want *= 0.4; }
    const dh = wrap(atan2(dy, dx) + f.wander * 0.5 - f.h), go = clamp(dh * 1.8, -turn, turn); f.turn += (go - f.turn) * (1 - exp(-dt * 3.5)); f.h += f.turn * dt;
    f.v += (want - f.v) * (1 - exp(-dt * 1.5)); f.z += clamp(z - f.z, -1, 1) * (1 - exp(-dt * (z > f.z ? 1.3 : 0.8)));
    f.pts[0] += cos(f.h) * f.v * dt; f.pts[1] += sin(f.h) * f.v * dt; follow(f); f.phase += dt * (1.9 + min(9, f.v / (0.05 * M) * 2.3) * sqrt(0.2 * M / f.L)); bend(f, M);
    if ((f.wake -= dt) < 0) { f.wake = 0.1; const k = clamp(1 - f.z * 2.4) * min(1, f.v / (M * 0.14)); if (k > 0.05) { const tail = at(f, 1); this.water.poke(hx, hy, f.L * 0.05, 0.10 * k); this.water.poke(tail[0], tail[1], f.L * 0.05, 0.13 * k * sin(f.phase)); } if (f.z < 0.35) for (const d of this.drifters) { const q = hypot(d.x - hx, d.y - hy); if (q < f.L * 0.2) { d.vx += (d.x - hx) / (q || 1) * 9; d.vy += (d.y - hy) / (q || 1) * 9; } } }
    if ((f.trailT -= dt) < 0) { f.trailT = 0.12; f.trail.push(at(f, 0.9).slice(0, 2)); if (f.trail.length > 26) f.trail.shift(); }
  }
  frog(f, dt) {
    const { M, S, r, H, W } = this; f.puff = max(0, f.puff - dt * 0.9);
    if (f.away > 0) { f.away -= dt; if (f.away <= 0) { const p = this.pads.filter(p => p.r > M * 0.04 && !this.frogs.some(o => o !== f && o.pad === p)); if (!p.length) { f.away = 5; return; } const pad = p[floor(r() * p.length)], a = r() * TAU; f.away = 0; f.pad = pad; f.hop = { x: pad.x + cos(a) * pad.r * 1.5, y: pad.y + sin(a) * pad.r * 1.5, t: 0, to: pad }; } return; }
    if (f.hop) { const h = f.hop; h.t += dt / 0.42; const tx = h.to ? h.to.x : h.tx, ty = h.to ? h.to.y : h.ty, u = min(1, h.t); f.x = h.x + (tx - h.x) * u; f.y = h.y + (ty - h.y) * u; f.up = sin(u * PI); f.rot = atan2(ty - h.y, tx - h.x); if (u >= 1) { f.up = 0; f.hop = null; if (h.to) { f.pad = h.to; f.pad.dips = 0.7; this.water.poke(f.x, f.y, f.pad.r * 0.7, 0.35); } else { f.away = 7 + r() * 12; this.water.poke(f.x, f.y, 14 * S, 0.7); this.splash(f.x, f.y, 10, 0.7); this.cue?.('plop', f.x / W); } f.wait = 9 + r() * 22; } return; }
    f.x = f.pad.x; f.y = f.pad.y; if ((f.wait -= dt) < 0) { const next = this.pads.filter(p => p !== f.pad && p.r > M * 0.04 && hypot(p.x - f.x, p.y - f.y) < M * 0.3 && !this.frogs.some(o => o.pad === p)); f.pad.dips = 0.5; if (next.length && r() < 0.65) f.hop = { x: f.x, y: f.y, t: 0, to: next[floor(r() * next.length)] }; else { const a = f.rot + (r() - 0.5), d = f.pad.r + M * 0.05; f.hop = { x: f.x, y: f.y, t: 0, tx: clamp(f.x + cos(a) * d, 20, W - 20), ty: clamp(f.y + sin(a) * d, 20, H - 20) }; } }
  }
  dart(f, dt) {   // the dragonfly: a dart, a hover, a rest on a pad
    const { W, H, M, r, t } = this; if (f.wait > 0 && f.perch) { f.wait -= dt; f.up += (0.05 - f.up) * min(1, dt * 3); f.x += (f.perch.x + f.ox - f.x) * min(1, dt * 5); f.y += (f.perch.y + f.oy - f.y) * min(1, dt * 5); if (f.wait <= 0) f.perch = null; return; }
    f.up += (1 - f.up) * min(1, dt * 2); if (!f.to || (f.hold = (f.hold || 0) - dt) < 0) { f.hold = 0.7 + r() * 1.8; const p = r() < 0.3 && this.pads[floor(r() * this.pads.length)]; f.aim = p || null; f.to = p ? { x: p.x, y: p.y } : { x: W * (0.05 + r() * 0.9), y: H * (r() < 0.6 ? 0.6 + r() * 0.35 : 0.1 + r() * 0.5) }; }
    const dx = f.to.x - f.x, dy = f.to.y - f.y, d = hypot(dx, dy) || 1, k = 1 - exp(-dt * 3.2), sp = min(d * 2.4, M * 0.75); f.vx += (dx / d * sp - f.vx) * k; f.vy += (dy / d * sp - f.vy) * k; f.x += f.vx * dt; f.y += (f.vy + sin(t * 5 + f.ph) * 8) * dt; if (d > M * 0.03) f.rot += wrap(atan2(dy, dx) - f.rot) * min(1, dt * 7); if (f.aim && d < 14) { f.perch = f.aim; f.ox = (r() - 0.5) * f.aim.r; f.oy = (r() - 0.5) * f.aim.r; f.wait = 3 + r() * 6; f.to = null; }
  }

  // ---- drawing ----
  drawFish(list, more) {
    const gl = this.gl, g = gl.g, C = this.C; g.bindVertexArray(this.bodies.vao); gl.use(this.body, { ...this.water.common(this.t, 0), net: this.water.T.net, deep: C.deep, sun: C.sun, all: C.all, night: C.glow, off: [0, 0], about: [0, 0], grow: 1, lift: 0, alpha: 1, mode: 0, ...more });
    for (const f of list) { for (const k of ['base', 'ink', 'fin', 'glow', 'scale', 'shine', 'seed', 'z', 'red', 'dark']) gl.set(k, f[k]); gl.set('patchC', f.patch); gl.set('len', f.L); gl.set('gold', f.gold || 0); more.each?.(f); g.drawArrays(g.TRIANGLES, f.first, f.count); }
  }
  pics(more = {}) { if (!this.batch.n) return; const C = this.C, w = this.water; this.gl.use(this.pic, { ...w.common(this.t, 0), sheet: w.T.a, cell: w.cell, pics: this.sheet, sun: C.sun, all: C.all, ghost: 0, ...more }); this.batch.flush(); }

  render() {
    if (this.lost || !this.gl || !this.W || !this.sheet) return; if (!this.C) this.C = this.goal();
    const { gl, water: w, batch: b, W, H, M, S, t, C, look: L } = this, T = w.T, g = gl.g, moon = L.moon || { lit: 1, waxing: true }, put = (s, ...a) => b.put(UV[s], ...a), Q = this.rare && SIGHTS[this.rare.id], R = this.rare, P = SEASONS[L.season] || SEASONS.summer, night = C.night;
    w.flow(this.owed); this.owed = 0; w.light(t, this.wind);
    // every body's shape, for all the times it is drawn
    const deep = Q?.deep?.(this, R) || [], near = Q?.near?.(this, R) || [], low = [...this.fish].filter(f => !f.leap).sort((a, b) => b.z - a.z), air = this.fish.filter(f => f.leap), all = [...deep, ...low, ...near, ...air];
    this.mesh.n = 0; for (const f of all) { bend(f, M); [f.first, f.count] = shape(this.mesh, f); } g.bindVertexArray(this.bodies.vao); g.bindBuffer(g.ARRAY_BUFFER, this.bodies.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.mesh.a, 0, this.mesh.n * 8);
    // shadows on the pond floor
    gl.into(T.shade, 0, 0, [0, 0, 0, 0]); gl.blend(true); const cast = f => { const o = (1.12 - f.z + (f.leap ? sin(f.leap * PI) * 1.4 : 0)) * M * 0.045; gl.set('off', [o * 0.62, o]); gl.set('alpha', 0.85); };
    this.drawFish(all, { mode: 1, each: cast });
    for (const p of this.pads) put(p.s, p.x + M * 0.028, p.y + M * 0.045, p.r * 2.17, p.r * 2.17, p.rot + p.turn); for (const d of this.drifters) put(d.kind, d.x + M * (0.02 + d.up * 0.1), d.y + M * (0.03 + d.up * 0.16), d.s * M, d.s * M, d.rot, null, 0.6); for (const l of this.lotus) put('soft', l.x + M * 0.035, l.y + M * 0.055, l.r * 1.8, l.r * 1.8); Q?.shade?.(this, R, put); this.pics({ ghost: 1 }); w.soften('shade', 'shade2', 0.8);
    // the light the koi give off at night
    if (C.glow > 0.02) { gl.into(T.halo, 0, 0, [0, 0, 0, 0]); gl.blend(true, true); for (const f of low) { const n = f.trail.length; f.trail.forEach(([x, y], i) => { const u = i / n; put('soft', x, y, f.L * 0.2 * (0.3 + u * 0.7), f.L * 0.2 * (0.3 + u * 0.7), 0, f.glow, u * u * 0.34 * (1 - f.z * 0.7), 2); }); } this.pics(); this.drawFish([...low, ...near], { mode: 2, each: f => gl.set('alpha', (f.gold ? 0.3 : 0.75) * (1 - f.z * 0.65)) }); w.soften('halo', 'halo2', 1.3); w.soften('halo', 'halo2', 2.2); }
    // under the surface
    gl.into(T.under); gl.blend(false); gl.use(w.p.under, { ...w.common(t, 0), floor_: T.floor, net: T.net, shade: T.shade, deep: C.deep, shallow: C.shallow, sun: C.sun, all: C.all, netK: C.net }); gl.full(); gl.blend(true);
    if (deep.length) this.drawFish(deep, { each: f => gl.set('alpha', 0.92) }); this.drawFish(low, {}); if (near.length) this.drawFish(near, {}); if (Q?.under) { Q.under(this, R, put); this.pics(); }
    // the surface
    gl.into(null, this.canvas.width, this.canvas.height); gl.blend(false);
    gl.use(w.p.surface, { ...w.common(t, this.wind), sheet: T.a, cell: w.cell, under: T.under, sky: this.sky, ice: T.ice, halo: T.halo, deep: C.deep, sun: C.sun, high: C.high, low: C.low, mirror: C.mirror, frozen: P.ice ? 1 : 0, night, glint: L.time === 'night' ? 0 : (SKIES[L.wx] || SKIES.clear).net * 0.75, haloK: C.glow * 1.25, flash: this.flash, grey: C.grey, moon: [W * (0.86 - 0.12 * (L.u ?? 0.5)), H * 0.235, M * 0.047, C.moon * night], phase: [moon.lit ?? 1, moon.waxing === false ? -1 : 1, 0] }); gl.full(); gl.blend(true);
    this.afloat(put, night); Q?.over?.(this, R, put); this.pics();
    if (air.length) this.drawFish(air, { lift: 1, each: f => { const h = sin(f.leap * PI), p = at(f, 0.4); gl.set('about', [p[0], p[1]]); gl.set('grow', 1 + 0.32 * h); gl.set('off', [0, -h * M * 0.045]); } });
    this.above(put, night); Q?.lights?.(this, R, put); this.pics();
    gl.use(w.p.veil, { ...w.common(t, 0), veil: C.veil, night, gust: this.wind, mist: L.wx === 'fog' || L.time === 'dawn' ? 1 : 0 }); gl.full();
    for (const s of this.streaks) put('line', s.x, s.y, 1.5 * S + 0.6, s.l * M, -atan2(L.wx === 'storm' ? 0.3 : 0.16, 1), night ? [0.6, 0.68, 0.82] : [0.92, 0.96, 1], s.a * (night ? 1.3 : 2), 1, 0, 0.5, 1);
    for (const f of this.glows) { const on = max(0, sin(t * TAU / f.p + f.ph)) ** 3; put('glow', f.x, f.y, 34 * S, 34 * S, 0, [0.8, 1, 0.42], on, 2); put('soft', f.x, f.y, 4 * S, 4 * S, 0, [1, 1, 0.75], on, 2); }
    this.pics();
  }
  // everything lying on the water
  afloat(put, night) {
    const { M, S, t } = this, dark = [0, 0.02, 0.03];
    for (const p of this.pads) { const q = p.r * 2.17 * (1 - p.dip); put('soft', p.x + M * 0.004, p.y + M * 0.007, q * 1.02, q * 1.02, 0, dark, 0.34, 1); }
    for (const p of this.pads) {
      const q = p.r * 2.17 * (1 - p.dip), a = p.rot + p.turn; put(p.s, p.x, p.y, q, q, a, null, 1, 0, 1);
      for (const b of p.beads) { const h = a + b.a, s = M * 0.0125 * b.s, x = p.x + cos(h) * b.d * p.r, y = p.y + sin(h) * b.d * p.r; put('soft', x + s * 0.2, y + s * 0.3, s, s, 0, dark, 0.22, 1, 1); put('bead', x, y, s, s, 0, null, night ? 0.55 : 0.95, 0, 1); }
    }
    for (const d of this.drifters) { const s = d.s * M * (1 + d.up * 0.9), y = d.y - d.up * M * 0.05; if (!d.up) put(d.kind, d.x + 1.5 * S, d.y + 2.6 * S, s * 1.05, s * 1.05, d.rot, dark, 0.35, 1, 1); put(d.kind, d.x, y, s * (d.up ? 0.55 + 0.45 * abs(sin(t * 2.3 + d.ph)) : 1), s, d.rot, d.c, d.up ? min(1, (1 - d.up) * 5) : LEAVES.has(d.kind) ? 1 : 0.97, 0, d.up ? 0 : 1); }
    for (const l of this.lotus) this.bloomed(l, put, dark, night);
    for (const f of this.frogs) { if (f.away > 0) continue; const s = M * 0.075 * (1 + (f.up || 0) * 0.45) * (1 + 0.1 * sin(f.puff * PI * 5) * f.puff), a = f.rot + PI / 2, k = f.up || 0; put('soft', f.x + M * (0.004 + k * 0.03), f.y + M * (0.007 + k * 0.05), s * 0.75, s * 0.75, 0, dark, 0.34, 1); if (k > 0.05) for (const d of [-1, 1]) put('leg', f.x - cos(f.rot) * s * 0.42 - sin(f.rot) * d * s * 0.16, f.y - sin(f.rot) * s * 0.42 + cos(f.rot) * d * s * 0.16 - k * M * 0.03, s * 0.36, s * 0.62 * k, a + d * -0.2, null, 1, 0); put('frog', f.x, f.y - k * M * 0.03, s, s, a, null, 1, 0, 1); }
    for (const s of this.striders) { const q = M * 0.026; for (const [x, y] of [[0.42, 0.42], [-0.42, 0.42], [0.42, -0.4], [-0.42, -0.4]]) put('soft', s.x + M * 0.01 + (cos(s.rot) * y - sin(s.rot) * x) * q, s.y + M * 0.014 + (sin(s.rot) * y + cos(s.rot) * x) * q, q * 0.36, q * 0.36, 0, dark, 0.4, 1); put('strider', s.x, s.y, q, q, s.rot + PI / 2, null, 1, 0); }
    for (const d of this.diyas) { const s = M * 0.044, f = 0.84 + 0.16 * sin(t * 9 + d.ph) * sin(t * 5.3 + d.ph * 2) + d.hot * 0.7, w = s * (6.5 + d.hot * 4); put('glow', d.x, d.y, w, w, 0, [1, 0.56, 0.2], 0.42 * f, 2); put('diya', d.x, d.y, s, s, d.rot, [1, 0.86, 0.7], 1, 1, 1); const x = d.x + sin(d.rot) * s * 0.3, y = d.y - cos(d.rot) * s * 0.3; put('glow', x, y, s * 1.5, s * 1.5, 0, [1, 0.8, 0.4], f, 2); put('petal', x, y, s * 0.2, s * 0.42 * f, sin(t * 3 + d.ph) * 0.2, [1, 0.95, 0.6], 1, 1, 0, 0.5, 0.8); }
    for (const q of this.pellets) { const u = max(0, q.up), s = 7.5 * S * q.s * (1 + u); put('soft', q.x + 2 * S + u * 14, q.y + 3 * S + u * 22, s, s, 0, dark, 0.35, 1); put('pellet', q.x, q.y - u * 26 * S, s, s, 0, null, 1, 0, 1); }
  }
  bloomed(l, put, dark, night) {   // a lotus: three rings of petals, standing up to close and lying down to open
    const { M, t } = this, o = l.open, R = l.r; put('soft', l.x + M * 0.007, l.y + M * 0.012, R * (1.1 + o), R * (1.1 + o), 0, dark, 0.4, 1); const light = 0.10 * night + l.glow * 0.5; if (light > 0.02) put('glow', l.x, l.y, R * 5, R * 5, 0, l.c, light, 2);
    [[10, 1, 0.9], [8, 0.8, 1], [7, 0.56, 1.06]].forEach(([n, len, tone], k) => { const c = l.c.map(x => min(1.1, x * tone + (k === 2 ? 0.06 : 0) + l.glow * 0.25)), q = R * len * (0.42 + 0.68 * ease(o * 1.25 - k * 0.16)); for (let i = 0; i < n; i++) { const a = l.rot + k * 0.31 + i / n * TAU + sin(t * 0.5 + i) * 0.015; put('petal', l.x, l.y, R * len * (0.56 - 0.12 * (1 - o)), q * 1.12, a, c, 1, 0, 0.5, 0.5, 0.95); } if (k < 2) put('soft', l.x, l.y, q * 0.95, q * 0.95, 0, [0.3, 0.05, 0.12], 0.16, 1); }); if (o > 0.35) put('core', l.x, l.y, R * 0.52 * ease(o * 1.3 - 0.35), R * 0.52 * ease(o * 1.3 - 0.35), l.rot, null, 1, 0, 0.5);
  }
  // and what is over it
  above(put, night) {
    const { M, S, t } = this;
    for (const p of this.spray) { put('bead', p.x, p.y - p.h * 0.5, p.s * 2.6, p.s * 2.6, 0, [1.2, 1.2, 1.2], 0.9, 0); put('soft', p.x, p.y - p.h * 0.5, p.s * 1.1, p.s * 1.1, 0, night ? [0.4, 0.5, 0.65] : [0.95, 1, 1], 0.6, 1); }
    for (const f of this.flies) { const s = M * 0.062, a = f.rot + PI / 2, u = f.up * M * 0.045, rest = f.wait > 0 && f.perch; for (const pass of [0, 1]) { const x = f.x + (pass ? 0 : M * 0.008 + u * 0.9), y = f.y + (pass ? -u * 0.5 : M * 0.01 + u), c = pass ? null : [0, 0.02, 0.03], al = pass ? 1 : 0.28; for (const d of [-1, 1]) for (const [o, w] of [[-0.02, 0.22], [0.09, -0.2]]) { const beat = rest ? 0.06 * sin(t * 2.2) : 0.42 * sin(t * 58 + o * 40); put('wing', x + (sin(a) * 0.1 - sin(a) * o) * s, y + (-cos(a) * 0.1 + cos(a) * o) * s, s * 0.95 * d, s * 0.95, a - d * (w + beat), c, al * (rest ? 1 : 0.8), pass ? 0 : 1, 0, 0.04, 0.5); } put('fly', x, y, s, s, a, pass ? f.c : c, al, pass ? 0 : 1); } }
    for (const f of this.flakes) { const s = (3.4 + f.h * 6) * f.s * S; put('soft', f.x + f.h * 30, f.y - f.h * M * 0.1, s, s, 0, [1, 1, 1], min(1, (1 - f.h) * 6) * (0.9 - f.h * 0.35), 0); }
  }

  // ---- keeping time ----
  start() {
    this.running = true; if (this.raf || document.hidden || this.lost) return; this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop); const busy = !this.gentle && (this.pellets.length || this.spray.length || this.rare || this.t - this.pointer.lastMove < 4 || !this.settled), gap = (now - this.last) / 1000;
      if (gap < (busy ? 1 / 75 : 1 / 34)) return;   // every frame while you play, half of them while the koi just swim
      this.last = now; this.pace(gap); const dt = min(gap, 0.05); this.step(dt); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  // on a slow card, a smaller picture: decided once or twice in the first seconds, never later
  pace(gap) { if (this.settled) return; this.seen = (this.seen || 0) + 1; if (this.seen < 12) return; if (gap > (this.gentle ? 0.05 : 0.028)) this.late = (this.late || 0) + 1; if (this.seen < 72) return; if (this.late > 36 && (this.cut || 0) < 2) { this.cut = (this.cut || 0) + 1; this.budget = max(4.5e5, this.canvas.width * this.canvas.height * 0.5); this.seen = this.late = 0; this.resize(); } else this.settled = true; }
  halt() { cancelAnimationFrame(this.raf); this.raf = 0; }
  stop() { this.running = false; this.halt(); }
  /** A still frame (motion off): the koi mid-swim, the ripples of the moment. */
  renderStill() { this.C = this.goal(); for (let i = 0; i < 75; i++) { this.step(1 / 30); if (i > 45) { this.water.flow(this.owed); this.owed = 0; } } this.render(); }
  destroy() {
    this.stop(); this.lost = true; removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.documentElement.removeEventListener('pointerleave', this.onLeave); document.removeEventListener('visibilitychange', this.onVis);
    this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.gl?.g.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
