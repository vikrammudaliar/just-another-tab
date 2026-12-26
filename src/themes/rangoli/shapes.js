// The village's parts: a few turned and cut shapes, each one unit big, that everything in it is put together from
// (a skirt, a torso, a limb, a roof tile, a leaf, a pot...), and the small matrices that put them in place.

export const TAU = Math.PI * 2;
export const { sin, cos, PI, min, max, abs, floor, atan2, hypot, sqrt } = Math;
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const near = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
/** The short way round from angle a to angle b. */
export const turn = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };

/* ---------- places: twelve numbers, the x, y and z axes and then where the middle is ---------- */

export const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const mul = (a, b) => { const o = new Array(12); for (let c = 0; c < 4; c++) { const x = b[c * 3], y = b[c * 3 + 1], z = b[c * 3 + 2]; for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * x + a[3 + r] * y + a[6 + r] * z + (c === 3 ? a[9 + r] : 0); } return o; };
export const move = (m, x, y, z) => { const o = m.slice(); for (let r = 0; r < 3; r++) o[9 + r] = m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]; return o; };
export const size = (m, x, y = x, z = x) => [m[0] * x, m[1] * x, m[2] * x, m[3] * y, m[4] * y, m[5] * y, m[6] * z, m[7] * z, m[8] * z, m[9], m[10], m[11]];
export const turnY = (m, a) => { const s = sin(a), c = cos(a); return mul(m, [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]); };
export const turnX = (m, a) => { const s = sin(a), c = cos(a); return mul(m, [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]); };
export const turnZ = (m, a) => { const s = sin(a), c = cos(a); return mul(m, [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]); };
/** Where a point of the frame m is. */
export const spot = (m, [x, y, z]) => [0, 1, 2].map(r => m[r] * x + m[3 + r] * y + m[6 + r] * z + m[9 + r]);
/** The place of something that runs from a to b (its own y), w thick. */
export function bone(m, a, b, w, d = w) {
  const y = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...y) || 1e-4, u = y.map(v => v / l), k = abs(u[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
  let x = [u[1] * k[2] - u[2] * k[1], u[2] * k[0] - u[0] * k[2], u[0] * k[1] - u[1] * k[0]]; const n = hypot(...x); x = x.map(v => v / n);
  const z = [x[1] * u[2] - x[2] * u[1], x[2] * u[0] - x[0] * u[2], x[0] * u[1] - x[1] * u[0]];
  return mul(m, [...x.map(v => v * w), ...y, ...z.map(v => v * d), ...a]);
}
/** Two bones from a toward b, l1 and l2 long, bending toward the way `out` points: [the joint, the end]. */
export function bend(a, b, l1, l2, out) {
  let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = hypot(...d) || 1e-4; const u = d.map(v => v / n); n = clamp(n, abs(l1 - l2) + 1e-3, (l1 + l2) * 0.998);
  const k = (l1 * l1 + n * n - l2 * l2) / (2 * n), h = sqrt(max(0, l1 * l1 - k * k)), q = out[0] * u[0] + out[1] * u[1] + out[2] * u[2]; let p = out.map((v, i) => v - u[i] * q); const pn = hypot(...p) || 1e-4; p = p.map(v => v / pn);
  return [a.map((v, i) => v + u[i] * k + p[i] * h), a.map((v, i) => v + u[i] * n)];
}

/* ---------- shapes ---------- */

const STEP = 8;   // place, facing, and where on the skin
class Mesh {
  v = []; i = [];
  /** A grid of points, `f(u, v)` giving each; the facing is worked out from the neighbours, outward where `out` says. */
  grid(nu, nv, f, uv = (u, v) => [u, v]) {
    const b = this.v.length / STEP, e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v), v0 = v < 0.5 ? v : v - e, u0 = u < 0.5 ? u : u - e, a = f(u0 + e, v), a0 = f(u0, v), c = f(u, v0 + e), c0 = f(u, v0);
      const du = a.map((q, k) => q - a0[k]), dv = c.map((q, k) => q - c0[k]); let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], l = hypot(...n);
      if (l < 1e-12) { n = [0, p[1] > (this.mid ?? 0.5) ? 1 : -1, 0]; l = 1; } this.v.push(...p, ...n.map(q => q / l), ...uv(u, v));
      if (i < nu && j < nv) { const k = b + j * (nu + 1) + i; this.i.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    } return this;
  }
}
/** Turned on a lathe: [radius, height] from top to bottom or bottom to top, smoothed; `flute(a, y)` may ripple it. */
function turned(pts, seg, rows = pts.length * 3, flute = null) {
  const up = pts[pts.length - 1][1] >= pts[0][1], p = up ? pts : [...pts].reverse(), m = new Mesh(); m.mid = (p[0][1] + p[p.length - 1][1]) / 2;
  const cut = t => { const k = min(p.length - 2, floor(t * (p.length - 1))), f = t * (p.length - 1) - k, a = p[max(0, k - 1)], b = p[k], c = p[k + 1], d = p[min(p.length - 1, k + 2)]; return [0, 1].map(i => { const v = 0.5 * (2 * b[i] + (c[i] - a[i]) * f + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * f * f + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * f ** 3); return i ? v : max(0, v); }); };
  return m.grid(seg, rows, (u, v) => { const [r, y] = cut(v), a = u * TAU, k = flute ? flute(a, y) : 1; return [sin(a) * r * k, y, cos(a) * r * k]; });
}
function box() { const m = new Mesh(); for (const [n, a, b] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) m.grid(1, 1, (u, v) => [0, 1, 2].map(k => n[k] * 0.5 + a[k] * (u - 0.5) + b[k] * (v - 0.5))); for (let k = 0; k < m.v.length; k += STEP) m.v[k + 1] += 0.5; return m; }
const arc = (a, b, n, r = 1) => Array.from({ length: n + 1 }, (_, i) => { const q = lerp(a, b, i / n); return [max(0, sin(q) * r), cos(q) * r]; });
const ring = (w, seg = 24, tube = 8) => new Mesh().grid(seg, tube, (u, v) => { const a = u * TAU, b = -v * TAU, r = 1 + cos(b) * w; return [cos(a) * r, sin(b) * w, sin(a) * r]; });

