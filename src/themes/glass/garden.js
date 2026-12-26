// What grows in the glass garden: flowers, leaves and branches (fruit and vegetables: produce.js), each a flat drawing in coloured pieces that the furnace
// (glass.js) blows. Units are the garden's own, a poppy about 100 across. A flower's origin is where its stem meets it, a
// thing on the ground stands on its origin, and a fruit hangs from it.

import { TAU, mixHex, rgba, rngOf } from './glass.js';

const { sin, cos, PI, max, min } = Math;
const LEAF = '#2fae5c', PALE = '#d8f3d4';

const lin = (s, x0, y0, x1, y1, stops) => { const g = s.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const oval = (s, x, y, rx, ry = rx, a = 0) => { s.beginPath(); s.ellipse(x, y, rx, ry, a, 0, TAU); };

/** A petal or a leaf from (x, y), leaning a (0 is up): wide says how far across, tip how pointed, notch how waved its end is. */
export function petal(G, x, y, a, len, wide, cols, o = {}) {
  const { line, veins = 0, tip = 0, belly = 0.62, curl = 0, ...glass } = o, ex = x + sin(a) * len, ey = y - cos(a) * len, m = wide * 0.62 + Math.abs(curl) + 2;
  G.piece([min(x, ex) - m, min(y, ey) - m, max(x, ex) + m, max(y, ey) + m], s => {
    s.translate(x, y); s.rotate(a);
    const w = wide / 2, L = len, b = -L * belly;
    const e = new Path2D(); e.moveTo(0, 0);
    e.bezierCurveTo(-w * 0.5, -L * 0.12, -w * 1.25 + curl * 0.3, b + L * 0.12, -w * 0.92 + curl * 0.6, b - L * 0.14);
    e.bezierCurveTo(-w * (0.7 - tip * 0.3) + curl, -L * (0.98 - tip * 0.06), -w * 0.3 * (1 - tip) + curl, -L * 1.02, curl, -L);
    e.bezierCurveTo(w * 0.3 * (1 - tip) + curl, -L * 1.02, w * (0.7 - tip * 0.3) + curl, -L * (0.98 - tip * 0.06), w * 0.92 + curl * 0.6, b - L * 0.14);
    e.bezierCurveTo(w * 1.25 + curl * 0.3, b + L * 0.12, w * 0.5, -L * 0.12, 0, 0); e.closePath();
    s.fillStyle = Array.isArray(cols) ? lin(s, 0, 0, 0, -L, cols) : cols; s.fill(e);
    if (veins) { s.save(); s.clip(e); s.strokeStyle = o.vein || 'rgba(255,255,255,0.35)'; s.lineWidth = max(0.5, wide * 0.022); for (let i = 0; i < veins; i++) { const q = (i + 0.5) / veins * 2 - 1; s.beginPath(); s.moveTo(q * w * 0.12, 0); s.quadraticCurveTo(q * w * 1.05, b, q * w * 0.75 + curl, -L); s.stroke(); } s.restore(); }
    if (line) { s.strokeStyle = line; s.lineWidth = 1.5; s.stroke(e); }
  }, { flat: 0.7, solid: 0.25, alpha: 0.7, streak: 0.8, pane: 0, ...glass });
}
/** A leaf with a pale rib and side veins, from (x, y). */
export function leaf(G, x, y, a, len, wide, col = LEAF, o = {}) {
  petal(G, x, y, a, len, wide, [mixHex(col, '#0b3d2a', 0.25), col, mixHex(col, PALE, 0.35)], { tip: 0.9, belly: 0.5, ...o });
  const { g } = G; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = rgba(mixHex(col, '#ffffff', 0.55), 0.55); g.lineCap = 'round'; g.lineWidth = wide * 0.05; g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo((o.curl || 0) * 0.3, -len * 0.5, (o.curl || 0) * 0.85, -len * 0.88);
  g.stroke(); g.lineWidth = wide * 0.025; g.beginPath(); for (const q of [0.25, 0.42, 0.59]) for (const d of [-1, 1]) { const c = (o.curl || 0) * q * q; g.moveTo(c, -len * q); g.lineTo(c + d * wide * 0.32, -len * (q + 0.15)); } g.stroke(); g.restore();
}

/** A flower seen a little from above: rings of petals [how many, how long, how wide, turn], far ones first, then its eye, then the near ones. */
function flower(G, cx, cy, rings, tilt, col, o, eye) {
  const all = rings.flatMap(([n, len, wide, turn = 0, tone = 0], r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + turn, dx = cos(a), dy = sin(a) * tilt; return { r, dx, dy, l: Math.hypot(dx, dy), len, wide, tone, i }; }));
  const put = p => { const far = p.dy < 0, L = p.len * (0.35 + 0.65 * p.l) * (far ? 1.06 : 0.92), c = Array.isArray(col[0]) ? col[(p.i + p.r) % col.length] : col, cs = p.tone ? c.map(q => mixHex(q, '#ffffff', p.tone)) : c;
    petal(G, cx + p.dx * 3, cy + p.dy * 3, Math.atan2(p.dx, -p.dy), L, p.wide * (0.72 + 0.28 * (1 - Math.abs(p.dx) * (1 - tilt))), cs, o); };
  all.filter(p => p.dy < 0.02).sort((a, b) => a.r - b.r || a.dy - b.dy).forEach(put); eye?.();
  all.filter(p => p.dy >= 0.02).sort((a, b) => a.r - b.r || a.dy - b.dy).forEach(put);
}
// a poppy's crown of black threads round a green, ribbed seed head
function stamens(G, x, y, r, col = '#241326', pod = '#a8c93a') {
  const { g } = G, rr = rngOf(7); g.lineCap = 'round';
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + rr() * 0.1, l = r * (0.72 + rr() * 0.34), ex = x + cos(a) * l, ey = y + sin(a) * l * 0.72; g.strokeStyle = g.fillStyle = col; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); oval(g, ex, ey, 1.5, 1.3); g.fill(); }
  if (pod) { G.ball(x, y - 2, r * 0.44, r * 0.4, pod); g.strokeStyle = 'rgba(70,96,10,0.6)'; g.lineWidth = 0.8; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + cos(a) * r * 0.36, y - 2.6 + sin(a) * r * 0.32); g.stroke(); } }
}
const frit = (G, x, y, rx, ry, n, col) => { const rr = rngOf(n); for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n); G.ball(G.g && x + cos(a) * rx * q, y + sin(a) * ry * q, 1.7 + rr() * 0.7, 1.7 + rr() * 0.5, col, { deep: 0.7 }); } };

