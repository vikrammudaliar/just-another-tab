// The movement: what it is made of, where every wheel sits, and how the hour, the weather and the season light it.
// The middle of the dial is 0, 0; a unit is about a ninth of the window's height. The great wheel turns under the dial
// once a minute and drives the rest, and since every tooth is the same size, any two wheels that touch really mesh.

import { M, RY, RZ, Shape, T, TAU, circle, curve, fillet, mix, rngOf, smooth, strap } from './metal.js';
import { lamp, rgb } from './forge.js';

const { sin, cos, PI, hypot, atan2 } = Math;

/* ---------- metals ---------- */

export const K = { brass: 0, rose: 1, gold: 2, steel: 3, blue: 4, iron: 5, bridge: 6, plate: 7, dial: 8, ruby: 9, dark: 10, copper: 11, shine: 12, lamp: 13, enamelA: 14, enamelB: 15, feather: 16, wing: 17, cream: 18, eye: 19, shell: 20, bronze: 21, polish: 22 };
//             colour, roughness, metal?, pattern, its scale, glow
const METAL = {
  brass: ['#e2b25c', 0.34, 1, 1, 1], rose: ['#e09a72', 0.33, 1, 1, 1], gold: ['#f0c878', 0.26, 1, 0, 1], steel: ['#c6c8cc', 0.34, 1, 1, 1], blue: ['#3558b8', 0.24, 1, 0, 1], iron: ['#6b5c50', 0.5, 1, 1, 1],
  bridge: ['#d4c8b2', 0.34, 1, 2, 2.6], plate: ['#c9a568', 0.4, 1, 3, 3.4], dial: ['#20304a', 0.4, 0.75, 4, 1], ruby: ['#e01848', 0.2, 0, 5, 1], dark: ['#15110e', 0.6, 0, 0, 1], copper: ['#d9835a', 0.36, 1, 7, 5],
  shine: ['#ecc06c', 0.2, 1, 0, 1], lamp: ['#ffb050', 0.4, 0, 10, 1, 5], enamelA: ['#0f7f86', 0.3, 0, 6, 3], enamelB: ['#c8323c', 0.3, 0, 6, 3], feather: ['#d8a860', 0.32, 1, 8, 16], wing: ['#3fb0c8', 0.3, 0.3, 12, 5],
  cream: ['#f0e2c4', 0.35, 0, 6, 0], eye: ['#7dffd0', 0.3, 0, 10, 1, 4], shell: ['#b04a5c', 0.25, 0, 12, 4], bronze: ['#a8743c', 0.3, 1, 0, 1], polish: ['#d07a54', 0.27, 1, 0, 1],
};
export const NAMES = Object.keys(METAL);

// each season: the enamel of the dial, its emblem, what the creatures are enamelled in, the metal that leads, who is there
export const SEASON = {
  winter: { dial: '#1c3560', a: '#2f6fb0', b: '#dfe8f2', shell: '#5a7fc0', wing: '#8fc8ee', brass: '#dcb878', rose: '#c8c6c8', emblem: 'flake', who: ['owl', 'beetle', 'snail'] },
  plum: { dial: '#3c1c48', a: '#8a3f8e', b: '#e07aa8', shell: '#a04a90', wing: '#d08ad8', brass: '#e0b468', rose: '#e0a08c', emblem: 'plum', who: ['hummingbird', 'snail', 'beetle'] },
  sakura: { dial: '#57283e', a: '#d0608a', b: '#f2b0c4', shell: '#d87890', wing: '#f4a8c4', brass: '#e4ba74', rose: '#eaa48c', emblem: 'sakura', who: ['hummingbird', 'dragonfly', 'snail'] },
  summer: { dial: '#0e4450', a: '#0f8f88', b: '#e8842c', shell: '#d8782c', wing: '#38c0b8', brass: '#e8b650', rose: '#e09468', emblem: 'sun', who: ['octopus', 'dragonfly', 'beetle'] },
  autumn: { dial: '#4a2012', a: '#b8481c', b: '#d89a24', shell: '#b85a20', wing: '#e88a30', brass: '#e0a650', rose: '#d47c50', emblem: 'leaf', who: ['owl', 'beetle', 'snail'] },
  cool: { dial: '#22324e', a: '#2f7f94', b: '#e8a83c', shell: '#d09030', wing: '#7cc4d4', brass: '#e2b660', rose: '#d89a78', emblem: 'marigold', who: ['owl', 'hummingbird', 'snail'] },
  spring: { dial: '#4a1c1c', a: '#d2491e', b: '#f0b02c', shell: '#d8542c', wing: '#f09038', brass: '#e8b454', rose: '#e08c64', emblem: 'palash', who: ['hummingbird', 'beetle', 'dragonfly'] },
  hot: { dial: '#5a260c', a: '#d86a18', b: '#f4c83a', shell: '#e09a28', wing: '#ffb83c', brass: '#f0b848', rose: '#e08850', emblem: 'sun', who: ['dragonfly', 'octopus', 'beetle'] },
  monsoon: { dial: '#0c4036', a: '#128060', b: '#3a5cc0', shell: '#2f9a70', wing: '#40c890', brass: '#d8ae58', rose: '#c98c60', emblem: 'peacock', who: ['octopus', 'snail', 'dragonfly'] },
  postmonsoon: { dial: '#2e2258', a: '#5a48b0', b: '#f0a030', shell: '#8a50b0', wing: '#a088e8', brass: '#e6b254', rose: '#dc9468', emblem: 'lotus', who: ['octopus', 'owl', 'hummingbird'] },
};

