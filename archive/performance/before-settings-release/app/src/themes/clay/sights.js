// The rare things of the light-painted ocean, each announced with a soft ting: a whale drawn star by star across the
// night, a golden giant passing beneath, a fleet of paper boats, falling stars, northern lights, and the tide itself
// alight. Each has when(c), how long it stays, make(e, R), step(e, R, q, dt), and back() or draw(e, pen, R, q), before or
// after everything else; q is how far through it is.

import { TAU, clamp, ease, mix, torch } from './light.js';
import { dressOf, paint } from './creatures.js';
import { drawAurora, drawBoat } from './sea.js';

const { sin, PI, min } = Math;
const fade = (q, k = 7) => clamp(min(q, 1 - q) * k, 0, 1);
const GOLD = dressOf(['#ffc040', '#ff8a30', '#fff0b0', '#fff6d8'].map(c => torch(c, 1.6)));
// the star whale: its stars, and which are joined
const STARS = [[0.98, 0.3], [0.86, 0.17], [0.68, 0.1], [0.5, 0.12], [0.36, 0.22], [0.2, 0.3], [0.1, 0.16], [0, 0.02], [0.02, 0.3], [0.12, 0.42], [0.34, 0.46], [0.54, 0.56], [0.74, 0.55], [0.9, 0.44], [0.62, 0.42], [0.5, 0.74], [0.46, 0.9], [0.78, 0.33]];
const JOIN = [[0, 1, 2, 3, 4, 5, 6, 7], [5, 8], [5, 9, 10, 11, 12, 13, 0], [14, 15, 16, 11], [13, 17]];

export const SIGHTS = {
  constellation: {
    len: 34, when: c => c.night && c.clear,
    back(e, pen, R, q) {
      const { W, H, u } = e, w = min(W * 0.23, H * 0.45), x0 = W * 0.04, y0 = H * 0.13, k = fade(q, 9), at = i => [x0 + STARS[i][0] * w, y0 + STARS[i][1] * w * 0.62 + sin(e.t * 0.5 + STARS[i][0] * 5) * 3 * u], { X, Y, C } = pen;
      for (const [j, path] of JOIN.entries()) { let n = 0; for (let i = 0; i < path.length - 1; i++) { const a = at(path[i]), b = at(path[i + 1]); for (let s = 0; s < 7; s++) { X[n] = mix(a[0], b[0], s / 6); Y[n] = mix(a[1], b[1], s / 6); const g = 0.4 * k * (0.7 + 0.5 * sin(e.t * 1.2 - n * 0.2)); C[n * 3] = 0.55 * g; C[n * 3 + 1] = 0.85 * g; C[n * 3 + 2] = 1.5 * g; n++; } } pen.stroke(n, 1.1 * e.fine, clamp(q * 9 - 0.4 - j * 0.35, 0, 1)); }
      STARS.forEach((_, i) => { const [x, y] = at(i), s = clamp(q * 40 - i * 0.25, 0, 1) * k * (0.75 + 0.35 * sin(e.t * 2 + i * 2)); pen.dot(x, y, (i === 17 ? 11 : 8) * e.fine, 1.5 * s, 1.7 * s, 2 * s); pen.dot(x, y, 34 * e.fine, 0.12 * s, 0.2 * s, 0.4 * s); });
    },
  },
  golden: {
    len: 30, when: () => true,
    make(e, R) { R.d = e.r() < 0.5 ? 1 : -1; R.L = 900 * e.size; },
    step(e, R, q, dt) { R.x = R.d > 0 ? mix(-R.L * 0.6, e.W + R.L * 0.6, q) : mix(e.W + R.L * 0.6, -R.L * 0.6, q); R.y = e.deep(0.5) + sin(q * PI * 2) * e.H * 0.03; if (e.r() < dt * 26) e.drop(R.x + (e.r() - 0.5) * R.L * 0.9, R.y + (e.r() - 0.5) * R.L * 0.16, -R.d * 14, 4, 2.2, 'c', 3); },
    draw(e, pen, R) { if (R.x == null) return; paint(pen, { kind: 'humpback', x: R.x, y: R.y, L: R.L, yaw: R.d > 0 ? -0.22 : 0.22 - PI, pitch: 0.05 * sin(e.t * 0.4), roll: 0.12 * R.d, phase: e.t * 0.95, power: 1, arch: 0, turn: 0, gain: 0.85, drawn: 1, id: 3 }, GOLD, e.t); },
  },
  fleet: {
    len: 46, when: () => true,
    make(e, R) { R.list = Array.from({ length: 13 }, (_, i) => ({ d: (i * 0.077 + e.r() * 0.05) * 0.6, y: e.r() ** 1.5, ph: e.r() * TAU, f: e.r() < 0.5 ? 1 : -1 })).sort((a, b) => a.y - b.y); },
    draw(e, pen, R, q) { for (const b of R.list) { const p = (q - b.d) / 0.42; if (p < 0 || p > 1) continue; const s = (9 + 19 * b.y) * e.size; drawBoat(pen, mix(-40, e.W + 40, p), e.yH + e.H * (0.001 + b.y * 0.02) + sin(e.t * 1.2 + b.ph) * 2, s, sin(e.t + b.ph) * 0.07, 0.95, b.f); } },
  },
  meteors: {
    len: 14, when: c => c.dark && c.clear,
    make(e, R) { R.list = Array.from({ length: 11 }, (_, i) => ({ at: 0.02 + i * 0.078 + e.r() * 0.04, x: 0.15 + e.r() * 0.95, y: e.r() * 0.24, w: i % 4 === 3 })); },
    back(e, pen, R, q) { for (const m of R.list) { const p = (q - m.at) / 0.09; if (p < 0 || p > 1) continue; const L = e.H * 0.42, x = m.x * e.W - L * p * 1.25, y = m.y * e.H + L * p * 0.62, l = L * 0.55 * sin(p * PI), c = m.w ? e.L.c : e.L.d; pen.dash(x + l * 1.25, y - l * 0.62, x, y, 2 * e.fine, c, 0, 2.2 * sin(p * PI)); pen.glow(x, y, 30 * e.fine, c, 1.2 * sin(p * PI)); } },
  },
  aurora: { len: 40, when: c => c.dark && c.clear, back(e, pen, R, q) { drawAurora(pen, e, 1.25 * ease(fade(q, 6))); } },
  tide: { len: 30, when: () => true, step(e, R, q, dt) { if (e.r() < dt * 5) e.ripple(e.r() * e.W, e.yH + e.H * e.r() ** 2 * 0.3, 1.2); } },   // the shader and the swell read e.tide
};
