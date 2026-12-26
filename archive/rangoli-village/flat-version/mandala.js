// The great rangoli behind the village: a wheel of rings as tall as the window, open in the middle where the clock and
// the search box are. The season gives it its powders and its petals; a festival gives it its own.


import { PI, TAU, at, cos, disc, dots, flower, ink, lamp, lay, line, mango, marigold, max, min, petal, round, sin } from './pen.js';

/** The rings' edges as shares of the wheel's radius, inside to outside: each is laid in turn. */
export const RINGS = [0.645, 0.69, 0.735, 0.845, 0.89, 1.04, 1.16];
/** Where the wheel stands: its middle and its radius, clear of the clock, the search box and the corners' words. */
export const wheel = (W, H) => { const R = min(H * 0.47, W * (W < H ? 0.4 : 0.3)); return { x: W / 2, y: H * 0.4, R, lane: H * 0.8 }; };

// the petals a big ring can be built from; each draws one, standing on the ring and pointing out: l long, w wide, in
// powders a, b, c with flour e wide
const PETALS = {
  lotus: (g, l, w, a, b, c, e) => { lay(g, a, e, () => petal(g, l, w * 1.25, 0.5)); lay(g, b, e * 0.6, () => petal(g, l * 0.72, w * 0.78, 0.5)); lay(g, c, 0, () => petal(g, l * 0.42, w * 0.4, 0.5)); for (const s of [-1, 0, 1]) line(g, 'chalk', e * 0.4, () => { g.moveTo(s * w * 0.05, -l * 0.46); g.lineTo(s * w * 0.13, -l * 0.64); }); },
  marigold: (g, l, w, a, b, c, e) => { lay(g, a, e, () => { g.moveTo(-w * 0.5, 0); g.lineTo(-w * 0.52, -l * 0.42); for (let i = 0; i < 5; i++) { const q = PI + (i + 0.5) / 5 * PI; g.arc(cos(q) * w * 0.42, -l * 0.46 + sin(q) * l * 0.4, w * 0.17, q - 1.4, q + 1.4); } g.lineTo(w * 0.5, 0); g.closePath(); }); lay(g, b, e * 0.6, () => petal(g, l * 0.7, w * 0.8, 0.6)); marigold(g, 0, -l * 0.38, w * 0.22, c, 'marigold'); },
  sun: (g, l, w, a, b, c, e, i) => { const k = i % 2 ? 0.74 : 1; lay(g, i % 2 ? c : a, e, () => { g.moveTo(-w * 0.52, 0); g.quadraticCurveTo(-w * 0.2, -l * 0.4 * k, 0, -l * k); g.quadraticCurveTo(w * 0.2, -l * 0.4 * k, w * 0.52, 0); g.closePath(); }); lay(g, b, e * 0.6, () => { g.moveTo(-w * 0.27, 0); g.quadraticCurveTo(-w * 0.1, -l * 0.3 * k, 0, -l * 0.62 * k); g.quadraticCurveTo(w * 0.1, -l * 0.3 * k, w * 0.27, 0); g.closePath(); }); dots(g, 'chalk', w * 0.06, [[0, -l * 0.18]]); },
  flame: (g, l, w, a, b, c, e) => { const f = k => () => { g.moveTo(-w * 0.45 * k, 0); g.bezierCurveTo(-w * 0.75 * k, -l * 0.45 * k, w * 0.1 * k, -l * 0.55 * k, w * 0.22 * k, -l * k); g.bezierCurveTo(w * 0.55 * k, -l * 0.6 * k, w * 0.62 * k, -l * 0.25 * k, w * 0.45 * k, 0); g.closePath(); }; lay(g, a, e, f(1)); lay(g, b, e * 0.6, f(0.68)); lay(g, c, 0, f(0.36)); },
  blossom: (g, l, w, a, b, c, e) => { lay(g, a, e, () => { g.moveTo(0, 0); g.bezierCurveTo(-w * 0.8, -l * 0.3, -w * 0.62, -l * 1.05, -w * 0.1, -l * 0.97); g.lineTo(0, -l * 0.82); g.lineTo(w * 0.1, -l * 0.97); g.bezierCurveTo(w * 0.62, -l * 1.05, w * 0.8, -l * 0.3, 0, 0); }); lay(g, b, 0, () => petal(g, l * 0.66, w * 0.62, 0.62)); for (const s of [-1, 0, 1]) { line(g, c, e * 0.55, () => { g.moveTo(0, 0); g.quadraticCurveTo(s * w * 0.05, -l * 0.3, s * w * 0.17, -l * (0.46 - s * s * 0.06)); }); dots(g, 'yellow', e * 0.95, [[s * w * 0.17, -l * (0.48 - s * s * 0.06)]]); } },
  star: (g, l, w, a, b, c, e) => { lay(g, a, e, () => { g.moveTo(-w * 0.46, 0); g.lineTo(-w * 0.2, -l * 0.42); g.lineTo(0, -l); g.lineTo(w * 0.2, -l * 0.42); g.lineTo(w * 0.46, 0); g.closePath(); }); lay(g, b, e * 0.6, () => { g.moveTo(-w * 0.2, -l * 0.08); g.lineTo(0, -l * 0.66); g.lineTo(w * 0.2, -l * 0.08); g.closePath(); }); for (const s of [-1, 1]) line(g, 'chalk', e * 0.7, () => { g.moveTo(0, -l * 0.3); g.lineTo(s * w * 0.13, -l * 0.42); g.moveTo(0, -l * 0.46); g.lineTo(s * w * 0.1, -l * 0.56); }); dots(g, c, w * 0.07, [[0, -l * 0.14]]); },
  paisley: (g, l, w, a, b, c, e, i) => { g.save(); if (i % 2) g.scale(-1, 1); lay(g, a, e, () => mango(g, l, w)); g.translate(0, -l * 0.08); lay(g, b, e * 0.6, () => mango(g, l * 0.66, w * 0.66)); g.translate(0, -l * 0.08); lay(g, c, 0, () => mango(g, l * 0.34, w * 0.36)); g.restore(); },
  leaf: (g, l, w, a, b, c, e, i) => { lay(g, i % 2 ? a : b, e, () => petal(g, l, w * 1.05, 0.45)); line(g, 'chalk', e * 0.55, () => { g.moveTo(0, 0); g.lineTo(0, -l * 0.82); for (const q of [0.3, 0.48, 0.64]) for (const s of [-1, 1]) { g.moveTo(0, -l * q); g.lineTo(s * w * 0.24, -l * (q + 0.13)); } }); },
  feather: (g, l, w, a, b, c, e) => { lay(g, 'leaf', e, () => petal(g, l, w * 1.2, 0.72)); lay(g, 'lime', 0, () => { g.ellipse(0, -l * 0.62, w * 0.34, l * 0.27, 0, 0, TAU); }); lay(g, 'marigold', 0, () => { g.ellipse(0, -l * 0.6, w * 0.26, l * 0.2, 0, 0, TAU); }); lay(g, 'aqua', 0, () => { g.ellipse(0, -l * 0.58, w * 0.19, l * 0.145, 0, 0, TAU); }); disc(g, 'navy', 0, -l * 0.55, w * 0.12); line(g, 'chalk', e * 0.5, () => { g.moveTo(0, 0); g.lineTo(0, -l * 0.34); }); },
  diya: (g, l, w, a, b, c, e) => { lay(g, a, e, () => { g.moveTo(-w * 0.5, 0); g.bezierCurveTo(-w * 0.62, -l * 0.7, -w * 0.2, -l * 0.86, 0, -l); g.bezierCurveTo(w * 0.2, -l * 0.86, w * 0.62, -l * 0.7, w * 0.5, 0); g.closePath(); }); lamp(g, 0, -l * 0.14, w * 0.66); lay(g, 'yellow', e * 0.5, () => at(g, 0, -l * 0.26, 0, 1, () => petal(g, l * 0.5, w * 0.36, 0.36))); lay(g, 'orange', 0, () => at(g, 0, -l * 0.27, 0, 1, () => petal(g, l * 0.27, w * 0.2, 0.36))); },
  // Onam's is laid in flowers, not powder: heaps of petals
  pookalam: (g, l, w, a, b, c, e, i) => { const cols = [a, b, c]; for (let k = 0; k < 5; k++) { const y = -l * (0.08 + k * 0.2), n = [5, 4, 3, 2, 1][k]; for (let j = 0; j < n; j++) marigold(g, (j - (n - 1) / 2) * w * 0.21, y, w * 0.13, cols[(k + i) % 3], cols[(k + i + 1) % 3]); } },
};
export const FLOWERS = Object.keys(PETALS);