export function metals(season) {
  const Z = SEASON[season] || SEASON.summer, swap = { brass: Z.brass, rose: Z.rose, enamelA: Z.a, enamelB: Z.b, shell: Z.shell, wing: Z.wing, dial: Z.dial }, A = [], B = [];
  for (const [k, [c, r, m, p, s, g = 0]] of Object.entries(METAL)) { A.push(...rgb(swap[k] || c), r); B.push(m, p, s, g); }
  return { A: new Float32Array(A), B: new Float32Array(B), enamel: rgb(Z.dial) };
}

/* ---------- light ---------- */

// what is behind (low, middle, high, the glow of the sun or the fire), where the glow is, the lamp, the side light, the
// furnace, the window reflected in everything, the room (floor, walls, ceiling), and how much the lamps inside show
export const HOUR = {
  dawn: { haze: ['#5a2f2c', '#c07a5c', '#6f7fa8'], glow: ['#ffb27a', 1.1], sun: [[-0.95, -0.35], [-0.75, 0.25]], key: ['#ffd2a6', 3.1], rim: ['#7fa0e0', 0.9], fire: ['#ff7a3a', 0.75], win: ['#ffd8b8', 1.9], amb: ['#3a1e16', '#4a3a3a', '#5c6484'], glowUp: 0.55, stars: 0 },
  day: { haze: ['#4a2f1a', '#a87a44', '#8ea6ba'], glow: ['#ffe9bc', 1.05], sun: [[-0.8, 0.55], [0.8, 0.55]], key: ['#fff0d8', 3.7], rim: ['#a8c4ec', 1.0], fire: ['#ff8a40', 0.45], win: ['#f2f6ff', 2.3], amb: ['#38261a', '#5a4c3e', '#7c8698'], glowUp: 0.3, stars: 0 },
  dusk: { haze: ['#4a1c14', '#c05a28', '#4c3a6a'], glow: ['#ff9040', 1.25], sun: [[0.8, 0.2], [0.95, -0.4]], key: ['#ffb878', 3.1], rim: ['#7078d0', 0.9], fire: ['#ff5e1e', 1.0], win: ['#ffbe88', 1.8], amb: ['#3c1810', '#4c322c', '#4a4470'], glowUp: 0.7, stars: 0 },
  night: { haze: ['#5a1f0a', '#2a1a1e', '#0c1428'], glow: ['#ff6a1e', 0.8], sun: [[0, -1.15], [0, -1.15]], key: ['#ffd0a0', 2.0], rim: ['#6f98ec', 1.35], fire: ['#ff6a24', 0.72], win: ['#98b8f4', 1.35], amb: ['#2c140c', '#20202c', '#243258'], glowUp: 1, stars: 0.7 },
};
export const AIR = {
  clear: { key: 1, sun: 1 }, cloudy: { key: 0.72, sun: 0.35, cool: 0.35 }, fog: { key: 0.6, sun: 0.45, cool: 0.3, mist: 0.85, fogK: 1.9 }, haze: { key: 0.85, sun: 0.9, fogK: 1.7, tint: ['#d8a868', 0.12] }, dust: { key: 0.72, sun: 0.7, fogK: 2.1, tint: ['#b9783a', 0.3] },
  rain: { key: 0.66, sun: 0.25, cool: 0.45, wet: 0.9, rain: 0.75, mist: 0.1 }, snow: { key: 0.85, sun: 0.4, cool: 0.5, snow: 0.8, frost: 1, mist: 0.06 }, storm: { key: 0.45, sun: 0.12, cool: 0.55, wet: 1, rain: 1, mist: 0.12 },
};
export function lightOf(time, wx, u) {
  const h = HOUR[time] || HOUR.day, a = AIR[wx] || AIR.clear, grey = (c, k) => { const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return c.map((v, i) => mix(v, l * [0.82, 1, 1.24][i], k)); }, cool = a.cool || 0, C = (p, k = 1) => grey(lamp(p[0], p[1]), cool).map(v => v * k), dim = 0.55 + 0.45 * a.key;
  const at = h.sun.map((_, i) => mix(h.sun[0][i], h.sun[1][i], u)); at[0] = mix(h.sun[0][0], h.sun[1][0], u); at[1] = mix(h.sun[0][1], h.sun[1][1], u) + (time === 'day' ? 0.35 * sin(u * PI) : 0);
  const kx = time === 'day' ? mix(-0.75, 0.35, u) : time === 'dusk' ? 0.5 : -0.6, key = [kx, 0.85, 1.05], l = hypot(...key);
  return { haze: [...h.haze.flatMap(c => grey(rgb(c), cool).map(v => v * 0.5 * dim)), ...grey(rgb(h.glow[0]), cool * 0.6)], sun: [at[0], at[1], h.glow[1] * a.sun * 0.55, 0], key: key.map(v => v / l), keyC: C(h.key, a.key), rimC: C(h.rim), fireC: lamp(h.fire[0], h.fire[1]), win: C(h.win, a.key), amb: h.amb.flatMap(c => grey(rgb(c), cool).map(v => v * 1.5)), glow: Math.min(1.2, h.glowUp + (1 - a.key) * 0.5), stars: a.sun > 0.8 ? h.stars : 0,
    fog: 0.23 * (a.fogK || 1), wet: a.wet || 0, snow: a.snow || 0, rain: a.rain || 0, frost: a.frost || 0, mist: a.mist || 0, mistC: grey(rgb(h.haze[2]), 0.5).map((v, i) => v * 0.7 + rgb(h.haze[1])[i] * 0.35 + 0.03), dust: a.tint ? a.tint[1] : 0, tintC: a.tint ? rgb(a.tint[0]).map(v => v * dim * (time === 'night' ? 0.3 : 0.75)) : null };
}

