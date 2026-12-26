// The animals that will not stay inside the tab. They are the extension's own (kit/app/src), drawn large and live on
// clear canvases, so they can stand half in the picture and half on the page.
import { Knitter, ctxOf } from '../kit/app/src/themes/plush/yarn.js';
import { make, pose } from '../kit/app/src/themes/plush/animals.js';
import { mixHex } from '../kit/app/src/themes/plush/yarn.js';
import { Mesh, LAYOUT, VS, FS, wrap, hatch, place, follow, bend, shape } from '../kit/app/src/themes/koi/koi.js';
import { LightOcean } from '../kit/app/src/themes/clay/engine.js';
import { paint } from '../kit/app/src/themes/clay/creatures.js';
import { GL } from '../kit/app/src/themes/koi/gl.js';

const { sin, cos, PI, min, max, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const fine = cap => min(cap, devicePixelRatio || 1);

export const FEET = [66, 143];
/** The alpaca, knitted once and then posed every frame. day is wool in daylight; asleep, the same wool at night. */
export class Alpaca {
  constructor(canvas, { asleep = false } = {}) { this.c = canvas; this.g = canvas.getContext('2d'); this.asleep = asleep; this.a = { t: 0, ph: 1, step: 0, go: 0, look: 0, gx: 0, gy: 0, blink: 0, down: 0, call: 0, flap: 0, fan: 0, wave: 0, sleep: asleep ? 1 : 0, hide: 0, face: 1 }; this.hop = 0; this.says = 0; this.wink = 2; }
  /** h: how tall it stands, in CSS pixels; its feet are at (FEET[0], FEET[1]) of 150 */
  size(h) {
    const k = fine(2), u = h / 104 * k; if (Math.abs(u - this.u) < 0.02) return; this.u = u;
    const K = new Knitter(), sharp = min(u, 11), L = this.asleep ? c => mixHex(c, '#1c2350', 0.38) : c => c; this.L = L;
    this.P = make('alpaca', (w, h, ox, oy, draw) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * sharp); c.height = Math.ceil(h * sharp); draw(K.begin(ctxOf(c), sharp, ox * sharp, oy * sharp)); return { c, ox, oy, w, h }; }, L, {});
    this.w = h / 104 * 150; this.h = h / 104 * 150; this.c.width = Math.round(this.w * k); this.c.height = Math.round(this.h * k); this.c.style.width = this.w + 'px'; this.c.style.height = this.h + 'px';
  }
  greet() { if (!this.asleep && this.hop <= 0) { this.hop = 1; this.says = 1; } }
  step(dt, { look = [0, 0], stride = 0, go = 0 } = {}) {
    const a = this.a, k = 1 - Math.exp(-dt * 7); a.t += dt; a.step = stride; a.go += (go - a.go) * k;
    a.gx += (look[0] - a.gx) * k; a.gy += (look[1] - a.gy) * k; a.look += (clamp(look[1] * 0.55, -0.5, 0.6) - a.look) * k * 0.6;
    if ((this.wink -= dt) < 0) this.wink = 2 + Math.random() * 4; a.blink = this.wink < 0.13 ? 1 : 0;
    this.says = max(0, this.says - dt / 1.1); a.call += ((this.says > 0.15 ? 1 : 0) - a.call) * k; this.hop = max(0, this.hop - dt / 0.55);
  }
  draw() {
    if (!this.P) return; const { g, u, c } = this; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const air = sin(this.hop * PI) * 11, [x, y] = FEET; g.setTransform(u, 0, 0, u, x * u, y * u);
    const s = 1 - air / 22; g.save(); g.scale(1, 0.13); const f = g.createRadialGradient(0, 4, 8, 0, 4, 46), ink = this.asleep ? '4,6,24' : '40,18,10'; f.addColorStop(0, `rgba(${ink},${0.55 * s})`); f.addColorStop(0.55, `rgba(${ink},${0.36 * s})`); f.addColorStop(1, `rgba(${ink},0)`); g.fillStyle = f; g.fillRect(-50, -46, 100, 100); g.restore();
    g.setTransform(u, 0, 0, u, x * u, (y - air) * u); pose(g, 'alpaca', this.P, this.a, this.L);
  }
}

