// The place and its light: the hours, the weathers, and for each season the colours it is painted in, who swims there and
// the shape of the silk mountains; and the strokes that make the sun and moon, the mountains, the swell, the paper
// boat, kelp and the northern lights.

import { TAU, clamp, mix, ease, rngOf, torch } from './light.js';

const { sin, cos, abs, max, min, PI, exp } = Math;

// the hour: the sky from the top down, the water from the top down, the light left on the horizon and how much, stars
export const HOUR = {
  dawn: { sky: ['#1b2350', '#5a4a86', '#d08a92'], sea: ['#4a4f88', '#0e1838'], glow: '#ffb27a', sun: 0.75, stars: 0.35, milky: 0.25, shaft: '#ffc8b0', shafts: 0.16, gain: 0.95 },
  day: { sky: ['#0f3a78', '#2a72b4', '#7cc0dc'], sea: ['#1f7cae', '#06264e'], glow: '#d8f4ff', sun: 0.35, stars: 0, milky: 0, shaft: '#9fe8ff', shafts: 0.42, gain: 1.05 },
  dusk: { sky: ['#141a46', '#4a2f74', '#c8606a'], sea: ['#4a3470', '#0b1030'], glow: '#ff8a48', sun: 0.95, stars: 0.4, milky: 0.35, shaft: '#ff9a70', shafts: 0.14, gain: 0.95 },
  night: { sky: ['#040816', '#0a1638', '#1d2e66'], sea: ['#122454', '#030816'], glow: '#3a5cc8', sun: 0.3, stars: 1, milky: 1, shaft: '#5a90ff', shafts: 0.06, gain: 0.9 },
};
// the weather: cloud, how rough the water is, mist and its colour, what falls
export const AIR = {
  clear: { cloud: 0, rough: 0.15, fog: 0.16 }, cloudy: { cloud: 0.75, rough: 0.35, fog: 0.22 }, fog: { cloud: 0.5, rough: 0.05, fog: 1.1 }, haze: { cloud: 0.2, rough: 0.12, fog: 0.6, warm: 1 },
  dust: { cloud: 0.5, rough: 0.5, fog: 0.75, warm: 1, dust: 90 }, rain: { cloud: 0.95, rough: 0.55, fog: 0.4, rain: 110 }, snow: { cloud: 0.7, rough: 0.2, fog: 0.4, snow: 130 }, storm: { cloud: 1, rough: 1.25, fog: 0.4, rain: 190 },
};
// the season: a, b the cool lights, c the warm one, d the palest; the silk of the hills and their gilt edge; who is there
const S = (a, b, c, d, hills, gold, who, more = {}) => ({ a, b, c, d, hills, gold, who, land: 'silk', ...more });
export const SEASON = {
  winter: S('#5cc8ff', '#7a8cff', '#ffc890', '#eef8ff', ['#8fd0ff', '#5a7cff'], '#d8e8ff', { calf: 1, narwhal: 2, jelly: 1, fish: 9 }, { land: 'peaks', aurora: true }),
  plum: S('#4ab8ff', '#a878ff', '#ff9ab0', '#fff0fa', ['#a898ff', '#e080c8'], '#ffb0c8', { orca: 2, jelly: 2, fish: 12 }, { petals: '#ff9ac8' }),
  sakura: S('#58c0ff', '#c084ff', '#ffa8b8', '#fff2f8', ['#c0a0ff', '#ff98c8'], '#ffc0d0', { calf: 1, dolphin: 3, manta: 1, fish: 12 }, { petals: '#ffb0d4' }),
  summer: S('#28c0ff', '#4a80ff', '#ffb050', '#e4fbff', ['#3ac8ff', '#4a68ff'], '#ffc060', { dolphin: 3, turtle: 1, jelly: 1, fish: 16 }),
  autumn: S('#38b0f0', '#8068ff', '#ff8a3a', '#fff0dc', ['#5090f0', '#a060e0'], '#ff9a40', { orca: 2, jelly: 1, fish: 12 }, { petals: '#ff9040' }),
  cool: S('#40c0f0', '#6a78ff', '#ffb860', '#f0f8ff', ['#60b0ff', '#6a70f0'], '#ffc470', { dolphin: 3, turtle: 1, fish: 14 }, { land: 'peaks' }),
  spring: S('#30c8e8', '#8078ff', '#ff9048', '#f0fff8', ['#40c8d8', '#7a78ff'], '#ffa850', { calf: 1, manta: 1, turtle: 1, fish: 14 }, { petals: '#ff8a4a' }),
  hot: S('#20d0e0', '#4890ff', '#ffa838', '#fffbe8', ['#30c8d0', '#4a88f0'], '#ffb840', { whaleshark: 1, manta: 1, turtle: 1, fish: 18 }),
  monsoon: S('#28d8c0', '#4a8cff', '#ffc060', '#e8fff4', ['#2ac8b0', '#4a80e0'], '#a8f0a0', { dolphin: 2, jelly: 3, fish: 14 }, { land: 'tall' }),
  postmonsoon: S('#38b8ff', '#9070ff', '#ffa840', '#fff6e0', ['#5a98ff', '#9068e8'], '#ffb850', { whaleshark: 1, jelly: 2, fish: 12, boats: 4 }),
};
export const KIN = {   // each kind's length in units of 1/900 of the height, its speed in lengths a second, how deep it keeps
  humpback: { L: 560, v: 0.115, deep: [0.28, 0.62], beat: 1.35 }, calf: { L: 235, v: 0.2, deep: [0.2, 0.6], beat: 2.1 }, orca: { L: 330, v: 0.19, deep: [0.25, 0.7], beat: 2 }, narwhal: { L: 230, v: 0.19, deep: [0.22, 0.72], beat: 2.2 },
  dolphin: { L: 165, v: 0.62, deep: [0.16, 0.66], beat: 4.6 }, whaleshark: { L: 460, v: 0.1, deep: [0.3, 0.68], beat: 1.5 }, manta: { L: 270, v: 0.24, deep: [0.25, 0.7], beat: 1.7 }, turtle: { L: 150, v: 0.24, deep: [0.22, 0.7], beat: 1.9 }, jelly: { L: 150, v: 0.05, deep: [0.12, 0.5], beat: 1.5 }, fish: { L: 34, v: 1.9, deep: [0.14, 0.74], beat: 11 },
};

