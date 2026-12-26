// Everybody and everything that moves: what they are made of, the ways they go, and how they go them.
// Traffic keeps to its lane, stops at red and for whoever is ahead, and goes round the square's ring; people walk round
// their blocks, swim, play; boats work the canal and trains the viaduct.

import { MAT, Shape, TAU, box2, clamp, mix, oval, rgb } from './shapes.js';
import { CANAL, DECK, KERB, PITCH, RAIL, RING, SQUARE, STREET, TURN, ringOf, toWorld } from './town.js';

const { sin, cos, abs, max, min, PI, hypot, atan2, floor } = Math;
const T = MAT.tint, ONE = [1, 1, 1], WHITE = [0.82, 0.82, 0.82], DARK = [0.06, 0.065, 0.08], GLASS = [0.1, 0.13, 0.18], GREY = [0.4, 0.42, 0.46];
const wheels = (s, xs, w, r = 0.095) => { for (const x of xs) for (const z of [-w, w]) { s.ink(DARK); const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, k = Math.sign(z), P = (g, e) => [x + cos(g) * r, r + sin(g) * r, z + e * 0.035]; s.quad(P(a, -1), P(b, -1), P(b, 1), P(a, 1), [cos(a), sin(a), 0], [cos(b), sin(b), 0], [cos(b), sin(b), 0], [cos(a), sin(a), 0]); s.p(x, r, z + k * 0.035, 0, 0, k); s.p(...P(a, k), 0, 0, k); s.p(...P(b, k), 0, 0, k); } s.ink(WHITE).cube(x, r - 0.03, z + Math.sign(z) * 0.036, 0.06, 0.06, 0.006); } };
const lamps = (s, l, w, y = 0.2) => { for (const k of [-1, 1]) { s.ink([1, 0.93, 0.75], MAT.lamp).cube(l / 2, y, k * w * 0.32, 0.02, 0.06, 0.09); s.ink([1, 0.08, 0.05], MAT.lamp).cube(-l / 2, y, k * w * 0.34, 0.02, 0.05, 0.08); } };
// a body with a glass cabin on it
const motor = (l, w, h, cab, up, y = 0.09) => { const s = new Shape(); s.ink(ONE, T).box(0, y, 0, l, h, w, 0.09, 0.05); if (cab) { const [x, cl] = cab; s.ink(GLASS).prism(box2(cl, w * 0.86, 0.1), y + h - 0.02, y + h + up * 0.8, 0.02, x, 0); s.ink(ONE, T).prism(box2(cl * 0.84, w * 0.78, 0.09), y + h + up * 0.78, y + h + up, 0.04, x, 0); } wheels(s, [-l * 0.3, l * 0.3], w / 2); lamps(s, l, w); return s; };

