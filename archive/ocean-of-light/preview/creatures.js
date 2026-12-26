// The animals of the light-painted ocean. Each is a real solid in three dimensions, made of nothing but strokes of light:
// lines run the length of a body worked out from its profile, the outline is found afresh from wherever you see it, and
// fins, flukes, wings and tentacles are fans of strokes that beat. So a whale can roll, arch and turn to look at you.
// SPECIES holds the shapes, paint() draws one: paint(pen, a, dress) with `a` where and how it is.

import { TAU, clamp, mix, rngOf } from './light.js';

const { sin, cos, abs, max, min, hypot, PI, exp } = Math;
const RAD = PI / 180, N = 40;

// a profile given as [how far along, above, below, to each side], in body lengths
function profile(rows) {
  const out = { top: new Float32Array(N + 1), bot: new Float32Array(N + 1), wid: new Float32Array(N + 1) };
  for (let i = 0; i <= N; i++) {
    const s = i / N; let j = 0; while (j < rows.length - 2 && rows[j + 1][0] < s) j++;
    const p0 = rows[max(0, j - 1)], p1 = rows[j], p2 = rows[j + 1], p3 = rows[min(rows.length - 1, j + 2)], h = p2[0] - p1[0], q = clamp((s - p1[0]) / h, 0, 1);
    ['top', 'bot', 'wid'].forEach((k, c) => { c++; const m1 = (p2[c] - p0[c]) / (p2[0] - p0[0]) * h, m2 = (p3[c] - p1[c]) / (p3[0] - p1[0]) * h, q2 = q * q, q3 = q2 * q; out[k][i] = max(0.002, (2 * q3 - 3 * q2 + 1) * p1[c] + (q3 - 2 * q2 + q) * m1 + (3 * q2 - 2 * q3) * p2[c] + (q3 - q2) * m2); });
  }
  return out;
}
// a smooth run of points through a few [x, y] corners, as pairs in one array
function curve(pts, steps = 5) {
  const out = [];
  for (let j = 0; j < pts.length - 1; j++) { const a = pts[max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[min(pts.length - 1, j + 2)]; for (let i = 0; i < steps; i++) { const q = i / steps, q2 = q * q, q3 = q2 * q; out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q3))); } }
  out.push(pts[pts.length - 1]); return out;
}
const at = (list, q) => { const e = clamp(q, 0, 1) * (list.length - 1), i = min(list.length - 2, e | 0), f = e - i; return [mix(list[i][0], list[i + 1][0], f), mix(list[i][1], list[i + 1][1], f)]; };
// a fin: its leading and trailing edges as [out from the body, back toward the tail]
const fin = (lead, trail) => ({ lead: curve(lead), trail: curve(trail) });
const spots = (seed, n, f) => { const r = rngOf(seed); return Array.from({ length: n }, () => f(r)); };

const FLUKE = fin([[0, -0.03], [0.05, 0], [0.105, 0.03], [0.155, 0.075], [0.19, 0.135]], [[0, 0.052], [0.035, 0.078], [0.08, 0.088], [0.135, 0.1], [0.19, 0.135]]);
const DOLPHIN_FLUKE = fin([[0, -0.03], [0.05, 0], [0.1, 0.045], [0.13, 0.1]], [[0, 0.04], [0.03, 0.055], [0.08, 0.07], [0.13, 0.1]]);
const HOOK = fin([[0, 0], [0.04, 0.03], [0.08, 0.07], [0.105, 0.125]], [[0, 0.12], [0.03, 0.1], [0.07, 0.1], [0.105, 0.125]]);

/*
 * body: its profile; lines: strokes along it [degrees round from the back, from, to, gain]; wander: strokes that wind
 * round it; fins: { s, a (degrees round), shape, m strokes, out (degrees below level), beat }; tail: flukes, level or
 * upright; marks: drawn on the skin, as [s, degrees] corners; dots: [s, degrees, size].
 */
