// The hand that lays the powder: shapes filled with a powder and edged in rice flour, and the small motifs rangoli is
// made of. Everything here draws flat on a 2D canvas; powder.js turns it to grains.

import { P } from './palettes.js';

export const TAU = Math.PI * 2;
export const { sin, cos, PI, min, max, abs, floor, atan2, hypot } = Math;
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = u => { u = clamp(u); return u * u * (3 - 2 * u); };
export const near = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, u) => { const B = hex(b); return '#' + hex(a).map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
export const ink = c => P[c] || c;

/** Fill what `path` traces with a powder and edge it with flour, w wide (0 for none). */
export function lay(g, col, w, path) {
  g.beginPath(); path(g);
  if (col) { g.fillStyle = ink(col); g.fill(); }
  if (w) { g.lineWidth = w; g.strokeStyle = P.chalk; g.stroke(); }
}
export const line = (g, col, w, path) => { g.beginPath(); path(g); g.lineWidth = w; g.strokeStyle = ink(col); g.stroke(); };
export const disc = (g, col, x, y, r, w = 0) => lay(g, col, w, () => g.arc(x, y, max(0, r), 0, TAU));
export const oval = (g, col, x, y, rx, ry, a = 0, w = 0) => lay(g, col, w, () => g.ellipse(x, y, max(0, rx), max(0, ry), a, 0, TAU));
export const dots = (g, col, r, pts) => { g.beginPath(); for (const [x, y] of pts) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } g.fillStyle = ink(col); g.fill(); };
/** A limb or a cord: a powder line edged on both sides with flour. */
export function cord(g, col, w, edge, pts, curve = false) {
  const go = () => { g.beginPath(); g.moveTo(...pts[0]); if (curve && pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else if (curve && pts.length === 4) g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else for (const p of pts.slice(1)) g.lineTo(...p); };
  go(); if (edge) { g.lineWidth = w + edge * 2; g.strokeStyle = P.chalk; g.stroke(); } g.lineWidth = w; g.strokeStyle = ink(col); g.stroke();
}

/** A petal standing on (0, 0) and pointing up -y, l long, w wide; belly says where it is widest. */
export const petal = (g, l, w, belly = 0.55, tip = 0.12) => { g.moveTo(0, 0); g.bezierCurveTo(-w * 0.62, -l * belly * 0.5, -w * 0.62, -l * (belly + 0.28), -w * tip * 0.2, -l); g.lineTo(w * tip * 0.2, -l); g.bezierCurveTo(w * 0.62, -l * (belly + 0.28), w * 0.62, -l * belly * 0.5, 0, 0); };
/** A mango, or paisley: a drop whose tip curls over. */
export const mango = (g, l, w) => { g.moveTo(0, 0); g.bezierCurveTo(-w * 0.75, -l * 0.02, -w * 0.62, -l * 0.62, -w * 0.02, -l * 0.8); g.bezierCurveTo(w * 0.16, -l * 0.9, w * 0.34, -l * 0.9, w * 0.4, -l); g.bezierCurveTo(w * 0.66, -l * 0.62, w * 0.72, -l * 0.02, 0, 0); };
/** Draw at (x, y), turned by a and scaled. */
export function at(g, x, y, a, s, f) { g.save(); g.translate(x, y); if (a) g.rotate(a); if (s !== 1) g.scale(...(Array.isArray(s) ? s : [s, s])); f(g); g.restore(); }
/** n copies round the middle of the frame, each drawn pointing up at distance r. */
export const round = (g, n, r, f, turn = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i + turn) / n * TAU); g.translate(0, -r); f(g, i); g.restore(); } };

/** A small flower. */
export function flower(g, x, y, r, col, heart = 'yellow', n = 6, turn = 0, edge = 0) {
  at(g, x, y, turn, 1, () => { round(g, n, r * 0.1, () => lay(g, col, edge, () => petal(g, r * 0.95, r * 5.2 / n, 0.6)));  disc(g, heart, 0, 0, r * 0.3, edge); });
}
/** A marigold: rows of round florets. */
export function marigold(g, x, y, r, a = 'orange', b = 'marigold') {
  round2(g, x, y, r * 0.72, 9, r * 0.32, a); disc(g, b, x, y, r * 0.66); round2(g, x, y, r * 0.34, 6, r * 0.24, a); disc(g, 'yellow', x, y, r * 0.24);
}
const round2 = (g, x, y, d, n, r, col) => dots(g, col, r, Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * d, y + sin(i / n * TAU) * d]));
/** A clay lamp, s wide; the flame is drawn with the living things. */
export const lamp = (g, x, y, s) => { lay(g, 'rust', s * 0.12, () => { g.moveTo(x - s * 0.6, y - s * 0.32); g.quadraticCurveTo(x - s * 0.3, y + s * 0.12, x, y + s * 0.1); g.quadraticCurveTo(x + s * 0.3, y + s * 0.12, x + s * 0.6, y - s * 0.32); g.quadraticCurveTo(x, y - s * 0.12, x - s * 0.6, y - s * 0.32); }); };
export function flame(g, x, y, s, t, ph = 0) {
  const f = 1 + sin(t * 11 + ph) * 0.1 + sin(t * 17.3 + ph * 2) * 0.07, w = sin(t * 5 + ph) * 0.1;
  for (const [col, k] of [['orange', 1], ['yellow', 0.7], ['chalk', 0.36]]) lay(g, col, 0, () => { g.moveTo(x, y); g.bezierCurveTo(x - s * 0.5 * k, y - s * 0.3 * k, x + s * (w - 0.1) * k, y - s * 0.9 * k * f, x + s * w * k, y - s * 1.35 * k * f); g.bezierCurveTo(x + s * (w + 0.12) * k, y - s * 0.8 * k * f, x + s * 0.5 * k, y - s * 0.3 * k, x, y); });
}
/** Two bones from (ax, ay) toward (bx, by): where the joint goes. side picks which way it bends. */
export function elbow(ax, ay, bx, by, l1, l2, side) {
  const dx = bx - ax, dy = by - ay, d = clamp(hypot(dx, dy), 0.001, (l1 + l2) * 0.999), a = atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * side;
  return [[ax + cos(a + k) * l1, ay + sin(a + k) * l1], [ax + cos(a) * d, ay + sin(a) * d]];
}