/** One great koi, swimming over the page: toward the pointer when there is one, round its own path when not. */
export class Koi {
  constructor(canvas) {
    this.c = canvas; const get = canvas.getContext.bind(canvas); canvas.getContext = (n, o) => get(n, { ...o, alpha: true, premultipliedAlpha: true, antialias: true });
    const gl = this.gl = new GL(canvas), g = gl.g; this.mesh = new Mesh(120000); this.body = gl.program(VS, FS, LAYOUT.map(l => l[0])); this.bodies = gl.shape(LAYOUT); g.bufferData(g.ARRAY_BUFFER, this.mesh.a.byteLength, g.DYNAMIC_DRAW);
    this.net = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.net); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); gl.smooth();
    this.t = 0;
  }
  size(W, H, L, start) {
    this.k = min(1.75, max(1, devicePixelRatio || 1)); this.W = W; this.H = H; const w = Math.round(W * this.k), h = Math.round(H * this.k); if (w === this.c.width && h === this.c.height && this.f) return; this.c.width = w; this.c.height = h;
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 5; i++) r();
    const f = this.f = hatch('kohaku', L * this.k, r, { n: 28, butterfly: true, z: 0 }); place(f, start[0] * this.k, start[1] * this.k, start[2]); f.v = f.L * 0.16;
  }
  /** goal: a point on the page it is making for */
  step(dt, goal) {
    const f = this.f; if (!f) return; this.t += dt; const x = goal[0] * this.k - f.pts[0], y = goal[1] * this.k - f.pts[1], far = hypot(x, y), turn = wrap(atan2(y, x) - f.h), most = this.W < this.H ? 2.2 : 1.15;
    const want = clamp(turn * 1.5, -most, most) * min(1, far / (f.L * 0.22)); f.turn += (want - f.turn) * (1 - Math.exp(-dt * 3)); f.h += f.turn * dt;
    const fast = f.L * clamp(0.1 + far / f.L * 0.2, 0.12, this.W < this.H ? 0.26 : 0.42); f.v += (fast - f.v) * (1 - Math.exp(-dt * 2)); f.pts[0] += cos(f.h) * f.v * dt; f.pts[1] += sin(f.h) * f.v * dt; follow(f); f.phase += dt * (2 + f.v / f.L * 11);
  }
  draw() {
    const f = this.f; if (!f) return; const { gl, mesh } = this, g = gl.g, w = this.c.width, h = this.c.height, M = min(w, h); mesh.n = 0; bend(f, f.L * 1.6); const [first, count] = shape(mesh, f);
    gl.into(null, w, h, [0, 0, 0, 0]); g.bindVertexArray(this.bodies.vao); g.bindBuffer(g.ARRAY_BUFFER, this.bodies.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, mesh.a, 0, mesh.n * 8); gl.blend(true);
    gl.use(this.body, { W: [w, h], t: this.t, S: M / 900, wind: 0, net: this.net, deep: [0.05, 0.2, 0.18], sun: [0.62, 0.6, 0.54], all: [0.72, 0.74, 0.74], night: 0, off: [0, 0], about: [0, 0], grow: 1, lift: 0.6, alpha: 1, mode: 1, base: f.base, ink: f.ink, fin: f.fin, glow: f.glow, scale: f.scale, shine: 0.5, seed: f.seed, z: 0, red: f.red, dark: f.dark, patchC: f.patch, len: f.L, gold: 0 });
    // its shadow first: only the darkness of it, three times, a little further off each time, so the edge is soft
    g.colorMask(false, false, false, true); for (const [o, a] of [[0.055, 0.07], [0.07, 0.07], [0.085, 0.06]]) { gl.set('off', [f.L * o * 0.5, f.L * o]); gl.set('alpha', a); g.drawArrays(g.TRIANGLES, first, count); } g.colorMask(true, true, true, true);
    gl.set('off', [0, 0]); gl.set('alpha', 1); gl.set('mode', 0); g.drawArrays(g.TRIANGLES, first, count);
  }
}

/**
 * The torch: light painted straight on to the page, as in Ocean of light, with the extension's own camera and whale. The
 * canvas is black and laid over the page as light is, added to what is under it. In it: the whale, whatever the pointer
 * draws, and the stag's outline.
 */