const both = list => list.flatMap(([a, ...r]) => (a === 0 || a === 180 ? [[a, ...r]] : [[a, ...r], [-a, ...r]]));
export const SPECIES = {
  humpback: {
    body: profile([[0, 0.006, 0.008, 0.008], [0.03, 0.02, 0.045, 0.032], [0.08, 0.03, 0.078, 0.052], [0.15, 0.045, 0.107, 0.07], [0.24, 0.068, 0.126, 0.09], [0.34, 0.084, 0.128, 0.098], [0.45, 0.088, 0.114, 0.094], [0.56, 0.082, 0.09, 0.08], [0.67, 0.066, 0.064, 0.06], [0.78, 0.046, 0.042, 0.038], [0.88, 0.029, 0.026, 0.02], [0.95, 0.018, 0.016, 0.011], [1, 0.01, 0.01, 0.008]]),
    lines: both([[0, 0.02, 0.98, 0.5], [24, 0.05, 0.97, 0.3], [48, 0.12, 0.95, 0.24], [72, 0.24, 0.93, 0.26], [96, 0.3, 0.92, 0.3], [118, 0.56, 0.95, 0.3], [140, 0.62, 0.96, 0.3], [160, 0.66, 0.97, 0.3], ...Array.from({ length: 10 }, (_, i) => [104 + i * 8, 0.012 + abs(i - 5) * 0.002, 0.6 - abs(i - 6) * 0.025, 0.62])]),
    wander: 9, sway: 0.03,
    marks: [{ p: [[0.004, 92], [0.05, 84], [0.11, 82], [0.17, 86], [0.215, 99], [0.235, 112]], g: 1.1, both: true }],
    eye: [0.213, 88], dots: spots(5, 90, r => [0.03 + r() * 0.9, (r() < 0.5 ? -1 : 1) * r() ** 0.8 * 100, 0.6 + r()]),
    fins: [{ s: 0.285, a: 118, out: 38, beat: 0.3, m: 7, dots: 14, shape: fin([[0, -0.01], [0.06, -0.004], [0.13, 0.016], [0.2, 0.052], [0.262, 0.098], [0.3, 0.15]], [[0, 0.07], [0.06, 0.082], [0.13, 0.1], [0.2, 0.128], [0.262, 0.15], [0.3, 0.15]]), bumps: 0.005 }],
    dorsal: [{ s: 0.64, m: 3, shape: fin([[0, 0], [0.014, 0.03], [0.026, 0.06]], [[0, 0.09], [0.012, 0.075], [0.026, 0.06]]) }],
    tail: FLUKE, tm: 8, blow: 0.2,
  },
  dolphin: {
    body: profile([[0, 0.008, 0.008, 0.01], [0.05, 0.014, 0.018, 0.018], [0.09, 0.02, 0.028, 0.026], [0.125, 0.05, 0.042, 0.045], [0.2, 0.074, 0.07, 0.066], [0.32, 0.086, 0.09, 0.078], [0.45, 0.086, 0.088, 0.075], [0.6, 0.068, 0.066, 0.056], [0.75, 0.044, 0.042, 0.032], [0.88, 0.026, 0.024, 0.015], [1, 0.012, 0.012, 0.008]]),
    lines: both([[0, 0.05, 0.98, 0.5], [40, 0.13, 0.95, 0.35], [75, 0.16, 0.92, 0.35], [105, 0.12, 0.9, 0.4], [135, 0.1, 0.92, 0.4], [160, 0.08, 0.95, 0.4]]), wander: 4, sway: 0.045,
    marks: [{ p: [[0.004, 95], [0.06, 92], [0.11, 98], [0.15, 92]], g: 1, both: true }, { p: [[0.18, 84], [0.24, 96], [0.3, 104]], g: 0.7, both: true }], eye: [0.17, 82], dots: [],
    fins: [{ s: 0.27, a: 125, out: 42, beat: 0.2, m: 4, shape: fin([[0, 0], [0.05, 0.025], [0.1, 0.065], [0.13, 0.11]], [[0, 0.06], [0.05, 0.08], [0.1, 0.1], [0.13, 0.11]]) }], dorsal: [{ s: 0.44, m: 4, shape: HOOK }], tail: DOLPHIN_FLUKE, tm: 5, blow: 0.17,
  },
  orca: {
    body: profile([[0, 0.012, 0.014, 0.014], [0.05, 0.042, 0.046, 0.045], [0.12, 0.066, 0.074, 0.07], [0.22, 0.09, 0.1, 0.09], [0.35, 0.104, 0.112, 0.102], [0.5, 0.098, 0.1, 0.092], [0.65, 0.074, 0.074, 0.064], [0.8, 0.044, 0.042, 0.034], [0.92, 0.024, 0.022, 0.014], [1, 0.012, 0.012, 0.01]]),
    lines: both([[0, 0.03, 0.98, 0.5], [35, 0.08, 0.95, 0.28], [65, 0.24, 0.93, 0.26], [150, 0.05, 0.9, 0.5], [168, 0.05, 0.95, 0.4]]), wander: 4, sway: 0.035,
    marks: [{ p: [[0.13, 68], [0.16, 60], [0.205, 60], [0.225, 68], [0.2, 77], [0.155, 76], [0.13, 68]], g: 1.3, fill: [0.18, 68], both: true, white: true }, { p: [[0.03, 112], [0.14, 118], [0.3, 132], [0.45, 135], [0.58, 112], [0.68, 96], [0.72, 112]], g: 1.3, both: true, white: true }, { p: [[0.48, 34], [0.54, 52], [0.6, 48], [0.56, 32], [0.48, 34]], g: 0.9, both: true, white: true }], eye: [0.125, 82], dots: [],
    fins: [{ s: 0.25, a: 122, out: 46, beat: 0.22, m: 5, shape: fin([[0, 0], [0.06, 0], [0.12, 0.03], [0.16, 0.08]], [[0, 0.09], [0.06, 0.12], [0.12, 0.12], [0.16, 0.08]]) }], dorsal: [{ s: 0.4, m: 5, shape: fin([[0, 0], [0.07, 0.03], [0.14, 0.055], [0.19, 0.09]], [[0, 0.13], [0.05, 0.1], [0.12, 0.092], [0.19, 0.09]]) }], tail: FLUKE, tm: 6, blow: 0.12,
  },
  narwhal: {
    body: profile([[0, 0.02, 0.02, 0.02], [0.04, 0.052, 0.048, 0.05], [0.12, 0.074, 0.074, 0.075], [0.25, 0.092, 0.098, 0.092], [0.42, 0.096, 0.1, 0.092], [0.6, 0.076, 0.076, 0.068], [0.78, 0.046, 0.044, 0.036], [0.92, 0.022, 0.022, 0.015], [1, 0.012, 0.012, 0.01]]),
    lines: both([[0, 0.02, 0.98, 0.45], [40, 0.05, 0.95, 0.28], [80, 0.12, 0.93, 0.28], [120, 0.08, 0.92, 0.34], [155, 0.06, 0.95, 0.36]]), wander: 5, sway: 0.035, tusk: 0.36,
    marks: [{ p: [[0.006, 100], [0.04, 102], [0.075, 94]], g: 0.9, both: true }], eye: [0.09, 80], dots: spots(8, 120, r => [0.06 + r() * 0.85, (r() < 0.5 ? -1 : 1) * r() * 105, 0.7 + r() * 1.1]),
    fins: [{ s: 0.22, a: 124, out: 46, beat: 0.2, m: 3, shape: fin([[0, 0], [0.05, 0.01], [0.09, 0.05]], [[0, 0.06], [0.05, 0.08], [0.09, 0.05]]) }], dorsal: [], tail: fin([[0, -0.02], [0.05, 0.03], [0.09, 0.07], [0.115, 0.1]], [[0, 0.06], [0.04, 0.105], [0.085, 0.12], [0.115, 0.1]]), tm: 5, blow: 0.12,
  },
  whaleshark: {
    body: profile([[0, 0.02, 0.022, 0.07], [0.03, 0.034, 0.038, 0.088], [0.12, 0.056, 0.062, 0.098], [0.25, 0.082, 0.078, 0.096], [0.4, 0.09, 0.076, 0.084], [0.55, 0.074, 0.062, 0.062], [0.7, 0.052, 0.044, 0.04], [0.85, 0.03, 0.026, 0.022], [1, 0.016, 0.014, 0.01]]),
    lines: both([[0, 0.02, 0.98, 0.5], [38, 0.1, 0.97, 0.4], [68, 0.12, 0.96, 0.4], [94, 0.16, 0.96, 0.34], [130, 0.08, 0.92, 0.24], [160, 0.06, 0.92, 0.24]]), wander: 2, sway: 0.05, lateral: true,
    marks: [{ p: [[0.002, 60], [0.006, 88], [0.002, 110]], g: 1.2, both: true }, ...[0.17, 0.186, 0.202, 0.218, 0.234].map(s => ({ p: [[s, 72], [s + 0.006, 88], [s, 106]], g: 0.7, both: true }))], eye: [0.05, 92],
    dots: Array.from({ length: 26 }, (_, i) => Array.from({ length: 9 }, (_, j) => [0.05 + i * 0.035, (j - 4) * 21 + (i % 2) * 10, 1.35 - i * 0.02])).flat(),
    fins: [{ s: 0.25, a: 108, out: 22, beat: 0.08, m: 5, shape: fin([[0, 0], [0.06, 0.035], [0.12, 0.09], [0.165, 0.15]], [[0, 0.09], [0.05, 0.1], [0.11, 0.13], [0.165, 0.15]]) }, { s: 0.6, a: 135, out: 40, beat: 0, m: 2, shape: fin([[0, 0], [0.03, 0.03], [0.05, 0.06]], [[0, 0.05], [0.03, 0.055], [0.05, 0.06]]) }],
    dorsal: [{ s: 0.44, m: 4, shape: HOOK }, { s: 0.68, m: 2, shape: fin([[0, 0], [0.025, 0.02], [0.04, 0.05]], [[0, 0.05], [0.02, 0.05], [0.04, 0.05]]) }], upright: true, tail: fin([[0, -0.02], [0.08, 0.03], [0.15, 0.09], [0.21, 0.165]], [[0, 0.045], [0.05, 0.07], [0.13, 0.12], [0.21, 0.165]]), tm: 6,
  },
  turtle: { turtle: true, body: profile([[0, 0.03, 0.03, 0.03], [0.12, 0.1, 0.045, 0.2], [0.3, 0.155, 0.06, 0.3], [0.5, 0.165, 0.065, 0.33], [0.7, 0.13, 0.06, 0.27], [0.88, 0.07, 0.045, 0.14], [1, 0.015, 0.02, 0.02]]) },
  manta: { manta: true }, jelly: { jelly: true }, fish: { fish: true },
};
export const FRONT = fin([[0, -0.05], [0.16, -0.07], [0.36, 0.02], [0.52, 0.2], [0.58, 0.36]], [[0, 0.1], [0.16, 0.1], [0.32, 0.17], [0.46, 0.28], [0.58, 0.36]]), BACK = fin([[0, -0.03], [0.1, 0.03], [0.2, 0.13]], [[0, 0.1], [0.1, 0.13], [0.2, 0.13]]);
// a manta's wing, half of it: leading and trailing edges as [out, back from the nose]
const WING = fin([[0, -0.01], [0.1, 0.0], [0.24, 0.06], [0.42, 0.16], [0.56, 0.3]], [[0, 0.46], [0.1, 0.43], [0.24, 0.36], [0.42, 0.31], [0.56, 0.3]]);

