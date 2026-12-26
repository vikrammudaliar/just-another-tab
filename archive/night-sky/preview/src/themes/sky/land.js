// The land about the lake: a real one, made of heights, with peaks across the water, woods along the far shore, and two
// spits of grass near by, one for the camp and one for whoever comes to drink. Also the noise that everything is rough
// with, and the trees, drawn once and stood up by the thousand.

import { TAU, clamp, ease, mix, rngOf } from './astro.js';

const { sin, cos, floor, abs, hypot, exp, log, max, min, atan } = Math;
export const EYE = 0.15;   // how high above the water we stand

const P = (() => { const r = rngOf(77), a = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return new Uint8Array([...a, ...a]); })();
const G2 = Array.from({ length: 256 }, (_, i) => [cos(i / 256 * TAU), sin(i / 256 * TAU)]);
/** Smooth noise from -1 to 1. */
export function noise(x, y) {
  const X = floor(x), Y = floor(y), fx = x - X, fy = y - Y, i = X & 255, j = Y & 255, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (a, b, dx, dy) => { const q = G2[P[P[a & 255] + (b & 255)]]; return q[0] * dx + q[1] * dy; };
  return mix(mix(g(i, j, fx, fy), g(i + 1, j, fx - 1, fy), u), mix(g(i, j + 1, fx, fy - 1), g(i + 1, j + 1, fx - 1, fy - 1), u), v) * 1.5;
}
function ridges(x, y) { let a = 0.5, f = 1, s = 0, w = 1; for (let i = 0; i < 7; i++) { let n = 1 - abs(noise(x * f + i * 17.3, y * f - i * 9.1)); n *= n; s += n * a * w; w = clamp(n * 1.6); f *= 2.07; a *= 0.5; } return s; }

/** The lie of the land for a window: `half` is how far to each side it shows, in the view's units. */
export function lie(half) {
  const ang = s => 2 * atan(s / 2), left = ang(-half * 0.24), right = ang(half * 0.42), w = ang(half * 0.2);
  // a spit: a bar of grass along the water, thinning to a tip
  const spit = (az, R, tip, dir) => { const k = ease((az - tip) * dir / w); if (k <= 0) return -1; const c = log(1.27) + 0.05 * sin(az * 7), v = (log(R) - c) / (0.36 * k ** 0.6); return 0.062 * k ** 0.5 * (1 - v * v) + 0.006 * noise(az * 30, R * 9); };
  const height = (az, R) => {
    if (R < 3) return max(-0.05, spit(az, R, left, -1), spit(az, R, right, 1));
    const x = sin(az) * R, z = cos(az) * R, shore = 5 + 0.7 * noise(az * 2.2 + 3, 1.5) + 0.25 * noise(az * 9, 4); if (R < shore - 0.3) return -0.05;
    const d = R - shore, low = d * 0.045 + ease(d / 5) * (0.42 + 0.5 * noise(x * 0.24, z * 0.24)) + 0.03 * noise(x * 1.6, z * 1.6);
    // the peaks stand to either side, and between them the valley runs back to one far off
    const side = az * 57.3 / clamp(half / 1.68, 0.5, 1), wall = mix(0.3, 1, ease((abs(side + 4) - 5) / 30)) * (1 - 0.32 * ease((abs(side) - 52) / 30)), rise = ease((R - 11) / 15);
    const far = 5.4 * exp(-(((side + 3) / 9) ** 2)) * ease((R - 34) / 9); return low + rise * (ridges(x * 0.068 + 5.2, z * 0.068 + 1.4) ** 1.35 * 10.6 * wall + far * ridges(x * 0.11, z * 0.11));
  };
  return { height, ang, left, right, w, half };
}