/* ---------- the pieces: [width, height, origin x, origin y, draw(G, ...colours)] ---------- */

export const PIECES = {
  // flowers
  poppy: [140, 116, 70, 92, (G, a, b = a, c = a) => { const cs = [a, b, c].map(q => [mixHex(q, '#50051a', 0.3), q, q]); flower(G, 0, -28, [[7, 56, 48, 0.2], [5, 42, 40, 0.75]], 0.62, cs, { line: '#2a1024', veins: 4, vein: 'rgba(60,0,20,0.12)', alpha: 0.72, flat: 0.6 }, () => stamens(G, 0, -30, 17)); }],
  cup: [104, 92, 52, 80, (G, a, eye = '#ffd24a') => { const cs = [mixHex(a, '#ffffff', 0.35), a, mixHex(a, '#1a0630', 0.12)]; G.piece([-16, -20, 16, 6], s => { s.fillStyle = lin(s, 0, -20, 0, 4, [a, '#eef3dd']); s.beginPath(); s.moveTo(-3, 4); s.quadraticCurveTo(-5, -8, -16, -18); s.lineTo(16, -18); s.quadraticCurveTo(5, -8, 3, 4); s.fill(); }, { alpha: 0.8 }); flower(G, 0, -26, [[5, 48, 50, 0.45]], 0.58, cs, { veins: 6, vein: rgba(mixHex(a, '#ffffff', 0.6), 0.32), flat: 0.95, solid: 0.35, alpha: 0.86 }, () => frit(G, 0, -30, 12, 8, 34, eye)); }],
  tulip: [70, 84, 35, 80, (G, a) => { const c = [mixHex(a, '#fff2b0', 0.45), a, mixHex(a, '#ffffff', 0.25)], o = { veins: 4, flat: 0.9, belly: 0.5, tip: 0.6 }; petal(G, -4, -2, -0.34, 64, 34, c, o); petal(G, 4, -2, 0.34, 64, 34, c, o); petal(G, 0, 0, 0, 68, 34, c, { ...o, tip: 0.3 }); petal(G, -5, 0, -0.16, 60, 38, c, o); petal(G, 6, 0, 0.18, 58, 36, c, o); }],
  daisy: [116, 104, 58, 78, (G, a, eye = '#c97a1c', n = 15) => flower(G, 0, -26, [[n, 48, 19, 0.1], [n, 38, 16, 0.32, 0.12]], 0.7, [mixHex(a, '#5a2400', 0.2), a, mixHex(a, '#ffffff', 0.2)], { tip: 0.5, belly: 0.6, veins: 2 }, () => { G.ball(0, -28, 17, 13, eye); frit(G, 0, -30, 14, 10, 40, mixHex(eye, '#3a1604', 0.35)); })],
  marigold: [96, 84, 48, 66, (G, a) => { const c = [mixHex(a, '#7a1500', 0.3), a, mixHex(a, '#fff0a0', 0.4)]; flower(G, 0, -24, [[13, 40, 21], [12, 32, 19, 0.2, 0.05], [10, 24, 16, 0.4, 0.1], [7, 15, 12, 0.1, 0.18]], 0.76, c, { flat: 0.8, alpha: 0.9, streak: 0.3 }, () => G.ball(0, -26, 6, 5, mixHex(a, '#ffffff', 0.2))); }],
  lotus: [128, 104, 64, 74, (G, a) => flower(G, 0, -14, [[9, 54, 28, 0.35], [8, 42, 25, 0], [6, 30, 21, 0.4]], 0.72, [mixHex(a, '#ffffff', 0.7), mixHex(a, '#ffffff', 0.3), a], { tip: 0.8, belly: 0.55, veins: 4, flat: 0.8 }, () => { G.ball(0, -19, 10, 7, '#e8c53a'); frit(G, 0, -20, 8, 5, 12, '#7f9a2c'); })],
  bell: [44, 52, 22, 6, (G, a) => { petal(G, 0, 2, PI - 0.5, 36, 20, [mixHex(a, '#ffffff', 0.2), a, mixHex(a, '#ffffff', 0.5)], { belly: 0.6, curl: 5 }); petal(G, 0, 2, PI + 0.5, 36, 20, [a, a, mixHex(a, '#ffffff', 0.5)], { belly: 0.6, curl: -5 }); petal(G, 0, 2, PI, 38, 25, [mixHex(a, '#ffffff', 0.2), a, mixHex(a, '#ffffff', 0.55)], { belly: 0.6 }); G.ball(0, 0, 5.5, 4.5, LEAF); }],
  blossom: [40, 38, 20, 19, (G, a) => { for (let i = 0; i < 5; i++) petal(G, 0, 0, (i / 5) * TAU + 0.3, 17, 16, [mixHex(a, '#c2185b', 0.35), a, mixHex(a, '#ffffff', 0.45)], { flat: 0.8, belly: 0.65 }); frit(G, 0, 0, 5, 5, 9, '#ffcf4a'); }],
  sprout: [34, 26, 17, 13, (G, a = '#1f9a4a') => G.piece([-16, -12, 16, 12], s => { s.fillStyle = a; oval(s, 0, 0, 15, 10, -0.2); s.fill(); }, { solid: 0.8 })],
  leaf: [30, 72, 15, 70, (G, a = LEAF) => leaf(G, 0, 0, 0, 66, 24, a, { curl: 3 })],
  blade: [26, 100, 6, 98, (G, a = LEAF) => petal(G, 0, 0, 0.02, 94, 14, [mixHex(a, '#0b4a2c', 0.3), a, mixHex(a, PALE, 0.5)], { tip: 1, belly: 0.4, curl: 10, veins: 2 })],
  star: [30, 30, 15, 15, (G, a = LEAF) => { for (let i = 0; i < 6; i++) petal(G, 0, 0, (i / 6) * TAU, 13, 6, a, { tip: 1 }); }],

  // hanging
  bauble: [44, 54, 22, 2, (G, a = '#8fc8ff') => { G.ball(0, 28, 20, 21, a, { solid: 0.15, alpha: 0.6 }); G.ball(0, 6, 4, 3.4, '#e8c86a', { alpha: 1 }); }],
};