/** The light an animal is painted with: a loop of 64 colours, mostly its blues with a run of warm. a, b, c, d are lights. */
export function dressOf([a, b, c, d]) {
  const stops = [a, a, b, a, d, b, c, a], lut = new Float32Array(64 * 3);
  for (let i = 0; i < 64; i++) { const e = i / 8, j = e | 0, f = e - j, q = f * f * (3 - 2 * f); for (let k = 0; k < 3; k++) lut[i * 3 + k] = mix(stops[j][k], stops[(j + 1) % 8][k], q); }
  return { lut, a, b, c, d };
}

/* ---------- the easel: where a body's points fall on the screen ---------- */

const E = { m: new Float64Array(9), x: 0, y: 0, L: 1, lut: null, t: 0, k: 1, q: 1 }, O = { x: 0, y: 0, z: 0 };
const cen = Array.from({ length: N + 1 }, () => new Float64Array(9));   // each station's centre, up and side
let prof = null, pen = null;

function pose(a, dress, t, thePen) {
  const cy = cos(a.yaw || 0), sy = sin(a.yaw || 0), cp = cos(a.pitch || 0), sp = sin(a.pitch || 0), cr = cos(a.roll || 0), sr = sin(a.roll || 0), m = E.m;
  // Ry(yaw) · Rz(pitch) · Rx(roll): forward x, up y, toward the viewer z
  m[0] = cy * cp; m[1] = -cy * sp * cr + sy * sr; m[2] = cy * sp * sr + sy * cr;
  m[3] = sp; m[4] = cp * cr; m[5] = -cp * sr;
  m[6] = -sy * cp; m[7] = sy * sp * cr + cy * sr; m[8] = -sy * sp * sr + cy * cr;
  E.x = a.x; E.y = a.y; E.L = a.L; E.lut = dress.lut; E.t = t; E.k = a.gain ?? 1; E.q = a.drawn ?? 1; E.a = a; E.dress = dress; pen = thePen; E.w = clamp(a.L / 420, 0.5, 1.7);
}
function put(x, y, z) { const m = E.m, X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z, f = E.L / (1 - Z * 0.22); O.x = E.x + X * f; O.y = E.y - Y * f; O.z = Z; }
const facing = (x, y, z) => E.m[6] * x + E.m[7] * y + E.m[8] * z;   // how far a direction looks at you
// lay the point last put into the pen at i, in the colour at `hue` round the loop, k bright
function lay(i, hue, k) { const { X, Y, C } = pen, l = E.lut, h = ((hue % 1 + 1) % 1) * 63.99 | 0; X[i] = O.x; Y[i] = O.y; k *= E.k; C[i * 3] = l[h * 3] * k; C[i * 3 + 1] = l[h * 3 + 1] * k; C[i * 3 + 2] = l[h * 3 + 2] * k; }
const shimmer = (s, id) => 0.72 + 0.5 * sin(s * 7 - E.t * 1.1 + id * 2.4) * sin(s * 2.3 + E.t * 0.37 + id) + 0.55 * exp(-(((s - E.t * 0.16 - id * 0.37) % 1 + 1) % 1) * 9);