/* ---------- the dial ---------- */

const stroke = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); if (close) g.closePath(); };
function numeral(g, s, h) {   // I, V and X cut as on a watch: thick and thin, with fine feet
  const w = { I: 0.34, V: 0.78, X: 0.8 }, W = [...s].reduce((a, c) => a + w[c], 0); let x = -W / 2 * h; const bar = (x0, y0, x1, y1, t) => { stroke(g, [[x0 - t / 2, y0], [x0 + t / 2, y0], [x1 + t / 2, y1], [x1 - t / 2, y1]], true); g.fill(); }, foot = (x0, x1, y) => g.fillRect(x0, y - h * 0.022, x1 - x0, h * 0.044), a = -h / 2, b = h / 2, thick = h * 0.17, thin = h * 0.055;
  for (const c of s) { const q = w[c] * h, m = x + q / 2; if (c === 'I') { bar(m, a, m, b, thick); foot(m - h * 0.15, m + h * 0.15, a); foot(m - h * 0.15, m + h * 0.15, b); } else if (c === 'V') { bar(x + h * 0.15, a, m, b, thick); bar(x + q - h * 0.12, a, m, b, thin); foot(x, x + h * 0.32, a); foot(x + q - h * 0.25, x + q, a); } else { bar(x + h * 0.15, a, x + q - h * 0.15, b, thick); bar(x + q - h * 0.14, a, x + h * 0.14, b, thin); foot(x, x + h * 0.32, a); foot(x + q - h * 0.27, x + q, a); foot(x, x + h * 0.27, b); foot(x + q - h * 0.32, x + q, b); } x += q; }
}
const petals = (g, n, r, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); fn(g, r, i); g.restore(); } };
export const EMBLEM = {
  flake: (g, r) => petals(g, 6, r, () => { g.lineWidth = r * 0.07; stroke(g, [[0, 0], [0, -r]]); g.stroke(); for (const [d, l] of [[0.42, 0.3], [0.66, 0.24], [0.86, 0.13]]) { stroke(g, [[-l * r * 0.8, -(d + l * 0.62) * r], [0, -d * r], [l * r * 0.8, -(d + l * 0.62) * r]]); g.stroke(); } }),
  plum: (g, r) => { petals(g, 5, r, () => { g.beginPath(); g.arc(0, -r * 0.6, r * 0.34, 0, TAU); g.lineWidth = r * 0.06; g.stroke(); g.lineWidth = r * 0.03; for (const a of [-0.3, 0, 0.3]) { stroke(g, [[0, 0], [sin(a) * r * 0.5, -cos(a) * r * 0.5]]); g.stroke(); g.beginPath(); g.arc(sin(a) * r * 0.54, -cos(a) * r * 0.54, r * 0.04, 0, TAU); g.fill(); } }); g.beginPath(); g.arc(0, 0, r * 0.1, 0, TAU); g.fill(); },
  sakura: (g, r) => { petals(g, 5, r, () => { g.beginPath(); g.moveTo(0, -r * 0.14); g.bezierCurveTo(-r * 0.5, -r * 0.45, -r * 0.34, -r * 0.95, -r * 0.1, -r); g.lineTo(0, -r * 0.86); g.lineTo(r * 0.1, -r); g.bezierCurveTo(r * 0.34, -r * 0.95, r * 0.5, -r * 0.45, 0, -r * 0.14); g.lineWidth = r * 0.055; g.stroke(); g.lineWidth = r * 0.028; for (const a of [-0.22, 0.22]) { stroke(g, [[0, 0], [sin(a) * r * 0.5, -cos(a) * r * 0.5]]); g.stroke(); } }); g.beginPath(); g.arc(0, 0, r * 0.09, 0, TAU); g.fill(); },
  sun: (g, r) => { g.lineWidth = r * 0.06; g.beginPath(); g.arc(0, 0, r * 0.4, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.26, 0, TAU); g.fill(); petals(g, 16, r, (_, __, i) => { if (i % 2) { stroke(g, [[0, -r * 0.5], [0, -r * 0.82]]); g.stroke(); } else { stroke(g, [[-r * 0.1, -r * 0.5], [0, -r], [r * 0.1, -r * 0.5]], true); g.fill(); } }); },
  leaf: (g, r) => { g.save(); g.translate(0, r * 0.2); const p = [[0, 1.25], [0.03, 0.55], [0.42, 0.66], [0.38, 0.5], [0.85, 0.2], [0.72, 0.1], [0.82, -0.28], [0.55, -0.2], [0.5, -0.36], [0.24, -0.06], [0.36, -0.72], [0.18, -0.62], [0, -1.1]]; stroke(g, [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * r * 0.95, y * r * 0.85]), true); g.lineWidth = r * 0.055; g.stroke(); g.lineWidth = r * 0.03; for (const [x, y] of [[0, -0.8], [0.55, 0.12], [-0.55, 0.12], [0.24, -0.4], [-0.24, -0.4]]) { stroke(g, [[0, r * 0.46], [x * r, y * r]]); g.stroke(); } g.restore(); },
  marigold: (g, r) => { for (const [n, d, s, o] of [[14, 0.78, 0.17, 0], [11, 0.52, 0.14, 0.2], [7, 0.27, 0.11, 0.1]]) { g.save(); g.rotate(o); g.lineWidth = r * 0.045; petals(g, n, r, () => { g.beginPath(); g.arc(0, -r * d, r * s, PI * 0.95, PI * 2.05); g.stroke(); }); g.restore(); } g.beginPath(); g.arc(0, 0, r * 0.1, 0, TAU); g.fill(); },
  palash: (g, r) => { g.lineWidth = r * 0.055; for (const [a, s] of [[-0.95, 0.85], [-0.48, 1], [0, 1.1], [0.48, 1], [0.95, 0.85]]) { g.save(); g.translate(0, r * 0.62); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.3, -r * 0.5 * s, -r * 0.16, -r * 1.2 * s, r * 0.14, -r * 1.45 * s); g.bezierCurveTo(r * 0.22, -r * 0.9 * s, r * 0.2, -r * 0.4 * s, 0, 0); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, r * 0.66, r * 0.13, 0, TAU); g.fill(); },
  peacock: (g, r) => { g.lineWidth = r * 0.05; for (const [y, a, b] of [[-0.3, 0.52, 0.7], [-0.22, 0.34, 0.45], [-0.14, 0.18, 0.24]]) { g.beginPath(); g.ellipse(0, r * y, r * a, r * b, 0, 0, TAU); a < 0.2 ? g.fill() : g.stroke(); } stroke(g, [[0, r * 0.3], [0, r * 1.15]]); g.stroke(); g.lineWidth = r * 0.026; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { stroke(g, [[0, r * (0.45 + i * 0.075)], [s * r * (0.5 - i * 0.035), r * (0.18 + i * 0.085)]]); g.stroke(); } },
  lotus: (g, r) => { g.lineWidth = r * 0.05; for (const [a, s] of [[-1.25, 0.8], [1.25, 0.8], [-0.82, 0.92], [0.82, 0.92], [-0.4, 1], [0.4, 1], [0, 1.08]]) { g.save(); g.translate(0, r * 0.5); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-r * 0.36, -r * 0.7 * s, 0, -r * 1.32 * s); g.quadraticCurveTo(r * 0.36, -r * 0.7 * s, 0, 0); g.stroke(); g.restore(); } stroke(g, [[-r * 0.75, r * 0.68], [r * 0.75, r * 0.68]]); g.stroke(); },
};
/** The dial as a picture: red is height, green is gold, blue is shade. It holds the moon in its phase and the season's emblem. */
export function dialPicture(season, moon = { lit: 1, waxing: true }, south = false, px = 2048) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / 7.2, gold = '#ffff00'; g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.translate(px / 2, px / 2); g.scale(k, k); g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = gold;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }; ring(2.9, 0.03); ring(3.46, 0.022); ring(2.98, 0.01);
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, five = i % 5 === 0; g.save(); g.rotate(a); if (five) { stroke(g, [[0, -3.43], [0.04, -3.36], [0, -3.29], [-0.04, -3.36]], true); g.fill(); } else { g.fillRect(-0.007, -3.42, 0.014, 0.09); } g.restore(); }
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { g.save(); g.rotate(i / 12 * TAU); g.translate(0, -3.12); if (i > 3 && i < 9) g.rotate(PI); numeral(g, s, 0.27); g.restore(); });
  // the moon, in a window at the top
  g.save(); g.translate(0, -2.32); g.fillStyle = '#0000ff'; g.beginPath(); g.arc(0, 0, 0.36, 0, TAU); g.fill(); g.fillStyle = g.strokeStyle = gold; ringAt(g, 0.36, 0.02); const f = moon.lit ?? 1, side = (moon.waxing ? 1 : -1) * (south ? -1 : 1); if (f > 0.02) { g.beginPath(); const R = 0.25, q = 1 - 2 * f; for (let i = 0; i <= 30; i++) { const a = -PI / 2 + i / 30 * PI; g.lineTo(side * R * cos(a), R * sin(a)); } for (let i = 30; i >= 0; i--) { const a = -PI / 2 + i / 30 * PI; g.lineTo(side * R * cos(a) * q, R * sin(a)); } g.fill(); } for (const [x, y] of [[-0.3, -0.1], [0.29, 0.12], [0.14, -0.3], [-0.12, 0.3]]) { g.beginPath(); g.arc(x, y, 0.012, 0, TAU); g.fill(); }
  for (const s of [-1, 1]) { g.lineWidth = 0.014; g.beginPath(); g.arc(s * 0.62, 0, 0.09, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(s * 0.42, 0); g.bezierCurveTo(s * 0.62, -0.22, s * 0.86, 0.02, s * 1.12, 0.1); g.stroke(); g.beginPath(); g.arc(s * 1.15, 0.11, 0.022, 0, TAU); g.fill(); } g.restore();
  g.save(); g.translate(0, 2.2); (EMBLEM[(SEASON[season] || SEASON.summer).emblem])(g, 0.36); g.restore(); for (const s of [-1, 1]) { g.lineWidth = 0.014; g.beginPath(); g.moveTo(s * 0.55, 2.2); g.bezierCurveTo(s * 0.75, 2.02, s * 0.95, 2.3, s * 1.2, 2.06); g.stroke(); g.beginPath(); g.arc(s * 1.22, 2.05, 0.022, 0, TAU); g.fill(); }
  return c;
}
const ringAt = (g, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };

