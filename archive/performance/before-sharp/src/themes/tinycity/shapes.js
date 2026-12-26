// The model-maker's bench: solids cut from a few outlines, and the little arithmetic the rest of the scene shares.
// A Shape is a list of triangles, twelve numbers to a corner: place, normal, colour, material, a seed (see MAT), a joint.

const { sin, cos, max, min, PI, hypot } = Math;
export const TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const rngOf = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A colour as light: linear, 0 to 1. */
export const rgb = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

/** What a surface is. The first eight are the town's; the rest only move. */
export const MAT = { clay: 0, window: 1, water: 2, road: 3, paving: 4, grass: 5, plaza: 6, lamp: 7, tint: 8, limb: 9, leaf: 10, skin: 11 };
export const STRIDE = 12;

/** A rounded rectangle's outline: [x, z, nx, nz] all the way round. */
export function box2(w, d, r = 0.05, n = 1) {
  r = min(r, w / 2 - 1e-3, d / 2 - 1e-3); const out = [];
  for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const g = (a + i / n) * PI / 2, c = cos(g), s = sin(g); out.push([sx * (w / 2 - r) + c * r, sz * (d / 2 - r) + s * r, c, s]); }
  return out;
}
/** A round or oval outline. */
export const oval = (rx, rz = rx, n = 20) => Array.from({ length: n }, (_, i) => { const g = i / n * TAU, x = cos(g) * rz, z = sin(g) * rx, l = hypot(x, z); return [cos(g) * rx, sin(g) * rz, x / l, z / l]; });
/** A pond's outline, wandering. */
export const blob = (rx, rz, seed, n = 36) => Array.from({ length: n }, (_, i) => { const g = i / n * TAU, k = 1 + 0.15 * sin(2 * g + seed) + 0.1 * sin(3 * g + seed * 2.3); return [cos(g) * rx * k, sin(g) * rz * k, cos(g), sin(g)]; });

