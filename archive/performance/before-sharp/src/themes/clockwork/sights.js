// The rare things of the clockwork, each announced with a soft ting: a brass airship, a clockwork whale that swims
// across the movement, the planets on their arms round the dial, a cuckoo that lives behind the moon, and a swarm of
// golden bees. Each has when(c), how long it stays, build(make) the first time it is seen, and draw(e, R, q, add, dt),
// where q is how far through it is.

import { M, RX, RY, RZ, S, T, TAU, clamp, curve, ease, fillet, mix, smooth } from './metal.js';
import { K } from './works.js';

const { sin, cos, PI, min } = Math;
const fade = (q, k = 8) => ease(clamp(min(q, 1 - q) * k));
const propeller = s => { for (let i = 0; i < 3; i++) s.put(M(RZ(i / 3 * TAU), RX(0.4)), q => q.plate(smooth([[0, -0.03], [0.14, -0.07], [0.3, -0.04], [0.32, 0.01], [0.14, 0.05], [0, 0.03]], 4), [], -0.006, 0.008, 0.004, K.shine)); s.lathe([[0.05, -0.04], [0.05, 0.03], [0, 0.07]], 14, K.steel); };

export const SIGHTS = {
  airship: {
    len: 34, when: () => true,
    build: make => ({
      hull: make(s => { const prof = Array.from({ length: 23 }, (_, i) => { const u = i / 22; return [0.46 * sin(u * PI) ** 0.62 * (1 - 0.12 * u), -1.25 + 2.5 * u]; }); s.put(RY(PI / 2), q => { q.lathe(prof, 32, K.enamelB); for (const i of [3, 7, 11, 15, 19]) q.lathe([[prof[i][0], prof[i][1] - 0.03], [prof[i][0] + 0.022, prof[i][1]], [prof[i][0], prof[i][1] + 0.03]], 32, K.gold); }); for (let k = 0; k < 8; k++) s.tube(prof.map(([r, z]) => [z, (r + 0.004) * cos(k / 8 * TAU), (r + 0.004) * sin(k / 8 * TAU)]), 0.011, 5, K.gold);
        for (let k = 0; k < 4; k++) s.put(M(T(-1.0, 0, 0), RX(k * PI / 2 + PI / 4), RX(PI / 2)), q => q.plate(fillet([[0.12, 0.16], [-0.4, 0.62], [-0.52, 0.6], [-0.38, 0.1]], 0.05), [], -0.012, 0.012, 0.006, K.feather));
        s.put(T(0.05, -0.66, 0), q => { q.box(0.86, 0.2, 0.26, K.bronze, 0.03); q.put(T(0, 0.1, 0), k => k.box(0.94, 0.03, 0.32, K.gold, 0.01)); for (let i = 0; i < 5; i++) q.put(T(-0.32 + i * 0.16, 0.0, 0.13), k => k.lathe([[0.055, 0], [0.055, 0.015], [0.042, 0.018]], 14, K.gold).lathe([[0.042, 0.01], [0, 0.012]], 12, K.lamp)); }); for (const x of [-0.3, 0.05, 0.4]) for (const z of [-0.1, 0.1]) s.tube([[x, -0.56, z], [x * 1.1, -0.36, z * 1.6]], 0.009, 5, K.steel); }),
      prop: make(propeller),
    }),
    draw(e, R, q, add) { const d = R.d, x = mix(-e.hw - 2, e.hw + 2, q) * d, y = 2.35 + 0.25 * sin(q * 9), B = M(T(x, y, 1.15), S(d, 1, 1), RZ(0.05 * cos(q * 9)), RX(0.06 * sin(e.t)), S(0.95)), P = R.parts; add(P.hull, B, { glow: 1.1 }); for (const z of [-0.26, 0.26]) add(P.prop, M(B, T(-0.46, -0.66, z), RY(-PI / 2), RZ(e.t * 17))); if (e.r() < 0.25) e.puff(x - d * 0.6, y - 0.5, 1.1, -d * 0.2, 0.15, 0.09, 1.8); },
  },
  whale: {
    len: 36, when: () => true,
    build: make => ({
      body: make(s => { const p = curve([[1.62, -0.04, 0], [1.5, -0.03, 0], [1.2, 0.0, 0], [0.5, 0.05, 0], [-0.4, 0.02, 0], [-1.0, -0.05, 0]], 7), rad = t => 0.6 * Math.sqrt(1 - (1 - min(1, t / 0.34 + 0.012)) ** 2) * (1 - 0.55 * ease((t - 0.35) / 0.65)); s.tube(p, rad, 30, K.enamelA); s.put(M(T(0.2, -0.13, 0), S(1.18, 0.47, 0.5)), q => q.ball(1, K.cream, 26)); for (const i of [12, 18, 24, 30]) { const [x, y] = p[i], r = rad(i / (p.length - 1)); s.put(M(T(x, y, 0), RY(PI / 2)), q => q.lathe([[r, -0.03], [r + 0.03, -0.015], [r + 0.03, 0.015], [r, 0.03]], 40, K.gold)); }
        for (let i = 0; i < 4; i++) s.put(M(T(0.72 - i * 0.36, 0.14, 0.55 - i * 0.035)), q => q.lathe([[0.09, -0.06], [0.095, 0.02], [0.08, 0.035], [0.066, 0.02]], 20, K.shine).lathe([[0.066, 0.0], [0, 0.01]], 16, K.lamp)); s.put(T(1.12, 0.04, 0.46), q => { q.lathe([[0.075, -0.05], [0.08, 0.02], [0.06, 0.035]], 18, K.gold); q.put(S(1, 1, 0.6), k => k.ball(0.056, K.eye, 14)); }); s.tube(curve([[1.6, -0.1, 0.16], [1.3, -0.17, 0.46], [0.95, -0.08, 0.585]], 6), 0.013, 6, K.gold); s.put(M(T(0.75, 0.6, 0), RX(-PI / 2)), q => q.lathe([[0.1, -0.06], [0.1, 0.05], [0.13, 0.07], [0.13, 0.1], [0.07, 0.1]], 20, K.brass)); }),
      stock: make(s => s.put(RY(-PI / 2), q => q.lathe([[0.27, -0.06], [0.24, 0.12], [0.2, 0.22]], 26, K.enamelA).lathe([[0.2, 0.2], [0.225, 0.22], [0.225, 0.26], [0.19, 0.28]], 26, K.gold))),
      fluke: make(s => { for (const d of [-1, 1]) s.put(d > 0 ? RX(0.35) : M(RX(-0.35), S(1, 1, -1)), k => k.put(RX(PI / 2), q => q.plate(smooth([[0.1, 0.0], [-0.1, 0.35], [-0.42, 0.66], [-0.36, 0.3], [-0.3, 0.0]], 5), [], -0.02, 0.02, 0.012, K.enamelA))); }),
      fin: make(s => s.plate(smooth([[0.12, 0], [0.02, -0.42], [-0.28, -0.72], [-0.3, -0.42], [-0.16, 0]], 5), [], -0.018, 0.018, 0.01, K.enamelA)),
    }),
    draw(e, R, q, add) { const d = R.d, x = mix(-e.hw - 2.6, e.hw + 2.6, q) * d, y = -0.6 + 1.0 * sin(q * 7), t = e.t * 1.7, B = M(T(x, y, 1.75), S(d, 1, 1), RY(-0.22), RZ(0.16 * cos(q * 7)), S(1.25)), P = R.parts; add(P.body, B, { glow: 1.1 }); let m = M(B, T(-0.98, -0.05, 0)); for (let i = 0; i < 3; i++) { m = M(m, RZ(0.17 * sin(t - i * 0.7)), S(0.82)); add(P.stock, m); m = M(m, T(-0.26, 0, 0)); } add(P.fluke, M(m, RZ(0.3 * sin(t - 2.4)), S(1.7))); add(P.fin, M(B, T(0.62, -0.26, 0.42), RX(-0.55 + 0.25 * sin(t * 0.8)), RZ(-0.3), S(1.15))); add(e.kin.cogA, M(B, T(0.95, -0.28, 0.5), RX(0.4), S(0.16), RZ(e.t * 2))); if ((R.blow = (R.blow || 2) - 0.016) < 0) { R.blow = 5; for (let i = 0; i < 9; i++) e.puff(x + d * 0.94, y + 0.9 + i * 0.07, 1.7, d * 0.1, 1.1, 0.12, 1.5); e.cue?.('steam', clamp(0.5 + x / e.hw / 2), 0.6); } },
  },
  orrery: {
    len: 32, when: c => c.dark,
    build: make => { const ball = (r, mat, ring) => make(s => { s.put(RX(-0.4), q => q.ball(r, mat, 26)); if (ring) s.put(RX(-1.1), q => q.lathe([[r * 1.4, -0.01], [r * 2.1, -0.01], [r * 2.1, 0.012], [r * 1.4, 0.012]], 44, K.gold)); s.put(T(0, 0, -r - 0.32), q => q.lathe([[0.035, 0], [0.035, 0.36]], 10, K.gold)); }); return { sun: null, p: [ball(0.13, K.steel), ball(0.2, K.cream), ball(0.23, K.enamelA), ball(0.17, K.enamelB), ball(0.36, K.copper), ball(0.29, K.shine, true)], arm: make(s => s.box(1, 0.05, 0.03, K.gold, 0.01)) }; },
    draw(e, R, q, add) { const k = fade(q, 6); [[3.95, 1.5], [4.25, 1.05], [4.65, 0.78], [5.1, 0.56], [5.75, 0.33], [6.5, 0.21]].forEach(([r, w], i) => { const a = R.a + i * 2.1 + e.t * w * 0.42, z = mix(-2.6, 0.95, k), rr = mix(3.2, r, k); add(R.parts.p[i], M(T(rr * cos(a), rr * sin(a), z), RZ(e.t)), { glow: 1 }); add(R.parts.arm, M(RZ(a), T(3.6 + (rr - 3.6) / 2, 0, z - 0.42), S(Math.max(0.01, rr - 3.6), 1, 1))); }); if (R.moon == null) R.moon = 1; add(R.parts.p[0], M(T(4.65 * k * cos(R.a + 4.2 + e.t * 0.328) + 0.42 * cos(e.t * 2), 4.65 * k * sin(R.a + 4.2 + e.t * 0.328) + 0.42 * sin(e.t * 2), 0.95 * k), S(0.6))); },
  },
  cuckoo: {
    len: 13, when: () => true,
    build: make => ({
      bird: make(s => { s.put(S(0.3, 0.24, 0.24), q => q.ball(1, K.enamelA, 24)); s.put(T(0.2, 0.2, 0.02), q => { q.ball(0.17, K.enamelA, 20); q.put(M(T(0.15, 0, 0), RY(PI / 2)), k => k.lathe([[0.045, 0], [0, 0.17]], 12, K.gold)); q.put(T(0.05, 0.04, 0.145), k => k.ball(0.036, K.eye, 10)); }); s.put(M(T(-0.3, 0.04, 0), RZ(-0.25)), q => q.plate(fillet([[0.08, 0.07], [-0.36, 0.12], [-0.4, -0.02], [0.08, -0.07]], 0.03), [], -0.015, 0.02, 0.008, K.feather)); s.lathe([[0.05, -0.3], [0.05, -0.2]], 8, K.gold); s.put(M(T(0, -0.24, 0), RX(PI / 2)), q => q.lathe([[0.03, -0.14], [0.03, 0.14]], 8, K.gold)); }),
      wing: make(s => s.plate(smooth([[0.1, 0.07], [-0.12, 0.1], [-0.36, 0.02], [-0.2, -0.09], [0.06, -0.08]], 5), [], 0, 0.03, 0.012, K.enamelB)), door: make(s => { s.plate(fillet([[0, -0.4], [0.4, -0.4], [0.4, 0.4], [0, 0.4]], 0.04), [], -0.015, 0.02, 0.01, K.feather); s.put(T(0.33, 0, 0.02), q => q.ball(0.03, K.gold, 10)); }), hole: make(s => s.lathe([[0.44, 0], [0.44, 0.012], [0, 0.012]], 30, K.dark).lathe([[0.47, 0], [0.47, 0.04], [0.42, 0.04]], 36, K.gold)), slide: make(s => { for (let i = 0; i < 6; i++) for (const d of [-1, 1]) s.put(M(T(0, 0, i * 0.16), RY(PI / 2), RZ(d * 0.7)), q => q.box(0.26, 0.03, 0.02, K.steel, 0.005)); }),
    }),
    draw(e, R, q, add) { const k = fade(q, 7), P = R.parts, y = 2.32, sing = [0.24, 0.42, 0.6].findIndex((a, i) => q > a && !(R.sung > i)), bob = Math.max(0, sin((q * 13 - 0.1) * 2.7)) * (q > 0.22 && q < 0.75 ? 1 : 0); if (sing >= 0) { R.sung = sing + 1; e.cue?.('cuckoo', 0.5); } add(P.hole, T(0, y, 0.12)); for (const d of [-1, 1]) add(P.door, M(T(-d * 0.42, y, 0.15), RY(d > 0 ? -2.3 * k : PI + 2.3 * k))); if (k > 0.05) { const z = mix(-0.5, 1.15, ease((k - 0.3) / 0.7)); add(P.slide, M(T(0, y - 0.26, 0.1), S(1, 1, Math.max(0.05, z)))); const B = M(T(0, y + 0.03 - 0.06 * bob, z), RY(-0.75), RZ(-0.4 * bob), S(0.95)); add(P.bird, B, { glow: 1 }); for (const d of [-1, 1]) add(P.wing, M(B, T(0.02, 0.07, d * 0.22), RX(d * (0.1 + 1.0 * bob)), d > 0 ? T(0, 0, 0) : S(1, 1, -1))); } },
  },
  bees: {
    len: 26, when: () => true,
    build: make => ({ bee: make(s => { s.put(S(0.15, 0.095, 0.095), q => q.ball(1, K.shine, 14)); for (const x of [-0.08, -0.02, 0.04]) s.put(M(T(x, 0, 0), RY(PI / 2)), q => { const r = 0.096 * Math.sqrt(1 - (x / 0.15) ** 2); q.lathe([[r, -0.012], [r + 0.008, 0], [r, 0.012]], 14, K.dark); }); s.put(T(0.16, 0, 0.0), q => { q.ball(0.065, K.bronze, 12); for (const d of [-1, 1]) q.put(T(0.03, d * 0.045, 0.03), k => k.ball(0.022, K.eye, 8)); }); }), wing: make(s => s.plate(smooth([[0, -0.02], [-0.06, 0.1], [-0.1, 0.23], [-0.02, 0.26], [0.06, 0.14], [0.03, 0]], 4), [], -0.004, 0.004, 0.002, K.wing)) }),
    draw(e, R, q, add) { const n = 26; for (let i = 0; i < n; i++) { const u = clamp(q * 1.35 - i * 0.0125), w = u * 9.2 + R.a, at = v => { const g = v * 9.2 + R.a, r = 4.4 + 1.1 * sin(v * 17) + (u < 0.12 ? (0.12 - v) * 50 : u > 0.88 ? (v - 0.88) * 50 : 0); return [r * cos(g) + 0.3 * sin(i * 7 + e.t * 1.3), r * 0.8 * sin(g) + 0.3 * cos(i * 5 + e.t * 1.7)]; }; if (u <= 0 || u >= 1 || w < 0) continue; const [x, y] = at(u), [x1, y1] = at(u + 0.002), a = Math.atan2(y1 - y, x1 - x), B = M(T(x, y, 0.9 + 0.35 * sin(i * 3 + e.t)), RZ(a), S(0.95)); add(R.parts.bee, B, { glow: 0.9 }); for (const d of [-1, 1]) add(R.parts.wing, M(B, T(0.02, d * 0.05, 0.08), RX(d * (0.3 + 0.7 * sin(e.t * 75 + i))), S(1, d, 1))); } },
  },
};