/** Lay one ring of the wheel (0 the innermost), in a frame whose middle is the wheel's. shift turns the powders round. */
export function ring(g, i, R, look, shift = 0) {
  const c = k => look.rings[(k + shift) % look.rings.length], r0 = RINGS[i] * R, r1 = RINGS[i + 1] * R, l = r1 - r0, e = max(1.1, R * 0.0052), circle = r => line(g, 'chalk', e, () => g.arc(0, 0, r, 0, TAU));
  const band = (col, a, b) => { g.beginPath(); g.arc(0, 0, b, 0, TAU); g.arc(0, 0, a, 0, TAU, true); g.fillStyle = ink(col); g.fill(); };
  if (i === 0) {   // a thread of flour, dots, and small scallops
    circle(r0 + l * 0.12); round(g, 72, r0 + l * 0.36, () => disc(g, 'chalk', 0, 0, e * 0.95)); round(g, 36, r0 + l * 0.52, (_, k) => lay(g, c(k % 2 ? 1 : 3), e * 0.7, () => { g.arc(0, l * 0.02, R * 0.036, PI, TAU); g.closePath(); }));
  } else if (i === 1) {   // a band with a running vine of diamonds
    band(c(2), r0, r1); circle(r0); circle(r1); round(g, 48, (r0 + r1) / 2, (_, k) => lay(g, k % 2 ? c(0) : 'chalk', 0, () => { const s = l * (k % 2 ? 0.3 : 0.2); g.moveTo(0, -s); g.lineTo(s * 0.9, 0); g.lineTo(0, s); g.lineTo(-s * 0.9, 0); g.closePath(); }));
  } else if (i === 2) {   // the inner petals
    const n = 32, w = TAU * r0 / n * 1.06; round(g, n, r0, () => lay(g, c(4), 0, () => petal(g, l * 0.98, w * 0.9, 0.6)), 0.5); round(g, n, r0, (_, k) => PETALS[look.inner](g, l * 0.94, w, c(1), c(3), c(0), e * 0.75, k));
  } else if (i === 3) {   // a band of beads
    band(c(5), r0, r1); circle(r0); circle(r1); round(g, 56, (r0 + r1) / 2, (_, k) => { if (k % 4 === 0) flower(g, 0, 0, l * 0.42, c(1), 'yellow', 6); else disc(g, k % 2 ? 'chalk' : c(3), 0, 0, l * (k % 2 ? 0.11 : 0.2)); });
  } else if (i === 4) {   // the great petals, and points between them
    const n = 24, w = TAU * r0 / n * 1.0; round(g, n, r0, () => { lay(g, c(4), e, () => petal(g, l * 1.06, w * 0.8, 0.6)); dots(g, 'chalk', e * 1.1, [[0, -l * 0.9]]); }, 0.5); round(g, n, r0, (_, k) => PETALS[look.flower](g, l * 0.97, w, c(0), c(1), c(2), e, k));
  } else {   // loose flowers and drops of flour, thinning out over the floor
    round(g, 24, r0 + l * 0.34, (_, k) => (k % 2 ? flower(g, 0, 0, l * 0.24, c(3), c(1), 5) : disc(g, c(0), 0, 0, l * 0.13, e * 0.8))); round(g, 24, r0 + l * 0.68, () => disc(g, 'chalk', 0, 0, e * 1.3));
  }
}