/** Every shape, made when first asked for. */
export const SHAPES = {
  head: () => turned(arc(0, PI, 10), 24, 16), ball: () => turned(arc(0, PI, 8), 16, 10), bud: () => turned(arc(0, PI, 6), 9, 6), bead: () => turned(arc(0, PI, 6), 14, 6), grain: () => turned(arc(0, PI, 4), 10, 4),
  limb: () => turned([[0, 0], [0.8, 0.012], [1, 0.08], [0.97, 0.5], [0.88, 0.92], [0.66, 0.985], [0, 1]], 10, 9), twig: () => turned([[0.6, 0], [1, 0.06], [0.95, 0.94], [0.6, 1]], 6, 3),
  rod: () => turned([[1, 0], [1, 0.5], [1, 1]], 9, 2), cyl: () => turned([[0, 0], [0.95, 0], [1, 0.01], [1, 0.03], [1, 0.5], [1, 0.97], [1, 0.99], [0.95, 1], [0, 1]], 30, 8),
  skirt: () => turned([[1, 0], [0.985, 0.05], [0.86, 0.3], [0.66, 0.62], [0.5, 0.86], [0.44, 1]], 48, 9, (a, y) => 1 + cos(a * 11) * 0.055 * max(0, 1 - y) ** 0.8),
  torso: () => turned([[0.7, 0], [0.68, 0.12], [0.8, 0.42], [1, 0.72], [0.92, 0.88], [0.5, 0.99], [0, 1.02]], 20, 14),
  kurta: () => turned([[1, 0], [0.97, 0.08], [0.83, 0.35], [0.76, 0.58], [0.92, 0.82], [0.8, 0.93], [0.45, 1], [0, 1.02]], 24, 16, (a, y) => 1 + cos(a * 7) * 0.03 * max(0, 1 - y * 2)),
  hair: () => turned(arc(0, 1.78, 8), 24, 12), turban: () => turned([[0.72, 0.02], [0.98, 0.1], [1.1, 0.3], [1.02, 0.52], [0.82, 0.7], [0.45, 0.82], [0, 0.86]], 30, 14, (a, y) => 1 + 0.035 * sin(a * 5 + y * 9)),
  pot: () => turned([[0, 0], [0.4, 0.02], [0.82, 0.2], [1, 0.45], [0.82, 0.7], [0.45, 0.84], [0.42, 0.9], [0.6, 1], [0.5, 1.0], [0.34, 0.9], [0, 0.86]], 26, 22),
  bowl: () => turned([[0, 0], [0.5, 0.02], [0.85, 0.3], [1, 0.62], [0.95, 0.66], [0.8, 0.4], [0.5, 0.2], [0, 0.15]], 22, 14), heap: () => turned([[1, 0], [0.72, 0.28], [0.3, 0.75], [0, 1]], 20, 8),
  flame: () => turned([[0, 0], [0.62, 0.12], [1, 0.3], [0.72, 0.58], [0.26, 0.86], [0, 1]], 10, 12), cone: () => turned([[1, 0], [0.5, 0.5], [0.0, 1]], 24, 6), tub: () => turned([[0, 0], [0.68, 0], [0.72, 0.02], [0.98, 0.94], [1.04, 1], [0.9, 1], [0.86, 0.9], [0, 0.88]], 16, 14), dome: () => turned([[1, 0], [0.93, 0.2], [0.7, 0.42], [0.36, 0.56], [0, 0.6]], 32, 9, (a, y) => 1 + abs(sin(a * 4)) * 0.07 * max(0, 1 - y * 3)),
  hoop: () => ring(0.16), band: () => ring(0.09, 26, 6), tyre: () => ring(0.1, 28, 6), box,
  hay: () => turned([[0.9, 0], [1, 0.16], [0.96, 0.4], [0.66, 0.72], [0.2, 0.96], [0, 1]], 30, 14, (a, y) => 1 + 0.03 * sin(a * 9 + y * 5)),
  /** A curved roof tile: an arch lying along z, its high end at the back. */
  tile: () => new Mesh().grid(8, 1, (u, v) => { const a = PI * (1 - u); return [cos(a) * 0.5 * (1.06 - 0.12 * v), sin(a) * 0.42, 0.5 - v]; }),
  leaf: () => new Mesh().grid(4, 4, (u, v) => { const w = sin(PI * v ** 0.8) * 0.5, x = (u - 0.5) * 2; return [x * w, 0.12 * x * x * w * 2 + sin(v * 2.6) * 0.14, v]; }),
  blade: () => new Mesh().grid(2, 5, (u, v) => { const x = (u - 0.5) * 2; return [x * (1 - v * 0.86) * 0.5, v, v * v * 0.4]; }),
  /** A palm's frond: a rib with leaflets cut on both sides, drooping. */
  frond: () => { const m = new Mesh(), rib = v => [0, sin(v * 2.3) * 0.32 - v * v * 0.42, v * 0.94]; for (let k = 0; k < 17; k++) for (const s of [-1, 1]) { const q = 0.08 + k / 17 * 0.92, p = rib(q), l = 0.34 * sin(PI * min(1, q * 0.8 + 0.2)) ** 0.7; m.grid(1, 2, (u, v) => { const w = (u - 0.5) * 0.05 * (1 - v * 0.9) * 1.3; return [p[0] + s * v * l, p[1] - v * v * l * 0.55, p[2] + w * s + v * l * 0.42]; }, (u, v) => [q, v]); } return m; },
  cloth: () => new Mesh().grid(6, 9, (u, v) => [u - 0.5, v, 0]), pennant: () => new Mesh().grid(4, 4, (u, v) => [(u - 0.5) * (1 - v), -v, 0]),
  /** A horn: it curls up from the origin. */
  horn: () => new Mesh().grid(9, 8, (u, v) => { const a = -u * TAU, r = 0.13 * (1 - v * 0.85), q = v * 1.9; return [sin(q) * 0.55 + cos(a) * r * cos(q), (1 - cos(q)) * 0.72 - cos(a) * r * sin(q), sin(a) * r]; }),
  /** A quilt over someone: rounded, longer in z. */
  quilt: () => new Mesh().grid(10, 14, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1; return [x * 0.5, (1 - x ** 4) ** 0.5 * (1 - z ** 6) ** 0.5 * (0.86 + 0.14 * cos(z * 5 + x * 2)), -z * 0.5]; }),
  quad: () => new Mesh().grid(1, 1, (u, v) => [u - 0.5, 0, 0.5 - v]),
  /** Upright and flat, facing +z, its foot at nought: a painted sign, a screen. */
  card: () => new Mesh().grid(1, 1, (u, v) => [u - 0.5, v, 0]),
  /** The same in many strips, for what the air carries: smoke, a beam of light. Drawn last, and seen through. */
  veil: () => new Mesh().grid(4, 14, (u, v) => [u - 0.5, v, 0]),
  /** The same in one piece, for the many small ones: rain, dust. */
  wisp: () => new Mesh().grid(1, 1, (u, v) => [u - 0.5, v, 0]),
  /** A gable's end wall: a triangle with some thickness, along x. */
  gable: () => { const m = new Mesh(); for (const s of [1, -1]) m.grid(1, 4, (u, v) => [(u - 0.5) * (1 - v) * s, v, s * 0.5]); return m; },
};
/** The numbers of a shape: corners (place, facing, skin) and which three make each face. */
export const cutOut = name => { const m = SHAPES[name](); return { v: new Float32Array(m.v), i: new Uint16Array(m.i) }; };

