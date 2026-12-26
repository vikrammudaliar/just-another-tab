// The town plan. A square lies in the middle, where the time is; a ring road runs round it, eight streets come to the
// ring, a railway crosses behind on its viaduct and a canal in front. Everything that is built is white (or, by night,
// black); only what people go outdoors for has colour: water, grass, courts, awnings, flowers. The nearest blocks are
// planned by hand, the rest by chance from a fixed seed, so it is always the same town, as far out as the window shows.
//
// plan() needs no screen: it returns the triangles of all that stands still, and lists of the rest (trees, lamps,
// water, walks, courts), which engine.js brings to life.

import { MAT, Shape, TAU, blob, box2, clamp, mix, oval, rgb, rngOf } from './shapes.js';

const { sin, cos, abs, max, min, hypot, PI, floor } = Math;
export const TURN = 0.733, PITCH = 11, STREET = 2.6, BLOCK = PITCH - STREET, KERB = 0.06, DECK = 2.35;   // 42 degrees
export const SQUARE = [12.9, 9.3], RING = 2.5;   // the square's half width and depth, and the road round it
export const CANAL = 1.5, RAIL = -1.5;           // the street lines (in blocks) that are water, and under the railway
const C = cos(TURN), S = sin(TURN);
export const toWorld = (p, q) => [p * C + q * S, -p * S + q * C];
export const toGrid = (x, z) => [x * C - z * S, x * S + z * C];
/** How far outside the square's edge a place is: 1 on the edge. */
export const ringOf = (x, z, d = 0) => hypot(x / (SQUARE[0] + d), z / (SQUARE[1] + d));

/* ---------- the colours of the year ---------- */

// trees: the crowns' colours; bloom: flower beds; court, track: the playing fields; gay: awnings, parasols, a few cars
const Y = {
  winter: { grass: '#b9d8cf', trees: ['#1f7a5c', '#2b8f6a', '#e9eef0', '#176650'], bloom: ['#ff3b4e', '#ffffff'], court: '#ff4d4d', track: '#e2384c', gay: ['#ff3b4e', '#12a37a', '#ffc531', '#2f7bff'], fall: null, snow: 0.42, ice: 1 },
  plum: { grass: '#8fd08a', trees: ['#e0408f', '#f06bb0', '#4fae6d', '#ffd3e6'], bloom: ['#ff4fa0', '#ffd23f'], court: '#ff5a7a', track: '#c93b86', gay: ['#ff4fa0', '#8a5cff', '#ffc531', '#13b8b0'], fall: '#f58fc4' },
  sakura: { grass: '#8edc6a', trees: ['#ffa6c9', '#ff8dbb', '#ffc4da', '#6fcf6a'], bloom: ['#ff7ab0', '#ffe14d', '#ffffff'], court: '#ff7f6b', track: '#ff6f91', gay: ['#ff7ab0', '#3fb8ff', '#ffd23f', '#6fdc6a'], fall: '#ffbfd8' },
  summer: { grass: '#7ed321', trees: ['#3fae2a', '#5cc92f', '#1f8f4a', '#8fe03a'], bloom: ['#ff5a5f', '#ffd21f', '#ff8ad0'], court: '#ff7a1a', track: '#ff5533', gay: ['#ff4f3f', '#ffc400', '#1f8fff', '#ff6fb5'], fall: null },
  autumn: { grass: '#b9c93a', trees: ['#ff7a1a', '#f04e23', '#ffb000', '#d8342a'], bloom: ['#ffb000', '#e8432e'], court: '#ff6a2a', track: '#c9402c', gay: ['#ff6a1a', '#ffb800', '#1f9e94', '#d8342a'], fall: '#ff8a1f' },
  cool: { grass: '#8fd44a', trees: ['#2f9e4a', '#58b83a', '#1f8060', '#ffb11a'], bloom: ['#ff9a00', '#ffc400', '#ff4f7a'], court: '#ff6a3a', track: '#e8503a', gay: ['#ff8a00', '#e8308a', '#1fa5ff', '#ffd000'], fall: null },
  spring: { grass: '#8fd93a', trees: ['#ff4f1f', '#ff7a2a', '#5cc238', '#ff4fa8'], bloom: ['#ff2f92', '#ffd000', '#8a4dff'], court: '#ff4f8a', track: '#a04dff', gay: ['#ff2f92', '#ffc800', '#1fc0ff', '#7bd92f'], fall: '#ff5a2a' },
  hot: { grass: '#b4d83a', trees: ['#ff3b1f', '#ffc21a', '#4fae2f', '#ff5a2a'], bloom: ['#ffb400', '#ff4f3f'], court: '#ff8a1a', track: '#ff5a2a', gay: ['#ff4a2a', '#ffc400', '#12b5c9', '#ff7fb0'], fall: '#ff4a22' },
  monsoon: { grass: '#2fc24a', trees: ['#0f9a4a', '#22b455', '#0b7a4a', '#6fd63a'], bloom: ['#ff4fa0', '#ffffff', '#ffd21f'], court: '#ff6a4a', track: '#e84f5a', gay: ['#ffd000', '#ff3f7f', '#1fa0ff', '#ff7a1a'], fall: null },
  postmonsoon: { grass: '#7fcf3a', trees: ['#2fa84a', '#ffb11a', '#1f8f4f', '#7ac93a'], bloom: ['#ff9500', '#ffbe00', '#c23bff'], court: '#ff7a2a', track: '#d8437a', gay: ['#ff9500', '#c23bff', '#ff3f6f', '#ffd000'], fall: '#ffb52a' },
};
export const YEAR = Object.fromEntries(Object.entries(Y).map(([k, y]) => [k, { snow: 0, ice: 0, ...y }]));
export const WATER = '#08b8d8';

/* ---------- what is built ---------- */

const WHITE = [0.8, 0.8, 0.8], PALE = [0.68, 0.69, 0.71], GREY = [0.5, 0.52, 0.56], DARK = [0.24, 0.25, 0.28], ROAD = [0.33, 0.34, 0.37], GLASS = [0.42, 0.46, 0.53];