/* ---------- the land ---------- */

// each hill: where its middle is and how wide, as shares of the width, and how high, as a share of the height
export function hillsOf(land, seed, W, H) {
  const r = rngOf(seed), wide = clamp(W / H / 1.6, 0.45, 1.3), k = land === 'tall' ? 1.25 : land === 'peaks' ? 1.12 : 1, near = H * 1.6 / W;
  const hill = (x, w, h, o = {}) => ({ x: W * x, w: H * w * (land === 'tall' ? 0.75 : 1), h: H * h * k, sharp: land === 'peaks' ? 1.25 : land === 'tall' ? 2.2 : 1.3, bumps: Array.from({ length: 5 }, (_, i) => [(r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.8), 0.14 + r() * 0.16, 0.08 + r() * 0.3 * (1 - i / 6)]), ph: r() * TAU, lean: (r() - 0.5) * 0.5, m: 13, ...o });
  return [
    hill(0.27, 0.42, 0.1, { far: 1, m: 9 }), hill(0.7, 0.5, 0.115, { far: 1, m: 9 }), hill(0.5, 0.24, 0.12, { far: 1, m: 9, sharp: 1.1, bumps: [] }),
    hill(0.115, 0.34, 0.235, { m: 24 }), hill(0.885, 0.36, 0.26, { m: 25 }), hill(0.985, 0.25, 0.17, { m: 16 }), hill(0.0, 0.2, 0.15, { m: 16 }),
    hill(-0.03, 0.2 * near ** 0.2, 0.085, { gilt: 1, m: 15, drop: 0.028 }), hill(1.03, 0.24 * wide, 0.075, { gilt: 1, m: 15, drop: 0.026 }),
  ].filter(h => wide > 0.7 || h.m !== 16);
}
const shape = (h, x) => { const d = (x - h.x) / h.w; let y = exp(-(abs(d * 1.55) ** h.sharp)); for (const [c, w, a] of h.bumps) y += a * exp(-(abs((d - c * 0.55) / w) ** (h.sharp * 0.9))) * exp(-d * d * 2.2); return y * h.h / 1.35 * clamp(2.1 - abs(d) * 1.35, 0, 1); };
// worked out once along each hill, then read off, breathing a little
const rise = (h, x, H, t) => { const m = 200, tab = h.tab || (h.tab = Float32Array.from({ length: m + 2 }, (_, i) => shape(h, h.x + (i / m - 0.5) * 3.4 * h.w))), e = ((x - h.x) / h.w / 3.4 + 0.5) * m; if (e < 0 || e >= m) return 0; const i = e | 0; return (tab[i] + (tab[i + 1] - tab[i]) * (e - i)) * (1 + 0.012 * sin(t * 0.5 + h.ph + e * 0.085)); };
export const ridge = (hills, x, H, t) => { let y = 0; for (const h of hills) if (!h.gilt) y = max(y, rise(h, x, H, t)); return y; };