export class Light extends LightOcean {
  constructor(canvas) {
    super(canvas, { interactive: false }); this.budget = 1.25e6; this.lag = 0; this.lines = null;
    this.look = { ...this.look, time: 'dusk', wx: 'clear', season: 'summer', u: 0.5 }; this.compose(true);
  }
  compose(fresh) { const pod = this.pod; super.compose(fresh); this.pod = fresh ? [] : pod; this.motes = []; this.boats = []; this.kelp = []; }
  backdrop() { const z = [0, 0, 0]; this.black = { fogCol: z, shaftCol: z, tideCol: z, sun: [0, 0, 0, 0], ptr: [0, 0, 0], yH: 1e5, rough: 0, shafts: 0, flash: 0, fog: 0, tide: 0 }; this.cam.backdrop({ yH: this.yH, milky: 0, cloud: 0, night: 1, top: z, mid: z, low: z, sea: z, deep: z, glow: z, dust: z, sun: [0, 0, 0, 0] }, { nv: 0, np: 0 }); }
  measure() { const r = super.measure(); this.yH = 0; return r; }   // the whole page is its water
  whale(L, x, y) {
    let a = this.pod[0]; if (!a) { this.lastLeap = null; a = this.animal('humpback', { id: 3, yaw: -0.3, dir: 1, pitch: 0.12 }); this.pod = [a]; } a.L = L; a.x = x; a.y = y; a.act = null; a.wait = 1e9; return a;
  }
  /** swim about a place: home [x, y], how far it may stray, and how much of it has been painted */
  roam(dt, home, room, drawn) {
    const a = this.pod[0], t = this.t; if (!a) return; a.drawn = drawn; a.wait = 1e9; a.blowing = 0;
    if (!a.act) { const s = Math.sin(t * 0.19); a.tx = home[0] + room[0] * (s > 0 ? 1 : -1) * 1.6; a.ty = home[1] + room[1] * Math.sin(t * 0.33); const away = a.x - home[0]; if (Math.abs(away) > room[0]) a.tx = home[0] - Math.sign(away) * room[0] * 0.5; }
    this.live(a, dt);
  }
  /** it leaps, if it is facing the way it may (1 right, -1 left, 0 either); if not, it flares and hurries round. True if it leapt. */
  jump(way = 0, high = 0.27) { const a = this.pod[0]; if (!a || a.act) return true; const dir = cos(a.yaw) > 0 ? 1 : -1; if (way && (dir !== way || Math.abs(cos(a.yaw)) < 0.6)) return false; a.flare = 1; const D = a.L * 0.22; a.act = { x0: a.x, y0: a.y, y1: a.y, D: D * dir, top: a.y - a.L * high, dur: 3.4, t: 0, up: true, down: true, dir }; }
  sparks(x, y, n = 26) { for (let i = 0; i < n; i++) { const g = this.r() * PI * 2, v = 50 + this.r() * 260; this.drop(x, y, cos(g) * v, sin(g) * v - 60, 0.8 + this.r() * 1.1, this.r() < 0.4 ? 'sun' : 'd', 160); } }
  tick(dt) {
    this.dt = dt; const t = (this.t += dt); this.pointer.on = max(0, this.pointer.on - dt / 1.6);
    for (const d of this.drops) { d.px = d.x; d.py = d.y; d.t += dt; d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; } this.drops = this.drops.filter(d => d.t < d.life && d.y > -50);
    this.trail = this.trail.filter(p => t - p.t < 1.9);
    this.lag = dt > 1 / 28 ? this.lag + 1 : max(0, this.lag - 1); if (this.lag > 30 && this.budget > 4e5) { this.budget *= 0.65; this.lag = 0; this.measure(); this.backdrop(); }
  }
  get lit() { return this.trail.length > 1 || this.drops.length > 0; }
  /** whale: how bright; figure: { lines, x, y, s, drawn, k }, something traced in light */
  draw(whale = 0, figures = []) {
    const { pen, L, t } = this, { X, Y, C } = pen; pen.clear(); const a = this.pod[0];
    if (a && whale > 0.01) { pen.tip = a.drawn < 1 ? 1 : 0.2; paint(pen, { ...a, roll: a.roll + (a.whirl || 0), gain: 0.95 * whale * (1 + a.flare * 1.4) }, this.dress, t); pen.tip = 1; }
    for (const figure of figures) if (figure.lines) for (const [pts, w, k] of figure.lines) {
      const n = min(500, pts.length); for (let i = 0; i < n; i++) { const p = pts[Math.floor(i * (pts.length - 1) / (n - 1))], e = 0.5 + 0.5 * sin(i / n * 9 + t * 0.6), hot = (0.75 + 0.25 * sin(i * 0.11 - t * 2.1)) * k * figure.k; X[i] = figure.x + p[0] * figure.s; Y[i] = figure.y + p[1] * figure.s; for (let c = 0; c < 3; c++) C[i * 3 + c] = (L.d[c] + (L.sun[c] - L.d[c]) * e * 0.75) * hot; }
      if (figure.drawn > 0) pen.stroke(n, w * this.fine, figure.drawn);
    }
    if (this.trail.length > 1) {   // what the hand has just written
      const p = this.trail, n = min(p.length, 160); for (let i = 0; i < n; i++) { X[i] = p[i].x; Y[i] = p[i].y; const e = max(0, 1 - (t - p[i].t) / 1.9) ** 1.4 * 1.5, w = 0.5 + 0.5 * sin(i * 0.12 + p[i].t * 2); for (let c = 0; c < 3; c++) C[i * 3 + c] = (L.a[c] + (L.sun[c] - L.a[c]) * w) * e; } pen.stroke(n, 2.6 * this.fine); const z = p[n - 1]; pen.glow(z.x, z.y, 46 * this.fine, L.d, 0.8 * this.pointer.on);
    }
    for (const d of this.drops) { if (d.px == null) continue; const e = 1 - d.t / d.life; pen.dash(d.x - d.vx * 0.035, d.y - d.vy * 0.035, d.x, d.y, 1.4 * this.fine, L[d.col], 0, e * 1.2); }
    this.cam.expose(pen, this.still ? 0 : Math.exp(-(this.dt || 1 / 40) / 0.3), { ...this.black, t });
  }
}