/** The shapes, each facing +x and standing on 0. */
export const MODELS = {
  car: () => motor(0.98, 0.46, 0.17, [-0.06, 0.54], 0.17),
  taxi: () => { const s = motor(0.98, 0.46, 0.17, [-0.06, 0.54], 0.17); s.ink([1, 0.9, 0.5], MAT.lamp).cube(-0.06, 0.43, 0, 0.08, 0.06, 0.2); s.ink(DARK).cube(0, 0.17, 0.231, 0.7, 0.04, 0.004).cube(0, 0.17, -0.231, 0.7, 0.04, 0.004); return s; },
  van: () => { const s = motor(1.12, 0.5, 0.42, null); s.ink(GLASS).cube(0.5, 0.29, 0, 0.13, 0.16, 0.43).cube(0.3, 0.29, 0, 0.26, 0.15, 0.505); return s; },
  bus: () => { const s = new Shape(); s.ink(ONE, T).box(0, 0.09, 0, 2.05, 0.56, 0.56, 0.08, 0.05); s.ink(GLASS).cube(0, 0.33, 0, 1.86, 0.18, 0.566).cube(0.02, 0.29, 0, 2.02, 0.24, 0.47); s.ink(ONE, T); for (let i = -3; i <= 3; i++) s.cube(i * 0.26, 0.33, 0, 0.035, 0.18, 0.572); s.ink(WHITE).box(-0.3, 0.65, 0, 0.7, 0.05, 0.34).box(0.5, 0.65, 0, 0.4, 0.04, 0.3); wheels(s, [-0.64, 0.66], 0.28, 0.1); lamps(s, 2.06, 0.56); return s; },
  truck: () => { const s = new Shape(); s.ink(ONE, T).box(0.62, 0.09, 0, 0.44, 0.46, 0.5, 0.07); s.ink(GLASS).cube(0.72, 0.33, 0, 0.26, 0.15, 0.44); s.ink(WHITE).box(-0.24, 0.17, 0, 1.18, 0.56, 0.54, 0.03); s.ink(GREY).cube(-0.1, 0.1, 0, 1.4, 0.07, 0.3); wheels(s, [-0.6, -0.36, 0.6], 0.25, 0.1); lamps(s, 1.68, 0.5); return s; },
  coach: () => { const s = new Shape(); s.ink(ONE, T).box(0, 0.08, 0, 3.0, 0.62, 0.62, 0.05, 0.1); s.ink([0.9, 0.9, 0.9]).cube(0, 0.24, 0, 3.0, 0.07, 0.628); s.ink([1, 0.8, 0.5], MAT.lamp); for (let i = -4; i <= 4; i++) s.cube(i * 0.31, 0.4, 0, 0.2, 0.16, 0.63); s.ink(GREY).cube(0, 0, 0, 2.7, 0.1, 0.4).box(-0.6, 0.7, 0, 0.9, 0.06, 0.36).box(0.7, 0.7, 0, 0.6, 0.06, 0.36); return s; },
  nose: () => { const s = new Shape(); s.ink(ONE, T).prism(box2(0.9, 0.6, 0.28, 4), 0.08, 0.7, 0.16); s.ink(GLASS).cube(0.34, 0.42, 0, 0.18, 0.14, 0.42); lamps(s, 0.9, 0.5, 0.22); return s; },
  person: () => { const s = new Shape(); for (const k of [0, 1]) { s.ink([0.09, 0.1, 0.16], MAT.limb, k, 0.21).cube(0, 0, (k - 0.5) * 0.075, 0.055, 0.21, 0.055); s.ink([0.45, 0.24, 0.14], MAT.limb, 1 - k, k ? -0.345 : 0.345).cube(0, 0.19, (k - 0.5) * 0.19, 0.045, 0.16, 0.045); } s.ink(ONE, T).lathe(0, 0.18, 0, [[0.001, 0], [0.07, 0.01], [0.078, 0.1], [0.06, 0.17], [0.001, 0.195]], 8, 0.85, 1.1); s.ink(ONE, MAT.skin).ball(0, 0.445, 0, 0.066, 0.07, 8, 6); s.ink([0.05, 0.035, 0.03]).ball(-0.012, 0.466, 0, 0.068, 0.06, 8, 4); return s; },
  swimmer: () => { const s = new Shape(); s.ink(ONE, MAT.skin).ball(0.14, 0.03, 0, 0.066, 0.06, 8, 5); s.ink(ONE, T).ball(0.13, 0.055, 0, 0.068, 0.05, 8, 4); s.ink(ONE, MAT.skin).ball(-0.06, 0.0, 0, 0.15, 0.035, 8, 4, 0.065); s.ink([0.5, 0.28, 0.17], MAT.limb, 1, 0.012).cube(0.17, 0.0, 0.1, 0.2, 0.03, 0.035); s.ink([0.5, 0.28, 0.17], MAT.limb, 0, 0.012).cube(0.17, 0.0, -0.1, 0.2, 0.03, 0.035); return s; },
  floater: () => { const s = new Shape(); s.ink(ONE, T).lathe(0, 0.03, 0, Array.from({ length: 9 }, (_, i) => [0.17 + cos(i / 8 * TAU) * 0.055, sin(i / 8 * TAU) * 0.055]), 14); s.ink(ONE, MAT.skin).ball(0, 0.09, 0, 0.07, 0.05, 8, 4).ball(0.02, 0.17, 0, 0.06, 0.06, 8, 5).ball(0.19, 0.06, 0.03, 0.09, 0.025, 6, 4, 0.03).ball(0.19, 0.06, -0.03, 0.09, 0.025, 6, 4, 0.03); return s; },
  dog: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0.12, 0, 0.1, 0.05, 8, 5, 0.05).ball(0.11, 0.18, 0, 0.045, 0.045, 7, 5).ball(0.16, 0.17, 0, 0.03, 0.02, 6, 4).rod([-0.09, 0.14, 0], [-0.15, 0.22, 0], 0.012, 4); for (const [x, k] of [[0.06, 0], [-0.06, 1]]) for (const z of [-0.03, 0.03]) s.ink([0.2, 0.12, 0.07], MAT.limb, z > 0 ? k : 1 - k, 0.1).cube(x, 0, z, 0.022, 0.1, 0.022); return s; },
  umbrella: () => { const s = new Shape(); s.ink(DARK).rod([0, 0.3, 0], [0, 0.62, 0], 0.008, 4); s.ink(ONE, T).lathe(0, 0.5, 0, [[0.2, 0], [0.17, 0.07], [0.09, 0.12], [0.001, 0.14]], 10); return s; },
  ball: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0.05, 0, 0.055, undefined, 8, 6); return s; },
  drop: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0, 0, 0.05, undefined, 6, 4); return s; },
  bulb: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0, 0, 0.055, undefined, 7, 5); return s; },
  post: () => { const s = new Shape(); s.ink(GREY).rod([0, 0, 0], [0, 0.86, 0], 0.02, 5); s.ink(DARK).box(0, 0.72, 0, 0.1, 0.27, 0.12, 0.02); return s; },
  treeball: () => { const s = new Shape(); s.ink([0.3, 0.2, 0.14]).rod([0, 0, 0], [0, 0.5, 0], 0.045, 5); s.ink(ONE, MAT.leaf).ball(0, 0.82, 0, 0.46, 0.46, 11, 8); return s; },
  treepuffs: () => { const s = new Shape(); s.ink([0.3, 0.2, 0.14]).rod([0, 0, 0], [0, 0.55, 0], 0.05, 5); s.ink(ONE, MAT.leaf).ball(0.02, 0.98, 0, 0.36, 0.34, 9, 6); s.ink([0.88, 0.88, 0.88], MAT.leaf).ball(0.24, 0.72, 0.12, 0.29, 0.27, 9, 6).ball(-0.22, 0.7, 0.14, 0.3, 0.28, 9, 6); s.ink([0.8, 0.8, 0.8], MAT.leaf).ball(0, 0.72, -0.22, 0.3, 0.28, 9, 6); return s; },
  treecone: () => { const s = new Shape(); s.ink([0.3, 0.2, 0.14]).rod([0, 0, 0], [0, 0.3, 0], 0.05, 5); s.ink(ONE, MAT.leaf).lathe(0, 0.24, 0, [[0.001, 0], [0.34, 0.04], [0.31, 0.3], [0.2, 0.74], [0.09, 1.06], [0.001, 1.16]], 11); return s; },
  boat: () => { const s = new Shape(), hull = [[-0.6, -0.2], [0.3, -0.24], [0.62, -0.1], [0.74, 0], [0.62, 0.1], [0.3, 0.24], [-0.6, 0.2]].map(([x, z]) => { const l = hypot(x * 0.4, z * 2) || 1; return [x, z, x * 0.4 / l, z * 2 / l]; }); s.ink(ONE, T).prism(hull, -0.05, 0.17, 0.03); s.ink(WHITE).box(-0.14, 0.17, 0, 0.5, 0.2, 0.3, 0.05); s.ink(GLASS).cube(-0.14, 0.24, 0, 0.46, 0.08, 0.31); s.ink([1, 0.8, 0.5], MAT.lamp).cube(0.6, 0.18, 0, 0.05, 0.04, 0.05); return s; },
  sail: () => { const s = new Shape(), hull = [[-0.46, -0.14], [0.2, -0.17], [0.56, 0], [0.2, 0.17], [-0.46, 0.14]].map(([x, z]) => { const l = hypot(x * 0.4, z * 2) || 1; return [x, z, x * 0.4 / l, z * 2 / l]; }); s.ink(WHITE).prism(hull, -0.04, 0.12, 0.03).rod([0.08, 0.1, 0], [0.08, 1.12, 0], 0.014, 4); s.ink(ONE, T); for (const [x, y, z] of [[0.05, 0.24, 0], [0.05, 1.08, 0], [-0.42, 0.26, 0.1]]) s.p(x, y, z, 0.2, 0.2, 0.96); s.ink([0.95, 0.95, 0.95]); for (const [x, y, z] of [[0.11, 0.24, 0], [0.11, 0.98, 0], [0.48, 0.2, 0.05]]) s.p(x, y, z, -0.1, 0.2, 0.97); return s; },
  duck: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0.05, 0, 0.12, 0.07, 9, 6, 0.08).ball(0.1, 0.16, 0, 0.05, 0.055, 7, 5).ball(-0.12, 0.09, 0, 0.05, 0.03, 6, 4, 0.04); s.ink([1, 0.4, 0.03]).ball(0.165, 0.15, 0, 0.035, 0.014, 6, 4, 0.025); s.ink(DARK).ball(0.13, 0.18, 0.035, 0.01).ball(0.13, 0.18, -0.035, 0.01); return s; },
  bird: () => { const s = new Shape(); s.ink(ONE, T).ball(0, 0.07, 0, 0.09, 0.045, 7, 5, 0.045).ball(0.08, 0.12, 0, 0.035, 0.035, 6, 4).ball(-0.1, 0.08, 0, 0.05, 0.012, 5, 3, 0.03); s.ink([1, 0.55, 0.1]).ball(0.12, 0.115, 0, 0.018, 0.008, 5, 3); return s; },
  wing: () => { const s = new Shape(); s.ink(ONE, T); s.quad([0.05, 0, 0], [-0.05, 0, 0], [-0.07, 0, 0.13], [0.01, 0, 0.14], [0, 1, 0]); s.p(0.01, 0, 0.14, 0, 1, 0); s.p(-0.07, 0, 0.13, 0, 1, 0); s.p(-0.06, 0, 0.22, 0, 1, 0); return s; },
  sails: () => { const s = new Shape(); s.ink(GREY).ball(0, 0, 0.04, 0.09, undefined, 8, 5); for (let i = 0; i < 4; i++) { const g = i * PI / 2, u = [cos(g), sin(g)], v = [-sin(g), cos(g)], P = (a, b, z = 0) => [u[0] * a + v[0] * b, u[1] * a + v[1] * b, z]; s.ink(WHITE).rod(P(0, 0), P(1.35, 0), 0.028, 4); s.ink([0.95, 0.95, 0.95]); s.quad(P(0.3, 0.02, 0.02), P(1.3, 0.02, 0.02), P(1.3, 0.3, 0.02), P(0.3, 0.3, 0.02), [0, 0, 1]); s.ink(GREY); for (let k = 0; k < 5; k++) s.rod(P(0.3 + k * 0.25, 0.02, 0.03), P(0.3 + k * 0.25, 0.3, 0.03), 0.009, 3); } return s; },
  rim: () => { const s = new Shape(), R = 1.9; for (const z of [-0.24, 0.24]) for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU; s.ink(WHITE).rod([cos(a) * R, sin(a) * R, z], [cos(b) * R, sin(b) * R, z], 0.028, 4); if (i % 4 === 0) s.rod([0, 0, z], [cos(a) * R, sin(a) * R, z], 0.016, 3).rod([cos(a) * R, sin(a) * R, -0.24], [cos(a) * R, sin(a) * R, 0.24], 0.018, 3); } return s; },
  cabin: () => { const s = new Shape(); s.ink(ONE, T).prism(oval(0.2, 0.2, 10), -0.42, -0.24, 0.05); s.ink(GLASS).prism(oval(0.18, 0.18, 10), -0.25, -0.12, 0); s.ink(ONE, T).lathe(0, -0.13, 0, [[0.22, 0], [0.12, 0.09], [0.001, 0.12]], 10); return s; },
  jib: () => { const s = new Shape(), Y = [1, 0.48, 0]; s.ink(Y).box(0, 0, 0, 0.36, 0.4, 0.34, 0.04); for (const [y, z] of [[0.34, 0.1], [0.34, -0.1], [0.56, 0]]) s.rod([-1.1, y, z], [3.0, y, z], 0.02, 4); for (let i = 0; i < 16; i++) { const x = -1 + i * 0.25; for (const z of [-0.1, 0.1]) s.rod([x, 0.34, z], [x + 0.125, 0.56, 0], 0.011, 3).rod([x + 0.125, 0.56, 0], [x + 0.25, 0.34, z], 0.011, 3); } s.ink(GREY).box(-1.0, 0.06, 0, 0.34, 0.3, 0.3); s.ink(Y).rod([0, 0.4, 0], [0, 1, 0], 0.03, 4); s.ink(DARK).rod([0, 1, 0], [2.2, 0.56, 0], 0.008, 3).rod([0, 1, 0], [-1, 0.56, 0], 0.008, 3); return s; },
  load: () => { const s = new Shape(); s.ink(DARK).rod([0, 0, 0], [0, 1, 0], 0.007, 3); s.ink(ONE, T).box(0, -0.2, 0, 0.42, 0.2, 0.3, 0.02); return s; },
  cloud: () => { const s = new Shape(); s.ink([0.93, 0.94, 0.96]).ball(0, 0, 0, 1, 0.62, 14, 9).ball(0.95, -0.12, 0.1, 0.72, 0.46, 12, 8).ball(-0.95, -0.1, 0.05, 0.76, 0.48, 12, 8).ball(0.36, 0.26, -0.15, 0.7, 0.5, 12, 8).ball(-0.4, 0.05, 0.42, 0.66, 0.44, 12, 8).ball(1.55, -0.22, 0, 0.42, 0.28, 10, 7); return s; },
  snowman: () => { const s = new Shape(); s.ink([0.93, 0.95, 0.98]).ball(0, 0.16, 0, 0.19, undefined, 10, 7).ball(0, 0.4, 0, 0.13, undefined, 9, 6).ball(0, 0.58, 0, 0.09, undefined, 9, 6); s.ink([1, 0.35, 0.02]).rod([0.08, 0.58, 0], [0.18, 0.57, 0], 0.016, 5); s.ink(ONE, T).lathe(0, 0.46, 0, [[0.1, 0], [0.115, 0.03], [0.1, 0.06]], 10); s.ink(DARK).prism(oval(0.12, 0.12, 10), 0.64, 0.66, 0).prism(oval(0.075, 0.075, 10), 0.66, 0.78, 0.01); return s; },
};