/** One spray of a branch: where its leaves and fruit go comes from the seed. Units run from (0, 0) into the scene. */
export function branch(G, pts, wide, leaves, bark, seed) {
  const x0 = min(...pts.map(p => p[0])) - 14, y0 = min(...pts.map(p => p[1])) - 16, x1 = max(...pts.map(p => p[0])) + 14, y1 = max(...pts.map(p => p[1])) + 16, r = rngOf(seed);
  G.piece([x0, y0, x1, y1], s => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i]; s.strokeStyle = bark; s.lineWidth = wide * (1 - (i - 1) / pts.length * 0.75); s.beginPath(); s.moveTo(a, b); s.lineTo(c, d); s.stroke(); if (i > 1 && i % 2) { s.lineWidth *= 0.5; s.beginPath(); s.moveTo(c, d); s.lineTo(c + 12 + r() * 10, d + (r() < 0.5 ? -14 : 12)); s.stroke(); } } }, { solid: 1, alpha: 0.95, streak: 0.8 });
  if (leaves) for (let i = 1; i < pts.length; i++) for (let k = 0; k < 2; k++) { const [a, b] = pts[i - 1], [c, d] = pts[i], q = r(); leaf(G, a + (c - a) * q, b + (d - b) * q, (k ? 2.3 : 0.7) + (r() - 0.5) * 0.9, 44 + r() * 20, 20 + r() * 6, leaves[(i + k) % leaves.length]); }
}