/* ---------- what is put where ---------- */

export const EACH = 24;
/** How a part is painted (kiln.js): its skin. */
export const SKIN = { plain: 0, skirt: 1, face: 2, tile: 3, wall: 4, wood: 5, wrap: 6, leaf: 7, brick: 8, pot: 9, cloth: 10, flame: 11, straw: 12, frond: 13, hide: 14, sign: 15, bloom: 16, blob: 17, room: 18, water: 19, weave: 20, rug: 21, stripes: 22, hair: 23, powder: 24, screen: 25, smoke: 26, beam: 27, tin: 28, roof: 29, mote: 30, dust: 31, streak: 32 };
/** A list of parts to draw, by shape. A part: where, two colours, its skin, and what the skin wants. */
export class Heap {
  constructor() { this.of = new Map(); }
  clear() { for (const b of this.of.values()) b.n = 0; }
  put(shape, m, a, b = a, skin = 0, { gloss = 0.25, glow = 0, seed = 0, v = 0, sway = 0, q } = {}) {
    if (shape === 'ball' && m[3] ** 2 + m[4] ** 2 + m[5] ** 2 < 0.0121) shape = 'bud'; else if (shape === 'limb' && m[0] ** 2 + m[1] ** 2 + m[2] ** 2 < 0.0009) shape = 'twig';   // small things need fewer corners
    let h = this.of.get(shape); if (!h) { h = { n: 0, d: new Float32Array(EACH * 32) }; this.of.set(shape, h); } if ((h.n + 1) * EACH > h.d.length) { const d = new Float32Array(h.d.length * 2); d.set(h.d); h.d = d; }
    const d = h.d, o = h.n++ * EACH; for (let r = 0; r < 3; r++) { d[o + r * 4] = m[r]; d[o + r * 4 + 1] = m[3 + r]; d[o + r * 4 + 2] = m[6 + r]; d[o + r * 4 + 3] = m[9 + r]; }
    d[o + 12] = a[0]; d[o + 13] = a[1]; d[o + 14] = a[2]; d[o + 15] = glow; d[o + 16] = b[0]; d[o + 17] = b[1]; d[o + 18] = b[2]; d[o + 19] = gloss; d[o + 20] = skin + clamp(seed % 1, 0, 0.98); d[o + 21] = v; d[o + 22] = sway; d[o + 23] = q ? 1 : 0;
    if (q) { d[o + 20] = skin + clamp(q[0], 0, 0.98); d[o + 21] = q[1]; d[o + 22] = q[2]; d[o + 23] = q[3]; }
  }
}