/** The whole wheel at (x, y); shifts holds how far each ring's powders have turned. */
export function layWheel(g, w, look, shifts = []) { g.save(); g.beginPath(); g.rect(0, 0, w.x * 2, w.lane); g.clip(); at(g, w.x, w.y, 0, 1, () => { g.lineJoin = g.lineCap = 'round'; for (let i = RINGS.length - 2; i >= 0; i--) ring(g, i, w.R, look, shifts[i] || 0); }); g.restore(); }

/** The sun's flower, s its radius, turning; and the moon in its phase, in a ring of flour. */
export function sun(g, x, y, s, turn, low) {
  at(g, x, y, turn, 1, () => { const e = s * 0.05; round(g, 16, s * 0.52, (_, i) => lay(g, i % 2 ? 'marigold' : low ? 'red' : 'orange', e, () => petal(g, s * (i % 2 ? 0.42 : 0.5), s * 0.3, 0.45))); disc(g, 'yellow', 0, 0, s * 0.58, e); round(g, 12, s * 0.24, () => lay(g, 'orange', 0, () => petal(g, s * 0.24, s * 0.13, 0.5))); disc(g, 'chalk', 0, 0, s * 0.2); disc(g, 'red', 0, 0, s * 0.12); });
}
export function moon(g, x, y, s, { lit = 1, waxing = true } = {}, south = false, turn = 0) {
  const side = (waxing ? 1 : -1) * (south ? -1 : 1), k = 1 - 2 * lit;
  at(g, x, y, 0, 1, () => { disc(g, 'navy', 0, 0, s * 0.72); g.save(); g.scale(side, 1); lay(g, 'cream', 0, () => { g.arc(0, 0, s * 0.72, -PI / 2, PI / 2); g.ellipse(0, 0, s * 0.72 * Math.abs(k), s * 0.72, 0, PI / 2, -PI / 2, k > 0); }); g.restore(); line(g, 'chalk', s * 0.05, () => g.arc(0, 0, s * 0.74, 0, TAU)); g.rotate(turn); round(g, 20, s * 0.86, (_, i) => (i % 2 ? disc(g, 'chalk', 0, 0, s * 0.04) : lay(g, 'sky', s * 0.03, () => petal(g, s * 0.24, s * 0.16, 0.5)))); });
}
/** A flower laid by a pinch at a time where you click: q from 0 to 1 is how much of it is down. */
export function posy(g, x, y, r, cols, n, q) {
  at(g, x, y, 0, 1, () => { const e = r * 0.035, part = (a, b) => max(0, min(1, (q - a) / (b - a))), upto = (m, u, f) => { for (let i = 0; i < Math.ceil(m * u - 1e-6); i++) { g.save(); g.rotate(i / m * TAU); f(i); g.restore(); } };
    upto(n * 2, part(0.6, 1), i => { g.translate(0, -r * 0.95); disc(g, i % 2 ? 'chalk' : cols[2], 0, 0, r * (i % 2 ? 0.035 : 0.07)); }); upto(n, part(0.3, 0.75), () => { g.rotate(PI / n); g.translate(0, -r * 0.3); lay(g, cols[1], e, () => petal(g, r * 0.5, r * 2.3 / n, 0.55)); }); upto(n, part(0.1, 0.55), () => { g.translate(0, -r * 0.18); lay(g, cols[0], e, () => petal(g, r * 0.62, r * 2 / n, 0.5)); dots(g, 'chalk', r * 0.03, [[0, -r * 0.3]]); }); disc(g, cols[2], 0, 0, r * 0.2 * part(0, 0.12), e); });
}