/* ---------- the trains ---------- */

export const radius = n => n / 24;
// every wheel: teeth, whom it meshes with and in what direction (degrees), its layer and its make. The first has no parent
const FRONT = [
  { id: 'great', n: 96, at: [0, 0], z: -0.42, arms: 10, mat: 'brass' },
  { id: 'escape', n: 24, on: 'great', a: -28, z: -0.42, arms: 5, mat: 'steel' },
  { id: 'crown', n: 42, on: 'great', a: 33, z: -0.42, arms: 6, style: 'curved', mat: 'rose' },
  { id: 'crown2', n: 30, on: 'crown', a: 9, z: -0.42, arms: 5, mat: 'brass' },
  { id: 'crown3', n: 54, on: 'crown2', a: -22, z: -0.42, arms: 7, mat: 'steel' },
  { id: 'barrel', n: 48, on: 'great', a: 195, z: -0.42, arms: 0, mat: 'brass' },
  { id: 'third', n: 36, on: 'great', a: 148, z: -0.42, arms: 6, style: 'holes', mat: 'rose' },
  { id: 'fourth', n: 18, on: 'third', a: 201, z: -0.42, arms: 4, mat: 'steel' },
  { id: 'fifth', n: 42, on: 'fourth', a: 126, z: -0.42, arms: 6, style: 'curved', mat: 'brass' },
  { id: 'low', n: 30, on: 'great', a: 232, z: -0.42, arms: 5, style: 'curved', mat: 'steel' },
  { id: 'low2', n: 22, on: 'great', a: 268, z: -0.42, arms: 4, mat: 'rose' },
  { id: 'low3', n: 30, on: 'great', a: -62, z: -0.42, arms: 6, style: 'holes', mat: 'brass' },
  { id: 'far', n: 60, on: 'barrel', a: 168, z: -0.42, arms: 8, mat: 'brass' },
  { id: 'far2', n: 36, on: 'far', a: 250, z: -0.42, arms: 6, mat: 'rose' },
];
const SECOND = [
  { id: 'b0', n: 66, at: [5.6, -0.9], z: -1.5, arms: 7, mat: 'rose' }, { id: 'b1', n: 40, on: 'b0', a: 78, z: -1.5, arms: 5, style: 'curved', mat: 'steel' }, { id: 'b2', n: 34, on: 'b0', a: 262, z: -1.5, arms: 5, mat: 'brass' }, { id: 'b3', n: 48, on: 'b1', a: 20, z: -1.5, arms: 6, mat: 'brass' }, { id: 'b4', n: 44, on: 'b0', a: 355, z: -1.5, arms: 5, mat: 'steel' },
];
const THIRD = [
  { id: 'c0', n: 72, at: [-5.2, 1.1], z: -1.7, arms: 8, style: 'curved', mat: 'steel' }, { id: 'c1', n: 36, on: 'c0', a: 262, z: -1.7, arms: 5, mat: 'rose' }, { id: 'c2', n: 26, on: 'c0', a: 62, z: -1.7, arms: 4, mat: 'brass' }, { id: 'c3', n: 40, on: 'c1', a: 338, z: -1.7, arms: 6, style: 'holes', mat: 'brass' }, { id: 'c4', n: 50, on: 'c0', a: 178, z: -1.7, arms: 6, mat: 'rose' },
];
const FAR = [
  { id: 'd0', n: 96, at: [-3.6, -1.6], z: -5.2, arms: 9, mat: 'iron', big: 1.25 }, { id: 'd1', n: 60, on: 'd0', a: 62, z: -5.2, arms: 6, mat: 'iron', big: 1.25 }, { id: 'd2', n: 84, on: 'd1', a: -18, z: -5.2, arms: 8, mat: 'iron', big: 1.25 }, { id: 'd3', n: 54, on: 'd0', a: 150, z: -5.2, arms: 6, mat: 'iron', big: 1.25 }, { id: 'd4', n: 48, on: 'd2', a: -80, z: -5.2, arms: 6, mat: 'iron', big: 1.25 }, { id: 'd5', n: 60, on: 'd2', a: 12, z: -5.2, arms: 7, mat: 'iron', big: 1.25 },
];
const DEEP = [{ id: 'e0', n: 96, at: [6.5, 2], z: -9, arms: 8, mat: 'iron', big: 2.1 }, { id: 'e1', n: 72, on: 'e0', a: 197, z: -9, arms: 7, mat: 'iron', big: 2.1 }, { id: 'e2', n: 60, on: 'e1', a: 158, z: -9, arms: 6, mat: 'iron', big: 2.1 }];
/** Places the wheels of a train and finds how each must be turned for its teeth to fall between its neighbour's. */
export function lay(list, speed, own = 0) {
  const by = {}; return { speed, own, run: 0, v: 0, wheels: list.map(w => {
    const q = by[w.id] = { ...w, r: radius(w.n), big: w.big || 1 }; if (!w.on) { [q.x, q.y] = w.at; q.dir = -1; q.phase = 0; return q; }
    const p = by[w.on], a = w.a * PI / 180, d = (p.r + q.r) * q.big; q.x = p.x + d * cos(a); q.y = p.y + d * sin(a); q.dir = -p.dir; q.phase = a + PI - PI / w.n + (a - p.phase) * p.n / w.n; return q;
  }) };
}
/** How far a wheel has turned when its train has run so many units along its teeth. */
export const turned = (w, run) => w.phase + w.dir * run / w.r;
export const trains = () => [lay(FRONT, 0), lay(SECOND, 0.62), lay(THIRD, 0.5, 40), lay(FAR, 0.5), lay(DEEP, 0.28)];