/** The stag, fetched only when it is nearly time for it: its outline for the torch, then the animal itself. */
export class Stag {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.neck = this.head = 0; import('../kit/app/src/themes/silhouette/animals.js').then(m => { this.trace = m.trace; }); }
  size(h) { const k = fine(2); this.k = k; this.h = h; this.w = h * 1.15; this.c.width = this.w * k; this.c.height = h * 1.06 * k; this.c.style.width = this.w + 'px'; this.c.style.height = h * 1.06 + 'px'; }
  step(dt, look = [0, 0]) { this.t += dt; const k = 1 - Math.exp(-dt * 4); this.head += (look[1] * -0.12 + 0.03 * sin(this.t * 0.7) - this.head) * k; this.neck += (look[0] * 0.07 + 0.025 * sin(this.t * 0.5) - this.neck) * k; }
  pose() { return { neck: this.neck, head: this.head, ear: max(0, sin(this.t * 0.9)) ** 24 * 0.4, tail: 0.1 * sin(this.t * 2.3) }; }
  /** its outline as points, taken down while it is being traced */
  lines() {
    if (!this.trace) return null; const real = window.Path2D, made = [];
    window.Path2D = class { constructor() { this.l = []; made.push(this); } moveTo(x, y) { this.l.push([[x, y]]); } lineTo(x, y) { this.l.at(-1)?.push([x, y]); } closePath() { const p = this.l.at(-1); if (p) p.push(p[0]); } ellipse() {} };
    let p; try { p = this.trace('stag', this.pose(), true); } finally { window.Path2D = real; }
    const out = []; if (p.behind) for (const l of p.behind.l) out.push([l, 1.1, 0.28]); for (const l of p.body.l) out.push([l, 2.2, 1.15]); return out.filter(q => q[0].length > 4);
  }
  draw() {
    if (!this.trace || !this.k) return; const { g, k, h } = this, s = h / 1000 * k; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(s, 0, 0, s, 480 * s, 1040 * s);
    const p = this.trace('stag', this.pose(), true); if (p.behind) { g.fillStyle = '#e3bfd0'; g.fill(p.behind); }
    const f = g.createLinearGradient(-300, -1000, 300, 0); f.addColorStop(0, '#fffaf0'); f.addColorStop(0.6, '#ffecdc'); f.addColorStop(1, '#efc6c4'); g.fillStyle = f; g.fill(p.body);
    if (p.cuts) { g.save(); g.clip(p.body); g.fillStyle = '#a8607e'; g.fill(p.cuts); g.restore(); }
  }
}