/** Silk mountains: shells of strokes one inside another, a sheen under each crest, light running along the threads. */
export function drawHills(pen, hills, e, drawn) {
  const { H, t, yH, L } = e, { X, Y, C } = pen, n = 72;
  hills.forEach((h, hi) => {
    const q = clamp(drawn * 1.6 - hi * 0.06, 0, 1), base = yH + H * (h.drop || 0), x0 = h.x - h.w * 1.5, dx = h.w * 3 / (n - 1), A = h.gilt ? L.gold : L.hill[0], B = h.gilt ? L.gold : L.hill[1], k = (h.far ? 0.4 : h.gilt ? 0.9 : 0.85) * e.gain;
    if (x0 > e.W || x0 + h.w * 3 < 0 || q <= 0) return;
    for (const [f, a] of [[1, 0.13], [0.6, 0.1], [0.3, 0.08]]) { const l = []; for (let i = 0; i < n; i += 2) { const x = x0 + i * dx, y = rise(h, x, H, t) * f, w = i / n, c = [0, 1, 2].map(j => mix(A[j], B[j], w)); l.push([x, base - y, c, a * k * q * (h.far ? 1.4 : 1)], [x + (1 - f) * h.lean * h.h, base - y * 0.25, c, 0]); } pen.veil(l); }
    for (let j = 0; j < h.m; j++) {
      const f = 1 - (j / h.m) ** 1.15, crest = j === 0;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * dx, w = i / (n - 1), y = rise(h, x + j * h.lean * 5 * e.u, H, t) * f + sin(w * 11 + j * 0.55 + t * 0.35 + h.ph) * H * 0.0035 * min(1, j) * sin(w * PI);
        const run = exp(-(((w - t * 0.045 - j * 0.073 - h.ph) % 1 + 1) % 1) * 11), g = k * sin(w * PI) ** 0.7 * (crest ? 1.05 : 0.1 + 0.3 * (0.5 + 0.5 * sin(j * 0.7 + w * 7 + t * 0.2)) ** 2 + 0.85 * run) * (0.4 + 0.6 * min(1, y / (H * 0.03)));
        const warm = h.gilt ? 0 : 0.7 * run * (j % 3 === 1); X[i] = x + (1 - f) * h.lean * h.h * 0.8; Y[i] = base - y; for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(mix(A[c], B[c], 0.5 + 0.5 * sin(w * 4 + j * 0.3 + hi)), L.gold[c], warm) * g;
      }
      pen.stroke(n, (crest ? 1.35 : 0.8) * e.fine, q >= 1 ? 1 : clamp(q * 1.8 - (j % 5) * 0.15, 0, 1));
    }
  });
}