// bend the spine: up and down for whales, side to side for sharks, plus the arch and the turn it is in
function spine(sp, a) {
  prof = sp.body;
  for (let i = 0; i <= N; i++) {
    const s = i / N, w = sp.sway * (a.power ?? 1) * (0.12 + s * s * 1.5) * sin(a.phase - s * 4.2), dw = sp.sway * (a.power ?? 1) * (3 * s * sin(a.phase - s * 4.2) - 4.2 * (0.12 + s * s * 1.5) * cos(a.phase - s * 4.2)), q = s - 0.4;
    const y = (sp.lateral ? 0 : w) - (a.arch || 0) * q * q, z = (sp.lateral ? w : 0) + (a.turn || 0) * q * q, dy = (sp.lateral ? 0 : dw) - 2 * (a.arch || 0) * q, dz = (sp.lateral ? dw : 0) + 2 * (a.turn || 0) * q;
    const c = cen[i], ly = hypot(1, dy), lz = hypot(1, dz); c[0] = 0.4 - s * (1 - 0.1 * abs(a.arch || 0)); c[1] = y; c[2] = z; c[3] = dy / ly; c[4] = 1 / ly; c[5] = 0; c[6] = dz / lz; c[7] = 0; c[8] = 1 / lz;
  }
}
const nor = { x: 0, y: 0, z: 0, at: [0, 0, 0], U: [0, 1, 0], S: [0, 0, 1] };   // read before the next point is asked for
function skin(s, ang, lift = 1) {   // a point on the skin: s along, ang round from the back; nor is the way it faces
  const e = clamp(s, 0, 1) * N, i = min(N - 1, e | 0), f = e - i, a = cen[i], b = cen[i + 1], ca = cos(ang), sa = sin(ang), up = ca > 0 ? prof.top : prof.bot, h = mix(up[i], up[i + 1], f) * lift, w = mix(prof.wid[i], prof.wid[i + 1], f) * lift;
  const { U, S, at: q } = nor, g = 1 - f, hu = ca * h, sw = sa * w; U[0] = a[3] * g + b[3] * f; U[1] = a[4] * g + b[4] * f; S[0] = a[6] * g + b[6] * f; S[2] = a[8] * g + b[8] * f;
  put(q[0] = a[0] * g + b[0] * f + U[0] * hu + S[0] * sw, q[1] = a[1] * g + b[1] * f + U[1] * hu, q[2] = a[2] * g + b[2] * f + S[2] * sw);
  const nu = ca * w, ns = sa * h, l = 1 / (Math.sqrt(nu * nu + ns * ns) || 1); nor.x = (U[0] * nu + S[0] * ns) * l; nor.y = U[1] * nu * l; nor.z = S[2] * ns * l; return clamp(facing(nor.x, nor.y, nor.z), -1, 1);   // a hair over 1 would make a fractional power NaN, and one NaN blots the whole exposure
}
const lit = nz => (nz > 0 ? 0.34 + 0.9 * (1 - nz) ** 2 : 0.1 + 0.1 * (1 + nz));

