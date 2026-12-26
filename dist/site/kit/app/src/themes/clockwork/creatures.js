// The wind-up animals. Each is built once from turned, bent and enamelled parts, and moved every frame joint by joint; each has a
// key that turns as it runs down, and opens in its own way when you click it, to show the works inside. A creature is
// { kind, x, y, z, a (heading), s (size), t, go (how far it has walked), open (0 shut to 1 open), face, look }.

import { I, M, RX, RY, RZ, S, T, TAU, clamp, curve, ease, fillet, mix, smooth } from './metal.js';
import { K } from './works.js';

const { sin, cos, PI, max } = Math;
const dome = n => Array.from({ length: n + 1 }, (_, i) => [cos(i / n * PI / 2), sin(i / n * PI / 2)]);
const egg = (s, at, size, mat, n = 22) => s.put(M(at, S(...size)), q => q.ball(1, mat, n));
const line = (s, p, r, mat, n = 6, k = 5) => s.tube(curve(p, k), r, n, mat);
// a wing: a sheet of enamel in a frame of gold wire, with veins
function wing(s, outline, veins, mat, wire = 0.014) { const o = smooth(outline, 5); s.plate(o, [], -0.006, 0.006, 0.002, mat); s.put(M(T(0, 0, -0.006), RX(PI)), q => q.plate(o.map(([x, y]) => [x, -y]), [], -0.001, 0.001, 0, mat)); s.tube([...o, o[0], o[1]].map(([x, y]) => [x, y, 0]), wire, 6, K.gold, { caps: false }); for (const v of veins) line(s, v.map(([x, y]) => [x, y, 0.003]), wire * 0.7, K.gold, 5, 5); }
// a little movement of its own: three wheels and a lamp behind them
function works(s, r) { s.lathe([[r, -0.04], [r, 0], [0, 0]], 26, K.dark); s.put(T(0, 0, 0.005), q => q.lathe([[r * 0.8, 0], [0, 0.01]], 20, K.lamp)); }
const cog = (n, mat, arms = 4) => s => s.gear(n, { arms, mat, web: mat, thick: 0.2 });