/*
 * The great light round the clock: the sun by day and the moon by night. It rises at dawn and in the evening of the
 * night, stands round the clock and sinks behind the hills at dusk; it never comes up as far as the clock's digits.
 */
export function haloAt(time, u, W, H, t = 0) {
  const up = { dawn: 1 - ease(u), day: 0.12 * (2 * u - 1) ** 2, dusk: ease(u), night: 0.75 * (2 * u - 1) ** 4 }[time] ?? 0;
  return [W / 2, H * (0.352 + 0.085 * up + 0.0025 * sin(t * 0.23)), min(H * 0.32, W * 0.45)];
}
// how much of it shows at a point: nothing below the crest of the hills in front
const behind = (e, x, y) => (y > e.yH + 4 ? 0 : 1 - ease((y - (e.yH - ridge(e.hills, x, e.H, e.t) * 0.55 - e.H * 0.02)) / (e.H * 0.025)));
// one stroke round it (or part of the way): its radius and its light at each angle
function round(pen, e, n, w, from, to, drawn, rad, light) {
  const [cx, cy] = e.halo, { X, Y, C } = pen;
  for (let i = 0; i < n; i++) { const g = from + i / (n - 1) * (to - from), r = rad(g, i / (n - 1)), x = X[i] = cx + cos(g) * r, y = Y[i] = cy + sin(g) * r, c = light(g, i / (n - 1)), k = behind(e, x, y); for (let j = 0; j < 3; j++) C[i * 3 + j] = c[j] * k; }
  pen.stroke(n, w, drawn);
}
const tone = [0, 0, 0], blend = (a, b, q, k) => { for (let j = 0; j < 3; j++) tone[j] = (a[j] + (b[j] - a[j]) * q) * k; return tone; };
const SUN = { dawn: ['#ffd0a0', '#ff7a5c', '#fff0dc'], day: ['#ffdf90', '#ffa030', '#fff6dc'], dusk: ['#ffb060', '#ff4e3c', '#ffe6c0'] };
const suns = {};

