// The workshop: small matrices, and the shapes everything here is cut from. A Shape gathers triangles, each vertex with
// its place, its normal, where it lies in its own part (the brushing and engraving follow that, not the screen) and
// which metal it is made of. Gears are cut with rounded watch teeth, plates are extruded with a polished bevel, round
// things are turned on a lathe, and pipes, springs and tentacles are drawn along a path.

const { sin, cos, PI, hypot, atan2, max, min, abs, sqrt } = Math;
export const TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, u) => a + (b - a) * u;
export const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- matrices, column by column ---------- */

export const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
export const T = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const RX = a => { const c = cos(a), s = sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const RY = a => { const c = cos(a), s = sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
export const RZ = a => { const c = cos(a), s = sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
/** Several, the first applied last. */
export const M = (...list) => list.reduce(mul);
export const apply = (m, [x, y, z = 0]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

/* ---------- outlines ---------- */

export const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; };
export const circle = (r, n = 48, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * cos(i / n * TAU), y + r * sin(i / n * TAU)]);
/** Corners sharper than about 25 degrees rounded off to radius r. */
export function fillet(p, r, n = 4) {
  const out = [];
  p.forEach((b, i) => {
    const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], ab = hypot(a[0] - b[0], a[1] - b[1]), cb = hypot(c[0] - b[0], c[1] - b[1]), u = [(a[0] - b[0]) / ab, (a[1] - b[1]) / ab], v = [(c[0] - b[0]) / cb, (c[1] - b[1]) / cb];
    if (u[0] * v[0] + u[1] * v[1] < -0.9) { out.push(b); return; }
    const k = min(r, ab * 0.45, cb * 0.45), A = [b[0] + u[0] * k, b[1] + u[1] * k], C = [b[0] + v[0] * k, b[1] + v[1] * k];
    for (let q = 0; q <= n; q++) { const t = q / n, s = 1 - t; out.push([s * s * A[0] + 2 * s * t * b[0] + t * t * C[0], s * s * A[1] + 2 * s * t * b[1] + t * t * C[1]]); }
  });
  return out;
}
/** A closed smooth curve through the points. */
export function smooth(p, n = 6) {
  const out = [], N = p.length;
  for (let i = 0; i < N; i++) { const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], d = p[(i + 2) % N]; for (let k = 0; k < n; k++) out.push(b.map((_, j) => catmull(a[j], b[j], c[j], d[j], k / n))); }
  return out;
}
export const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** An open smooth curve through the points, n steps to each. */
export function curve(p, n = 8) {
  const out = [], N = p.length; for (let i = 0; i < N - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(N - 1, i + 2)]; for (let k = 0; k < n; k++) out.push(b.map((_, j) => catmull(a[j], b[j], c[j], d[j], k / n))); }
  out.push(p[N - 1].slice()); return out;
}
// the outline moved into the metal by d: that is to its left, as outlines run anticlockwise and holes clockwise
function inset(p, d) {
  const n = p.length;
  return p.map((b, i) => {
    const a = p[(i + n - 1) % n], c = p[(i + 1) % n]; let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1]; const lu = hypot(ux, uy) || 1, lv = hypot(vx, vy) || 1; ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    let nx = -(uy + vy), ny = ux + vx; const l = hypot(nx, ny) || 1; nx /= l; ny /= l; const k = min(2, 1 / max(0.3, nx * -uy + ny * ux)); return [b[0] + nx * d * k, b[1] + ny * d * k];
  });
}
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Triangles filling an outline with holes in it: each hole is joined to the outside by a cut, then ears are clipped. */
export function fill(outer, holes = []) {
  let ring = (area(outer) < 0 ? outer.slice().reverse() : outer.slice());
  const hs = holes.map(h => (area(h) > 0 ? h.slice().reverse() : h.slice())).sort((a, b) => max(...b.map(p => p[0])) - max(...a.map(p => p[0])));
  for (const [n, h] of hs.entries()) {
    const rest = hs.slice(n); let hi = 0; h.forEach((p, i) => { if (p[0] > h[hi][0]) hi = i; }); const m = h[hi];
    // the nearest corner of the ring that this one can see
    const order = ring.map((p, i) => [hypot(p[0] - m[0], p[1] - m[1]), i]).sort((a, b) => a[0] - b[0]); let at = order[0][1];
    const blocked = q => [ring, ...rest].some(R => R.some((a, j) => { const b = R[(j + 1) % R.length]; if (a === q || b === q || a === m || b === m) return false; return cross(m, q, a) * cross(m, q, b) < 0 && cross(a, b, m) * cross(a, b, q) < 0; }));
    for (const [, i] of order) if (!blocked(ring[i])) { at = i; break; }
    ring = [...ring.slice(0, at + 1), ...h.slice(hi), ...h.slice(0, hi + 1), ...ring.slice(at)];
  }
  const tris = [], idx = ring.map((_, i) => i); let guard = ring.length * 3, i = 0;
  while (idx.length > 3 && guard-- > 0) {
    const n = idx.length; let cut = false;
    for (let k = 0; k < n; k++) {
      const q = (i + k) % n, ia = idx[(q + n - 1) % n], ib = idx[q], ic = idx[(q + 1) % n], a = ring[ia], b = ring[ib], c = ring[ic], w = cross(a, b, c); if (w <= 1e-12) { if (abs(w) <= 1e-12) { idx.splice(q, 1); cut = true; i = q; break; } continue; }
      let ok = true; for (const j of idx) { const p = ring[j]; if (p === a || p === b || p === c || (p[0] === a[0] && p[1] === a[1]) || (p[0] === c[0] && p[1] === c[1]) || (p[0] === b[0] && p[1] === b[1])) continue; if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0) { ok = false; break; } }
      if (ok) { tris.push(a, b, c); idx.splice(q, 1); cut = true; i = q; break; }
    }
    if (!cut) break;
  }
  if (idx.length === 3) tris.push(ring[idx[0]], ring[idx[1]], ring[idx[2]]);
  return tris;
}
/** Two discs joined by a waisted bar: the outline of a watch bridge from one jewel to the next. */
export function strap(x0, y0, r0, x1, y1, r1, waist = 0.6, n = 14) {
  const a = atan2(y1 - y0, x1 - x0), L = hypot(x1 - x0, y1 - y0), out = [], w = min(r0, r1) * waist, at = (x, y) => [x0 + x * cos(a) - y * sin(a), y0 + x * sin(a) + y * cos(a)], open = 0.95;
  for (let i = 0; i <= n; i++) { const g = open + (TAU - 2 * open) * i / n; out.push(at(r0 * cos(g), r0 * sin(g))); }
  const b0 = [r0 * cos(open), -r0 * sin(open)], b1 = [L - r1 * cos(open), -r1 * sin(open)];
  for (let i = 1; i < 9; i++) { const t = i / 9, y = (1 - t) ** 3 * b0[1] + 3 * (1 - t) ** 2 * t * -w * 0.9 + 3 * (1 - t) * t * t * -w * 0.9 + t ** 3 * b1[1]; out.push(at(mix(b0[0], b1[0], t), y)); }
  for (let i = 0; i <= n; i++) { const g = -PI + open + (TAU - 2 * open) * i / n; out.push(at(L + r1 * cos(g), r1 * sin(g))); }
  for (let i = 1; i < 9; i++) { const t = 1 - i / 9, y = (1 - t) ** 3 * -b0[1] + 3 * (1 - t) ** 2 * t * w * 0.9 + 3 * (1 - t) * t * t * w * 0.9 + t ** 3 * -b1[1]; out.push(at(mix(b0[0], b1[0], t), y)); }
  return out;
}