/** One lot at a time: `s` is drawn with the lot's middle as origin, +z and -x being the sides you see. */
class Builder {
  constructor(s, out, year, r) { this.s = s; this.out = out; this.y = year; this.r = r; }
  pick(a) { return a[floor(this.r() * a.length)]; }
  world(x, z) { const [c, s, X, , Z] = this.s.m; return [X + c * x + s * z, Z - s * x + c * z]; }
  glow(x, z, r, c, k = 1) { const [X, Z] = this.world(x, z); this.out.glows.push({ x: X, z: Z, r, c: typeof c === 'string' ? c : '#ffffff', k }); }
  tint(x, z, w, d, c) { const [X, Z] = this.world(x, z); this.out.tints.push({ x: X, z: Z, w, d, c }); }
  tree(x, z, size = 1, kind = null) { const [X, Z] = this.world(x, z), r = this.r, k = kind ?? (r() < 0.3 ? 'cone' : r() < 0.75 ? 'ball' : 'puffs'); this.out.trees.push({ x: X, z: Z, y: this.s.m[3], s: size * (0.8 + r() * 0.45), k, c: this.pick(this.y.trees), ph: r() * TAU }); }
  // windows on the two sides you see: `face` 'z' or 'x'
  windows(face, at, mid, wide, y0, y1, cols, rows, fw = 0.6, fh = 0.55) {
    const { s, r } = this, cw = wide / cols, rh = (y1 - y0) / rows, w = cw * fw / 2, h = rh * fh / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = mid - wide / 2 + (i + 0.5) * cw, y = y0 + (j + 0.5) * rh; s.ink(GLASS, MAT.window, 0.02 + r() * 0.96);
      if (face === 'z') s.quad([a - w, y - h, at + 0.012], [a + w, y - h, at + 0.012], [a + w, y + h, at + 0.012], [a - w, y + h, at + 0.012], [0, 0, 1]); else s.quad([at - 0.012, y - h, a - w], [at - 0.012, y - h, a + w], [at - 0.012, y + h, a + w], [at - 0.012, y + h, a - w], [-1, 0, 0]);
    }
  }
  sides(x, z, w, d, y0, y1, step = 0.55, fw, fh) { const rows = max(1, Math.round((y1 - y0) / step)); this.windows('z', z + d / 2, x, w * 0.88, y0, y1, max(1, Math.round(w / step)), rows, fw, fh); this.windows('x', x - w / 2, z, d * 0.88, y0, y1, max(1, Math.round(d / step)), rows, fw, fh); }
  door(face, at, mid, w = 0.34, h = 0.5) { const s = this.s; s.ink(DARK, MAT.clay); if (face === 'z') s.cube(mid, 0, at, w, h, 0.05); else s.cube(at, 0, mid, 0.05, h, w); }
  solid(x, z, w, d, h) { const [X, Z] = this.world(x, z); this.out.solids.push({ x: X, z: Z, w, d, h }); }
  // what stands on a flat roof
  roof(x, y, z, w, d) {
    const { s, r } = this, k = r(); s.ink(PALE);
    if (min(w, d) < 1) return;
    for (const [a, b, c, e] of [[0, d / 2 - 0.05, w, 0.09], [0, -d / 2 + 0.05, w, 0.09], [w / 2 - 0.05, 0, 0.09, d], [-w / 2 + 0.05, 0, 0.09, d]]) s.ink(WHITE).cube(x + a, y, z + b, c, 0.1, e);
    if (k < 0.16 && min(w, d) > 1.7) { s.ink(WATER, MAT.water, 0.9).slab(x, z, w * 0.62, d * 0.5, y + 0.06); s.ink(WHITE).cube(x, y, z + d * 0.28, w * 0.66, 0.09, 0.07).cube(x - w * 0.33, y, z, 0.07, 0.09, d * 0.56); }
    else if (k < 0.36) { s.ink(this.y.grass, MAT.grass).slab(x, z, w * 0.8, d * 0.8, y + 0.05); for (let i = 0; i < 4; i++) s.ink(this.pick(this.y.trees), MAT.grass).ball(x + (r() - 0.5) * w * 0.6, y + 0.18, z + (r() - 0.5) * d * 0.6, 0.17 + r() * 0.1, undefined, 8, 5); }
    else if (k < 0.46 && min(w, d) > 1.7) { s.ink(this.pick(this.y.gay)).flat(oval(0.62, 0.62, 24), y + 0.04, x, z); s.ink(WHITE).flat(oval(0.5, 0.5, 24), y + 0.05, x, z); s.ink(DARK).slab(x - 0.14, z, 0.08, 0.5, y + 0.06).slab(x + 0.14, z, 0.08, 0.5, y + 0.06).slab(x, z, 0.24, 0.08, y + 0.06); }
    else { s.ink(PALE).box(x + w * 0.16, y, z - d * 0.12, w * 0.34, 0.34, d * 0.34); for (let i = 0; i < 3; i++) s.ink(GREY).cube(x - w * 0.24 + i * 0.3, y, z + d * 0.2, 0.2, 0.14, 0.2); if (k > 0.8) s.ink(PALE).rod([x - w * 0.2, y, z - d * 0.2], [x - w * 0.2, y + 0.9, z - d * 0.2], 0.018, 4); }
  }

  tower(w, d, h) {
    const { s, r } = this, k = r(), floor0 = 0.62; w = min(w, 3.4); d = min(d, 3.4); this.solid(0, 0, w, d, h); this.glow(0, d / 2 + 0.4, 2.4, '#ffc98a', 0.55); this.glow(-w / 2 - 0.4, 0, 2.4, '#ffc98a', 0.45);
    s.ink(WHITE);
    if (k < 0.2 && h > 3) {   // a round one, its floors like stacked plates
      const R = min(w, d) / 2 * 0.94, n = floor((h - floor0) / 0.46); s.ink(GLASS, MAT.window, 0.5); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU; for (let j = 0; j < n; j++) { s.ink(GLASS, MAT.window, 0.02 + r() * 0.96); const y = floor0 + j * 0.46, q = (g, Y) => [cos(g) * R * 0.88, Y, sin(g) * R * 0.88]; s.quad(q(a, y), q(b, y), q(b, y + 0.46), q(a, y + 0.46), [cos(a), 0, sin(a)], [cos(b), 0, sin(b)], [cos(b), 0, sin(b)], [cos(a), 0, sin(a)]); } }
      for (let j = 0; j <= n; j++) s.ink(WHITE).prism(oval(R, R, 20), floor0 + j * 0.46 - 0.12, floor0 + j * 0.46 + 0.08, 0.05); s.ink(WHITE).prism(oval(R * 0.92, R * 0.92, 20), 0, floor0, 0.02); s.ink(WHITE).lathe(0, floor0 + n * 0.46 + 0.08, 0, [[R * 0.7, 0], [R * 0.66, 0.24], [R * 0.4, 0.46], [0.001, 0.55]], 16);
    } else if (k < 0.45 && h > 3.4) {   // stepped back as it rises
      let y = 0, W = w, D = d; for (const q of [0.45, 0.33, 0.22]) { const t = h * q; s.ink(WHITE).box(0, y, 0, W, t, D, 0.08); this.sides(0, 0, W, D, y + (y ? 0.12 : floor0), y + t - 0.12, 0.5, 0.56, 0.6); y += t; W *= 0.74; D *= 0.74; } s.ink(PALE).lathe(0, y, 0, [[W * 0.3, 0], [W * 0.2, 0.5], [0.02, 0.62], [0.012, 1.4]], 8);
    } else if (k < 0.62) {   // ribs from the pavement to the sky
      s.ink(WHITE).box(0, 0, 0, w, h, d, 0.06); const n = Math.round(w / 0.36), m = Math.round(d / 0.36), rows = max(1, floor((h - floor0) / 0.5)); this.windows('z', d / 2, 0, w * 0.94, floor0, h - 0.2, n, rows, 0.52, 0.86); this.windows('x', -w / 2, 0, d * 0.94, floor0, h - 0.2, m, rows, 0.52, 0.86); this.roof(0, h, 0, w, d);
    } else if (k < 0.8) {   // long bands of glass
      s.ink(WHITE).box(0, 0, 0, w, h, d, 0.22, 0.05); const rows = max(1, floor((h - floor0) / 0.52)); this.windows('z', d / 2, 0, w * 0.82, floor0, h - 0.16, 3, rows, 0.97, 0.5); this.windows('x', -w / 2, 0, d * 0.82, floor0, h - 0.16, 3, rows, 0.97, 0.5); this.roof(0, h, 0, w * 0.96, d * 0.96);
    } else {   // two slabs, one taller
      s.ink(WHITE).box(-w * 0.17, 0, 0, w * 0.62, h * 0.78, d, 0.06); s.box(w * 0.24, 0, -d * 0.1, w * 0.5, h, d * 0.78, 0.06); this.sides(-w * 0.17, 0, w * 0.62, d, floor0, h * 0.78 - 0.12); this.sides(w * 0.24, -d * 0.1, w * 0.5, d * 0.78, h * 0.78 + 0.1, h - 0.1, 0.5); this.roof(-w * 0.17, h * 0.78, 0, w * 0.6, d);
    }
    this.door('z', d / 2, 0, 0.6, 0.42); s.ink(GLASS, MAT.window, 0.96).quad([-w * 0.4, 0.08, d / 2 + 0.015], [-0.4, 0.08, d / 2 + 0.015], [-0.4, 0.46, d / 2 + 0.015], [-w * 0.4, 0.46, d / 2 + 0.015], [0, 0, 1]);
  }
  flats(w, d, h) {   // flats with balconies
    const { s, r } = this; w = min(w, 3.6); d = min(d, 3.0); this.solid(0, 0, w, d, h); s.ink(WHITE).box(0, 0, 0, w, h, d, 0.05); const rows = max(1, floor(h / 0.62)); this.sides(0, 0, w, d, 0.12, h - 0.1, 0.62, 0.5, 0.52);
    for (let j = 1; j < rows; j++) for (let i = 0; i < 3; i++) if (r() < 0.7) { const x = (i - 1) * w * 0.3, y = j * h / rows; s.ink(PALE).cube(x, y, d / 2 + 0.13, w * 0.24, 0.045, 0.26); s.ink(WHITE).cube(x, y + 0.04, d / 2 + 0.25, w * 0.24, 0.16, 0.025); if (r() < 0.35) s.ink(this.pick(this.y.trees), MAT.grass).ball(x + (r() - 0.5) * 0.3, y + 0.17, d / 2 + 0.17, 0.09, undefined, 6, 4); }
    this.roof(0, h, 0, w, d); this.door('x', -w / 2, 0); this.glow(-w / 2 - 0.4, 0, 2, '#ffc98a', 0.4);
  }
  house(w, d) {
    const { s, r } = this, garden = max(w, d) > 3; s.ink(this.y.grass, MAT.grass).box(0, 0, 0, w, 0.05, d, 0.12, 0.02); this.tint(0, 0, w, d, this.y.grass);
    const hw = min(2, w * 0.56), hd = min(1.5, d * 0.45), h = 0.72 + (r() < 0.35 ? 0.5 : 0), x = -w / 2 + hw / 2 + 0.3, z = -d / 2 + hd / 2 + 0.35, turn = r() < 0.5; this.solid(x, z, hw, hd, h + 0.6);
    s.ink(WHITE).box(x, 0, z, hw, h, hd, 0.02, 0); if (turn) { s.gableWall(x - hw / 2, h, z, 0.58, hd, -1).gableWall(x + hw / 2, h, z, 0.58, hd, 1); s.ink(PALE).gable(x, h, z, hw, 0.58, hd); } else s.at(x, h, z, PI / 2, () => { s.ink(WHITE).gableWall(-hd / 2, 0, 0, 0.62, hw, -1).gableWall(hd / 2, 0, 0, 0.62, hw, 1); s.ink(PALE).gable(0, 0, 0, hd, 0.62, hw); });
    s.ink(WHITE).cube(x + hw * 0.28, h + 0.2, z - hd * 0.2, 0.16, 0.6, 0.16); this.windows('z', z + hd / 2, x - hw * 0.16, hw * 0.6, 0.16, h - 0.06, 2, h > 1 ? 2 : 1, 0.5, 0.62); this.windows('x', x - hw / 2, z, hd * 0.8, 0.16, h - 0.06, 2, h > 1 ? 2 : 1, 0.42, 0.62); s.ink(this.pick(this.y.gay)).cube(x + hw * 0.32, 0.04, z + hd / 2, 0.24, 0.48, 0.05); this.glow(x, z + hd / 2 + 0.3, 1.6, '#ffbf78', 0.5);
    if (garden && r() < 0.72) { const pw = min(1.7, w * 0.46), pd = min(1.05, d * 0.27); this.pool(w / 2 - pw / 2 - 0.4, d / 2 - pd / 2 - 0.36, pw, pd, 0.05); } else for (let i = 0; i < 3; i++) s.ink(this.pick(this.y.bloom), MAT.grass).ball(w * 0.1 + i * 0.32, 0.1, d * 0.3, 0.12, undefined, 7, 4);
    this.tree(w / 2 - 0.45, -d / 2 + 0.5, 0.72); if (r() < 0.6) this.tree(-w / 2 + 0.45, d / 2 - 0.45, 0.6);
    for (let i = -4; i <= 4; i++) { s.ink(WHITE).cube(i / 9 * w, 0.04, d / 2 - 0.04, 0.05, 0.17, 0.04); s.cube(-w / 2 + 0.04, 0.04, i / 9 * d, 0.04, 0.17, 0.05); } s.cube(0, 0.13, d / 2 - 0.04, w, 0.03, 0.025).cube(-w / 2 + 0.04, 0.13, 0, 0.025, 0.03, d);
  }
  pool(x, z, w, d, y = 0, lanes = 0) {
    const { s } = this, [X, Z] = this.world(x, z); s.ink(WHITE).cube(x, y - 0.03, z + d / 2 + 0.09, w + 0.36, 0.09, 0.18).cube(x, y - 0.03, z - d / 2 - 0.09, w + 0.36, 0.09, 0.18).cube(x - w / 2 - 0.09, y - 0.03, z, 0.18, 0.09, d).cube(x + w / 2 + 0.09, y - 0.03, z, 0.18, 0.09, d);
    s.ink(WATER, MAT.water, 0.9).slab(x, z, w, d, y + 0.02); for (let i = 1; i < lanes; i++) for (let k = 0; k < 22; k++) s.ink(k % 2 ? this.y.gay[0] : [0.9, 0.9, 0.9]).cube(x - w / 2 + (k + 0.5) * w / 22, y + 0.02, z - d / 2 + i * d / lanes, w / 22, 0.035, 0.035);
    this.glow(x, z, max(w, d) * 0.95 + 0.7, '#18d8ff', 1); this.tint(x, z, w, d, WATER); this.out.pools.push({ x: X, z: Z, y: this.s.m[3] + y + 0.02, w, d, lanes });
  }
  shop(w, d) {
    const { s, r } = this, h = 0.95 + r() * 0.5, g = this.pick(this.y.gay); w = min(w, 3.6); d = min(d, 2.8); this.solid(0, 0, w, d, h); s.ink(WHITE).box(0, 0, 0, w, h, d, 0.06); this.roof(0, h, 0, w, d);
    s.ink(GLASS, MAT.window, 0.97).quad([-w * 0.42, 0.1, d / 2 + 0.015], [w * 0.16, 0.1, d / 2 + 0.015], [w * 0.16, 0.56, d / 2 + 0.015], [-w * 0.42, 0.56, d / 2 + 0.015], [0, 0, 1]); s.quad([-w / 2 - 0.015, 0.1, -d * 0.36], [-w / 2 - 0.015, 0.1, d * 0.36], [-w / 2 - 0.015, 0.56, d * 0.36], [-w / 2 - 0.015, 0.56, -d * 0.36], [-1, 0, 0]); this.door('z', d / 2, w * 0.32);
    const n = 9, strip = (a, b, c, e, m) => s.quad(a, b, c, e, m); for (let i = 0; i < n; i++) { const a = -w * 0.46 + i * w * 0.92 / n, b = a + w * 0.92 / n; s.ink(i % 2 ? [0.9, 0.9, 0.9] : g); strip([a, 0.8, d / 2], [b, 0.8, d / 2], [b, 0.62, d / 2 + 0.42], [a, 0.62, d / 2 + 0.42], [0, 0.92, 0.39]); strip([a, 0.62, d / 2 + 0.42], [b, 0.62, d / 2 + 0.42], [b, 0.53, d / 2 + 0.42], [a, 0.53, d / 2 + 0.42], [0, 0, 1]); const p = -d * 0.4 + i * d * 0.8 / n, q = p + d * 0.8 / n; s.ink(i % 2 ? [0.9, 0.9, 0.9] : g); strip([-w / 2, 0.8, p], [-w / 2, 0.8, q], [-w / 2 - 0.42, 0.62, q], [-w / 2 - 0.42, 0.62, p], [-0.39, 0.92, 0]); strip([-w / 2 - 0.42, 0.62, p], [-w / 2 - 0.42, 0.62, q], [-w / 2 - 0.42, 0.53, q], [-w / 2 - 0.42, 0.53, p], [-1, 0, 0]); }
    this.glow(0, d / 2 + 0.5, 2.6, '#ffb765', 0.9); this.glow(-w / 2 - 0.5, 0, 2.4, '#ffb765', 0.8); for (let i = 0; i < 2; i++) this.parasol(-w * 0.3 + i * w * 0.5, d / 2 + 1.0, this.pick(this.y.gay));
  }
  parasol(x, z, c, y = 0) { const s = this.s; s.ink(WHITE).rod([x, y, z], [x, y + 0.56, z], 0.018, 4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; s.ink(i % 2 ? [0.9, 0.9, 0.9] : c); for (const [X, Y, Z] of [[0, 0.66, 0], [cos(a) * 0.36, 0.5, sin(a) * 0.36], [cos(b) * 0.36, 0.5, sin(b) * 0.36]]) s.p(x + X, y + Y, z + Z, cos(a) * 0.5, 0.86, sin(a) * 0.5); } s.ink(WHITE).prism(oval(0.13, 0.13, 8), y, y + 0.2, 0.01, x + 0.02, z + 0.02); }
  lounger(x, z, c, a = 0, y = 0) { this.s.at(x, y, z, a, s => { s.ink(WHITE).cube(0, 0.04, 0, 0.22, 0.05, 0.46); s.ink(c).cube(0, 0.09, 0.05, 0.17, 0.02, 0.32); s.quad([-0.1, 0.09, -0.16], [0.1, 0.09, -0.16], [0.1, 0.26, -0.3], [-0.1, 0.26, -0.3], [0, 0.7, 0.7]); }); }
  bench(x, z, a = 0) { this.s.at(x, 0, z, a, s => { s.ink('#e0a050').cube(0, 0.1, 0, 0.5, 0.035, 0.14).cube(0, 0.15, -0.08, 0.5, 0.12, 0.03); s.ink(GREY).cube(-0.2, 0, 0, 0.04, 0.1, 0.12).cube(0.2, 0, 0, 0.04, 0.1, 0.12); }); }
  lamp(x, z) { const s = this.s, [X, Z] = this.world(x, z); if (ringOf(X, Z) < 0.97) return; s.ink(PALE).rod([x, 0, z], [x, 0.98, z], 0.02, 5); s.ink('#ffd9a0', MAT.lamp, 1).ball(x, 1.02, z, 0.075, undefined, 7, 5); this.glow(x, z, 2.3, '#ffb866', 0.62); }

  park(w, d) {
    const { s, r } = this, y = 0.05; s.ink(this.y.grass, MAT.grass).box(0, 0, 0, w, y, d, 0.5, 0.02); this.tint(0, 0, w, d, this.y.grass); this.glow(0, 0, w * 0.6, '#7dff7a', 0.12);
    const seed = r() * 9, R = w * 0.27, Rz = d * 0.25, px = w * 0.06, pz = d * 0.08; s.ink([0.86, 0.84, 0.8], MAT.paving).flat(blob(R + 0.42, Rz + 0.42, seed), y + 0.012, px, pz); s.ink([0.75, 0.75, 0.75]).flat(blob(R + 0.1, Rz + 0.1, seed), y + 0.02, px, pz); s.ink('#0ab4cc', MAT.water, 0.4).flat(blob(R, Rz, seed), y + 0.03, px, pz);
    const [X, Z] = this.world(px, pz); this.out.ponds.push({ x: X, z: Z, rx: R, rz: Rz, seed, y: y + 0.03 + this.s.m[3] }); this.glow(px, pz, R * 1.7, '#18c8e8', 0.7); this.tint(px, pz, R * 1.7, Rz * 1.7, WATER);
    for (const [a, b, c, e] of [[-w / 2, -d * 0.36, px - R, pz - Rz * 0.7], [w / 2, d * 0.4, px + R * 0.8, pz + Rz * 0.9], [-w * 0.38, d / 2, px - R * 0.8, pz + Rz * 0.8]]) for (let i = 0; i < 9; i++) { const t = i / 8, k = sin(t * PI) * 0.4; s.ink([0.84, 0.82, 0.78], MAT.paving).flat(oval(0.27, 0.2, 9), y + 0.012 + i * 1e-4, mix(a, c, t) + k, mix(b, e, t) - k * 0.5); }
    // a little arched bridge
    for (let i = 0; i < 7; i++) { const t = i / 6 - 0.5, h = 0.34 * (1 - 4 * t * t); s.ink(this.y.court).cube(px + t * R * 2.25, y + h, pz - Rz * 0.1, R * 0.42, 0.05, 0.42); s.cube(px + t * R * 2.25, y + h, pz - Rz * 0.1 + 0.2, 0.05, 0.28, 0.04).cube(px + t * R * 2.25, y + h, pz - Rz * 0.1 - 0.2, 0.05, 0.28, 0.04); }
    for (let i = 0; i < 22; i++) { const g = r() * TAU, k = 0.36 + r() * 0.12, x = clamp(cos(g) * w * k * 1.35, -w * 0.45, w * 0.45), z = clamp(sin(g) * d * k * 1.35, -d * 0.45, d * 0.45); if (hypot((x - px) / (R + 0.7), (z - pz) / (Rz + 0.7)) > 1) this.tree(x, z, z > d * 0.2 ? 0.75 : 1); }
    for (let i = 0; i < 12; i++) { const g = i / 12 * TAU + 0.2, c = this.pick(this.y.bloom); s.ink(c, MAT.grass).ball(px + cos(g) * (R + 0.85), y + 0.05, pz + sin(g) * (Rz + 0.85), 0.11, undefined, 6, 4); }
    this.bench(px - R - 0.7, pz + 0.5, PI / 2); this.bench(px + 0.6, pz + Rz + 0.75); for (const [a, b] of [[-0.4, -0.2], [0.42, 0.05], [-0.1, 0.44]]) this.lamp(a * w, b * d);
  }
  basket(w, d) {
    const { s } = this, c = this.y.court, W = min(w, 5.6) - 0.3, D = min(d, 3.4) - 0.3; s.ink(c, MAT.paving, 0.8).box(0, 0, 0, W, 0.05, D, 0.06, 0.01); this.tint(0, 0, W, D, c); this.glow(0, 0, W * 0.7, c, 0.7); const l = (x, z, a, b) => s.ink([0.95, 0.95, 0.95]).slab(x, z, a, b, 0.062);
    for (const [x, z, a, b] of [[0, D * 0.44, W * 0.92, 0.05], [0, -D * 0.44, W * 0.92, 0.05], [W * 0.46, 0, 0.05, D * 0.88], [-W * 0.46, 0, 0.05, D * 0.88], [0, 0, 0.05, D * 0.88]]) l(x, z, a, b); this.arc(0, 0, 0.5, 0, TAU); this.arc(W * 0.46, 0, 1.1, PI / 2, PI * 1.5); this.arc(-W * 0.46, 0, 1.1, -PI / 2, PI / 2);
    for (const k of [-1, 1]) { s.ink('#1c4fd8', MAT.paving, 0.8).slab(k * W * 0.37, 0, W * 0.17, 0.9, 0.058); const x = k * W * 0.49; s.ink(GREY).rod([x, 0, 0], [x, 0.85, 0], 0.025, 5); s.ink(WHITE).cube(x - k * 0.08, 0.72, 0, 0.04, 0.34, 0.5); s.ink(c).lathe(x - k * 0.24, 0.76, 0, [[0.11, 0], [0.12, 0.02]], 10); }
    const [x, z] = this.world(0, 0); this.out.games.push({ kind: 'basket', x, z, w: W * 0.8, d: D * 0.7, y: this.s.m[3] + 0.06 }); this.lamp(-W / 2 - 0.05, D / 2 + 0.1); this.lamp(W / 2, -D / 2 - 0.1);
  }
  arc(x, z, R, a, b, w = 0.05, y = 0.063) { const s = this.s, n = 22; s.ink([0.95, 0.95, 0.95]); for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), P = (g, r) => [x + cos(g) * r, y, z + sin(g) * r]; s.quad(P(p, R), P(q, R), P(q, R + w), P(p, R + w), [0, 1, 0]); } }
  tennis(w, d) { const { s } = this, W = min(w, 4.4) - 0.3, D = min(d, 2.6) - 0.3; s.ink('#12a58c', MAT.paving, 0.8).box(0, 0, 0, W, 0.05, D, 0.06, 0.01); this.tint(0, 0, W, D, '#12a58c'); s.ink('#1f6fe8', MAT.paving, 0.8).slab(0, 0, W * 0.78, D * 0.7, 0.058); this.glow(0, 0, W * 0.6, '#2ff0c8', 0.55); s.ink([0.95, 0.95, 0.95]); for (const [x, z, a, b] of [[0, D * 0.35, W * 0.78, 0.045], [0, -D * 0.35, W * 0.78, 0.045], [W * 0.39, 0, 0.045, D * 0.7], [-W * 0.39, 0, 0.045, D * 0.7], [0, 0, W * 0.42, 0.045], [W * 0.21, 0, 0.045, D * 0.54], [-W * 0.21, 0, 0.045, D * 0.54], [0, D * 0.27, W * 0.78, 0.045], [0, -D * 0.27, W * 0.78, 0.045]]) s.slab(x, z, a, b, 0.064); s.ink(WHITE).cube(0, 0.05, 0, 0.03, 0.2, D * 0.8); const [x, z] = this.world(0, 0); this.out.games.push({ kind: 'tennis', x, z, w: W * 0.8, d: D * 0.5, y: this.s.m[3] + 0.06 }); }
  football(w, d) {
    const { s } = this, track = this.y.track, grass = '#5fd02a', n = 8; s.ink(track, MAT.paving, 0.8).prism(box2(w - 0.2, d - 0.2, d * 0.32, 8), 0, 0.05, 0.01); for (const k of [0.28, 0.56]) { const o = box2(w - 0.2 - k, d - 0.2 - k, d * 0.32 - k / 2, 8), i = box2(w - 0.26 - k, d - 0.26 - k, d * 0.32 - k / 2, 8); s.ink([0.95, 0.95, 0.95]); o.forEach((a, j) => { const b = o[(j + 1) % o.length], c = i[(j + 1) % i.length], e = i[j]; s.quad([a[0], 0.056, a[1]], [b[0], 0.056, b[1]], [c[0], 0.056, c[1]], [e[0], 0.056, e[1]], [0, 1, 0]); }); }
    const W = w - 1.5, D = d - 1.5; for (let i = 0; i < n; i++) { s.ink(i % 2 ? grass : '#48b81e', MAT.paving, 0.6).slab((i + 0.5) / n * W - W / 2, 0, W / n, D, 0.062); } this.tint(0, 0, w, d, grass); this.glow(0, 0, w * 0.6, '#8dff5a', 0.5); s.ink([0.95, 0.95, 0.95]); const l = (x, z, a, b) => s.slab(x, z, a, b, 0.068); l(0, 0, 0.05, D * 0.92); l(0, D * 0.46, W * 0.94, 0.05); l(0, -D * 0.46, W * 0.94, 0.05); l(W * 0.47, 0, 0.05, D * 0.92); l(-W * 0.47, 0, 0.05, D * 0.92); this.arc(0, 0, 0.7, 0, TAU, 0.05, 0.069);
    for (const k of [-1, 1]) { s.ink([0.95, 0.95, 0.95]); l(k * W * 0.37, 0, 0.05, D * 0.5); l(k * W * 0.42, D * 0.25, W * 0.1, 0.05); l(k * W * 0.42, -D * 0.25, W * 0.1, 0.05); const x = k * W * 0.475; s.rod([x, 0, -0.45], [x, 0.36, -0.45], 0.02, 4).rod([x, 0, 0.45], [x, 0.36, 0.45], 0.02, 4).rod([x, 0.36, -0.45], [x, 0.36, 0.45], 0.02, 4); for (const j of [-1, 1]) { const a = k * (w / 2 + 0.02), b = j * (d / 2 + 0.02); s.ink(PALE).rod([a, 0, b], [a, 2.1, b], 0.03, 5); s.ink('#fff6e0', MAT.lamp, 1).cube(a, 2.1, b, 0.4, 0.2, 0.08); } }
    const [x, z] = this.world(0, 0); this.out.games.push({ kind: 'football', x, z, w: W * 0.86, d: D * 0.84, y: this.s.m[3] + 0.06 });
  }
  lido(w, d) {   // the big baths
    const { s, r } = this; s.ink([0.86, 0.85, 0.83], MAT.paving).box(0, 0, 0, w, 0.05, d, 0.2, 0.02); this.pool(-w * 0.02, -d * 0.13, w * 0.72, d * 0.4, 0.08, 5); this.pool(w * 0.2, d * 0.29, w * 0.34, d * 0.2, 0.08);
    for (let i = 0; i < 6; i++) { const x = -w * 0.42 + i * w * 0.085, z = d * 0.2 + (i % 2) * 0.1; this.lounger(x, z + 0.3, this.pick(this.y.gay), PI, 0.05); if (i % 2) this.parasol(x + 0.2, z + 0.85, this.pick(this.y.gay), 0.05); } for (let i = 0; i < 4; i++) this.lounger(w * 0.43, -d * 0.32 + i * d * 0.12, this.pick(this.y.gay), PI / 2, 0.05);
    const x = -w * 0.44, z = -d * 0.13; s.ink(WHITE).rod([x, 0, z - 0.2], [x, 1.2, z - 0.2], 0.03, 5).rod([x, 0, z + 0.2], [x, 1.2, z + 0.2], 0.03, 5).cube(x + 0.2, 1.2, z, 0.8, 0.05, 0.36); s.ink(this.y.gay[0]).cube(x + 0.45, 1.25, z, 0.5, 0.02, 0.3); for (let i = 0; i < 6; i++) s.ink(WHITE).cube(x, 0.15 + i * 0.18, z, 0.03, 0.03, 0.4);
    for (let i = 0; i < 16; i++) { const g = i / 15 * 5.2, R = 0.42, y = 1.35 - i * 0.075, a = w * 0.36, b = d * 0.1 - 0.05; s.ink(this.pick([this.y.gay[1]])).cube(a + cos(g) * R, y, b + sin(g) * R, 0.26, 0.05, 0.26); } s.ink(WHITE).rod([w * 0.36, 0, d * 0.05], [w * 0.36, 1.4, d * 0.05], 0.04, 6);
    for (const [a, b] of [[-0.46, 0.46], [0.46, 0.46], [0.46, -0.46], [-0.2, 0.46]]) this.tree(a * w, b * d, 0.7, 'ball'); s.ink(WHITE).box(-w * 0.1, 0, -d * 0.43, w * 0.6, 0.55, d * 0.1); this.windows('z', -d * 0.38, -w * 0.1, w * 0.56, 0.12, 0.5, 8, 1, 0.5, 0.6);
  }
  play(w, d) {   // the playground
    const { s, r } = this; s.ink(this.y.grass, MAT.grass).box(0, 0, 0, w, 0.05, d, 0.3, 0.02); this.tint(0, 0, w, d, this.y.grass); const g = this.y.gay; s.ink(g[1], MAT.paving, 0.7).flat(blob(w * 0.36, d * 0.34, 2), 0.06); s.ink(g[0], MAT.paving, 0.7).flat(blob(w * 0.17, d * 0.15, 5), 0.066, -w * 0.12, d * 0.08); this.glow(0, 0, w * 0.55, g[1], 0.4);
    s.ink(g[2]); const x = w * 0.12; for (const k of [-1, 1]) for (const e of [-0.22, 0.22]) s.rod([x + e, 0, k * 0.5], [x, 0.7, k * 0.5], 0.022, 5); s.rod([x, 0.7, -0.5], [x, 0.7, 0.5], 0.022, 5); for (const k of [-0.2, 0.2]) { s.ink(WHITE).rod([x, 0.7, k - 0.06], [x + 0.08, 0.2, k - 0.06], 0.008, 3).rod([x, 0.7, k + 0.06], [x + 0.08, 0.2, k + 0.06], 0.008, 3); s.ink(g[3]).cube(x + 0.08, 0.17, k, 0.1, 0.03, 0.17); }
    const a = -w * 0.2; s.ink(g[3]).cube(a, 0.55, -d * 0.15, 0.36, 0.05, 0.36); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.ink(WHITE).rod([a + i * 0.16, 0, -d * 0.15 + j * 0.16], [a + i * 0.16, 1, -d * 0.15 + j * 0.16], 0.02, 4); s.ink(g[0]).lathe(a, 0.98, -d * 0.15, [[0.34, 0], [0.001, 0.32]], 8); s.ink(g[1]); for (let i = 0; i < 8; i++) s.cube(a, 0.52 - i * 0.065, -d * 0.15 + 0.24 + i * 0.1, 0.22, 0.03, 0.13); for (let i = 0; i < 5; i++) this.tree((r() - 0.5) * w * 0.85, -d * 0.42 + r() * 0.3, 0.8); this.tree(w * 0.42, d * 0.4, 0.6); this.bench(-w * 0.1, d * 0.4); const [X, Z] = this.world(0, d * 0.15); this.out.games.push({ kind: 'play', x: X, z: Z, w: w * 0.6, d: d * 0.4, y: this.s.m[3] + 0.06 });
  }
  market(w, d) {
    const { s } = this; s.ink([0.8, 0.79, 0.77], MAT.paving).slab(0, 0, w, d, 0.012); const n = floor(w / 1.35), m = max(1, floor(d / 1.6));
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.35, z = (j - (m - 1) / 2) * 1.6, c = this.y.gay[(i + j) % this.y.gay.length]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.ink(WHITE).rod([x + a * 0.42, 0, z + b * 0.3], [x + a * 0.42, 0.62, z + b * 0.3], 0.016, 4); s.ink(WHITE).cube(x, 0, z + 0.1, 0.8, 0.26, 0.4); for (let k = 0; k < 6; k++) { s.ink(this.y.bloom[k % this.y.bloom.length]).cube(x - 0.32 + k * 0.128, 0.26, z + 0.12, 0.1, 0.06, 0.26); const X = x - 0.48 + k * 0.16; s.ink(k % 2 ? [0.9, 0.9, 0.9] : c).quad([X, 0.62, z + 0.42], [X + 0.16, 0.62, z + 0.42], [X + 0.16, 0.82, z], [X, 0.82, z], [0, 0.9, 0.43]); s.quad([X, 0.62, z - 0.42], [X + 0.16, 0.62, z - 0.42], [X + 0.16, 0.82, z], [X, 0.82, z], [0, 0.9, -0.43]); } this.glow(x, z + 0.3, 1.5, '#ffb060', 0.75); }
    const [x, z] = this.world(0, 0); this.out.games.push({ kind: 'crowd', x, z, w: w * 0.9, d: d * 0.9, y: this.s.m[3] });
  }
  church(w, d) { const { s } = this; this.solid(0, 0, 1.4, 2.6, 2.2); s.at(0, 0, 0.2, PI / 2, () => { s.ink(WHITE).box(0, 0, 0, 2.6, 1.1, 1.4, 0.03, 0).gableWall(-1.3, 1.1, 0, 0.8, 1.4, -1).gableWall(1.3, 1.1, 0, 0.8, 1.4, 1); s.ink(PALE).gable(0, 1.1, 0, 2.6, 0.8, 1.4); }); s.ink(WHITE).box(0, 0, 1.6, 0.8, 2.4, 0.8, 0.04); s.ink(PALE).lathe(0, 2.4, 1.6, [[0.56, 0], [0.02, 1.5]], 4); this.windows('z', 2.0, 0, 0.5, 1.5, 2.2, 1, 1, 0.8, 0.9); this.windows('x', -0.7, 0, 2, 0.3, 1, 4, 1, 0.36, 0.9); this.door('z', 2.0, 0, 0.3, 0.6); this.tree(1.4, 1.3, 0.8, 'cone'); this.tree(-1.4, -1.0, 0.9, 'cone'); this.glow(0, 2.4, 1.6, '#ffc98a', 0.6); }
  tank(w, d) { const { s } = this; this.solid(0, 0, 1.3, 1.3, 2.6); for (let i = 0; i < 4; i++) { const g = i * PI / 2 + 0.78; s.ink(PALE).rod([cos(g) * 0.62, 0, sin(g) * 0.62], [cos(g) * 0.44, 1.7, sin(g) * 0.44], 0.035, 5); for (const y of [0.5, 1.1]) { const k = mix(0.62, 0.44, y / 1.7), h = g + PI / 2; s.rod([cos(g) * k, y, sin(g) * k], [cos(h) * k, y, sin(h) * k], 0.018, 4); } } s.ink(WHITE).lathe(0, 1.7, 0, [[0.001, 0], [0.62, 0.04], [0.64, 0.9], [0.001, 1.35]], 18); s.ink(this.y.gay[0]).lathe(0, 2.0, 0, [[0.65, 0], [0.655, 0.22]], 18); this.house2(w, d); }
  house2() { this.tree(1.3, 1.2, 0.7); this.tree(-1.3, 1.3, 0.6); this.tree(1.2, -1.3, 0.8); }
  garage(w, d) {   // the car park
    const { s, r } = this; s.ink(ROAD, MAT.road).slab(0, 0, w - 0.2, d - 0.2, 0.012); const n = floor((w - 0.4) / 0.72); for (const k of [-1, 1]) for (let i = 0; i <= n; i++) s.ink(WHITE, MAT.paving).slab((i - n / 2) * 0.72, k * (d / 2 - 0.75), 0.04, 1.15, 0.018); for (const k of [-1, 1]) for (let i = 0; i < n; i++) if (r() < 0.6) { const [x, z] = this.world((i - n / 2 + 0.5) * 0.72, k * (d / 2 - 0.75)); this.out.parked.push({ x, z, y: this.s.m[3] + 0.012, a: -TURN + 0 + PI / 2 * k, c: r() }); }
  }
  mill() { const { s } = this; this.solid(0, 0, 1.4, 1.4, 2.4); s.ink(this.y.grass, MAT.grass).flat(oval(1.6, 1.6, 20), 0.03); s.ink(WHITE).lathe(0, 0, 0, [[0.72, 0], [0.5, 1.7], [0.001, 1.72]], 14); s.ink(this.y.gay[0]).lathe(0, 1.7, 0, [[0.6, 0], [0.42, 0.34], [0.001, 0.56]], 14); this.door('z', 0.68, 0, 0.26, 0.46); this.windows('z', 0.58, 0, 0.3, 0.95, 1.3, 1, 1, 0.8, 0.8); const [x, z] = this.world(0, 0); this.out.mills.push({ x, z, y: 1.85 + this.s.m[3] }); this.house2(); }
  wheel() { const { s } = this, [x, z] = this.world(0, 0); this.solid(0, 0, 3.6, 1, 4); s.ink([0.8, 0.79, 0.77], MAT.paving).flat(oval(2.1, 1.6, 24), 0.012); for (const k of [-1, 1]) for (const e of [-0.8, 0.8]) s.ink(WHITE).rod([e, 0, k * 0.42], [0, 2.3, k * 0.3], 0.045, 6); s.rod([0, 2.3, -0.36], [0, 2.3, 0.36], 0.07, 8); this.out.wheels.push({ x, z, y: 2.3 + this.s.m[3], c: this.y.gay }); this.glow(0, 0.6, 3, this.y.gay[3], 0.7); this.glow(0.4, -0.4, 2.4, this.y.gay[0], 0.6); }
  crane(w, d) { const { s, r } = this; this.solid(-0.6, 0.3, 2, 2, 1.6); for (let j = 0; j < 3; j++) { s.ink(WHITE).cube(-0.6, j * 0.6, 0.3, 2, 0.08, 2); for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9], [0, 0.9], [-0.9, 0]]) s.ink(PALE).cube(-0.6 + a, j * 0.6, 0.3 + b, 0.1, 0.6, 0.1); } s.ink('#ffb800'); const x = 1.1, z = -0.9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) s.rod([x + a * 0.11, 0, z + b * 0.11], [x + a * 0.11, 4.2, z + b * 0.11], 0.022, 4); for (let i = 0; i < 12; i++) { const y = i * 0.35, k = i % 2 ? 1 : -1; s.rod([x - k * 0.11, y, z + 0.11], [x + k * 0.11, y + 0.35, z + 0.11], 0.014, 3).rod([x - 0.11, y, z - k * 0.11], [x - 0.11, y + 0.35, z + k * 0.11], 0.014, 3); } const [X, Z] = this.world(x, z); this.out.cranes.push({ x: X, z: Z, y: 4.2 + this.s.m[3] }); this.tint(1, 1, 1, 1, '#ffb800'); void w; void d; void r; }
}