/** The sun: threads of fire wound round and round, boiling; rays that come and go; now and then a loop leaps off its edge. */
export function drawSun(pen, e, drawn, k, flare) {
  const { halo: [cx, cy, R], H, t, fine } = e, [A, B, D] = suns[e.look.time] || (suns[e.look.time] = (SUN[e.look.time] || SUN.day).map(c => torch(c, 1.25))), hot = 1 + flare * 0.9, from = PI / 2, TW = from + TAU;
  const boil = (g, j, s) => sin(g * (5 + j % 4) + t * (0.7 + j * 0.09) * s + j * 2.1) * 0.5 + sin(g * (11 + j % 5) - t * (1.15 - j * 0.05) * s + j) * 0.32 + sin(g * 3 - t * 0.31 + j * 4) * 0.5;
  // the bright edge, then the fire outside it, looser the further out
  for (const d of [-0.007, -0.0035, 0, 0.0035, 0.007]) round(pen, e, 181, 1.9 * fine, from, TW, drawn, g => R * (1 + d + 0.0028 * boil(g, 3, 1)), g => blend(A, D, 0.75, (0.75 + 0.2 * sin(g * 3 - t * 0.6)) * k * hot));
  for (let j = 0; j < 13; j++) { const out = 0.012 + j * 0.0068, am = 0.007 + j * 0.0034 + flare * 0.012, s = j % 2 ? 1 : -1; round(pen, e, 200, (1.3 - j * 0.035) * fine, from, TW, clamp(drawn * 1.5 - j * 0.04, 0, 1), g => R * (1 + out + am * boil(g, j, s)), g => { const b = 0.5 + 0.5 * sin(g * 2 + j * 1.7 - t * 0.5 * s); return blend(A, B, 0.25 + j * 0.055, (0.95 - j * 0.05) * (0.4 + 0.95 * b * b) * k * hot); }); }
  // rays: each grows, wavers and goes, and another takes its place
  if (drawn >= 1) for (let i = 0; i < 64; i++) {
    const life = 3.2 + (i * 0.37 % 1) * 3.6, p = t / life + i * 0.618, gen = Math.floor(p), q = p - gen, g = ((i + (gen * 0.618 + i * 0.31) % 1) / 64) * TAU + t * 0.012, len = R * (0.09 + 0.24 * ((gen * 0.37 + i * 0.73) % 1) ** 2.2) * (1 + flare * 0.8), l = sin(q * PI) ** 0.8, n = 9, { X, Y, C } = pen;
    for (let m = 0; m < n; m++) { const f = m / (n - 1), r = R * 1.02 + len * f * (0.35 + 0.65 * l), h = g + sin(f * 3 + t * 0.8 + i) * 0.022 * f, x = X[m] = cx + cos(h) * r, y = Y[m] = cy + sin(h) * r, c = blend(A, B, f, 1.15 * l * (1 - f) ** 1.2 * min(1, f * 6 + 0.2) * k * hot * behind(e, x, y)); for (let j = 0; j < 3; j++) C[m * 3 + j] = c[j]; }
    pen.stroke(n, 1.2 * fine);
  }
  // loops of fire that rise off the edge and fall back
  if (drawn >= 1) for (let i = 0; i < 3; i++) {
    const life = 9 + i * 2.7, p = t / life + i * 0.41, gen = Math.floor(p), q = p - gen, g0 = -PI * (0.04 + 0.92 * ((gen * 0.618 + i * 0.37) % 1)), wide = 0.05 + 0.05 * ((gen * 0.77 + i * 0.2) % 1), up = sin(min(1, q * 1.25) * PI) ** 1.2 * (0.1 + 0.06 * ((gen * 0.31) % 1));
    if (up > 0.004) for (let j = 0; j < 4; j++) round(pen, e, 30, 1.3 * fine, g0 - wide * (1 - j * 0.12), g0 + wide * (1 - j * 0.12), 1, (_, f) => R * (1.004 + up * (1 - j * 0.13) * sin(f * PI) ** 0.7), (_, f) => blend(D, B, 0.35 + j * 0.16, (0.85 - j * 0.13) * (0.45 + 0.55 * sin(f * 9 - t * 3 + j)) ** 2 * k * hot));
  }
  if (drawn < 1) { const g = from + drawn * TAU, x = cx + cos(g) * R, y = cy + sin(g) * R; pen.glow(x, y, H * 0.13, A, 1.2 * behind(e, x, y)); }
}