function torso(sp, id = 0) {
  const { a, w, q } = E; let n;
  // a thin sheen where the skin turns away from you
  for (let j = 0; j < 12; j++) {
    const list = [];
    for (let i = 0; i <= 20; i++) for (const e of [j, j + 1]) { const nz = skin(i / 20, e / 12 * TAU), h = ((i / 20 * 0.6 + e / 12 + E.t * 0.03) % 1) * 63.9 | 0, k = nz > 0 ? (1 - nz) ** 2.2 * 0.3 * E.k * clamp(q * 2 - 1, 0, 1) + 0.012 : 0; list.push([O.x, O.y, [E.lut[h * 3], E.lut[h * 3 + 1], E.lut[h * 3 + 2]], k]); }
    pen.veil(list);
  }
  sp.lines.forEach(([deg, s0, s1, g], j) => {
    n = 30; for (let i = 0; i < n; i++) { const s = mix(s0, s1, i / (n - 1)), e = min(i, n - 1 - i) / 5, nz = skin(s, deg * RAD); lay(i, s * 0.55 + j * 0.05 + E.t * 0.02, g * lit(nz) * 1.25 * min(1, e + 0.15) * shimmer(s, j + id)); }
    pen.stroke(n, 1.05 * w, clamp(q * 1.9 - (j % 7) * 0.12, 0, 1));
  });
  for (let j = 0; j < sp.wander; j++) {   // loose strokes that wind along it
    n = 34; const s0 = 0.02 + (j * 0.37 % 1) * 0.3, a0 = j * 2.39 + E.t * 0.05;
    for (let i = 0; i < n; i++) { const f = i / (n - 1), s = s0 + f * 0.66, nz = skin(s, a0 + sin(f * 3 + j) * 0.8, 1.012); lay(i, 0.55 + j * 0.09 + f * 0.4, 0.85 * lit(nz) * sin(f * PI) * shimmer(f, j * 3 + id)); }
    pen.stroke(n, 1.3 * w, clamp(q * 1.7 - 0.5, 0, 1));
  }
  // the outline: where the skin just turns out of sight, on either side
  // is one stroke from the tail, round the nose and back
  const edge = (i, side) => { const c = cen[i], uz = facing(c[3], c[4], 0), sz = facing(c[6], 0, c[8]), sg = prof.wid[i]; let g = Math.atan2(-uz * sg, sz * prof.bot[i]) + side; g = Math.atan2(-uz * sg, sz * (cos(g) > 0 ? prof.top[i] : prof.bot[i])) + side; skin(i / N, g); };
  n = 0; const mark = (s, side) => lay(n++, s * 0.7 + (side ? 0.12 : 0) - E.t * 0.03, 1.35 * shimmer(s, 9 + side + id) ** 0.8);
  for (let i = N; i >= 0; i--) { edge(i, 0); mark(i / N, 0); }
  edge(0, 0); const ax = O.x, ay = O.y; edge(0, PI); const bx = O.x, by = O.y, r = hypot(bx - ax, by - ay) * 0.42, fx = E.m[0] * r, fy = -E.m[3] * r;
  for (let i = 1; i < 8; i++) { const g = i / 8, h = sin(g * PI); O.x = mix(ax, bx, (1 - cos(g * PI)) / 2) + fx * h; O.y = mix(ay, by, (1 - cos(g * PI)) / 2) + fy * h; mark(0, 0); }
  for (let i = 0; i <= N; i++) { edge(i, PI); mark(i / N, PI); }
  pen.stroke(n, 1.55 * w, clamp(q * 1.4, 0, 1));
  for (const m of sp.marks) for (const s of m.both ? [1, -1] : [1]) {
    for (const z of m.fill ? [1, 0.72, 0.44, 0.16] : [1]) { const p = m.pts || (m.pts = curve(m.p, 6)), [mx, my] = m.fill || [0, 0]; n = p.length; let nz = 0;
    for (let i = 0; i < n; i++) { nz = skin(mx + (p[i][0] - mx) * z, (my + (p[i][1] - my) * z) * RAD * s, 1.004); lay(i, 0.52 + i / n * 0.12, m.g * (nz > 0 ? min(1, 0.35 + nz * 1.5) : 0.05)); if (m.white) for (let k = 0; k < 3; k++) pen.C[i * 3 + k] = mix(pen.C[i * 3 + k], E.dress.d[k] * m.g * E.k * (nz > 0 ? 0.8 : 0.05), 0.8); }
    pen.stroke(n, (m.white ? 2 : 1.4) * w, clamp(q * 2 - 0.8, 0, 1)); }
  }
  if (q > 0.6) for (const [i, [s, deg, size]] of sp.dots.entries()) { const nz = skin(s, deg * RAD, 1.006); if (nz > 0.04) { const k = E.k * clamp(q * 3 - 2, 0, 1) * min(1, nz * 3) * (0.55 + 0.45 * sin(E.t * 1.7 + i * 1.9)), c = E.dress.d; pen.dot(O.x, O.y, (2.6 + size * 2.6) * w, c[0] * k, c[1] * k, c[2] * k); } }
  if (sp.eye && q > 0.7) for (const s of [1, -1]) {
    const nz = skin(sp.eye[0], sp.eye[1] * RAD * s, 1.01); if (nz < 0.1) continue; const x = O.x, y = O.y, c = E.dress.d, k = E.k * nz, shut = a.blink > 0 ? 0.15 : 1;
    pen.dot(x, y, 5.5 * w, c[0] * 2 * k * shut, c[1] * 2 * k * shut, c[2] * 2 * k * shut);
    for (const f of [1, 1.75]) { n = 11; for (let i = 0; i < n; i++) { const g = i / (n - 1) * (f > 1 ? 0.62 : 1) * TAU + (f > 1 ? PI * 0.95 : 0); skin(sp.eye[0] + cos(g) * 0.0085 * f, (sp.eye[1] - sin(g) * 5.2 * f * shut) * RAD * s, 1.006); lay(i, 0.02, (f > 1 ? 0.7 : 1.2) * nz); } pen.stroke(n, 1 * w); }
  }
}

// a fan of strokes between a fin's edges. o its root, d the way out, b the way back, u the way it curls; k how bright
function fan(shape, m, o, d, b, u, curl, { size = 1, bumps = 0, gain = 1, hue = 0, dots = 0, late = 0.5 } = {}) {
  const n = 18, q = E.q >= 1 ? 1 : clamp((E.q - late * 0.8) / (1 - late * 0.8), 0, 1), w = E.w, one = (f, e) => { const g = f * 0.99999, L = shape.lead, T = shape.trail, i = g * (L.length - 1), j = g * (T.length - 1), li = i | 0, ti = j | 0, lf = i - li, tf = j - ti, a0 = L[li], a1 = L[li + 1], b0 = T[ti], b1 = T[ti + 1], r = ((a0[0] + (a1[0] - a0[0]) * lf) * (1 - e) + (b0[0] + (b1[0] - b0[0]) * tf) * e) * size, back = ((a0[1] + (a1[1] - a0[1]) * lf) * (1 - e) + (b0[1] + (b1[1] - b0[1]) * tf) * e + (e < 0.2 ? bumps * sin(f * 38) * (1 - e * 5) * f : 0)) * size, c = curl * r * r * 4; put(o[0] + d[0] * r + b[0] * back + u[0] * c, o[1] + d[1] * r + b[1] * back + u[1] * c, o[2] + d[2] * r + b[2] * back + u[2] * c); };
  const list = []; for (let i = 0; i < n; i++) for (const e of [0, 1]) { one(i / (n - 1), e); list.push([O.x, O.y, e ? E.dress.b : E.dress.a, 0.05 * E.k * gain * q]); } pen.veil(list);
  for (let j = 0; j <= m; j++) { const e = j / m, edge = j === 0 || j === m; for (let i = 0; i < n; i++) { const f = i / (n - 1); one(f, e); lay(i, hue + f * 0.55 + e * 0.2 + E.t * 0.02, gain * (edge ? 1.3 - f ** 4 : 0.36 * min(1, f * 5) * (1 - f * f)) * shimmer(f, j * 2 + hue * 9)); } pen.stroke(n, (edge ? 1.6 : 0.95) * w, q); }
  if (q >= 1) for (let i = 0; i < dots; i++) { one(0.12 + (i * 0.618 % 1) * 0.8, 0.15 + (i * 0.37 % 1) * 0.7); const c = E.dress.d, k = E.k * 0.6; pen.dot(O.x, O.y, (3 + i % 3) * w, c[0] * k, c[1] * k, c[2] * k); }
}
const unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };

/* ---------- one animal ---------- */

export function paint(thePen, a, dress, t) {
  const sp = SPECIES[a.kind]; pose(a, dress, t, thePen);
  if (sp.manta) return manta(a); if (sp.jelly) return jelly(a); if (sp.fish) return fish(a);
  if (sp.turtle) return turtle(sp, a);
  spine(sp, a); torso(sp, a.id || 0);
  for (const f of sp.fins) for (const s of [1, -1]) {
    skin(f.s, f.a * RAD * s, 0.94); const o = [...nor.at], U = [...nor.U], S = [...nor.S], g = (f.out * RAD) + f.beat * sin(a.phase * 0.5 + (s > 0 ? 0 : 0.3)) - (a.spread || 0), d = unit([S[0] * s * cos(g) - U[0] * sin(g) - 0.18, -U[1] * sin(g), S[2] * s * cos(g)]);
    fan(f.shape, f.m, o, d, [-1, U[0] * 0.1, 0], [U[0], U[1], 0], 0.35 * sin(a.phase * 0.5 - 0.8) + 0.2, { bumps: f.bumps, hue: 0.1 + (s > 0 ? 0 : 0.3), dots: f.dots, late: 0.55 });
  }
  for (const f of sp.dorsal) { skin(f.s, 0, 0.93); fan(f.shape, f.m, [...nor.at], [nor.U[0], nor.U[1], 0], [-1, nor.U[0], 0], [0, 0, 1], 0, { hue: 0.45, late: 0.6 }); }
  const c = cen[N - 1], lag = 0.34 * (a.power ?? 1) * sin(a.phase - 5.4) + (a.arch || 0) * 0.5, o = [c[0], c[1], c[2]];
  if (sp.upright) for (const s of [1, -1]) fan(sp.tail, sp.tm, o, [0, s, 0], [-cos(lag * 0.7), 0, sin(lag * 0.7)], [0, 0, 1], 0, { size: s > 0 ? 1 : 0.66, hue: 0.3, late: 0.65 });
  else for (const s of [1, -1]) fan(sp.tail, sp.tm, o, [0, 0.06, s], [-cos(lag), -sin(lag), 0], [0, 1, 0], -0.7 * sin(a.phase - 5.9) * (a.power ?? 1), { hue: s > 0 ? 0.3 : 0.62, late: 0.65 });
  if (sp.tusk) for (const f of [0, PI]) { const n = 26; for (let i = 0; i < n; i++) { const e = i / (n - 1), r = 0.0075 * (1 - e); put(cen[0][0] + e * sp.tusk, cen[0][1] + 0.01 + e * 0.02 + sin(e * 38 + f) * r, cen[0][2] + cos(e * 38 + f) * r); lay(i, 0.72, 1.3 * (1 - e * 0.4)); for (let k = 0; k < 3; k++) pen.C[i * 3 + k] = E.dress.c[k] * E.k * (1.4 - e * 0.5); } pen.stroke(n, 1.2 * E.w, clamp(E.q * 2 - 1, 0, 1)); }
  if (sp.blow != null) { skin(sp.blow, 0); a.hole = [O.x, O.y]; }
}