const BANDS = [[0.72, 2.4, 26], [4, 12, 54], [12, 48, 128]];
/** The land as a net of points in the view's directions: [x, height, z, normal…] each, and its triangles. */
export function mesh(L, cols = 640) {
  const reach = min(1.75, L.ang(L.half) + 0.12), rows = []; BANDS.forEach(([a, b, n], k) => { for (let i = 0; i <= n; i++) rows.push([k < 2 ? a * (b / a) ** (i / n) : mix(a, b, i / n), i === n]); });
  const nr = rows.length, n = cols + 1, at = new Float32Array(n * nr * 6), H = new Float32Array(n * nr), S = Array.from({ length: n }, (_, i) => mix(-reach, reach, i / cols));
  for (let j = 0; j < nr; j++) for (let i = 0; i < n; i++) H[j * n + i] = L.height(S[i], rows[j][0]);
  for (let j = 0; j < nr; j++) { const R = rows[j][0], j0 = j > 0 && !rows[j - 1][1] ? j - 1 : j, j1 = rows[j][1] ? j : j + 1; for (let i = 0; i < n; i++) { const a = S[i], s = sin(a), c = cos(a), i0 = max(0, i - 1), i1 = min(n - 1, i + 1), du = (H[j * n + i1] - H[j * n + i0]) / ((S[i1] - S[i0]) * R), dr = (H[j1 * n + i] - H[j0 * n + i]) / (rows[j1][0] - rows[j0][0]), nx = -dr * s - du * c, nz = -dr * c + du * s, l = hypot(nx, 1, nz); at.set([s * R, H[j * n + i], c * R, nx / l, 1 / l, nz / l], (j * n + i) * 6); } }
  const idx = []; for (let j = nr - 2; j >= 0; j--) if (!rows[j][1]) for (let i = 0; i < cols; i++) { const a = j * n + i, b = a + n; if (max(H[a], H[a + 1], H[b], H[b + 1]) > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return { at, idx: new Uint32Array(idx) };
}

/** Where the trees stand: [x, y, z, height, which, chance, sway, lean] each, the farthest first. */
export function woods(L, year, seed = 5) {
  const r = rngOf(seed), out = [], reach = min(1.75, L.ang(L.half) + 0.1), put = (az, R, h, near) => { const y = L.height(az, R); if (y < 0.012 && !near) return; const fir = r() < year.conifer, bare = !fir && r() < year.bare; out.push([sin(az) * R, y - h * 0.02, cos(az) * R, h, fir ? (r() < 0.5 ? 0 : 1) : bare ? 3 : 2, r(), r() * TAU, near ? 1 : 0]); };
  for (let i = 0, n = 5200 * clamp(reach / 1.5, 0.4, 1.1); i < n; i++) { const az = mix(-reach, reach, r()), R = 4.7 + 9 * r() ** 1.7, x = sin(az) * R, z = cos(az) * R; if (noise(x * 0.5 + 9, z * 0.5) + 0.42 - (R - 5) * 0.03 < r() * 0.8) continue; put(az, R, (0.13 + 0.15 * r() ** 2) * (R > 9 ? 1.1 : 1)); }
  // a few near ones, framing the picture on the spits
  for (const [s, R, h] of [[0.985, 1.36, 0.42], [0.93, 1.42, 0.31], [0.885, 1.47, 0.2], [-0.99, 1.4, 0.36], [-0.945, 1.47, 0.24]]) put(L.ang(L.half * s), R, h * clamp(L.half / 1.4, 0.45, 1), true);
  return out.sort((a, b) => hypot(b[0], b[2]) - hypot(a[0], a[2]));
}

/** The trees' pictures in a row: red how light, green where snow lies, blue where the second colour is, and alpha. */
export function saplings() {
  const w = 256, h = 384, c = document.createElement('canvas'); c.width = w * 4; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }), r = rngOf(31), tone = (l, s = 0, b = 0, a = 1) => `rgba(${clamp(l) * 255 | 0},${clamp(s) * 255 | 0},${clamp(b) * 255 | 0},${a})`;
  for (let k = 0; k < 2; k++) {   // two firs: boughs in tiers, light from the left, snow along their tops
    g.save(); g.beginPath(); g.rect(w * k + 3, 0, w - 6, h); g.clip(); g.translate(w * k + w / 2, h - 4); g.fillStyle = tone(0.12); g.fillRect(-5, -h * 0.16, 10, h * 0.16); const tiers = k ? 19 : 15, wide = k ? 66 : 92;
    for (let i = 0; i < tiers; i++) { const u = i / tiers, y = -h * (0.1 + 0.8 * u), W = wide * (1 - u) ** 0.86 + 5, n = 9 + floor((1 - u) * 14); for (let j = 0; j < n; j++) { const v = (j + r()) / n * 2 - 1, x = v * W * (0.82 + r() * 0.24), dy = abs(v) ** 1.3 * 26 * (1 - u * 0.5) + r() * 5, l = 0.36 - v * 0.26 + r() * 0.2; g.fillStyle = tone(l, 0); g.beginPath(); g.moveTo(x * 0.35, y - 20); g.quadraticCurveTo(x * 0.8, y - 8 + dy * 0.4, x, y + dy); g.quadraticCurveTo(x * 0.6, y + dy + 7, x * 0.2, y + 5); g.fill(); g.strokeStyle = tone(l + 0.2, 1); g.lineWidth = 3.4; g.beginPath(); g.moveTo(x * 0.4, y - 15); g.quadraticCurveTo(x * 0.8, y - 7 + dy * 0.4, x * 0.98, y + dy - 2); g.stroke(); } }
    g.fillStyle = tone(0.5, 0.4); g.beginPath(); g.moveTo(-6, -h * 0.88); g.lineTo(0, -h * 0.985); g.lineTo(6, -h * 0.88); g.fill(); g.restore();
  }
  const limb = (x, y, a, l, t, tips) => { const X = x + sin(a) * l, Y = y - cos(a) * l; g.strokeStyle = tone(0.2 - sin(a) * 0.1, 0.5); g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sin(a * 0.6) * l * 0.5, y - cos(a * 0.6) * l * 0.5, X, Y); g.stroke(); if (t < 2.1) { tips.push([X, Y]); return; } const n = t > 9 ? 3 : 2; for (let i = 0; i < n; i++) limb(X, Y, a + (i - (n - 1) / 2) * 0.72 + (r() - 0.5) * 0.4, l * (0.7 + r() * 0.14), t * 0.64, tips); };
  for (const k of [2, 3]) {   // a broad tree in leaf or in flower, and one with none
    g.save(); g.beginPath(); g.rect(w * k + 3, 0, w - 6, h); g.clip(); g.translate(w * k + w * 0.13, h * 0.25); g.scale(0.74, 0.74); g.lineCap = 'round'; const tips = []; limb(w / 2, h - 4, 0.02, 92, 15, tips);
    if (k === 2) { const all = tips.flatMap(p => [p, [mix(p[0], w / 2, 0.35), mix(p[1], h * 0.45, 0.3)]]); all.sort((a, b) => b[1] - a[1]); for (const pass of [0, 1, 2]) for (const [x, y] of all) for (let j = 0; j < 9; j++) { const a = r() * TAU, d = r() ** 0.6 * (30 - pass * 5), X = x + cos(a) * d - pass * 5, Y = y + sin(a) * d * 0.8 - pass * 7, l = 0.2 + pass * 0.2 + r() * 0.2 - (X - w / 2) / w * 0.42 - (Y - h * 0.4) / h * 0.5; g.fillStyle = tone(l, pass === 2 && r() < 0.6 ? 0.8 : 0, r() < 0.3 ? 1 : 0); g.beginPath(); g.ellipse(X, Y, 6 + r() * 5 - pass, 5 + r() * 4 - pass, a, 0, TAU); g.fill(); } }
    g.restore();
  }
  return c;
}

/** The noise the shaders are rough with, 256 square and seamless: soft lumps (red), softer ones (green), many sizes at once (blue), and ridges (alpha). */
export function grain() {
  const n = 256, out = new Uint8Array(n * n * 4), r = rngOf(11), grid = Array.from({ length: 6 }, (_, o) => { const m = 4 << o, a = new Float32Array(m * m); for (let i = 0; i < a.length; i++) a[i] = r(); return a; });
  const at = (o, x, y) => { const m = 4 << o, X = x * m / n, Y = y * m / n, i = floor(X), j = floor(Y), u = ease(X - i), v = ease(Y - j), a = grid[o], q = (p, s) => a[(s % m) * m + p % m]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, d = 0, a = 0.5; for (let o = 0; o < 6; o++) { const v = at(o, x, y); s += v * a; d += (1 - abs(v * 2 - 1)) * a; a *= 0.5; } out.set([at(4, x, y) * 255, at(2, x, y) * 255, clamp((s / 0.984 - 0.5) * 1.7 + 0.5) * 255, clamp(d / 0.984) * 255], (y * n + x) * 4); }
  return { n, data: out };
}