export class Shape {
  constructor() { this.v = []; this.m = [1, 0, 0, 0, 0]; this.c = [0.85, 0.85, 0.85]; this.k = 0; this.e = 0; this.f = 0; }   // m: cos, sin, x, y, z
  ink(c, k = 0, e = 0, f = 0) { this.c = typeof c === 'string' ? rgb(c) : c; this.k = k; this.e = e; this.f = f; return this; }
  /** Draw with the origin moved to x, y, z and turned by a about the vertical. */
  at(x, y, z, a, fn) { const [c, s, X, Y, Z] = this.m, was = this.m, C = cos(a), S = sin(a); this.m = [c * C - s * S, s * C + c * S, X + c * x + s * z, Y + y, Z - s * x + c * z]; fn(this); this.m = was; return this; }
  p(x, y, z, nx, ny, nz) { const [c, s, X, Y, Z] = this.m; this.v.push(X + c * x + s * z, Y + y, Z - s * x + c * z, c * nx + s * nz, ny, -s * nx + c * nz, this.c[0], this.c[1], this.c[2], this.k, this.e, this.f); }
  /** Four corners in turn, one normal (or one each). */
  quad(a, b, c, d, n, nb = n, nc = n, nd = n) { for (const [q, m] of [[a, n], [b, nb], [c, nc], [a, n], [c, nc], [d, nd]]) this.p(q[0], q[1], q[2], m[0], m[1], m[2]); return this; }
  /** An outline raised from y0 to y1, its top edge softened by `soft`. */
  prism(o, y0, y1, soft = 0.04, x = 0, z = 0) {
    const n = o.length, s = min(soft, (y1 - y0) * 0.5), ins = q => [q[0] - q[2] * s, q[1] - q[3] * s];
    for (let i = 0; i < n; i++) {
      const a = o[i], b = o[(i + 1) % n], na = [a[2], 0, a[3]], nb = [b[2], 0, b[3]], A = ins(a), B = ins(b), up = [0, 1, 0];
      this.quad([x + a[0], y0, z + a[1]], [x + b[0], y0, z + b[1]], [x + b[0], y1 - s, z + b[1]], [x + a[0], y1 - s, z + a[1]], na, nb, nb, na);
      if (s > 0) this.quad([x + a[0], y1 - s, z + a[1]], [x + b[0], y1 - s, z + b[1]], [x + B[0], y1, z + B[1]], [x + A[0], y1, z + A[1]], na, nb, up, up);
      this.p(x, y1, z, 0, 1, 0); this.p(x + A[0], y1, z + A[1], 0, 1, 0); this.p(x + B[0], y1, z + B[1], 0, 1, 0);
    }
    return this;
  }
  /** A box standing on y. */
  box(x, y, z, w, h, d, r = 0.05, soft = 0.04) { return this.prism(box2(w, d, r), y, y + h, soft, x, z); }
  /** A plain little block, five faces, for small things. */
  cube(x, y, z, w, h, d) {
    const X = w / 2, Z = d / 2, Y = y + h, q = (a, b, c, e, n) => this.quad(...[a, b, c, e].map(([i, j, k]) => [x + i, j, z + k]), n);
    q([-X, Y, -Z], [X, Y, -Z], [X, Y, Z], [-X, Y, Z], [0, 1, 0]); q([-X, y, Z], [X, y, Z], [X, Y, Z], [-X, Y, Z], [0, 0, 1]); q([-X, y, -Z], [X, y, -Z], [X, Y, -Z], [-X, Y, -Z], [0, 0, -1]); q([X, y, -Z], [X, y, Z], [X, Y, Z], [X, Y, -Z], [1, 0, 0]); q([-X, y, -Z], [-X, y, Z], [-X, Y, Z], [-X, Y, -Z], [-1, 0, 0]); return this;
  }
  /** A flat outline lying at y. */
  flat(o, y, x = 0, z = 0) { const n = o.length; for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; this.p(x, y, z, 0, 1, 0); this.p(x + a[0], y, z + a[1], 0, 1, 0); this.p(x + b[0], y, z + b[1], 0, 1, 0); } return this; }
  slab(x, z, w, d, y) { const X = w / 2, Z = d / 2; this.quad([x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z], [0, 1, 0]); return this; }
  /** Something turned on a lathe: rings of [radius, height], smooth between them. */
  lathe(x, y, z, rings, n = 12, sx = 1, sz = 1) {
    const N = rings.map((q, i) => { const a = rings[max(0, i - 1)], b = rings[min(rings.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
    for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rings.length; j++) {
      const at = (g, k) => { const c = cos(g), s = sin(g); return [[x + c * rings[k][0] * sx, y + rings[k][1], z + s * rings[k][0] * sz], [c * N[k][0], N[k][1], s * N[k][0]]]; }, a = i / n * TAU, b = (i + 1) / n * TAU;
      const [A, na] = at(a, j), [B, nb] = at(b, j), [C, nc] = at(b, j + 1), [D, nd] = at(a, j + 1); this.quad(A, B, C, D, na, nb, nc, nd);
    }
    return this;
  }
  ball(x, y, z, r, ry = r, n = 10, m = 6, rz = r) { return this.lathe(x, y, z, Array.from({ length: m + 1 }, (_, i) => { const g = -PI / 2 + i / m * PI; return [max(0.0001, cos(g)), sin(g) * ry]; }), n, r, rz); }
  /** A rod between two places. */
  rod(a, b, r, n = 6) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1, u = d.map(v => v / l), t = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; let e = cr(u, t); const el = hypot(...e); e = e.map(v => v / el); const f = cr(u, e);
    for (let i = 0; i < n; i++) { const g = k => { const c = cos(k / n * TAU), s = sin(k / n * TAU); return [0, 1, 2].map(j => e[j] * c + f[j] * s); }, A = g(i), B = g(i + 1), P = (o, w) => o.map((v, j) => v + w[j] * r); this.quad(P(a, A), P(a, B), P(b, B), P(b, A), A, B, B, A); }
    return this;
  }
  /** A ridged roof along x. */
  gable(x, y, z, w, h, d, over = 0.1) {
    const X = w / 2 + over, Z = d / 2 + over, l = hypot(h, Z), a = [0, Z / l, h / l], b = [0, Z / l, -h / l], t = 0.07, lo = y - over * h / (d / 2) * 0.5, q = (p, n) => this.quad(...p.map(([i, j, k]) => [x + i, j, z + k]), n);
    q([[-X, lo + t, Z], [X, lo + t, Z], [X, y + h + t, 0], [-X, y + h + t, 0]], a); q([[-X, lo + t, -Z], [X, lo + t, -Z], [X, y + h + t, 0], [-X, y + h + t, 0]], b);
    q([[-X, lo, Z], [X, lo, Z], [X, lo + t, Z], [-X, lo + t, Z]], [0, 0, 1]);
    for (const s of [-1, 1]) { q([[s * X, lo, Z], [s * X, lo + t, Z], [s * X, y + h + t, 0], [s * X, y + h, 0]], [s, 0, 0]); q([[s * X, lo, -Z], [s * X, lo + t, -Z], [s * X, y + h + t, 0], [s * X, y + h, 0]], [s, 0, 0]); }
    return this;
  }
  /** The triangle of wall under a ridged roof, at x (facing s). */
  gableWall(x, y, z, h, d, s) { for (const [Y, Z] of [[y, -d / 2], [y, d / 2], [y + h, 0]]) this.p(x, Y, z + Z, s, 0, 0); return this; }
}