const PALE = torch('#e8f0ff', 1.25), COOL = torch('#8fb4ff', 1.2);
// the seas on its face, as [angle, how far out, size], and a few craters with rays: kept to the rim, off the clock
const SEAS = [[-2.5, 0.83, 0.1], [-2.18, 0.86, 0.075], [-0.72, 0.84, 0.095], [-0.36, 0.88, 0.065], [2.86, 0.88, 0.06], [-1.72, 0.89, 0.055], [-1.2, 0.9, 0.045], [0.2, 0.87, 0.055]];
/** The moon in its phase: a bright limb on its lit side, thick as the phase is full, and earthshine round the rest. */
export function drawMoon(pen, e, drawn, k, flare, lit, right) {
  const { halo: [cx, cy, R], H, t, fine } = e, from = PI / 2, TW = from + TAU, turn = right ? -0.35 : PI + 0.35, hot = 1 + flare * 0.9, wax = lit ** 0.7;
  // the lit half, soft where it goes over into the dark; near full it reaches right round
  const day = g => { const c = cos(g - turn), a = clamp((c + 0.22 + 1.1 * max(0, lit - 0.62) / 0.38) / 0.75, 0, 1); return a * a * (3 - 2 * a) * min(1, lit * 9); };
  for (let j = 0; j < 17; j++) { const f = j / 16; round(pen, e, 150, (1.95 - f * 0.6) * fine, from, TW, clamp(drawn * 1.3 - f * 0.3, 0, 1), g => R * (1 - f * (0.012 + 0.062 * wax) * day(g) - 0.002 * f * sin(g * 7 + j)), g => { const d = day(g), run = exp(-(((g / TAU - t * 0.035 - j * 0.004) % 1 + 1) % 1) * 9); return blend(PALE, COOL, f * 0.75, ((0.98 - 0.86 * f ** 0.6) * d * (0.86 + 0.14 * sin(g * 23 + j * 2.3)) + 0.022 + (j ? 0 : 0.2) + run * (j ? 0.03 : 0.5)) * k * hot); }); }
  // halos of moonlight in the thin air, slowly breathing
  for (let j = 0; j < 4; j++) round(pen, e, 120, 1 * fine, from, TW, drawn, g => R * (1.03 + j * 0.028 + 0.005 * sin(g * 2 + t * 0.3 + j) + 0.008 * sin(t * 0.21 + j)), g => blend(COOL, e.L.b, j / 3, (0.2 - j * 0.04) * (0.25 + 0.75 * day(g)) * (0.7 + 0.3 * sin(g * 3 - t * 0.4 + j * 2)) * k * hot));
  const { X, Y, C } = pen;
  for (const [i, [g, out, size]] of SEAS.entries()) {   // rocking a little, as the moon does
    const a = g + 0.035 * sin(t * 0.09), x0 = cx + cos(a) * R * out, y0 = cy + sin(a) * R * out, b = day(g) * k * 0.3 * drawn; if (b < 0.01) continue;
    for (const z of [1, 0.66, 0.36]) { const n = 27; for (let m = 0; m < n; m++) { const h = m / (n - 1) * TAU, r = R * size * z * (1 + 0.06 * sin(h * 3 + i * 2) + 0.03 * sin(h * 5 + i)), rx = cos(h) * r * 0.62, ry = sin(h) * r * 1.2; X[m] = x0 + rx * cos(a) - ry * sin(a); Y[m] = y0 + rx * sin(a) + ry * cos(a); const c = blend(PALE, COOL, 0.6, b * (0.6 + 0.4 * sin(h + t * 0.3 + i)) * behind(e, X[m], Y[m])); for (let j = 0; j < 3; j++) C[m * 3 + j] = c[j]; } pen.stroke(n, 0.9 * fine); }
  }
  if (drawn >= 1) for (let i = 0; i < 26; i++) { const g = i * 2.4 + t * (0.02 + (i % 5) * 0.006), r = R * (1.02 + ((i * 0.618 + t * 0.012) % 1) * 0.2), x = cx + cos(g) * r, y = cy + sin(g) * r, q = sin(((i * 0.618 + t * 0.012) % 1) * PI) * max(0, sin(t * 1.1 + i * 2)) * (0.3 + 0.7 * day(g)) * k * behind(e, x, y) * hot; pen.glow(x, y, 6 * fine, PALE, q); }   // dust in its light
  if (drawn < 1) { const g = from + drawn * TAU, x = cx + cos(g) * R, y = cy + sin(g) * R; pen.glow(x, y, H * 0.13, PALE, 1.1 * behind(e, x, y)); }
}