/** Builds the parts of every kind. make(fn) turns a drawing into a shape on the graphics card. */
export function breed(make) {
  const c = { cogA: make(cog(16, K.brass)), cogB: make(cog(12, K.steel, 0)), key: make(s => s.key(0.42, K.shine)), lampy: make(s => works(s, 0.2)) };

  c.beetle = {
    body: make(s => { egg(s, T(-0.12, 0, 0.02), [0.52, 0.36, 0.13], K.bronze); s.put(M(T(-0.12, 0, 0.1), S(1.5, 1.05, 1)), q => works(q, 0.27)); egg(s, T(0.4, 0, 0.06), [0.2, 0.3, 0.17], K.enamelA); s.put(M(T(0.4, 0, 0.06), S(0.205, 0.31, 0.15)), q => q.lathe([[1, -0.12], [1.04, 0], [1, 0.12]], 40, K.gold)); s.put(M(T(0.36, 0, 0.225)), q => q.lathe([[0.05, 0], [0.04, 0.025], [0, 0.035]], 12, K.ruby)); for (const y of [-0.13, 0.13]) s.put(T(0.38, y, 0.195), q => q.lathe([[0.025, 0], [0, 0.025]], 8, K.gold)); }),
    head: make(s => { egg(s, T(0.08, 0, 0), [0.14, 0.17, 0.11], K.brass); for (const d of [-1, 1]) { egg(s, T(0.12, d * 0.13, 0.05), [0.055, 0.055, 0.05], K.eye, 12); s.put(M(T(0.12, d * 0.13, 0.035)), q => q.lathe([[0.075, 0], [0.07, 0.03], [0.055, 0.03]], 16, K.gold)); line(s, [[0.17, d * 0.06, 0], [0.28, d * 0.11, 0.0], [0.34, d * 0.03, 0]], t => 0.03 * (1 - 0.7 * t), K.steel, 7); line(s, [[0.13, d * 0.1, 0.05], [0.27, d * 0.26, 0.12], [0.42, d * 0.36, 0.08]], 0.011, K.gold); for (let i = 0; i < 3; i++) s.put(M(T(0.42 + i * 0.02, d * (0.36 + i * 0.03), 0.08), RZ(d * (0.2 + i * 0.35))), q => q.box(0.12, 0.018, 0.018, K.gold, 0.004)); } }),
    lid: make(s => { s.put(S(0.56, 0.41, 0.27), q => q.lathe(dome(9), 22, K.enamelA, 0, PI)); line(s, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [0.56 * cos(a), 0.41 * sin(a), 0]; }), 0.02, K.gold, 7, 2); line(s, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * PI; return [0.56 * cos(a), 0.006, 0.27 * sin(a)]; }), 0.016, K.gold, 6, 2); for (const [x, y] of [[0.24, 0.17], [-0.02, 0.24], [-0.27, 0.16]]) { const z = 0.27 * Math.sqrt(1 - (x / 0.56) ** 2 - (y / 0.41) ** 2); s.put(M(T(x, y, z - 0.008), RX(-0.8 * y / 0.41), RY(x)), q => q.lathe([[0.06, 0], [0.052, 0.018], [0, 0.026]], 16, K.enamelB).lathe([[0.075, 0], [0.066, 0.02], [0.054, 0.018]], 16, K.gold)); } }),
    under: make(s => wing(s, [[0, 0], [-0.2, 0.2], [-0.62, 0.34], [-1.0, 0.26], [-0.98, 0.08], [-0.5, -0.02]], [[[0, 0], [-0.4, 0.16], [-0.95, 0.2]], [[-0.1, 0.02], [-0.5, 0.08], [-0.94, 0.1]]], K.wing, 0.01)),
    leg: make(s => { egg(s, I(), [0.05, 0.05, 0.05], K.gold, 10); line(s, [[0, 0, 0], [0, 0.17, 0.06], [0, 0.26, 0.05]], 0.03, K.steel, 8); egg(s, T(0, 0.26, 0.05), [0.042, 0.042, 0.042], K.gold, 10); line(s, [[0, 0.26, 0.05], [-0.03, 0.38, -0.02], [-0.09, 0.47, -0.1]], t => 0.024 * (1 - 0.55 * t), K.steel, 7); }),
  };

  c.dragonfly = {
    body: make(s => { egg(s, T(0, 0, 0), [0.24, 0.14, 0.15], K.enamelA); s.put(RY(PI / 2), q => q.lathe([[0.145, -0.03], [0.155, 0], [0.145, 0.03]], 24, K.gold)); s.put(T(0, 0, 0.13), q => q.jewel(0.05, 0, K.gold, K.ruby, K.steel)); for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(s, [[0.05 - i * 0.07, d * 0.08, -0.08], [0.1 - i * 0.11, d * 0.2, -0.13], [0.12 - i * 0.16, d * 0.24, -0.24]], 0.01, K.steel, 5, 4); }),
    head: make(s => { egg(s, T(0.04, 0, 0), [0.07, 0.09, 0.08], K.brass, 14); for (const d of [-1, 1]) { egg(s, T(0.05, d * 0.085, 0.03), [0.085, 0.085, 0.085], K.eye, 16); s.put(M(T(0.05, d * 0.085, 0.03), RX(-d * 0.7)), q => q.lathe([[0.088, -0.015], [0.094, 0], [0.088, 0.015]], 20, K.gold)); } }),
    ring: make(s => s.put(RY(-PI / 2), q => q.lathe([[0.03, 0], [0.066, 0.02], [0.074, 0.06], [0.066, 0.1], [0.05, 0.135]], 16, K.enamelA).lathe([[0.06, 0.125], [0.07, 0.135], [0.06, 0.148], [0.02, 0.15]], 16, K.gold))),
    tail: make(s => { for (const d of [-1, 1]) line(s, [[0, d * 0.02, 0], [-0.08, d * 0.06, 0], [-0.15, d * 0.03, 0]], 0.014, K.gold); }),
    fore: make(s => wing(s, [[0, 0.03], [0.1, 0.3], [0.14, 0.75], [0.1, 1.08], [0.0, 1.14], [-0.1, 0.95], [-0.12, 0.5], [-0.05, 0.1]], [[[0, 0.03], [0.06, 0.5], [0.05, 1.08]], [[0, 0.05], [-0.03, 0.5], [-0.02, 1.05]], [[0.1, 0.35], [0.0, 0.4], [-0.1, 0.36]], [[0.13, 0.62], [0.01, 0.68], [-0.12, 0.62]], [[0.13, 0.86], [0.0, 0.9], [-0.1, 0.85]]], K.wing, 0.011)),
    hind: make(s => wing(s, [[0, 0.03], [0.05, 0.3], [0.06, 0.7], [0.0, 0.98], [-0.12, 0.98], [-0.24, 0.7], [-0.26, 0.35], [-0.12, 0.08]], [[[0, 0.03], [-0.02, 0.5], [-0.05, 0.96]], [[-0.03, 0.08], [-0.12, 0.45], [-0.12, 0.92]], [[0.05, 0.4], [-0.1, 0.42], [-0.25, 0.38]], [[0.05, 0.68], [-0.1, 0.7], [-0.23, 0.66]]], K.wing, 0.011)),
  };

  c.hummingbird = {
    body: make(s => { s.tube(curve([[-0.42, -0.2, 0], [-0.22, -0.1, 0], [0.02, 0.02, 0], [0.22, 0.16, 0], [0.32, 0.3, 0]], 6), t => 0.075 + 0.2 * sin(clamp(t * 1.08) * PI) ** 0.9 - 0.02 * t, 22, K.enamelA); for (const d of [1, -1]) s.put(M(d > 0 ? T(0, 0, 0) : S(1, 1, -1), T(0.0, -0.01, 0.2)), q => { q.lathe([[0.16, -0.05], [0.165, 0.02], [0.15, 0.035], [0.12, 0.02]], 26, K.gold); q.put(T(0, 0, 0.0), k => works(k, 0.12)); }); }),
    head: make(s => { egg(s, I(), [0.165, 0.155, 0.15], K.enamelA); s.put(M(T(-0.03, -0.12, 0), RZ(-0.5)), q => egg(q, I(), [0.14, 0.09, 0.135], K.enamelB)); line(s, [[0.13, -0.01, 0], [0.4, 0.0, 0], [0.72, -0.03, 0]], t => 0.036 * (1 - 0.8 * t), K.steel, 10); for (const d of [-1, 1]) { egg(s, T(0.05, 0.025, d * 0.125), [0.042, 0.042, 0.035], K.dark, 12); s.put(M(T(0.05, 0.025, d * 0.13), d < 0 ? RY(PI) : I()), q => q.lathe([[0.062, -0.02], [0.062, 0.012], [0.044, 0.02]], 18, K.gold)); egg(s, T(0.062, 0.04, d * 0.158), [0.011, 0.011, 0.008], K.eye, 8); } }),
    feather: make(s => { s.plate(smooth([[0, -0.035], [-0.3, -0.06], [-0.56, -0.02], [-0.58, 0.02], [-0.3, 0.05], [0, 0.03]], 5), [], -0.008, 0.012, 0.005, K.enamelB); line(s, [[0, 0, 0.012], [-0.3, 0, 0.014], [-0.55, 0, 0.012]], 0.009, K.gold, 5); }),
    // a wing of blades fanned from the shoulder
    wing: make(s => { for (let i = 0; i < 8; i++) { const q = i / 7, L = mix(0.98, 0.46, q ** 0.8), a = mix(0.06, 1.12, q); s.put(M(T(-0.02 * i, 0, -0.004 * i), RZ(PI / 2 + a)), w => { w.plate(smooth([[0.04, -0.03], [L * 0.5, -0.062], [L * 0.94, -0.03], [L, 0.012], [L * 0.6, 0.05], [0.04, 0.03]], 5), [], -0.006, 0.006, 0.003, i % 2 ? K.wing : K.feather); line(w, [[0.02, 0, 0.007], [L * 0.9, 0, 0.007]], 0.008, K.gold, 5); }); } for (let i = 0; i < 6; i++) s.put(M(T(-0.02 * i, 0.02, 0.012), RZ(PI / 2 + 0.05 + i * 0.2)), w => w.plate(smooth([[0.02, -0.03], [0.24, -0.05], [0.36, 0], [0.24, 0.045], [0.02, 0.03]], 5), [], 0, 0.014, 0.006, K.enamelA)); s.lathe([[0.07, -0.03], [0.07, 0.03], [0.05, 0.045], [0, 0.05]], 18, K.gold); }),
  };

  c.octopus = {
    head: make(s => { s.put(S(0.62, 0.74, 0.56), q => q.lathe([...Array.from({ length: 12 }, (_, i) => { const a = -PI / 2 + i / 11 * PI; return [cos(a), sin(a)]; })], 34, K.polish)); for (const x of [-0.3, 0, 0.3]) line(s, Array.from({ length: 13 }, (_, i) => { const a = -0.45 + i / 12 * 3.3 * 0.62, w = Math.sqrt(1 - (x / 0.62) ** 2); return [x * cos(a * 0.6), 0.745 * w * sin(a), 0.57 * w * cos(a)]; }), 0.022, K.shine, 7, 2); s.put(M(T(0, 0.72, 0), RX(-PI / 2)), q => q.lathe([[0.16, -0.04], [0.16, 0.05], [0.1, 0.08], [0.08, 0.16], [0, 0.16]], 24, K.brass)); }),
    skirt: make(s => { egg(s, T(0, -0.62, 0), [0.56, 0.3, 0.5], K.polish); s.put(M(T(0, -0.42, 0), RX(-PI / 2), S(1, 0.9, 1)), q => { q.lathe([[0.42, -0.07], [0.52, -0.05], [0.52, 0.05], [0.42, 0.07]], 40, K.brass); }); }),
    port: make(s => { s.lathe([[0.2, -0.02], [0.215, 0.03], [0.2, 0.055], [0.165, 0.045], [0.155, 0.02]], 32, K.shine); for (let i = 0; i < 8; i++) s.put(T(0.187 * cos(i * TAU / 8), 0.187 * sin(i * TAU / 8), 0.052), q => q.lathe([[0.017, 0], [0, 0.014]], 8, K.steel)); s.put(T(0, 0, 0), q => works(q, 0.17)); }),
    eye: make(s => { s.lathe([[0.17, -0.12], [0.18, 0.05], [0.165, 0.08], [0.13, 0.075], [0.125, 0.04]], 30, K.shine); egg(s, T(0, 0, 0.0), [0.13, 0.13, 0.085], K.cream, 18); egg(s, T(0, 0, 0.035), [0.085, 0.085, 0.06], K.eye, 16); s.put(T(0, 0, 0.082), q => q.box(0.105, 0.03, 0.026, K.dark, 0.01)); }),
    lid: make(s => s.put(S(0.15, 0.15, 0.115), q => q.put(RX(-PI / 2), k => k.lathe(dome(7), 20, K.polish)))),
    seg: make(s => { s.put(RY(PI / 2), q => q.lathe([[0.7, -0.62], [0.98, -0.46], [1, 0.2], [0.82, 0.44]], 18, K.polish).lathe([[0.8, 0.36], [1.03, 0.42], [1.03, 0.6], [0.7, 0.66]], 18, K.brass)); s.put(M(T(0, -0.86, 0.3), RX(PI / 2.4)), q => q.lathe([[0.4, 0], [0.42, 0.2], [0.3, 0.26], [0.2, 0.12], [0, 0.1]], 12, K.cream)); }),
  };

  c.owl = {
    body: make(s => { egg(s, T(0, 0, 0), [0.5, 0.62, 0.38], K.bronze, 26); for (let row = 0; row < 6; row++) for (let i = 0; i < 6 - (row % 2); i++) { const y = 0.3 - row * 0.15, x = (i - (5 - row % 2) / 2) * 0.145, w = 1 - (x / 0.48) ** 2 - (y / 0.62) ** 2; if (w < 0.12) continue; s.put(M(T(x, y, 0.38 * Math.sqrt(w) + 0.005), RY(x * 1.5), RX(-0.35 - y * 0.6)), q => q.plate(smooth([[-0.075, 0.06], [-0.08, -0.03], [0, -0.115], [0.08, -0.03], [0.075, 0.06]], 4), [], 0, 0.022, 0.009, (row + i) % 3 ? K.feather : K.enamelB)); } for (const d of [-1, 1]) for (let i = 0; i < 3; i++) line(s, [[d * 0.17, -0.56, 0.1], [d * 0.17 + (i - 1) * 0.07, -0.64, 0.22], [d * 0.17 + (i - 1) * 0.1, -0.73, 0.24]], t => 0.036 * (1 - 0.5 * t), K.gold, 7, 4); for (let i = -1; i < 2; i++) s.put(M(T(i * 0.1, -0.6, -0.12), RZ(i * 0.16)), q => q.plate(fillet([[-0.075, 0.1], [-0.07, -0.34], [0, -0.42], [0.07, -0.34], [0.075, 0.1]], 0.04).reverse(), [], 0, 0.03, 0.01, K.feather)); }),
    chest: make(s => { s.lathe([[0.2, -0.05], [0.21, 0.02], [0.19, 0.04], [0.16, 0.025]], 30, K.gold); works(s, 0.165); }), door: make(s => s.lathe([[0.17, 0], [0.165, 0.03], [0.12, 0.055], [0, 0.07]], 28, K.enamelA)),
    head: make(s => { egg(s, T(0, 0, -0.02), [0.46, 0.34, 0.33], K.enamelA, 26); for (const d of [-1, 1]) { s.put(M(T(d * 0.185, 0.01, 0.25), RY(d * 0.22)), q => { q.lathe([[0.235, -0.05], [0.235, 0.03], [0.215, 0.05], [0.15, 0.035]], 36, K.gold); for (let i = 0; i < 22; i++) q.put(M(RZ(i / 22 * TAU), T(0.19, 0, 0.045)), k => k.box(0.075, 0.016, 0.014, K.brass, 0.004)); }); s.put(M(T(d * 0.27, 0.25, 0.02), RZ(-d * 0.42)), q => q.plate(fillet([[-0.09, -0.06], [0.09, -0.06], [d * 0.03, 0.27]], 0.03), [], -0.03, 0.03, 0.02, K.feather)); } s.put(M(T(0, -0.09, 0.32), RX(1.1)), q => q.lathe([[0.065, -0.05], [0.055, 0.04], [0, 0.2]], 14, K.gold)); s.put(M(T(0, 0.24, 0.2), RX(-0.7)), q => q.jewel(0.05, 0.03, K.gold, K.ruby, K.ruby)); }),
    eye: make(s => { egg(s, I(), [0.15, 0.15, 0.07], K.eye, 20); egg(s, T(0, 0, 0.04), [0.07, 0.07, 0.045], K.dark, 14); s.lathe([[0.165, -0.02], [0.165, 0.04], [0.145, 0.05]], 28, K.shine); }),
    blade: make(s => s.plate(fillet([[-0.16, 0], [0.16, 0], [0.135, 0.085], [0.07, 0.15], [-0.07, 0.15], [-0.135, 0.085]], 0.03), [], 0, 0.02, 0.006, K.brass)),
    wing: make(s => { for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const L = [0.92, 0.62, 0.36][r] * (1 - i * 0.075); s.put(M(T(-0.03 * i, 0.02 - i * 0.045, 0.012 + r * 0.02 - i * 0.004), RZ(-PI / 2 + 0.05 - i * 0.14)), q => { q.plate(smooth([[0, -0.05], [L * 0.6, -0.075], [L, -0.015], [L * 0.94, 0.04], [L * 0.5, 0.07], [0, 0.05]], 4), [], 0, 0.016, 0.007, r === 2 ? K.enamelA : r === 1 ? K.enamelB : K.feather); line(q, [[0.02, 0, 0.017], [L * 0.9, 0, 0.017]], 0.008, K.gold, 5); }); } s.lathe([[0.11, 0], [0.11, 0.08], [0.09, 0.1], [0, 0.11]], 22, K.gold); }),
  };

  const shell = (() => { const p = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 2.6, r = 0.035 * Math.exp(0.155 * a); p.push([r * cos(-a - 0.55), r * sin(-a - 0.55), 0.13 * (1 - i / 90)]); } return p; })();
  c.snail = {
    shell: make(s => { s.tube(shell, t => 0.03 + 0.165 * t ** 1.5, 20, K.shell); s.tube(shell.map(([x, y, z], i) => { const r = 0.03 + 0.165 * (i / 90) ** 1.5; return [x, y, z + r * 0.98]; }), t => 0.006 + 0.012 * t, 6, K.gold); s.put(T(0, 0, 0.17), q => q.jewel(0.06, 0, K.gold, K.ruby, K.steel)); const e = shell[90], g = Math.atan2(e[1] - shell[88][1], e[0] - shell[88][0]); s.put(M(T(e[0], e[1], e[2]), RZ(g), RY(PI / 2)), q => q.lathe([[0.17, -0.04], [0.215, -0.03], [0.225, 0.02], [0.2, 0.05], [0.13, 0.03]], 26, K.gold)); }),
    foot: make(s => { s.tube(curve([[-0.62, -0.36, 0], [-0.3, -0.33, 0], [0.05, -0.31, 0], [0.34, -0.28, 0], [0.5, -0.12, 0], [0.56, 0.02, 0]], 5), t => t < 0.62 ? 0.03 + 0.08 * t : 0.08 + 0.02 * sin((t - 0.62) * 8), 14, K.bronze); for (let i = 0; i < 9; i++) s.put(M(T(-0.48 + i * 0.095, -0.335 + i * 0.006, 0), RY(PI / 2)), q => q.lathe([[0.05 + i * 0.005, -0.01], [0.062 + i * 0.0062, 0], [0.05 + i * 0.005, 0.01]], 14, K.gold)); egg(s, T(0.56, 0.02, 0), [0.1, 0.105, 0.095], K.brass, 16); line(s, [[0.62, -0.03, 0.05], [0.68, -0.05, 0.06]], 0.012, K.steel); }),
    horn: make(s => { line(s, [[0, 0, 0], [0.05, 0.13, 0], [0.12, 0.25, 0]], t => 0.022 * (1 - 0.4 * t), K.brass, 8); egg(s, T(0.125, 0.27, 0), [0.05, 0.05, 0.05], K.eye, 14); s.put(M(T(0.122, 0.262, 0), RZ(-0.45), RX(PI / 2)), q => q.lathe([[0.052, -0.01], [0.058, 0], [0.052, 0.01]], 16, K.gold)); }),
  };
  return c;
}