function turtle(sp, a) {
  prof = sp.body; const { q, w } = E; let n;
  for (let i = 0; i <= N; i++) { const c = cen[i]; c.set([0.42 - i / N * 0.84, 0, 0, 0, 1, 0, 0, 0, 1]); }
  const shell = (s, f) => skin(s, f * 1.571);   // f from -1 to 1 across the back
  const list = (f0, f1) => { const o = []; for (let i = 0; i <= 14; i++) for (const f of [f0, f1]) { const nz = shell(i / 14, f), h = ((i / 14 * 0.5 + f * 0.2 + 1) % 1) * 63.9 | 0; o.push([O.x, O.y, [E.lut[h * 3], E.lut[h * 3 + 1], E.lut[h * 3 + 2]], (0.03 + 0.12 * (1 - abs(nz)) ** 2) * E.k * clamp(q * 2 - 1, 0, 1)]); } return o; };
  for (let j = -4; j < 4; j++) pen.veil(list(j / 4, (j + 1) / 4));
  for (const s of [1, -1]) for (const [r, g] of [[1, 1.4], [0.93, 0.5]]) { n = 34; for (let i = 0; i < n; i++) { shell(i / (n - 1), s * r); lay(i, i / n * 0.6, g * shimmer(i / n, s)); } pen.stroke(n, 1.8 * w, clamp(q * 1.6, 0, 1)); }
  // the plates: a row down the middle and one on each side
  const cell = (pts, g = 0.85) => { n = 0; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 4; j++) { const e = j / 4; shell(mix(pts[i][0], pts[i + 1][0], e), mix(pts[i][1], pts[i + 1][1], e)); lay(n++, 0.1 + pts[0][0] * 0.6 + e * 0.05, g * shimmer(pts[i][0], i)); } const z = pts[pts.length - 1]; shell(z[0], z[1]); lay(n++, 0.1 + pts[0][0] * 0.6, g); pen.stroke(n, 1.15 * w, clamp(q * 2 - 0.7, 0, 1)); };
  for (let i = 0; i < 5; i++) { const s = 0.08 + i * 0.17; cell([[s, -0.17], [s, 0.17], [s + 0.085, 0.32], [s + 0.17, 0.17], [s + 0.17, -0.17], [s + 0.085, -0.32], [s, -0.17]]); for (const f of [1, -1]) { cell([[s + 0.085, 0.32 * f], [s + 0.085, 0.93 * f]], 0.6); if (i < 5) cell([[s + 0.05, 0.4 * f], [s + 0.035, 0.6 * f], [s + 0.05, 0.8 * f]], 0.22); } cell([[s + 0.05, -0.1], [s + 0.085, -0.15], [s + 0.12, -0.1], [s + 0.12, 0.1], [s + 0.085, 0.15], [s + 0.05, 0.1], [s + 0.05, -0.1]], 0.25); }
  const st = a.phase;   // long front flippers rowing, short back ones steering
  for (const s of [1, -1]) {
    const g = sin(st) * 0.75, sw = cos(st) * 0.3; fan(FRONT, 6, [0.27, 0, 0.18 * s], unit([-0.1 + sw, g, s]), unit([-1, sw * 0.3, -0.25 * s]), [0, 1, 0], -0.5 * sin(st - 0.9), { size: 0.95, hue: 0.12, dots: 16, late: 0.5 });
    fan(BACK, 4, [-0.3, 0, 0.13 * s], unit([-0.5, sin(st + 2) * 0.25, s]), [-1, 0, 0], [0, 1, 0], 0, { size: 0.9, hue: 0.5, late: 0.6 });
  }
  const nod = sin(st * 0.5) * 0.02;   // the head
  for (let j = 0; j < 5; j++) { n = 16; const b = j / 5 * TAU; for (let i = 0; i < n; i++) { const e = i / (n - 1), r = 0.058 * sin(PI * min(1, 0.12 + e * 0.88)) ** 0.6 * (e > 0.8 ? 1 : 0.9 + e * 0.15); put(0.38 + e * 0.23, 0.02 + nod * e + cos(b) * r * 0.85, sin(b) * r); lay(i, 0.05 + e * 0.3, 0.8); } pen.stroke(n, 1.3 * w, clamp(q * 2 - 0.9, 0, 1)); }
  if (q > 0.8) for (const s of [1, -1]) { put(0.53, 0.035 + nod, 0.052 * s); const c = E.dress.d, k = E.k * 1.6 * (facing(0.3, 0.3, s) > -0.1 ? 1 : 0.1); pen.dot(O.x, O.y, 6 * w, c[0] * k, c[1] * k, c[2] * k); }
}

function manta(a) {
  const { q, w } = E, n = 26, half = 13; let i;
  const wing = (v, e) => { const s = v < 0 ? -1 : 1, f = abs(v), A = at(WING.lead, f), B = at(WING.trail, f), r = mix(A[0], B[0], e), g = 0.62 * f ** 1.5 * sin(a.phase - f * 1.5 - e * 0.5); put(0.2 - mix(A[1], B[1], e), sin(g) * r + 0.045 * (1 - f) ** 3 * sin(PI * clamp(e * 1.1, 0, 1)), s * r * cos(g)); };
  for (let j = 0; j < 6; j++) { const l = []; for (i = 0; i <= 20; i++) for (const e of [j / 6, (j + 1) / 6]) { wing(i / 10 - 1, e); l.push([O.x, O.y, j < 3 ? E.dress.a : E.dress.b, 0.055 * E.k * clamp(q * 2 - 1, 0, 1) * (1 + 0.6 * sin(a.phase - i * 0.6))]); } pen.veil(l); }
  for (let j = 0; j <= 11; j++) { const e = j / 11, edge = j === 0 || j === 11; for (i = 0; i <= n; i++) { const v = i / half - 1; wing(v, e); lay(i, abs(v) * 0.5 + e * 0.5 + E.t * 0.02, (edge ? 1.4 : 0.42) * shimmer(abs(v), j)); } pen.stroke(n + 1, (edge ? 1.8 : 1) * w, clamp(q * 1.8 - e * 0.5, 0, 1)); }
  for (const s of [1, -1]) {
    for (let j = 0; j < 5; j++) { for (i = 0; i < 16; i++) { wing(s * (0.12 + j * 0.13), i / 15); lay(i, 0.6 + i / 40, 0.3 * sin(i / 15 * PI)); } pen.stroke(16, 0.9 * w, clamp(q * 2 - 1, 0, 1)); }
    for (let j = 0; j < 5; j++) { for (i = 0; i < 7; i++) { put(0.09 - j * 0.028 + sin(i / 6 * PI) * 0.012, 0.045, s * (0.05 + i / 6 * 0.07)); lay(i, 0.7, 0.6); } pen.stroke(7, 1 * w, clamp(q * 2 - 1, 0, 1)); }   // gills
    for (const z of [0.055, 0.085]) { for (i = 0; i < 9; i++) { const e = i / 8; put(0.2 + e * 0.12 - (z > 0.06 ? 0.015 : 0), -0.03 * e * e, s * (z - e * 0.03 * (z > 0.06 ? 1 : 0.2))); lay(i, 0.15, 1.2); } pen.stroke(9, 1.6 * w, clamp(q * 2 - 0.8, 0, 1)); }   // the horns
    put(0.17, 0.01, s * 0.1); const c = E.dress.d; if (q > 0.8) pen.dot(O.x, O.y, 5.5 * w, c[0] * 1.5 * E.k, c[1] * 1.5 * E.k, c[2] * 1.5 * E.k);
  }
  for (i = 0; i < 24; i++) { const e = i / 23; put(-0.24 - e * 0.62, 0.02 * sin(a.phase - e * 5) * e, 0.07 * sin(E.t * 0.9 - e * 4) * e); lay(i, 0.75 - e * 0.3, 1.1 * (1 - e * 0.85)); } pen.stroke(24, 1.4 * w, clamp(q * 2 - 1, 0, 1));
}