/** The swell: threads of light across the top of the water, higher as it blows. */
export function drawSwell(pen, e, drawn) {
  const { W, H, t, yH, L } = e, { X, Y, C } = pen, n = 100, R = e.rough;
  for (let j = 0; j < 13; j++) {
    const z = j / 12, y0 = yH + H * (0.002 + z * z * 0.075), amp = H * (0.0035 + 0.0085 * z) * (0.75 + R * 2.4), v = 0.5 + 0.35 * (j % 3), warm = j % 5 === 2;
    for (let i = 0; i < n; i++) {
      const x = -20 + i / (n - 1) * (W + 40), p = x / H, s = sin(p * (5.2 - z * 2) + t * v + j * 1.7) * 0.5 + sin(p * (11 - z * 3) - t * v * 0.8 + j * 2.9) * 0.3 + sin(p * 2.1 + t * 0.3 + j) * 0.5, run = 0.5 + 0.5 * sin(p * 3 - t * 0.4 + j * 2.2), g = (0.1 + 0.62 * run ** 3) * (1 - z * 0.45) * (0.7 + max(0, s) * 0.7) * e.gain * (1 + e.tide * 1.2);
      X[i] = x; Y[i] = y0 - s * amp - (R > 0.4 ? max(0, s - 0.45) * amp * 1.4 : 0); for (let c = 0; c < 3; c++) C[i * 3 + c] = mix(mix(L.a[c], L.b[c], 0.5 + 0.5 * sin(p + j)), L.c[c], warm ? run * 0.8 : 0) * g;
    }
    pen.stroke(n, (1.35 - z * 0.4) * e.fine, clamp(drawn * 2 - j * 0.08, 0, 1));
  }
}

const HULL = { tl: [-1, -0.15], tr: [1, -0.49], top: [0, -0.62], sl: [-0.3, -0.06], sr: [0.27, -0.27], mid: [0.14, 0.26], bl: [-0.65, 0.52], bm: [0.04, 0.56], br: [0.7, 0.33] };
const FOLDS = [[['tl', 'sl', 'mid'], '#ffc860', 0.75], [['tr', 'sr', 'mid'], '#ffb850', 0.62], [['top', 'sl', 'mid'], '#ffd870', 1.35], [['top', 'sr', 'mid'], '#ffc050', 0.95], [['tl', 'mid', 'bl'], '#ff9a3a', 0.6], [['tr', 'mid', 'br'], '#ff8e34', 0.5], [['bl', 'mid', 'bm'], '#ff7a28', 0.42], [['bm', 'mid', 'br'], '#ff7024', 0.34]].map(([p, c, k]) => [p, torch(c, 0.8), k]);
const EDGE = torch('#ffcf80', 1);
/** A folded paper boat with a light inside it. */
export function drawBoat(pen, x, y, s, tilt, k, face = 1, drawn = 1) {
  const c = cos(tilt), n = sin(tilt), P = {}; for (const [i, [px, py]] of Object.entries(HULL)) { const a = px * s * face, b = py * s - s * 0.3; P[i] = [x + a * c - b * n, y + a * n + b * c]; }
  const a = clamp(drawn * 2 - 1, 0, 1) * k; for (const [[i, j, l], col, g] of FOLDS) pen.veil([[...P[i], col, g * a], [...P[j], col, g * a], [...P[l], col, g * a * 1.25]]);
  const { X, Y, C } = pen; for (const path of [['tl', 'sl', 'top', 'sr', 'tr', 'br', 'bm', 'bl', 'tl', 'mid', 'tr'], ['top', 'mid']]) { let m = 0; for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < 5; j++) { X[m] = mix(P[path[i]][0], P[path[i + 1]][0], j / 5); Y[m++] = mix(P[path[i]][1], P[path[i + 1]][1], j / 5); } const z = P[path[path.length - 1]]; X[m] = z[0]; Y[m++] = z[1]; for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = EDGE[j] * 0.8 * k; pen.stroke(m, clamp(s / 55, 0.7, 1.4), drawn); }
  pen.glow(x + (P.mid[0] - x) * 0.6, y - s * 0.35, s * 3.4, FOLDS[4][1], 0.3 * a); pen.glow(P.mid[0], P.mid[1] - s * 0.22, s * 0.8, EDGE, 0.32 * a);
}