// the blocks round the square, planned by hand: what stands in each quarter ('' for one thing across the whole block)
const PLAN = {
  '-1,1': ['market', 'shop', 'play', 'shop'], '1,-1': ['tower', 'flats', 'tower', 'shop'], '0,2': ['lido'], '-2,0': ['football'], '-2,1': ['house', 'house', 'mill', 'house'], '-2,-1': ['basket2'],
  '2,1': ['park'], '1,2': ['house', 'wheel', 'house', 'house'], '-1,2': ['play', 'house', 'house', 'shop'], '-1,-2': ['tower', 'crane', 'tower', 'flats'], '0,-2': ['tower', 'flats', 'shop', 'tower'], '2,0': ['tower', 'tower', 'tower', 'flats'], '-3,0': ['park'], '0,3': ['park'], '-3,-1': ['house', 'church', 'tank', 'house'], '-3,1': ['house', 'house', 'garage', 'house'], '-2,-2': ['shop', 'tower', 'flats', 'garage'], '1,3': ['tennis2'], '-2,2': ['park'],
};

/** The town within a window that shows from x -w to w and from z z0 to z1. Seasons change its colours, not its plan. */
export function plan({ w, z0, z1, season = 'summer' }) {
  const year = YEAR[season] || YEAR.summer, s = new Shape(), out = { year, trees: [], glows: [], tints: [], solids: [], pools: [], ponds: [], games: [], parked: [], mills: [], wheels: [], cranes: [], walks: [], seats: [] }, W = w + 6, n = Math.ceil((hypot(W, max(-z0, z1)) + 8) / PITCH), B = BLOCK / 2, edge = (n + 1) * PITCH;
  // the ground: roads, cut open where the canal runs
  s.at(0, 0, 0, TURN, () => {
    const c = CANAL * PITCH, k = 1.75; s.ink(ROAD, MAT.road).quad([-edge, 0, -edge], [edge, 0, -edge], [edge, 0, c - k], [-edge, 0, c - k], [0, 1, 0]).quad([-edge, 0, c + k], [edge, 0, c + k], [edge, 0, edge], [-edge, 0, edge], [0, 1, 0]);
    s.ink('#0aa8c4', MAT.water, 0.3).slab(0, c, edge * 2, k * 2, -0.42); s.ink(PALE); for (const e of [-1, 1]) { s.quad([-edge, -0.42, c + e * k], [edge, -0.42, c + e * k], [edge, 0.0, c + e * k], [-edge, 0.0, c + e * k], [0, 0, -e]); s.ink(WHITE).cube(0, 0, c + e * (k + 0.08), edge * 2, 0.16, 0.16); }
    // the streets' paint, the bridges, and the railway on its piers
    for (let i = -n; i <= n; i++) {
      const at = (i + 0.5) * PITCH, clear = (p, q) => { const [x, z] = toWorld(p, q); return ringOf(x, z, RING + 0.5) > 1; };
      s.ink(ROAD, MAT.road).box(at, -0.12, c, STREET, 0.135, k * 2 + 0.3, 0.01, 0); for (const e of [-1, 1]) { s.ink(WHITE).cube(at + e * (STREET / 2 + 0.05), -0.14, c, 0.14, 0.42, k * 2 + 0.7); }
      for (let t = -edge; t < edge; t += 0.95) { const near = abs((((t / PITCH - 0.5) % 1) + 1.5) % 1 - 0.5) * PITCH; s.ink([0.8, 0.8, 0.8], MAT.paving); if (near > STREET / 2 + 0.95) { if (clear(at, t)) s.slab(at, t, 0.06, 0.45, 0.021); if (i !== 1 && clear(t, at)) s.slab(t, at, 0.45, 0.06, 0.012); } }
      for (let j = -n; j <= n; j++) { const o = (j + 0.5) * PITCH; if (j === 1 || !clear(at, o)) continue; for (let m = 0; m < 6; m++) { const u = (m - 2.5) * 0.38; s.ink([0.82, 0.82, 0.82], MAT.paving); for (const e of [-1, 1]) { s.slab(at + u, o + e * (STREET / 2 + 0.38), 0.2, 0.52, 0.013); s.slab(at + e * (STREET / 2 + 0.38), o + u, 0.52, 0.2, 0.013); } } }
    }
    const v = RAIL * PITCH; s.ink(WHITE).box(0, DECK - 0.22, v, edge * 2, 0.2, 1.05, 0.02).cube(0, DECK - 0.04, v + 0.5, edge * 2, 0.15, 0.06).cube(0, DECK - 0.04, v - 0.5, edge * 2, 0.15, 0.06); s.ink(GREY).cube(0, DECK - 0.02, v + 0.17, edge * 2, 0.03, 0.035).cube(0, DECK - 0.02, v - 0.17, edge * 2, 0.03, 0.035); for (let t = -edge; t < edge; t += PITCH / 4) { const near = abs((((t / PITCH - 0.5) % 1) + 1.5) % 1 - 0.5) * PITCH; if (near > 1.5) { s.ink(WHITE).box(t, 0, v, 0.34, DECK - 0.4, 0.3, 0.1); s.box(t, DECK - 0.42, v, 0.42, 0.22, 0.95, 0.04); } }
  });
  // the blocks
  const r0 = rngOf(41);
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const seed = floor(r0() * 1e6), [x, z] = toWorld(i * PITCH, j * PITCH); if (!i && !j) continue; if (abs(x) > W + 6 || z < z0 - 9 || z > z1 + 9) continue;
    const r = rngOf(seed), b = new Builder(s, out, year, r), canal = (j === 1 ? 1 : j === 2 ? -1 : 0), cut = canal ? 0.45 : 0, D = BLOCK - cut, off = -canal * cut / 2, whole = ringOf(x, z, RING) > 1 + B * 1.3 / 12;
    s.at(x, 0, z, TURN, () => s.at(0, 0, off, 0, () => {
      s.ink([0.78, 0.78, 0.79], MAT.paving).prism(box2(BLOCK, D, 0.5, 5), 0, KERB, 0.03);
      s.at(0, KERB, 0, 0, () => {
        const inner = 0.72, w1 = BLOCK - inner * 2, d1 = D - inner * 2, want = PLAN[i + ',' + j], far = max(0, hypot(x, z) - 20), whatever = () => { const k = r(); return z < -4 ? (k < 0.6 ? 'tower' : k < 0.85 ? 'flats' : 'shop') : k < 0.5 ? 'house' : k < 0.64 ? 'flats' : k < 0.8 ? 'shop' : k < 0.9 ? 'play' : 'garage'; };
        // nothing may stand on the ring, nor hide the square from us
        const free = (a, c, ww, dd) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].every(([e, f]) => { const [X, Z] = b.world(a + e * ww / 2, c + f * dd / 2); return ringOf(X, Z, RING + 0.55) > 1; });
        const tall = (a, c) => { const [X, Z] = b.world(a, c), q = clamp(1 - abs(X) / (SQUARE[0] + 2.5)); return Z > 0 ? max(1.3, q > 0 ? (Z - SQUARE[1] * Math.sqrt(1 - min(1, X * X / 200)) - 3) * 0.8 : 3.4) : 99; };
        const raise = (kind, a, c, ww, dd) => s.at(a, 0, c, 0, () => { const cap = tall(a, c), [, Z] = b.world(0, 0), h = min(cap, kind === 'flats' ? 1.9 + r() * 1.6 : (2.6 + r() * 3.6) * (Z < -6 ? 1 : 0.8) + min(3, far * 0.12)); if (kind === 'tower' || kind === 'flats') { if (h < 1.7) b.shop(ww, dd); else b[kind](ww, dd, h); } else if (kind === 'garage') b.garage(ww, dd); else b[kind](ww, dd); });
        if (want?.length === 1 && whole) { const k = want[0]; if (k === 'basket2') { s.at(0, 0, -d1 * 0.25, 0, () => b.basket(w1, d1 * 0.5)); s.at(-w1 * 0.17, 0, d1 * 0.28, 0, () => b.tennis(w1 * 0.64, d1 * 0.42)); s.at(w1 * 0.33, 0, d1 * 0.28, 0, () => b.shop(w1 * 0.26, d1 * 0.3)); } else if (k === 'tennis2') { s.at(0, 0, -d1 * 0.25, 0, () => b.tennis(w1, d1 * 0.5)); s.at(0, 0, d1 * 0.25, 0, () => b.tennis(w1, d1 * 0.5)); } else b[k](w1, d1); }
        else [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([e, f], k) => { const ww = w1 / 2 - 0.16, dd = d1 / 2 - 0.16, a = e * w1 / 4, c = f * d1 / 4, kind = want?.[k] || whatever(); if (free(a, c, ww, dd)) raise(kind, a, c, ww, dd); else for (const [g, h] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) { const A = a + g * ww / 3 + (r() - 0.5) * 0.3, H = c + h * dd / 3 + (r() - 0.5) * 0.3; if (free(A, H, 0.7, 0.7)) { s.ink(year.grass, MAT.grass).flat(oval(0.42, 0.42, 14), 0.012, A, H); if (r() < 0.12) b.bench(A, H + 0.5); b.tree(A, H, 0.85 + r() * 0.3); } } });
        for (const [e, f] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) { const a = e * (B - 0.28), c = f * (D / 2 - 0.28); if (!free(a, c, 0.1, 0.1)) continue; if (e && f) b.lamp(a * 0.97, c * 0.97); else for (const k of [-0.28, 0.28]) if (free(f ? k * BLOCK : a, e ? k * D : c, 0.4, 0.4)) b.tree(f ? k * BLOCK : a, e ? k * D : c, 0.55, 'ball'); }
        if (whole) out.walks.push({ x, z, w: BLOCK - 0.62, d: D - 0.62, off });
      });
    }));
  }
  // the ring road and the square, over all of it
  const band = (a, b, y, c, k, e = 0, N = 120) => { s.ink(c, k, e); for (let i = 0; i < N; i++) { const g = i / N * TAU, h = (i + 1) / N * TAU, P = (q, d) => [cos(q) * (SQUARE[0] + d), y, sin(q) * (SQUARE[1] + d)]; s.quad(P(g, a), P(h, a), P(h, b), P(g, b), [0, 1, 0]); } }, road = KERB + 0.008;
  band(0, RING, road, ROAD, MAT.road); for (let i = 0; i < 120; i += 2) { const g = i / 120 * TAU, h = (i + 0.9) / 120 * TAU, P = (q, d) => [cos(q) * (SQUARE[0] + d), road + 0.006, sin(q) * (SQUARE[1] + d)]; s.ink([0.8, 0.8, 0.8], MAT.paving).quad(P(g, RING / 2 - 0.03), P(h, RING / 2 - 0.03), P(h, RING / 2 + 0.03), P(g, RING / 2 + 0.03), [0, 1, 0]); }
  s.ink(WHITE, MAT.plaza).prism(oval(...SQUARE, 120), 0, 0.16, 0.05); band(-0.75, -0.62, 0.166, PALE, MAT.paving);
  const edgeB = new Builder(s, out, year, rngOf(5)); s.at(0, 0.16, 0, 0, () => {   // planters, lamps and loungers round its rim
    for (let i = 0; i < 40; i++) { const g = (i + 0.5) / 40 * TAU, x = cos(g) * (SQUARE[0] - 0.38), z = sin(g) * (SQUARE[1] - 0.38); if (i % 5 === 2) { s.ink(PALE).rod([x, 0, z], [x, 0.98, z], 0.02, 5); s.ink('#ffd9a0', MAT.lamp, 1).ball(x, 1.02, z, 0.075, undefined, 7, 5); edgeB.glow(x, z, 2.2, '#ffb866', 0.5); } else if (i % 5 === 4 || i % 5 === 0) { s.ink(WHITE).prism(oval(0.24, 0.24, 12), 0, 0.17, 0.02, x, z); s.ink(year.bloom[i % year.bloom.length], MAT.grass).ball(x, 0.2, z, 0.21, 0.15, 9, 5); } }
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const x = k * (9.9 + (i % 2) * 0.9), z = -2.2 + i * 1.9, c = year.gay[(i + (k > 0 ? 1 : 0)) % year.gay.length]; edgeB.parasol(x, z, c); edgeB.lounger(x - 0.42, z + 0.1, c, 0.2); edgeB.lounger(x + 0.42, z + 0.1, c, -0.2); out.seats.push({ x: x - 0.42, z: z + 0.1 }, { x: x + 0.42, z: z + 0.1 }); }
  });
  out.verts = new Float32Array(s.v); return out;
}
