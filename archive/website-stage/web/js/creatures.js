// The animals that will not stay inside the tab. They are the extension's own (kit/app/src), drawn large and live on
// clear canvases, so they can stand half in the picture and half on the page.
import { Knitter, ctxOf } from '../kit/app/src/themes/plush/yarn.js';
import { make, pose } from '../kit/app/src/themes/plush/animals.js';
import { mixHex } from '../kit/app/src/themes/plush/yarn.js';
import { Mesh, LAYOUT, VS, FS, wrap, hatch, place, follow, bend, shape } from '../kit/app/src/themes/koi/koi.js';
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
    const f = this.f; if (!f) return; this.t += dt; const x = goal[0] * this.k - f.pts[0], y = goal[1] * this.k - f.pts[1], far = hypot(x, y), turn = wrap(atan2(y, x) - f.h), most = this.W < this.H ? 1.9 : 1.15;
    const want = clamp(turn * 1.5, -most, most) * min(1, far / (f.L * 0.22)); f.turn += (want - f.turn) * (1 - Math.exp(-dt * 3)); f.h += f.turn * dt;
    const fast = f.L * clamp(0.1 + far / f.L * 0.2, 0.12, 0.42); f.v += (fast - f.v) * (1 - Math.exp(-dt * 2)); f.pts[0] += cos(f.h) * f.v * dt; f.pts[1] += sin(f.h) * f.v * dt; follow(f); f.phase += dt * (2 + f.v / f.L * 11);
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

/** The white stag, cut from paper. Its outlines are only fetched when it is nearly time for it. */
export class Stag {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.neck = this.head = this.walk = 0; import('../kit/app/src/themes/silhouette/animals.js').then(m => { this.trace = m.trace; }); }
  size(h) { const k = fine(2); this.k = k; this.h = h; this.w = h * 1.15; this.c.width = this.w * k; this.c.height = h * 1.06 * k; this.c.style.width = this.w + 'px'; this.c.style.height = h * 1.06 + 'px'; }
  step(dt, { walk = 0, stride = 0, look = [0, 0] } = {}) { this.t += dt; const k = 1 - Math.exp(-dt * 4); this.walk += (walk - this.walk) * k; this.stride = stride; this.head += (look[1] * -0.12 + 0.03 * sin(this.t * 0.7) - this.head) * k; this.neck += (look[0] * 0.07 + 0.025 * sin(this.t * 0.5) - this.neck) * k; }
  draw() {
    if (!this.trace || !this.k) return; const { g, k, h } = this, s = h / 1000 * k, ear = max(0, sin(this.t * 0.9)) ** 24 * 0.4; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height);
    g.setTransform(s, 0, 0, s, 480 * s, 1040 * s); g.translate(0, this.walk * Math.abs(sin(this.stride)) * -8);
    const p = this.trace('stag', { neck: this.neck, head: this.head, ear, tail: 0.1 * sin(this.t * 2.3), walk: this.walk, ph: this.stride }, true);
    if (p.behind) { g.fillStyle = '#e9c3ac'; g.fill(p.behind); }
    const f = g.createLinearGradient(-300, -1000, 300, 0); f.addColorStop(0, '#fffaf0'); f.addColorStop(0.6, '#ffeedd'); f.addColorStop(1, '#f6cfb4'); g.fillStyle = f; g.fill(p.body);
    if (p.cuts) { g.save(); g.clip(p.body); g.fillStyle = '#a8606a'; g.fill(p.cuts); g.restore(); }
  }
}