/** Kelp: ribbons swaying up from the sea bed in the two corners. */
export function kelpOf(seed, W, H) { const r = rngOf(seed); return Array.from({ length: 34 }, (_, i) => { const s = i % 2 ? 1 : 0, q = r() ** 1.5 * 0.24; return { x: W * (s ? 1 - q : q), h: H * (0.09 + r() * 0.2) * (1 - q * 2.4), ph: r() * TAU, warm: r() < 0.14, k: 0.5 + r() * 0.5, leaf: r() < 0.75 }; }); }
export function drawKelp(pen, kelp, e, drawn) {
  const { H, t, L } = e, { X, Y, C } = pen, n = 24;
  for (const [i, s] of kelp.entries()) for (const f of s.leaf ? [0, 1, 2] : [0]) {
    for (let j = 0; j < n; j++) { const q = j / (n - 1), sway = sin(t * 0.55 + s.ph - q * 2.6) * 0.16 * q * (1 + e.rough * 0.8) + (s.push || 0) * q * q; X[j] = s.x + sway * s.h + (f ? sin(q * 17 + s.ph) * s.h * 0.05 * (f > 1 ? -1 : 1) * sin(q * PI) : 0); Y[j] = H + 4 - q * s.h; const g = 0.42 * s.k * (f ? 0.6 : 1) * e.gain * (0.35 + 0.65 * q) * (0.6 + 0.6 * exp(-(((q - t * 0.11 - s.ph) % 1 + 1) % 1) * 6)); for (let c = 0; c < 3; c++) C[j * 3 + c] = (s.warm ? L.c[c] : mix(L.a[c], L.b[c], (i % 5) / 4)) * g; }
    pen.stroke(n, 1.15 * e.fine, clamp(drawn * 2 - (i % 7) * 0.12, 0, 1)); if (!f && drawn >= 1) pen.glow(X[n - 1], Y[n - 1], 9 * e.fine, s.warm ? L.c : L.d, 0.5 * s.k * e.gain);
  }
}

const VEILS = [['#3affb0', '#3a8cff'], ['#50ffd0', '#9a5cff'], ['#7affc0', '#ff6ad0']].map(p => p.map(c => torch(c, 1.5)));
/** The northern lights: hanging curtains, folded and slowly unfolding. */
export function drawAurora(pen, e, k) {
  const { W, H, t } = e, n = 90; if (k <= 0) return;
  VEILS.forEach(([a, b], j) => {
    const mid = [], top = []; for (let i = 0; i <= n; i++) { const p = i / n, x = W * (p * 1.2 - 0.1) + sin(p * 9 + t * 0.12 + j * 2) * H * 0.05, y = H * (0.3 - j * 0.045 + 0.06 * sin(p * 5 + j * 1.7 + t * 0.07) + 0.02 * sin(p * 17 - t * 0.2)), ray = 0.35 + 0.65 * (0.5 + 0.5 * sin(p * 60 + sin(p * 13 + t * 0.3) * 4 + t * 0.5)) ** 2, g = k * 0.2 * ray * sin(p * PI) ** 0.6 * (0.6 + 0.4 * sin(p * 6 - t * 0.25 + j * 2)), h = H * (0.15 + 0.07 * sin(p * 11 + j + t * 0.16)); mid.push([x, y, a, g], [x + H * 0.008, y - h * 0.4, b, g * 0.6]); top.push([x + H * 0.008, y - h * 0.4, b, g * 0.6], [x + H * 0.02, y - h, b, 0]); }
    pen.veil(mid); pen.veil(top);
  });
}
export const wave = (e, x) => sin(x / e.H * 9 + e.t * 0.7) * sin(x / e.H * 3.7 - e.t * 0.4) * e.H * 0.0035 * (1 + e.rough * 2.5);