/* ---------- ways ---------- */

/** A way through the town: places a quarter apart, so that a distance along it is a place and a heading. */
export class Way {
  constructor(pts, loop = false) {
    const all = loop ? [...pts, pts[0]] : pts; this.x = []; this.z = []; let left = 0; for (let i = 0; i + 1 < all.length; i++) { const [a, b] = [all[i], all[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < d; t += 0.25) { this.x.push(mix(a[0], b[0], t / d)); this.z.push(mix(a[1], b[1], t / d)); } left = t - d; }
    this.loop = loop; this.n = this.x.length; this.len = (this.n - (loop ? 0 : 1)) * 0.25; this.stops = [];
  }
  at(s) { const n = this.n, f = s / 0.25, i = floor(f), t = f - i, w = k => (this.loop ? ((k % n) + n) % n : clamp(k, 0, n - 1)), a = w(i), b = w(i + 1), c = w(i - 1), e = w(i + 2); return [mix(this.x[a], this.x[b], t), mix(this.z[a], this.z[b], t), atan2(-(this.z[e] - this.z[c]), this.x[e] - this.x[c])]; }
}
const soften = (p, times = 3) => { for (; times--;) p = p.flatMap((a, i) => { const b = p[i + 1]; return b ? [[mix(a[0], b[0], 0.25), mix(a[1], b[1], 0.25)], [mix(a[0], b[0], 0.75), mix(a[1], b[1], 0.75)]] : [a]; }); return p; };

/** Every lane there is within reach. side 1 drives on the right, -1 on the left. */
export function lanes(reach, side = 1) {
  const n = Math.ceil(reach / PITCH), E = (n + 0.98) * PITCH, out = [], LANE = 0.62;
  for (const axis of ['p', 'q']) for (let i = -n - 1; i <= n; i++) {
    if (axis === 'p' && i + 0.5 === CANAL) continue; const off = (i + 0.5) * PITCH;
    for (const dir of [1, -1]) {
      const at = t => { const u = axis === 'p' ? [t * dir, off + LANE * dir * side] : [off - LANE * dir * side, t * dir]; return toWorld(u[0], u[1]); }, e = RING * 0.36, pts = []; let t1 = null, t2 = null; for (let t = -E; t < E; t += 0.1) { if (ringOf(...at(t), e) < 1) { t1 ??= t; t2 = t; } }
      const way = { stops: [] };
      if (t1 === null) pts.push(at(-E), at(E)); else {
        const g = t => { const [x, z] = at(t); return atan2(z / (SQUARE[1] + e), x / (SQUARE[0] + e)); }, a = g(t1), turn = -side; let b = g(t2); while ((b - a) * turn < 0) b += TAU * turn; while (abs(b - a) > TAU) b -= TAU * turn; const arc = [], m = Math.ceil(abs(b - a) / 0.05), cut = 0.12; for (let k = 0; k <= m; k++) { const h = mix(a, b, mix(cut / abs(b - a) * 1, 1 - cut / abs(b - a), k / m)); arc.push([cos(h) * (SQUARE[0] + e), sin(h) * (SQUARE[1] + e)]); }
        pts.push(at(-E), at(t1 - 6), at(t1 - 2.4), at(t1 - 1.2), ...arc, at(t2 + 1.2), at(t2 + 2.4), at(t2 + 6), at(E));
      }
      const W = new Way(t1 === null ? pts : soften(pts, 2)); if (t1 !== null) { let s = 0; while (ringOf(W.at(s)[0], W.at(s)[1], RING + 0.35) > 1) s += 0.25; way.stops.push({ s, ring: true }); } for (let j = -n - 1; j <= n; j++) { const o = (j + 0.5) * PITCH * dir; if (axis === 'q' && j + 0.5 === CANAL) continue; if (ringOf(...toWorld(...(axis === 'p' ? [o * dir, off] : [off, o * dir])), RING + 0.5) < 1) continue; if (t1 !== null) { const c = at(o); let k = W.n - 1; while (k > 0 && hypot(W.x[k] - c[0], W.z[k] - c[1]) > 0.3) k--; if (k > 0) way.stops.push({ s: k * 0.25 - STREET / 2 - 0.72, axis }); } else way.stops.push({ s: o + E - STREET / 2 - 0.72, axis }); }
      W.stops = way.stops.filter(q => q.s > 1).sort((a, b) => a.s - b.s); W.axis = axis; out.push(W);
    }
  }
  return out;
}
/** 0 red, 1 amber, 2 green, for the streets that run along `axis`. */
export const signal = (axis, t) => { const k = ((t + (axis === 'p' ? 0 : 8)) % 16 + 16) % 16; return k < 6 ? 2 : k < 7.2 ? 1 : 0; };
export const roadY = (x, z) => { const q = ringOf(x, z, RING); return q < 1 ? KERB + 0.01 : q < 1.05 ? mix(KERB + 0.01, 0.014, (q - 1) / 0.05) : 0.014; };

/** Round a block's pavement. */
export function walkRound({ x, z, w, d, off }) { const o = box2(w, d, 0.5, 4), c = cos(TURN), s = sin(TURN); return new Way(o.map(([a, b]) => [x + c * a + s * (b + off), z - s * a + c * (b + off)]), true); }
export const canalWay = side => new Way([toWorld(-70, CANAL * PITCH + side * 0.72), toWorld(70, CANAL * PITCH + side * 0.72)]);
export const railWay = () => { const w = new Way([toWorld(-75, RAIL * PITCH), toWorld(75, RAIL * PITCH)]); w.y = DECK + 0.02; return w; };

/** True where a car may be set down: not in the middle of a crossing. */
export const clearOf = (way, s, len = 1) => !way.stops.some(q => !q.ring && s + len / 2 > q.s && s - len / 2 < q.s + STREET + 1.44);

/** One step of the traffic. cars: { way, s, v, len, id, hurry }. */
export function drive(cars, t, dt, slow = 1) {
  for (const c of cars) { const [x, z, a] = c.way.at(c.s); c.x = x; c.z = z; c.a = a; c.fx = cos(a); c.fz = -sin(a); }
  for (const c of cars) {
    let gap = 9; const top = c.top * slow * (c.hurry > 0 ? 1.8 : 1);
    for (const o of cars) {
      if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z; if (abs(dx) > 4 || abs(dz) > 4) continue; const f = dx * c.fx + dz * c.fz, l = abs(dx * -c.fz + dz * c.fx), same = c.fx * o.fx + c.fz * o.fz;
      if (f <= 0 || f > 4 || (same < -0.4)) continue; const wide = same > 0.8 ? 0.42 : 0.42 + (1 - same) * 0.5; if (l > wide) continue; if (c.id < o.id && c.wait > (same < 0.8 ? 3.5 : 1.2) && dx * o.fx + dz * o.fz < 0) continue; gap = min(gap, f - (c.len + o.len) / 2 * (same > 0.6 ? 1 : 0.8) - 0.28);
    }
    for (const q of c.way.stops) { const d = q.s - (c.s + c.len / 2); if (d < -0.25 || d > 5) continue; if (q.ring) { const g = c.way.at(q.s + 2.6); if (cars.some(o => o !== c && ringOf(o.x, o.z, RING) < 1 && hypot(o.x - g[0], o.z - g[1]) < 2.6 + o.len * 0.6)) gap = min(gap, d); } else { const l = signal(q.axis, t), box = STREET + 1.5; if (l === 0 || (l === 1 && d > 0.8) || (d > -0.1 && c.wait < 20 && cars.some(o => o !== c && o.way === c.way && o.s > q.s && o.s - o.len / 2 < q.s + box + c.len && o.v < 0.5))) gap = min(gap, max(0, d)); } break; }
    if (c.halt?.()) gap = 0; const want = gap <= 0.02 ? 0 : min(top, Math.sqrt(max(0, gap) * 5.5)); c.v += clamp(want - c.v, -9 * dt, 2.6 * dt); if (c.v < 0.03 && want === 0) c.v = 0; c.wait = c.v < 0.1 ? (c.wait || 0) + dt : 0; if (c.hurry > 0) c.hurry -= dt; c.s += c.v * dt; if (c.s > c.way.len) { if (cars.some(o => o !== c && o.way === c.way && o.s < 2.6)) { c.s = c.way.len; continue; } c.s = 0; c.v = top; c.again = true; }
  }
}
export const shades = year => ({ gay: year.gay.map(rgb), trees: year.trees.map(rgb), bloom: year.bloom.map(rgb) });