function jelly(a) {   // y up from the bell's rim; it opens and closes with its phase
  const { q, w } = E, beat = 0.5 + 0.5 * sin(a.phase), R = 0.27 + 0.055 * beat, hgt = 0.36 - 0.05 * beat, tuck = 0.05 + 0.07 * (1 - beat), M = 16; let i;
  const bell = (g, u) => { const r = R * sin(min(u, 1) * PI * 0.56) ** 0.8 * (1 - (u > 0.85 ? (u - 0.85) / 0.15 * tuck * 1.7 : 0)), y = hgt * cos(u * PI * 0.5) ** 0.85 - (u > 0.9 ? 0.02 * abs(sin(g * M / 2)) : 0); put(cos(g) * r, y, sin(g) * r); return facing(cos(g) * u, 0.6 * (1 - u), sin(g) * u); };
  for (let j = 0; j < M; j++) { const g = j / M * TAU + E.t * 0.07, l = []; for (i = 0; i <= 8; i++) for (const h of [g, g + TAU / M]) { const nz = bell(h, 0.02 + i / 8 * 0.97); l.push([O.x, O.y, i < 5 ? E.dress.a : E.dress.b, (0.02 + 0.1 * (1 - abs(nz)) ** 2) * E.k * clamp(q * 2 - 1, 0, 1)]); } pen.veil(l); for (i = 0; i < 14; i++) { const u = 0.02 + i / 13 * 0.98, nz = bell(g, u); lay(i, 0.05 + u * 0.4 + j / M, (nz > 0 ? 0.75 : 0.28) * shimmer(u, j)); } pen.stroke(14, 1.1 * w, clamp(q * 2 - (j % 4) * 0.12, 0, 1)); }
  for (const [u, k] of [[0.99, 1.2], [0.72, 0.4]]) { const n = 65; for (i = 0; i < n; i++) { const g = i / (n - 1) * TAU, nz = bell(g, u); lay(i, i / n, k * (nz > 0 ? 1 : 0.45)); } pen.stroke(n, 1.5 * w, clamp(q * 1.8, 0, 1)); }
  for (let j = 0; j < 4; j++) { const n = 13, g = j / 4 * TAU + 0.4 + E.t * 0.07; for (i = 0; i < n; i++) { const h = i / (n - 1) * TAU; put(cos(g) * 0.09 + cos(h) * 0.055, hgt * 0.62, sin(g) * 0.09 + sin(h) * 0.055); lay(i, 0.7, 1); for (let k = 0; k < 3; k++) pen.C[i * 3 + k] = E.dress.c[k] * E.k * 0.9; } pen.stroke(n, 1.5 * w, clamp(q * 2 - 1, 0, 1)); }   // the four rings inside
  for (let j = 0; j < 20; j++) {   // thin tentacles, and four frilled arms in the middle
    const arm = j >= 14, g = j * 2.4 + E.t * 0.07, r0 = arm ? 0.05 : R * 0.93, len = arm ? 0.75 : 0.85 + (j * 0.37 % 1) * 0.7, n = arm ? 64 : 26;
    for (i = 0; i < n; i++) { const e = i / (n - 1), lag = a.phase * 0.5 - e * 3.4 + j, d = e * len, frill = arm ? 0.028 * sin(e * 46 + E.t * 2 + j) * (1 - e) : 0; put(cos(g) * r0 * (1 - e * 0.35) + sin(lag) * 0.075 * e + frill + (a.trail || 0) * e * e, (arm ? 0.12 : 0) - d * (0.92 + 0.08 * beat), sin(g) * r0 * (1 - e * 0.35) + cos(lag) * 0.05 * e); lay(i, 0.25 + e * 0.5 + j * 0.07, (arm ? 0.8 : 0.6) * (1 - e) ** 0.8 * shimmer(e, j)); }
    pen.stroke(n, (arm ? 1.4 : 1) * w, clamp(q * 2.4 - 1 - (j % 5) * 0.08, 0, 1));
  }
}

function fish(a) {   // three strokes and an eye; it is small
  const { q, w } = E, n = 15; let i; const b = e => 0.07 * (a.power ?? 1) * e * e * sin(a.phase - e * 3);
  for (const s of [1, -1]) { for (i = 0; i < n; i++) { const e = i / (n - 1); put(0.5 - e * 0.86, s * 0.17 * sin(PI * e ** 0.72) * (1 - e * 0.15), b(e)); lay(i, a.hue + e * 0.3, 1.25); } pen.stroke(n, 1.5 * w, q); }
  for (const s of [1, -1]) { for (i = 0; i < 7; i++) { const e = i / 6; put(-0.34 - e * 0.2, s * 0.19 * e, b(0.95 + e * 0.35)); lay(i, a.hue + 0.3 + e * 0.1, 1.15); } pen.stroke(7, 1.4 * w, q); }
  if (a.L > 34) for (const y of [0.06, -0.02, -0.09]) { for (i = 0; i < 8; i++) { const e = 0.3 + i / 7 * 0.45; put(0.5 - e * 0.86, y * sin(PI * e), b(e)); lay(i, a.hue + 0.5, 0.5); } pen.stroke(8, 0.9 * w, q); }
  put(0.33, 0.035, 0); const c = E.dress.d; if (q >= 1) pen.dot(O.x, O.y, max(3, 6 * w), c[0] * E.k, c[1] * E.k, c[2] * E.k);
}

/** The strokes that make a sea bird: two wings beating, seen from afar. */
export function bird(thePen, x, y, L, phase, c, k, face = 1) { const { X, Y, C } = thePen, up = sin(phase), n = 21; for (let i = 0; i < n; i++) { const v = i / 10 - 1, f = abs(v); X[i] = x + v * L * (0.9 + 0.1 * abs(up)) + face * f * L * 0.12; Y[i] = y - sin(f * PI * 0.62) * L * (0.12 + 0.34 * up) + f * f * L * 0.28 * up * 0.6; for (let j = 0; j < 3; j++) C[i * 3 + j] = c[j] * k * (1.1 - f * 0.7); } thePen.stroke(n, 1.3); }