export const SIZE = { beetle: 0.62, dragonfly: 0.8, hummingbird: 0.75, octopus: 0.95, owl: 0.85, snail: 0.5 };   // how near a click must land
const beat = (t, f) => sin(t * f);

/** Adds a creature's parts to the picture, posed as it is now. */
export const POSE = {
  beetle(add, P, c, t) {
    const o = c.open, q = P.beetle, hop = o * (0.45 + 0.1 * sin(t * 7)), B = M(T(c.x, c.y, c.z + hop), RZ(c.a), S(c.s), RX(0.03 * sin(c.go * 9)), T(0, 0, 0.18));
    add(q.body, B); add(q.head, M(B, T(0.55, 0, 0.03), RZ(0.18 * sin(t * 1.7 + c.id) + 0.1 * sin(c.go * 9))));
    const spin = t * 1.6 + o * t * 3; add(P.cogA, M(B, T(0.02, 0.02, 0.125), S(0.27), RZ(spin))); add(P.cogB, M(B, T(-0.27, -0.09, 0.125), S(0.27), RZ(-spin * 16 / 12 + 0.1)));
    for (const d of [-1, 1]) {
      const g = d > 0 ? I() : S(1, -1, 1); add(q.lid, M(B, T(0.32, d * 0.02, 0.1), RZ(-d * 1.0 * o), RX(d * 0.75 * o), T(-0.44, 0, 0), g));
      if (o > 0.05) add(q.under, M(B, T(0.22, d * 0.1, 0.14), RZ(-d * (0.95 * o)), RX(d * (0.25 + 0.55 * beat(t, 62)) * o), S(ease(o)), g));
      for (let i = 0; i < 3; i++) { const ph = c.go * 9 + (i + (d > 0 ? 1 : 0)) * PI; add(q.leg, M(B, T(0.36 - i * 0.27, d * (0.24 + (i === 1 ? 0.06 : 0)), -0.02), RZ(d * (-0.55 + i * 0.6) + (o < 0.1 ? 0.27 * sin(ph) : 0.1 * sin(t * 13 + i))), RX(d * (0.22 * max(0, cos(ph)) + 0.5 * o)), g)); }
    }
    add(P.key, M(B, T(-0.5, 0, 0.12), RY(-1.15), RZ(c.wind)));
  },
  dragonfly(add, P, c, t) {
    const q = P.dragonfly, B = M(T(c.x, c.y, c.z + 0.05 * sin(t * 2.3)), RZ(c.a), RX(c.roll || 0), S(c.s)); add(q.body, B); add(q.head, M(B, T(0.24, 0, 0.02), RZ(0.3 * sin(t * 1.1 + c.id)), RX(0.2 * sin(t * 0.7))));
    let m = M(B, T(-0.2, 0, 0)); const bend = 0.05 * sin(t * 1.4) + (c.bend || 0); for (let i = 0; i < 8; i++) { m = M(m, RZ(bend * 0.6), RY(-0.02 - 0.05 * c.open)); add(q.ring, M(m, S(1, 1.1 - i * 0.055, 1.1 - i * 0.055)), { glow: c.glow }); m = M(m, T(-0.14, 0, 0)); } add(q.tail, m);
    for (const d of [-1, 1]) { const g = d > 0 ? I() : S(1, -1, 1), f = 46 + 20 * c.open, A = 0.42; add(q.fore, M(B, T(0.07, d * 0.08, 0.1), RZ(-d * (0.12 - 0.25 * c.open)), RX(d * (0.12 + A * beat(t, f))), g)); add(q.hind, M(B, T(-0.08, d * 0.08, 0.1), RZ(d * (0.18 + 0.3 * c.open)), RX(d * (0.1 + A * beat(t + 0.035, f))), g)); }
    add(P.key, M(B, T(-0.1, 0, 0.1), S(0.55), RZ(c.wind)));
  },
  hummingbird(add, P, c, t) {
    const q = P.hummingbird, B = M(T(c.x, c.y + 0.035 * sin(t * 2.6 + c.id), c.z), RY(c.face), RZ((c.tilt || 0) + 0.05 * sin(t * 1.9)), S(c.s)); add(q.body, B); add(q.head, M(B, T(0.36, 0.36, 0), RY(0.25 * sin(t * 0.9)), RZ(-(c.tilt || 0) * 0.5 + 0.1 * sin(t * 1.3))));
    const G = M(B, S(1, 1, cos(c.face) < 0 ? -1 : 1)); add(P.cogA, M(G, T(0.03, 0.02, 0.2), S(0.12, 0.12, 0.1), RZ(t * 3))); add(P.cogB, M(G, T(-0.055, -0.04, 0.2), S(0.12, 0.12, 0.1), RZ(-t * 4 + 0.2)));
    for (let i = 0; i < 5; i++) add(q.feather, M(B, T(-0.38, -0.17, (i - 2) * 0.02), RZ(0.45 + (i - 2) * (0.1 + 0.2 * c.open)), RY((i - 2) * 0.14)));
    const f = beat(t, 58), sweep = 0.35 * sin(t * 58 + 1.2); for (const d of [1, -1]) add(q.wing, M(B, T(0.1, 0.16, d * 0.17), RX(d * (0.35 + 0.95 * f)), RZ(0.35 - sweep * 0.5 - 0.5 * c.open), RY(-0.2), d > 0 ? I() : S(1, 1, -1), S(1.12)));
    add(P.key, M(B, T(-0.12, 0.14, 0), RZ(0.55), RX(-PI / 2), S(0.9), RZ(c.wind)));
  },
  octopus(add, P, c, t) {
    const q = P.octopus, o = c.open, bob = 0.05 * sin(t * 0.9), B = M(T(c.x, c.y + bob, c.z), S(c.s)), lift = 0.42 * ease(o), squash = 1 + 0.03 * sin(t * 1.8), H = M(B, T(0, lift, 0), RZ(0.07 * sin(t * 0.6) + 0.1 * o * sin(t * 9)), RY(c.look[0] * 0.4), RX(-c.look[1] * 0.25), S(2 - squash, squash, 1));
    add(q.head, H, { hot: 0.05 * o }); add(q.skirt, B); add(q.port, M(H, T(0, 0.36, 0.475), RX(-0.42), S(1.15))); add(P.cogA, M(H, T(0.02, 0.365, 0.5), RX(-0.42), S(0.17, 0.17, 0.1), RZ(t * (1.5 + 6 * o)))); add(P.key, M(H, T(0, 0.86, 0), RX(-PI / 2), S(1.2), RZ(c.wind)));
    if (o > 0.02) { add(P.lampy, M(B, T(0, -0.36, 0), RX(-PI / 2 + 0.5), S(2.3)), { glow: 1 + o }); add(P.cogA, M(B, T(-0.12, -0.28, 0.14), RX(-1.0), S(0.36), RZ(t * 4))); add(P.cogB, M(B, T(0.24, -0.27, 0.12), RX(-1.0), S(0.36), RZ(-t * 5.3))); }
    for (const d of [-1, 1]) { const E = M(H, T(d * 0.31, -0.14, 0.42), RY(d * 0.35 + c.look[0] * 0.25), RX(-c.look[1] * 0.3)); add(q.eye, M(E, S(1.1 + 0.15 * o)), { glow: c.glow + o * 0.6 }); add(q.lid, M(E, RX(mix(-0.45, 1.3, c.blink) - o * 0.4), S(1.12))); }
    for (let i = 0; i < 8; i++) {   // eight arms, ring by ring: each curls on its own time, and flies out when it is startled
      const side = i < 4 ? -1 : 1, k = i % 4, base = side > 0 ? -0.15 - k * 0.42 : PI + 0.15 + k * 0.42, ph = t * (0.75 + 0.06 * i) + i * 1.9; let m = M(B, T(side * (0.42 - k * 0.1), -0.72 - k * 0.03, 0.12 + (k % 2) * 0.16), RZ(base + 0.12 * sin(ph))); const n = 13;
      for (let j = 0; j < n; j++) { const u = j / n, r = 0.135 * (1 - u) ** 0.8 + 0.022, curl = side * (0.12 + 0.34 * u) * (k % 2 ? 1 : -0.85), turn = curl * (1 - 1.1 * o) + 0.17 * sin(ph - j * 0.55) * (0.5 + u) + side * o * 0.16 * sin(t * 6 - j * 0.6); m = M(m, RZ(turn), RY(0.05 * sin(ph * 0.8 + j * 0.4))); add(q.seg, M(m, T(r * 0.6, 0, 0), S(r, r * side, r))); m = M(m, T(r * 1.18, 0, 0)); }
    }
  },
  owl(add, P, c, t) {
    const q = P.owl, o = ease(c.open), B = M(T(c.x, c.y + 0.015 * sin(t * 1.6), c.z), RZ(0.03 * sin(t * 0.8)), S(c.s)); add(q.body, M(B, S(1 + 0.012 * sin(t * 1.6), 1, 1)));
    add(q.chest, M(B, T(0, 0.02, 0.375), S(1.05))); add(q.door, M(B, T(-0.2, 0.02, 0.41), RY(-2.2 * o), T(0.2, 0, 0), S(1.05))); add(P.cogA, M(B, T(0.03, 0.05, 0.38), S(0.15, 0.15, 0.1), RZ(t * 2.2))); add(P.cogB, M(B, T(-0.07, -0.035, 0.38), S(0.15, 0.15, 0.1), RZ(-t * 2.93 + 0.15)));
    const H = M(B, T(0, 0.72, 0.06), RY(c.head), RX(-c.look[1] * 0.25), RZ(c.cock || 0)); add(q.head, H);
    for (const d of [-1, 1]) { const E = M(H, T(d * 0.185, 0.01, 0.28), RY(d * 0.22)); add(q.eye, E, { glow: c.glow + 0.5 * o }); const shut = c.blink; for (let i = 0; i < 6; i++) add(q.blade, M(E, RZ(i / 6 * TAU + shut * 0.8), T(0, mix(-0.2, -0.155, shut), 0.055 + i * 0.002), S(0.42 + 0.5 * shut, 0.3 + 0.75 * shut, 1))); }
    for (const d of [-1, 1]) { const flap = o * (1.75 + 0.35 * sin(t * 11)); add(q.wing, M(B, T(d * 0.44, 0.3, 0.12), RY(d * (0.5 - 0.35 * o)), RZ(d * (0.1 + flap)), d > 0 ? S(-1, 1, 1) : I(), S(1 + 0.12 * o))); }
    add(P.key, M(B, T(0.42, -0.22, 0.08), RY(PI / 2 - 0.35), S(1.1), RZ(c.wind)));
  },
  snail(add, P, c, t) {
    const q = P.snail, o = ease(c.open), w = 1 + 0.05 * sin(c.go * 16), B = M(T(c.x, c.y, c.z), RZ(c.a), S(c.s)); add(q.foot, M(B, T(0.05 - 0.05 * o, 0, 0), S(w * (1 - 0.72 * o), 1 - 0.25 * o, 1)));
    add(q.shell, M(B, T(-0.04, 0.07 - 0.06 * o, 0), RZ(0.05 * sin(c.go * 16) - c.spin))); add(P.key, M(B, T(-0.04, 0.07 - 0.06 * o, 0.17), S(0.85), RZ(c.wind)));
    if (o < 0.9) for (const d of [-1, 1]) add(q.horn, M(B, T((0.61 * w) * (1 - 0.72 * o), 0.09, d * 0.05), RZ(-0.15 + d * 0.16 + 0.14 * sin(t * 1.3 + d)), S(1 - o)), { glow: c.glow });
  },
};