/* ---------- solid shapes ---------- */

export const STRIDE = 10;
export class Shape {
  constructor() { this.v = []; this.m = I(); this.reach = 0; }
  /** Everything fn makes is moved by m. */
  put(m, fn) { const was = this.m; this.m = mul(was, m); fn(this); this.m = was; return this; }
  vert(p, n, u, mat) {
    const m = this.m, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], C = this.cof(m);
    let nx = C[0] * n[0] + C[3] * n[1] + C[6] * n[2], ny = C[1] * n[0] + C[4] * n[1] + C[7] * n[2], nz = C[2] * n[0] + C[5] * n[1] + C[8] * n[2]; const l = hypot(nx, ny, nz) || 1;
    this.v.push(x, y, z, nx / l, ny / l, nz / l, u[0], u[1], u[2], mat); this.reach = max(this.reach, hypot(x, y, z));
  }
  // normals turn by the cofactors, so a squashed ball is still lit as one
  cof(m) { if (this.cm === m) return this.cc; this.cm = m; return (this.cc = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]]); }
  tri(a, b, c, na, nb, nc, mat, ua = a, ub = b, uc = c) { this.vert(a, na, ua, mat); this.vert(b, nb, ub, mat); this.vert(c, nc, uc, mat); }
  quad(a, b, c, d, na, nb, nc, nd, mat, ua = a, ub = b, uc = c, ud = d) { this.tri(a, b, c, na, nb, nc, mat, ua, ub, uc); this.tri(a, c, d, na, nc, nd, mat, ua, uc, ud); }

  /** The sides of an outline (anticlockwise; a hole clockwise) from z0 to z1, its top edge bevelled by b. */
  wall(p, z0, z1, b, mat) {
    const n = p.length, top = inset(p, b), N = p.map((a, i) => { const c = p[(i + 1) % n], dx = c[0] - a[0], dy = c[1] - a[1], l = hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    const at = (i, j) => { const a = N[i], c = N[j]; if (a[0] * c[0] + a[1] * c[1] < 0.75) return a; const x = a[0] + c[0], y = a[1] + c[1], l = hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = p[i], c = p[j], na = at(i, (i + n - 1) % n), nc = at(i, j), A = [na[0], na[1], 0], C = [nc[0], nc[1], 0];
      this.quad([a[0], a[1], z0], [c[0], c[1], z0], [c[0], c[1], z1 - b], [a[0], a[1], z1 - b], A, C, C, A, mat);
      if (b > 0) { const Ab = [na[0], na[1], 1], Cb = [nc[0], nc[1], 1]; this.quad([a[0], a[1], z1 - b], [c[0], c[1], z1 - b], [top[j][0], top[j][1], z1], [top[i][0], top[i][1], z1], Ab, Cb, Cb, Ab, mat); }
    }
    return top;
  }
  /** A plate cut to an outline, with holes. */
  plate(outer, holes, z0, z1, b, mat, face = mat) {
    const all = [area(outer) < 0 ? outer.slice().reverse() : outer, ...holes.map(h => (area(h) > 0 ? h.slice().reverse() : h))], up = [0, 0, 1], to = new Map();
    // the face is divided up on the outline as drawn, then drawn in by the bevel: drawn in first, tight corners could cross
    for (const p of all) this.wall(p, z0, z1, b, mat).forEach((q, i) => to.set(p[i], q)); const t = fill(all[0], all.slice(1)).map(p => to.get(p));
    for (let i = 0; i < t.length; i += 3) this.tri([...t[i], z1], [...t[i + 1], z1], [...t[i + 2], z1], up, up, up, face); return this;
  }
  /** Turned on a lathe about z: profile is [radius, height] from the foot up (or the outside in). */
  lathe(prof, n, mat, from = 0, sweep = TAU) {
    const N = prof.slice(1).map((q, i) => { const a = prof[i], dr = q[0] - a[0], dz = q[1] - a[1], l = hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
    const at = (i, j) => { const a = N[i], c = N[clamp(j, 0, N.length - 1)]; if (a[0] * c[0] + a[1] * c[1] < 0.72) return a; const x = a[0] + c[0], y = a[1] + c[1], l = hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < N.length; i++) {
      const [r0, z0] = prof[i], [r1, z1] = prof[i + 1], n0 = at(i, i - 1), n1 = at(i, i + 1);
      for (let k = 0; k < n; k++) { const a = from + k / n * sweep, b = from + (k + 1) / n * sweep, ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b); this.quad([r0 * ca, r0 * sa, z0], [r0 * cb, r0 * sb, z0], [r1 * cb, r1 * sb, z1], [r1 * ca, r1 * sa, z1], [n0[0] * ca, n0[0] * sa, n0[1]], [n0[0] * cb, n0[0] * sb, n0[1]], [n1[0] * cb, n1[0] * sb, n1[1]], [n1[0] * ca, n1[0] * sa, n1[1]], mat); }
    }
    return this;
  }
  ball(r, mat, n = 20) { const p = []; for (let i = 0; i <= n / 2; i++) { const a = -PI / 2 + i / (n / 2) * PI; p.push([r * cos(a), r * sin(a)]); } return this.lathe(p, n, mat); }
  box(w, h, d, mat, b = 0.02) { return this.plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], [], -d / 2, d / 2, min(b, d * 0.4), mat); }
  /** Drawn along a path; radius may change along it, and flat squashes it across (a spring's ribbon). */
  tube(path, radius, n, mat, { flat = 1, caps = true } = {}) {
    const N = path.length, rad = typeof radius === 'function' ? radius : () => radius, rings = []; let ref = null, len = 0;
    for (let i = 0; i < N; i++) {
      const a = path[max(0, i - 1)], b = path[min(N - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = hypot(...t) || 1; t = t.map(v => v / l); if (!ref) ref = abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      const d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2]; let u = [ref[0] - t[0] * d, ref[1] - t[1] * d, ref[2] - t[2] * d]; const ul = hypot(...u) || 1; u = u.map(v => v / ul); ref = u; const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], r = rad(i / (N - 1)), c = path[i]; if (i) len += hypot(c[0] - path[i - 1][0], c[1] - path[i - 1][1], c[2] - path[i - 1][2]);
      rings.push(Array.from({ length: n + 1 }, (_, k) => { const g = k / n * TAU, x = cos(g), y = sin(g) * flat, nx = cos(g) * flat, ny = sin(g), q = hypot(nx, ny) || 1; return { p: [0, 1, 2].map(j => c[j] + r * (u[j] * x + w[j] * y)), n: [0, 1, 2].map(j => (u[j] * nx + w[j] * ny) / q), u: [k / n * r * 6.3, len, 0] }; }));
    }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k]; this.quad(a.p, b.p, c.p, d.p, a.n, b.n, c.n, d.n, mat, a.u, b.u, c.u, d.u); }
    if (caps) for (const [R, c, s] of [[rings[0], path[0], -1], [rings[N - 1], path[N - 1], 1]]) { const o = path[s < 0 ? 1 : N - 2], d = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], l = hypot(...d) || 1, q = d.map(v => v / l); for (let k = 0; k < n; k++) this.tri(c, R[k].p, R[k + 1].p, q, q, q, mat); }
    return this;
  }

  /* ---------- the parts of a watch ---------- */

  /**
   * A gear with N teeth; its pitch radius is N / 24, so any two mesh when their centres stand (N1 + N2) / 24 apart.
   * arms: how many, or 0 for a solid web; style 'straight', 'curved' or 'holes'.
   */
  gear(N, { thick = 0.22, arms = 5, style = 'straight', mat = 0, web = mat, rim = 0, hub = 0, z = 0 } = {}) {
    const m = 1 / 12, R = N / 24, tip = R + m * 0.95, root = R - m * 1.2, pitch = TAU / N, out = [], b = 0.018, top = z + thick;
    for (let i = 0; i < N; i++) for (const [g, r] of [[-0.5, root], [-0.315, root], [-0.262, root + m * 0.35], [-0.235, R], [-0.17, R + m * 0.55], [-0.075, tip], [0.075, tip], [0.17, R + m * 0.55], [0.235, R], [0.262, root + m * 0.35], [0.315, root]]) out.push([r * cos((i + g) * pitch), r * sin((i + g) * pitch)]);
    const inn = root - (rim || clamp(R * 0.13, 0.1, 0.26)), face = this.wall(out, z, top, b, mat), up = [0, 0, 1];
    for (let i = 0; i < out.length; i++) { const j = (i + 1) % out.length, a = face[i], c = face[j], ga = atan2(a[1], a[0]), gc = atan2(c[1], c[0]); this.quad([inn * cos(ga), inn * sin(ga), top], [...a, top], [...c, top], [inn * cos(gc), inn * sin(gc), top], up, up, up, up, mat); }
    const seg = clamp(N, 28, 72), hr = hub || clamp(R * 0.24, 0.12, 0.42); this.lathe([[inn, top], [inn - 0.02, top - 0.02], [inn - 0.02, z]], seg, mat);
    const w1 = z + thick * 0.62, holes = [], wo = inn - 0.03, wi = hr * 1.25;
    if (arms && wo - wi > 0.12) {
      if (style === 'holes') { const c = (wo + wi) / 2, r = min((wo - wi) * 0.42, c * sin(PI / arms) * 0.82); for (let i = 0; i < arms; i++) holes.push(circle(r, 26, c * cos(i / arms * TAU), c * sin(i / arms * TAU))); }
      else { const w = clamp(R * 0.075, 0.05, 0.14) * (style === 'curved' ? 1.25 : 1), bend = style === 'curved' ? 0.5 : 0; for (let i = 0; i < arms; i++) { const a0 = i / arms * TAU, a1 = (i + 1) / arms * TAU, p = [], at = (r, a) => p.push([r * cos(a), r * sin(a)]), sw = r => bend * ((r - wi) / (wo - wi)), gap = r => min(w * (bend ? 1.15 : 1.4) / r, PI / arms * 0.55); for (let k = 0; k <= 8; k++) at(wo, mix(a0 + w / wo, a1 - w / wo, k / 8) + sw(wo)); if (bend) for (let k = 1; k < 7; k++) { const r = mix(wo, wi, k / 7); at(r, a1 - gap(r) + sw(r)); } for (let k = 4; k >= 0; k--) at(wi, mix(a0 + gap(wi), a1 - gap(wi), k / 4) + sw(wi)); if (bend) for (let k = 1; k < 7; k++) { const r = mix(wi, wo, k / 7); at(r, a0 + gap(r) + sw(r)); } holes.push(fillet(p, 0.09)); } }
    }
    this.plate(circle(inn - 0.005, seg), holes, z, w1, b, web);
    this.lathe([[hr, w1 - 0.01], [hr, top + 0.03], [hr - 0.025, top + 0.055], [hr * 0.45, top + 0.055], [hr * 0.45, z]], 30, web);
    return this;
  }
  /** A ruby in its gold setting, with the pivot of an arbor turning in it. */
  jewel(r, z, gold, ruby, steel) { return this.lathe([[r * 1.55, z - 0.03], [r * 1.55, z + 0.03], [r * 1.46, z + 0.05], [r * 1.15, z + 0.05], [r * 1.05, z + 0.015]], 30, gold).lathe([[r * 1.06, z + 0.01], [r * 0.95, z + 0.045], [r * 0.7, z + 0.065], [r * 0.42, z + 0.05], [r * 0.24, z + 0.01]], 28, ruby).lathe([[r * 0.24, z - 0.02], [r * 0.24, z + 0.06], [r * 0.14, z + 0.085], [0, z + 0.09]], 14, steel); }
  /** A polished screw head with its slot. */
  screw(r, z, mat, dark, turn = 0) { return this.lathe([[r * 1.16, z - 0.02], [r * 1.16, z + 0.004], [r, z + 0.004], [r, z + 0.05], [r * 0.88, z + 0.075], [0, z + 0.08]], 24, mat).put(M(RZ(turn), T(0, 0, z + 0.075)), s => s.box(r * 1.72, r * 0.26, 0.016, dark, 0)); }
  /** A flat coil of ribbon, as many turns as asked, from r0 out to r1. */
  spiral(r0, r1, turns, w, h, mat, z = 0, seg = 40) { const p = [], n = Math.round(turns * seg); for (let i = 0; i <= n; i++) { const a = i / seg * TAU, r = mix(r0, r1, i / n); p.push([r * cos(a), r * sin(a), z]); } return this.tube(p, h, 6, mat, { flat: w / h }); }
  /** A winding key: a stem and a bow of two rings. It stands along +z. */
  key(s, mat) { this.put(S(s), q => { q.lathe([[0.09, 0], [0.09, 0.1], [0.05, 0.13], [0.05, 0.42], [0.08, 0.45], [0.08, 0.52], [0, 0.54]], 12, mat); q.put(M(T(0, 0, 0.72), RX(PI / 2)), k => { for (const d of [-1, 1]) k.put(T(d * 0.2, 0, 0), c => c.tube(curve(circle(0.17, 20).concat([[0.17, 0]]).map(([x, y]) => [x, y, 0]), 1), 0.055, 8, mat, { caps: false })); k.box(0.1, 0.34, 0.1, mat); }); }); return this; }
}