export const ESC = { teeth: 15, r: 1.16 }, PAL = -28 + 78;   // the escape wheel, and which way the pallets stand from it
export const place = () => { const w = trains()[0].wheels, e = w.find(q => q.id === 'escape'), a = PAL * PI / 180, p = [e.x + 1.5 * cos(a), e.y + 1.5 * sin(a)], b = [p[0] + 1.62 * cos(1.02), p[1] + 1.62 * sin(1.02)]; return { esc: [e.x, e.y], pal: p, bal: b, wheels: Object.fromEntries(w.map(q => [q.id, q])) }; };

/** Everything that is cut once and used as it is. */
export function forgeAll(forge) {
  const make = fn => { const s = new Shape(); fn(s); return forge.shape(s); }, out = { wheel: {} }, P = place(), r = rngOf(5), at = id => P.wheels[id];
  for (const t of trains()) for (const w of t.wheels) out.wheel[w.id] = make(s => {
    s.gear(w.n, { arms: w.arms, style: w.style, mat: K[w.mat], thick: w.z < -4 ? 0.5 : 0.24, web: K[w.mat] });
    if (w.z > -4) s.jewel(0.12, 0.26, K.gold, K.ruby, K.steel); if (w.arms && w.r > 1.2 && w.z > -4) for (let i = 0; i < w.arms; i++) s.put(T(w.r * 0.24 * 0.62 * cos((i + 0.5) / w.arms * TAU) * (w.r > 1.75 ? 1.2 : 1), w.r * 0.24 * 0.62 * sin((i + 0.5) / w.arms * TAU) * (w.r > 1.75 ? 1.2 : 1), 0.28), q => { if (w.r < 1.7) q.screw(0.045, 0, K.blue, K.dark, i); });
  });
  // the dial, its bezel with a coin edge, and screws
  out.dial = make(s => { s.lathe([[3.56, 0], [3.56, 0.12], [0, 0.12]], 96, K.dial); s.lathe([[3.82, -0.12], [3.82, 0.06], [3.78, 0.1], [3.74, 0.2], [3.62, 0.24], [3.52, 0.19], [3.49, 0.115]], 128, K.shine); for (let i = 0; i < 180; i++) { const a = i / 180 * TAU; s.put(M(RZ(a), T(3.82, 0, -0.03)), q => q.lathe([[0.035, -0.08], [0.035, 0.07], [0, 0.09]], 6, K.brass)); } });
  // the hands ride round the bezel and point in at the numerals
  out.hour = make(s => s.put(T(0, 3.67, 0.27), q => { q.plate(fillet([[-0.13, 0.16], [0.13, 0.16], [0.17, -0.05], [0, -0.5], [-0.17, -0.05]], 0.05).reverse(), [], 0, 0.07, 0.022, K.gold); q.put(T(0, 0.0, 0.05), k => k.jewel(0.085, 0.02, K.gold, K.ruby, K.ruby)); }));
  out.minute = make(s => s.put(T(0, 3.67, 0.34), q => { q.plate(fillet([[-0.085, 0.14], [0.085, 0.14], [0.06, -0.12], [0.012, -0.72], [-0.012, -0.72], [-0.06, -0.12]], 0.03).reverse(), [], 0, 0.05, 0.018, K.steel); q.screw(0.05, 0.05, K.blue, K.dark, 0.4); }));
  out.second = make(s => s.put(T(0, 3.67, 0.42), q => { q.lathe([[0.075, 0], [0.075, 0.04], [0.05, 0.07], [0, 0.08]], 16, K.ruby); q.plate([[-0.03, 0], [-0.006, -0.42], [0.006, -0.42], [0.03, 0]], [], 0, 0.02, 0.005, K.ruby); }));
  // the escape wheel: long hooked teeth, one passing at every other beat
  out.escape = make(s => { const p = [], n = ESC.teeth; for (let i = 0; i < n; i++) for (const [g, d] of [[0, 0.8], [0.14, 0.86], [0.3, 1.0], [0.42, 1.14], [0.52, ESC.r], [0.6, ESC.r - 0.01], [0.56, 1.02], [0.55, 0.88], [0.66, 0.8]]) p.push([d * cos((i + g) / n * TAU), d * sin((i + g) / n * TAU)]); const h = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = []; for (let k = 0; k <= 6; k++) q.push([0.68 * cos(a + 0.14 + k / 6 * 0.97), 0.68 * sin(a + 0.14 + k / 6 * 0.97)]); for (let k = 3; k >= 0; k--) q.push([0.27 * cos(a + 0.32 + k / 3 * 0.6), 0.27 * sin(a + 0.32 + k / 3 * 0.6)]); h.push(fillet(q, 0.07)); } s.plate(p, h, 0.02, 0.13, 0.016, K.gold); s.lathe([[0.17, 0.1], [0.17, 0.2], [0.14, 0.22], [0, 0.22]], 24, K.steel); s.jewel(0.1, 0.22, K.gold, K.ruby, K.steel); });
  // the pallets: an anchor with two ruby stones and a fork
  out.pallet = make(s => { s.plate(smooth([[-0.62, -0.86], [-0.42, -0.42], [-0.13, -0.1], [-0.08, 0.35], [-0.2, 0.62], [-0.17, 0.82], [-0.075, 0.68], [0.075, 0.68], [0.17, 0.82], [0.2, 0.62], [0.08, 0.35], [0.13, -0.1], [0.42, -0.42], [0.62, -0.86], [0.5, -0.92], [0.3, -0.56], [0, -0.3], [-0.3, -0.56], [-0.5, -0.92]], 4).reverse(), [], 0.02, 0.12, 0.016, K.steel); for (const d of [-1, 1]) s.put(M(T(d * 0.56, -0.92, 0.07), RZ(d * 0.32)), q => q.box(0.12, 0.26, 0.1, K.ruby, 0.02)); s.jewel(0.1, 0.12, K.gold, K.ruby, K.steel); });
  // the balance: a heavy rim with timing screws, three arms, and the hairspring that breathes under it
  const BR = 1.52; out.balance = make(s => { s.lathe([[BR, 0], [BR, 0.2], [BR - 0.03, 0.23], [BR - 0.17, 0.23], [BR - 0.2, 0.2], [BR - 0.2, 0], [BR, 0]], 88, K.gold); for (let i = 0; i < 18; i++) if (i % 6) s.put(M(RZ(i / 18 * TAU), T(BR, 0, 0.11), RY(PI / 2)), q => q.lathe([[0.035, 0], [0.035, 0.05], [0.07, 0.05], [0.07, 0.13], [0.055, 0.15], [0, 0.15]], 10, i % 3 ? K.brass : K.blue)); for (let i = 0; i < 3; i++) s.put(M(RZ(i / 3 * TAU), T(0, 0, 0.06)), q => q.plate(fillet([[0, -0.1], [BR - 0.17, -0.055], [BR - 0.17, 0.055], [0, 0.1]], 0.02), [], 0, 0.1, 0.02, K.gold)); s.lathe([[0.24, 0.02], [0.24, 0.2], [0.2, 0.23], [0, 0.23]], 28, K.steel); });
  out.hair = make(s => s.spiral(0.27, 1.12, 9, 0.011, 0.045, K.blue, 0)); out.spring = make(s => s.spiral(0.34, 1.52, 11, 0.022, 0.07, K.steel, 0));
  out.drum = make(s => { const R = 1.62; s.lathe([[R + 0.02, 0.1], [R + 0.02, 0.4], [R - 0.02, 0.44], [R - 0.08, 0.44], [R - 0.1, 0.4], [R - 0.1, 0.12]], 72, K.brass); for (let i = 0; i < 3; i++) s.put(RZ(i / 3 * TAU + 0.4), q => { q.put(T(0, 0, 0.36), k => k.plate(fillet([[0, -0.1], [R - 0.04, -0.13], [R - 0.04, 0.13], [0, 0.1]], 0.03), [], 0, 0.07, 0.018, K.brass)); q.put(T(R - 0.16, 0, 0.43), k => k.screw(0.065, 0, K.blue, K.dark, i)); }); s.lathe([[0.36, 0.2], [0.36, 0.46], [0.32, 0.5], [0.16, 0.5]], 36, K.gold); s.plate(circle(0.15, 4).map(([x, y]) => [x, y]), [], 0.2, 0.62, 0.02, K.steel); });
  out.click = make(s => { const p = []; for (let i = 0; i < 26; i++) p.push([0.62 * cos(i / 26 * TAU), 0.62 * sin(i / 26 * TAU)], [0.52 * cos((i + 0.12) / 26 * TAU), 0.52 * sin((i + 0.12) / 26 * TAU)]); s.plate(p, [circle(0.17, 20)], 0, 0.09, 0.014, K.steel); });
  // what holds it all: bridges, a skeleton plate behind, pillars, pipes
  out.frame = make(s => {
    const Q = (a, b, ra, rb, z, mat = K.bridge, w = 0.62, th = 0.14) => { s.plate(strap(a[0], a[1], ra, b[0], b[1], rb, w), [], z, z + th, 0.03, mat); }, seat = (x, y, z, k = 1) => s.put(T(x, y, z), q => q.jewel(0.17 * k, 0, K.gold, K.ruby, K.steel)), bolt = (x, y, z, k = 0.11) => s.put(T(x, y, z), q => q.screw(k, 0, K.blue, K.dark, r() * 3)), w = P.wheels, xy = q => [q.x, q.y];
    // the cock over the balance
    const b = P.bal, foot = [b[0] + 1.05, b[1] + 1.75]; Q(b, foot, 0.36, 0.42, 0.72, K.bridge, 0.8, 0.16); seat(b[0], b[1], 0.89, 1.25); bolt(foot[0], foot[1], 0.88, 0.16); s.put(T(foot[0], foot[1], -1), q => q.lathe([[0.3, 0], [0.3, 1.72]], 28, K.brass));
    // the train bridge on the left, and one low down
    Q(xy(w.third), xy(w.fourth), 0.4, 0.34, -0.06); Q(xy(w.fourth), [w.fourth.x - 1.6, w.fourth.y + 0.9], 0.34, 0.4, -0.06); for (const q of [w.third, w.fourth]) seat(q.x, q.y, 0.09); bolt((w.third.x + w.fourth.x) / 2, (w.third.y + w.fourth.y) / 2, 0.085, 0.1);
    Q(xy(w.low), [w.low.x - 2.1, w.low.y - 0.35], 0.36, 0.4, -0.06); seat(w.low.x, w.low.y, 0.09); bolt(w.low.x - 0.95, w.low.y - 0.16, 0.085); Q(xy(w.low3), [w.low3.x + 2.0, w.low3.y - 0.3], 0.36, 0.42, -0.06); seat(w.low3.x, w.low3.y, 0.09); bolt(w.low3.x + 1, w.low3.y - 0.15, 0.085); Q(xy(w.crown), xy(w.crown2), 0.4, 0.36, -0.06); Q(xy(w.crown2), [w.crown2.x + 1.9, w.crown2.y + 0.6], 0.36, 0.4, -0.06); for (const q of [w.crown, w.crown2]) seat(q.x, q.y, 0.09); bolt((w.crown.x + w.crown2.x) / 2, (w.crown.y + w.crown2.y) / 2, 0.085);
    // the plate behind, all struts and rings
    const Z = -1.05, node = [[-7.6, 3.2], [-5.6, -0.6], [-7.4, -4.0], [-3.9, 4.4], [-2.6, -4.9], [2.7, -4.9], [4.0, 4.3], [6.1, -3.4], [7.7, 0.9], [7.9, -4.3], [7.4, 4.2], [-10.4, 0.6], [-10.6, -4.6], [10.6, -1.2], [10.9, 3.9]]; for (const [i, j] of [[0, 1], [1, 2], [0, 3], [2, 4], [1, 4], [5, 7], [7, 8], [8, 6], [7, 9], [8, 10], [0, 11], [1, 11], [2, 12], [8, 13], [10, 14], [13, 14], [9, 13], [11, 12]]) Q(node[i], node[j], 0.34, 0.34, Z, K.plate, 0.62, 0.16); for (const [x, y] of node) { s.put(T(x, y, Z), q => q.lathe([[0.46, 0.1], [0.46, 0.2], [0.42, 0.24], [0.26, 0.24], [0.22, 0.2]], 34, K.brass)); bolt(x, y, Z + 0.22, 0.17); }
    s.lathe([[4.75, Z], [4.75, Z + 0.14], [4.72, Z + 0.17], [4.38, Z + 0.17], [4.35, Z + 0.14], [4.35, Z]], 110, K.plate); for (let i = 0; i < 40; i++) s.put(T(4.55 * cos(i / 40 * TAU), 4.55 * sin(i / 40 * TAU), Z + 0.16), q => q.lathe([[0.055, 0], [0.045, 0.035], [0, 0.05]], 10, K.shine));
    // pipes, with their collars
    const pipe = (p, rad, mat = K.copper) => { const c = curve(p, 9); s.tube(c, rad, 18, mat); for (let i = 7; i < c.length - 4; i += 13) { const a = c[i], d = c[i + 1], u = [d[0] - a[0], d[1] - a[1]], g = atan2(u[1], u[0]); s.put(M(T(a[0], a[1], a[2]), RZ(g), RY(PI / 2)), q => { q.lathe([[rad, -0.09], [rad * 1.32, -0.08], [rad * 1.32, 0.08], [rad, 0.09]], 22, K.shine); for (let k = 0; k < 8; k++) q.put(M(RZ(k / 8 * TAU), T(rad * 1.18, 0, 0.07)), e => e.lathe([[0.035, 0], [0.03, 0.04], [0, 0.045]], 6, K.steel)); }); } };
    pipe([[7.0, 6, -1.9], [6.95, 3.6, -1.9], [6.75, 2.5, -1.9], [5.2, 1.7, -1.95], [4.6, 0.4, -2], [4.9, -1.5, -2], [6.4, -3.2, -1.95], [6.9, -6, -1.9]], 0.24); pipe([[7.75, 6, -1.8], [7.7, 1.5, -1.8], [8.1, -1.2, -1.8], [8.3, -6, -1.8]], 0.16, K.bronze); pipe([[-7.2, 6, -2], [-7.0, 3.5, -2], [-6.1, 2.4, -2], [-4.6, 1.6, -2], [-4.3, 0, -2], [-4.7, -2, -2], [-6.6, -3.4, -2], [-7.1, -6, -2]], 0.22); pipe([[-13, -3.1, -1.8], [-9, -3.2, -1.8], [-7.7, -3.7, -1.8], [-7.6, -6, -1.8]], 0.17, K.bronze); pipe([[13, 2.4, -1.9], [10, 2.3, -1.9], [9.2, 1.4, -1.9], [9.1, -6, -1.9]], 0.2);
  });
  return out;
}
export const VENTS = [[6.95, 3.35, -1.55], [-6.95, 3.3, -1.6], [6.6, -3.5, -1.6], [-6.7, -3.55, -1.6]];
