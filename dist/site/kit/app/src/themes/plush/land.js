// The lands of the knitted world, one for each part of the year: a green meadow of soft hills, autumn peaks over a wood
// of knitted trees, a warm lagoon, and the ice. Each is described by its colours, its hills and who lives there, and
// painted stitch by stitch: once into a picture behind everything, and for a sea, into waves that rock.

import { clamp, ctxOf, mixHex, rngOf, TAU } from './yarn.js';

// the hour: the sky from its top down, a tint over everything (and how strongly the animals take it)
export const HOUR = {
  dawn: { sky: ['#eab6a8', '#f8dcc0'], tint: ['#e98f78', 0.15], own: 0.09 },
  day: { sky: ['#6fb4dc', '#bfe0ee'], tint: null, own: 0 },
  dusk: { sky: ['#d98a78', '#f4c698'], tint: ['#b8523f', 0.22], own: 0.12 },
  night: { sky: ['#141c3a', '#2f3d66'], tint: ['#141b3c', 0.56], own: 0.36 },
};

// the season: its land, the colours of its hills far to near, its trees, its flowers, what falls, and who lives there,
// each [kind, where, how far across, how big, anything else]
const CONIFERS = ['#c02f3d', '#e6b13a', '#e0692f', '#3f7a42', '#2f5f9e', '#2f7a63', '#d8932f'];
export const SEASON = {
  summer: { land: 'meadow', hills: ['#7fb069', '#5f9a55', '#488648', '#5b9b4c'], trees: ['#f4ecdc'], flowers: ['#f6efe0', '#f0c042', '#e8788f', '#6f9fd8'], cast: [['alpaca', 'near', 0.2], ['sheep', 'near', 0.37], ['rooster', 'near', 0.78], ['chick', 'near', 0.9, 1.2], ['sheep', 'hill', 0.62, 0.5], ['bluebird', 'tree', 0], ['chick', 'near', 0.67, 1]] },
  postmonsoon: { land: 'meadow', hills: ['#86b56a', '#64a053', '#4b8a48', '#62a04a'], trees: ['#f4ecdc', '#f1b352'], flowers: ['#ef8a26', '#f3c23c', '#f6efe0'], cast: [['peacock', 'near', 0.2], ['duck', 'near', 0.42], ['sheep', 'near', 0.75], ['chick', 'near', 0.9, 1.2], ['parrot', 'post', 0.94], ['sheep', 'hill', 0.6, 0.5]] },
  sakura: { land: 'meadow', hills: ['#a7c98a', '#8cbc78', '#6fa765', '#86b869'], trees: ['#f3b6c8', '#f8d3dc'], flowers: ['#f3b6c8', '#fbf3ea', '#b79ad8'], petals: '#f6c0d0', cast: [['sheep', 'near', 0.17], ['sheep', 'near', 0.32, 0.62], ['duck', 'near', 0.68], ['chick', 'near', 0.84, 1.2], ['bluebird', 'tree', 0], ['bluebird', 'tree', 1], ['alpaca', 'hill', 0.6, 0.45]] },
  plum: { land: 'meadow', hills: ['#b9c98f', '#a2b97c', '#86a268', '#9ab273'], trees: ['#f7dbe3', '#e88fa8'], flowers: ['#e88fa8', '#fbf3ea', '#f0c042'], petals: '#f7d3dd', cold: true, cast: [['alpaca', 'near', 0.18], ['rooster', 'near', 0.36], ['sheep', 'near', 0.75], ['chick', 'near', 0.9, 1.2], ['bluebird', 'tree', 0], ['sheep', 'hill', 0.62, 0.5]] },
  spring: { land: 'meadow', hills: ['#b7c46a', '#cdbb4e', '#9fb052', '#a9b955'], trees: ['#e2602f', '#ef8d3a'], flowers: ['#f3cb35', '#f3cb35', '#e2602f'], petals: '#ee7a34', cast: [['peacock', 'near', 0.19], ['sheep', 'near', 0.4], ['rooster', 'near', 0.76], ['parrot', 'post', 0.93], ['alpaca', 'hill', 0.62, 0.45]] },
  cool: { land: 'meadow', hills: ['#a9bb7c', '#8fae69', '#739a58', '#8dab5f'], trees: ['#f4ecdc', '#7da65c'], flowers: ['#ef9a26', '#f3c23c', '#e2602f'], cold: true, cast: [['peacock', 'near', 0.18], ['chick', 'near', 0.33, 1.2], ['alpaca', 'near', 0.78], ['sheep', 'near', 0.92, 0.7], ['bluebird', 'tree', 0], ['sheep', 'hill', 0.62, 0.5]] },
  autumn: { land: 'peaks', hills: ['#8f5b3c', '#c99a48', '#7d8c46', '#d9b65a'], peaks: ['#4f94bd', '#5d8a56'], trees: CONIFERS, braids: ['#d9622b', '#e2b74a'], flowers: ['#e0692f', '#e6b13a'], leaves: ['#e0692f', '#c23b32', '#e6b13a', '#a8481f'], mushrooms: true, cast: [['eagle', 'near', 0.13], ['alpaca', 'near', 0.31], ['sheep', 'near', 0.7], ['rooster', 'near', 0.87], ['duck', 'near', 0.56, 0.75]] },
  winter: { land: 'ice', hills: ['#b9d3e2', '#d3e3ec', '#e8eef0', '#eef0ee'], peaks: ['#8db8d4', '#a9cadd'], sea: ['#3f7fae', '#35709f', '#2c5f8d'], foam: '#e9f1f2', trees: ['#4d8a78', '#5e9a86'], cold: true, cast: [['bear', 'near', 0.14], ['penguin', 'near', 0.3], ['penguin', 'near', 0.76, 1, { i: 1 }], ['penguin', 'near', 0.86, 0.72, { small: true, i: 2 }], ['whale', 'sea', 0.66, 0.95, { row: 1 }], ['narwhal', 'sea', 0.36, 0.7, { row: 0 }], ['fish', 'sea', 0.52, 0.8, { row: 2, coat: '#e8854a' }]] },
  hot: { land: 'lagoon', hills: ['#7fae72', '#93b866', '#e6cf9a', '#ecd6a4'], sea: ['#4fb3bd', '#3da0b2', '#2f8aa6'], foam: '#f6f1e4', trees: ['#4f9a52', '#6cae4f'], flowers: ['#e8788f', '#f3c23c'], cast: [['turtle', 'near', 0.24], ['parrot', 'post', 0.1], ['duck', 'sea', 0.24, 0.72, { row: 0 }], ['whale', 'sea', 0.68, 0.9, { row: 1 }], ['octopus', 'sea', 0.42, 0.85, { row: 2 }], ['fish', 'sea', 0.56, 0.85, { row: 2 }], ['rooster', 'near', 0.82]] },
  monsoon: { land: 'lagoon', hills: ['#5f9d62', '#78ab58', '#5e9a50', '#6aa653'], sea: ['#4a93a6', '#3d8299', '#32708a'], foam: '#eaf1ec', trees: ['#3f8a4a', '#58a04c'], flowers: ['#e5588f', '#f6efe0', '#8fb8f0'], cast: [['peacock', 'near', 0.2], ['turtle', 'near', 0.74], ['parrot', 'post', 0.92], ['octopus', 'sea', 0.64, 0.8, { row: 2, coat: '#8f62c4' }], ['duck', 'sea', 0.4, 0.75, { row: 1 }], ['fish', 'sea', 0.52, 0.85, { row: 2, coat: '#e8854a' }], ['whale', 'sea', 0.8, 0.7, { row: 0 }]] },
};
// the weather: the clouds' wool and how many, how dull the sky, how hard the wind, and what falls
export const SKYWX = {
  clear: { cloud: '#f6efe2', clouds: 3 }, cloudy: { cloud: '#ece7de', clouds: 6, dim: 0.14, wind: 0.15 }, fog: { cloud: '#e6e6e2', clouds: 4, mist: true, dim: 0.22 },
  rain: { cloud: '#a9b2c0', clouds: 6, rain: 46, dim: 0.34, wind: 0.4 }, storm: { cloud: '#6f7889', clouds: 7, rain: 80, bolt: true, dim: 0.52, wind: 1 },
  snow: { cloud: '#e9edf0', clouds: 5, snow: 70, dim: 0.18, wind: 0.2 }, haze: { cloud: '#efe4d0', clouds: 3, veil: 'rgba(240,218,178,0.2)' },
  dust: { cloud: '#dcc49e', clouds: 3, veil: 'rgba(214,168,108,0.28)', fluff: 40, wind: 0.7 },
};

const bump = (q, c, w) => Math.exp(-(((q - c) / w) ** 2));
// each land's hills, far to near: [how far down, the bumps [centre, width, height], the stitch's size]
const HILLS = {
  meadow: [[0.585, [[0.1, 0.15, 0.085], [0.47, 0.13, 0.03], [0.93, 0.15, 0.1]], 6], [0.645, [[0.31, 0.15, 0.085], [0.77, 0.14, 0.08]], 8], [0.715, [[0.04, 0.14, 0.08], [0.6, 0.19, 0.07]], 10], [0.79, [[0.27, 0.22, 0.035], [0.88, 0.18, 0.045]], 17]],
  peaks: [[0.6, [[0.72, 0.16, 0.1], [0.38, 0.1, 0.04]], 7], [0.64, [[0.1, 0.16, 0.06], [0.52, 0.12, 0.035]], 8], [0.72, [[0.3, 0.2, 0.03], [0.9, 0.2, 0.04]], 10], [0.785, [[0.12, 0.2, 0.03], [0.72, 0.25, 0.03]], 17]],
  lagoon: [[0.6, [[0.1, 0.12, 0.09], [0.2, 0.07, 0.05]], 6], [0.6, [[0.86, 0.13, 0.08], [0.98, 0.1, 0.07]], 6], null, [0.81, [[0.12, 0.2, 0.045], [0.86, 0.2, 0.05]], 16]],
  ice: [[0.6, [[0.46, 0.09, 0.04], [0.03, 0.12, 0.05]], 6], [0.605, [[0.72, 0.1, 0.045]], 6], null, [0.81, [[0.16, 0.2, 0.05], [0.83, 0.18, 0.045]], 16]],
};
const PEAKS = { peaks: [[0.2, 0.355, 0.24, 0], [0.92, 0.41, 0.2, 0], [0.03, 0.47, 0.14, 1]], ice: [[0.87, 0.41, 0.17, 0], [0.16, 0.44, 0.17, 1], [0.7, 0.5, 0.1, 1]] };

// where everything is: the hills' crests, the trees and flowers, and what the engine needs to stand on
export function plan(W, H, season, wx) {
  const S = SEASON[season] || SEASON.summer, z = clamp(Math.min(W, H) / 900, 0.6, 1.6), r = rngOf(Math.round(W * 3 + H * 7) + 5), ph = r() * TAU;
  const hills = HILLS[S.land].map(h => h && { st: h[2] * z, top: x => H * (h[0] - h[1].reduce((s, [c, w, a]) => s + a * bump(x / W, c, w), 0) + 0.004 * Math.sin((x / W) * 17 + ph)) });
  const near = hills[3].top, mid = (hills[2] || hills[1]).top;
  const L = { S, z, hills, ground: near, mid, sea: !!S.sea, trees: [], flowers: [], skeins: [], mushrooms: [], puddles: [], perches: [] };
  if (S.sea) L.waves = [0.605, 0.665, 0.73].map((y, i) => ({ y: H * y, h: H * 0.13, st: (8 + i * 2) * z, amp: (10 + i * 7) * z, len: (120 + i * 40) * z, ph: i * 1.9, v: 0.5 - i * 0.05 }));
  const tree = (kind, q, hill, h, c) => { const x = W * q; L.trees.push({ kind, x, y: hills[hill].top(x) + 5 * z, h: h * z, c, hill, bend: 0, bv: 0, sq: 0, sqv: 0, ph: r() * TAU, pokes: 0 }); };
  if (S.land === 'meadow') { tree('wool', 0.085, 2, 210, S.trees[0]); tree('wool', 0.79, 1, 150, S.trees[1 % S.trees.length]); tree('wool', 0.925, 1, 190, S.trees[0]); tree('wool', 0.3, 1, 118, S.trees[1 % S.trees.length]); }
  if (S.land === 'peaks') for (let i = 0; i < 26; i++) { const q = (i + 0.5 + (r() - 0.5) * 0.5) / 26, mid = Math.abs(q - 0.5) < 0.2; tree('fir', q, i % 3 ? 2 : 1, (mid ? 58 : 108) + r() * (mid ? 18 : 56), S.trees[Math.floor(r() * S.trees.length)]); }
  if (S.land === 'ice') for (const q of [0.02, 0.06, 0.965, 0.93, 0.1]) tree('fir', q, 3, 105 + r() * 60, S.trees[Math.floor(r() * 2)]);
  if (S.land === 'lagoon') { tree('palm', 0.05, 0, 105, S.trees[0]); tree('palm', 0.13, 0, 128, S.trees[1]); tree('palm', 0.91, 1, 128, S.trees[0]); tree('palm', 0.965, 1, 96, S.trees[1]); }
  for (const t of L.trees) if (t.kind === 'wool') L.perches.push([t.x + t.h * 0.12, t.y - t.h * 1.12, t]);
  const n = S.flowers ? { meadow: 40, lagoon: 14, peaks: 14 }[S.land] * clamp(W / 1440, 0.4, 2) : 0;
  for (let i = 0; i < n; i++) { const on = r() < 0.75 || S.land === 'lagoon', x = r() * W, d = r(), y = on ? near(x) + (14 + d * H * 0.1) * 1 : mid(x) + (14 + d * 30) * z; if (on && y > H * 0.86 && ((x > W * 0.33 && x < W * 0.67) || x < W * 0.24 || x > W * 0.8)) continue; if (!on && y > near(x) - 8) continue; L.flowers.push({ x, y, s: (on ? 7.5 + d * 2.5 : 5) * z, c: S.flowers[Math.floor(r() * S.flowers.length)], a: r() * TAU, on }); }
  L.flowers.sort((a, b) => a.y - b.y);
  if (S.land === 'peaks' || S.land === 'meadow') { const q = S.land === 'peaks' ? ['#e0692f', '#2f5f9e', '#c02f3d', '#7d8c46'] : ['#e8788f', '#4f8fc4', '#f0c042']; [[0.012, 34], [0.052, 20], [0.985, 36], [0.945, 19]].slice(0, S.land === 'peaks' ? 4 : 3).forEach(([f, s], i) => L.skeins.push({ x: W * f, y: near(W * f) + (10 + (i % 2) * 14) * z, r: s * z, c: q[i % q.length], seed: i + 2 })); }
  if (S.mushrooms) L.mushrooms = [0.22, 0.44, 0.63, 0.79].map((q, i) => ({ x: W * q, y: near(W * q) + (12 + (i % 2) * 34) * z, s: (13 + (i % 3) * 4) * z }));
  if (wx === 'rain' || wx === 'storm') if (S.land !== 'ice') L.puddles = [[0.28, 1], [0.6, 0.8], [0.8, 1.1]].map(([q, s]) => ({ x: W * q, y: near(W * q) + H * 0.075, rx: 62 * s * z }));
  L.flowers = L.flowers.filter(f => !L.puddles.some(p => Math.abs(f.x - p.x) < p.rx * 1.15 && Math.abs(f.y + f.s - p.y) < p.rx * 0.36));
  // the skyline, and for the trees on each hill, the edge of whatever stands in front of them
  const tops = (PEAKS[S.land] || []).map(p => { const a = peakAt(p, W, H); return x => (Math.abs(x - a.x) < a.w ? a.top(x, z) : Infinity); });
  L.skyline = x => Math.min(...hills.filter(Boolean).map(h => h.top(x)), ...tops.map(f => f(x)));
  L.edge = i => { const over = hills.slice(i + 1).map((h, j) => h && [h.top, (S.braids ? (i + 1 + j === 3 ? 12 : i + 1 + j === 2 ? 9 : 0) : 0) * z]).filter(Boolean); return x => Math.min(H, ...over.map(([top, d]) => top(x) - d)); };
  return L;
}
// a peak's place, and its slopes
function peakAt([q, y, w, c], W, H) {
  const px = W * q, py = H * y, wide = Math.max(W * w, H * w * 1.2), drop = H * 0.66 - py;
  return { x: px, y: py, w: wide, c, drop, top: (x, z) => { const q = Math.abs(x - px) / wide; return py + drop * Math.pow(q, 0.86) + 5 * z * Math.sin(x / (17 * z)) * Math.min(1, q * 4) - 6 * z * Math.exp(-((q * 14) ** 2)); } };
}

/* ---------- painting ---------- */

export function paintSky(K, W, H, time, X) {
  const g = K.home(), hour = HOUR[time] || HOUR.day, dim = c => (X.dim ? mixHex(c, time === 'night' ? '#1c2338' : '#8b94a4', X.dim) : c), sky = g.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, dim(hour.sky[0])); sky.addColorStop(1, dim(hour.sky[1])); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // the sky is knitted too, very finely
  const st = 7, n = 8, D = K.D, c = document.createElement('canvas'); c.width = Math.round(st * n * D); c.height = Math.round(st * n * 0.75 * D);
  const T = { ...K }; K.begin(ctxOf(c), c.width / (st * n)); const r = rngOf(4);
  for (let j = -1; j <= n; j++) for (let i = 0; i < n; i++) K.lay('plain', '#8c8c8c', 0.5 + (r() - 0.5) * 0.03, (i + 0.5) * st, (j + 0.5) * st * 0.75, st, 0, 0, st * 0.98, st * D);
  K.begin(g, T.D, T.ox, T.oy); K.home();
  const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scaleSelf((st * n) / c.width)); g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = time === 'night' ? 0.42 : 0.34; g.fillStyle = p; g.fillRect(0, 0, W, H); g.restore();
  if (time === 'night') { const q = rngOf(12); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,246,222,${(0.25 + q() * 0.5).toFixed(2)})`; g.beginPath(); g.arc(q() * W, q() * H * 0.56, 0.7 + q() * 1.1, 0, TAU); g.fill(); } }
}

// a soft shade above a crest, on whatever stands behind it
function shadeAbove(g, top, W, z, a = 0.34) {
  g.save(); g.shadowColor = `rgba(22,14,28,${a})`; g.shadowBlur = 26 * z * g.getTransform().a; g.fillStyle = `rgba(22,14,28,${a})`;
  g.beginPath(); g.moveTo(-30, 4000); for (let x = -30; x <= W + 30; x += 10) g.lineTo(x, top(x) + 5 * z); g.lineTo(W + 30, 4000); g.fill(); g.restore();
}

export function paintLand(K, L, W, H, lit, season) {
  const { S, z, hills } = L, g = K.g, floor = i => { const n = hills.slice(i + 1).filter(Boolean); return x => Math.min(L.sea && i < 2 ? L.waves[0].y + 26 * z : Infinity, H + 20, ...n.map(h => h.top(x) + 14 * z)); };
  const snowy = season === 'winter';
  for (const p of [...(PEAKS[S.land] || [])].sort((a, b) => a[1] - b[1])) peak(K, L, W, H, lit, peakAt(p, W, H), { col: S.peaks[p[3]], cap: p[3] === 0 || snowy, bottom: floor(0) });
  hills.forEach((h, i) => {
    if (!h) return;
    if (i === 3) return;   // the near ground comes last: see paintNear
    shadeAbove(g, h.top, W, z, 0.3); const col = lit(S.hills[i]), alt = lit(mixHex(S.hills[i], '#fff3d0', 0.12)), below = floor(i);
    K.field(h.top, below, { x0: 0, x1: W, st: h.st, col: (x, y, d, a) => (L.S.land === 'peaks' && a % 9 < 2 ? alt : col), seed: i + 3,
      light: (x, y, d) => 0.05 * Math.sin(x / (90 * z) + i * 2 + d / (70 * z)) - Math.min(0.2, d / (520 * z)) - 0.13 * clamp(1 - (below(x) - y) / (46 * z), 0, 1) });
    if (S.braids && i === 2) braid(K, h.top, W, 11 * z, lit(S.braids[1]));
    for (const t of L.trees.filter(t => t.hill === i)) treeShade(g, t);
  });
}
export function paintNear(K, L, W, H, lit, season) {
  const { S, z, hills } = L, h = hills[3], g = K.g, col = lit(S.hills[3]), alt = lit(mixHex(S.hills[3], S.land === 'peaks' ? '#c98a3a' : '#fff3d0', 0.12));
  if (!L.sea) shadeAbove(g, h.top, W, z);
  // the near ground: plump stitches, plainer lower down where the page's own words stand
  K.field(h.top, () => H + 10, { x0: 0, x1: W, st: h.st, col: (x, y, d, i, j) => (S.land === 'peaks' ? ((j >> 2) % 3 === 2 ? alt : col) : (i * 7 + j * 13) % 41 === 0 ? alt : col), rough: 0.04, light: (x, y, d) => 0.03 + 0.035 * Math.sin(x / (120 * z) + d / (80 * z)) });
  if (S.braids) braid(K, h.top, W, 14 * z, lit(S.braids[0]));
  for (const t of L.trees.filter(t => t.hill === 3)) treeShade(g, t);
  for (const p of L.puddles) { const b = lit('#6fa9cf'); K.home(); g.save(); g.fillStyle = 'rgba(20,16,30,0.25)'; g.beginPath(); g.ellipse(p.x, p.y + 3 * z, p.rx * 1.04, p.rx * 0.27, 0, 0, TAU); g.fill(); g.restore(); K.disc(p.x, p.y, p.rx, q => (q > 0.86 ? lit('#a9d0e6') : b), { st: 7 * z, squash: 0.24, dome: 0.1, lift: 0.1 }); }
  for (const s of L.skeins) { g.fillStyle = 'rgba(20,14,26,0.28)'; g.beginPath(); g.ellipse(s.x + 4 * z, s.y + s.r * 0.86, s.r * 1.1, s.r * 0.24, 0, 0, TAU); g.fill(); K.skein(s.x, s.y, s.r, lit(s.c), { seed: s.seed, tail: s.x < W / 2 }); }
  for (const m of L.mushrooms) { K.tube([[m.x, m.y - m.s * 0.8, m.s * 0.26], [m.x, m.y, m.s * 0.36]], lit('#f1e6d0'), { st: m.s * 0.24 }); K.tube([[m.x, m.y - m.s * 1.45, m.s * 0.42], [m.x, m.y - m.s * 0.92, m.s * 0.86]], lit('#c8353d'), { st: m.s * 0.26, caps: [1, 0.15] }); for (const [x, y, s] of [[-0.4, -1.12, 0.13], [0.12, -1.4, 0.15], [0.46, -1.04, 0.11], [-0.04, -0.96, 0.1]]) K.ball(m.x + x * m.s, m.y + y * m.s, m.s * s, m.s * s, lit('#f6efe2'), { st: m.s * 0.12, shadow: 0 }); }
  for (const f of L.flowers) flower(K, f, lit, z);
}

// a snow-capped peak: columns running down its slopes, ridges catching the light, the snow dripping down in fingers
function peak(K, L, W, H, lit, { x: px, y: py, w, drop, top: slope }, { col, cap, bottom }) {
  const z = L.z, st = 7.5 * z, top = x => slope(x, z);
  shadeAbove(K.home(), x => Math.min(top(x), H * 0.66), W, z, 0.2);
  const base = lit(col), dark = lit(mixHex(col, '#1f3358', 0.22)), snow = lit('#f3ece0'), line = x => (0.24 + 0.075 * Math.sin((x - px) / (15 * z)) + 0.05 * Math.sin((x - px) / (6.3 * z) + 1)) * drop;
  const x0 = Math.max(0, px - w), x1 = Math.min(W, px + w);
  K.field(top, x => Math.min(bottom(x), H * 0.66), { x0: Math.floor(x0 / st) * st, x1, st, roll: 4,
    col: (x, y, d, i) => (cap && y - py < line(x) ? snow : (i % 7) < 2 ? dark : base),
    light: (x, y) => { const down = (y - py) / drop, ridge = px + (Math.sin(down * 9) * 0.05 + 0.05 * down) * w, s = (x - ridge) / w; return (s < 0 ? 0.07 : -0.15) + 0.07 * Math.sin((x - px) / (30 * z) + down * 5) - (cap && y - py > line(x) && y - py < line(x) + 13 * z ? 0.12 : 0); } });
}

// a cable lying along a crest
function braid(K, top, W, rad, col) {
  const step = rad * 1.55;
  for (let i = 0, x = -rad; x < W + rad * 2; x += step, i++) {
    const y = top(x) + 2, s = (top(x + 4) - top(x - 4)) / 8, d = i % 2 ? 1 : -1;
    K.tube([[x - rad * 0.95, y + d * rad * 0.42 - s * rad, rad * 0.42], [x, y, rad * 0.58], [x + rad * 0.95, y - d * rad * 0.42 + s * rad, rad * 0.42]], col, { st: rad * 0.5, row: rad * 0.42, bend: 0, fuzz: 0.2, shadow: 0.35 });
  }
}

function treeShade(g, { x, y, h }) { g.fillStyle = 'rgba(20,14,26,0.25)'; g.beginPath(); g.ellipse(x + h * 0.04, y, h * 0.2, h * 0.04, 0, 0, TAU); g.fill(); }
// how much room a tree takes, in its own heights: to the left, to the right, above
export const SPREAD = { fir: [0.36, 0.36, 1.12], wool: [0.46, 0.47, 1.16], palm: [0.42, 0.82, 1.3] };
// a tree by itself, its foot at (0, 0), so that it can bend; dim is how far above its foot the hill in front shades it
export function paintTree(K, t, lit, snowy, dim) {
  const { h } = t, x = 0, y = 0, c = lit(t.c), bark = lit('#7a5237');
  if (t.kind === 'fir') {   // three plump tiers and a tip, each tucked under the one above
    K.cord([[x, y - h * 0.3], [x, y]], h * 0.055, bark, { cols: 2, st: h * 0.05, row: h * 0.05 });
    const st = h * 0.085, o = { st, row: st * 0.8, bend: 0.25, fuzz: 0.4, shadow: 0.7, seed: Math.round(t.x) };
    [[0.32, 0.25, 0.15], [0.5, 0.205, 0.13], [0.67, 0.155, 0.1], [0.83, 0.1, 0.06]].forEach(([up, a, b], i) => K.tube([[x, y - h * (up + 0.13), h * b], [x, y - h * (up + 0.02), h * a], [x, y - h * (up - 0.05), h * a * 0.86]], snowy && i ? (u => (u < 0.5 ? lit('#f3f1ea') : c)) : c, { ...o, caps: [0.7, 0.35] }));
  } else if (t.kind === 'palm') {
    const tip = [x + h * 0.2, y - h * 0.92]; K.tube([[x, y, h * 0.06], [x + h * 0.03, y - h * 0.45, h * 0.045], [...tip, h * 0.035]], (u) => (Math.floor(u * 11) % 2 ? bark : lit('#96694a')), { st: h * 0.045, caps: 0 });
    for (const [dx, dy] of [[-0.5, 0.2], [0.5, 0.24], [-0.42, -0.08], [0.46, -0.04], [-0.18, -0.24], [0.24, -0.24]]) K.tube([[...tip, h * 0.03], [tip[0] + dx * h * 0.55, tip[1] + dy * h * 0.3 - h * 0.13, h * 0.062], [tip[0] + dx * h, tip[1] + dy * h + h * 0.06, h * 0.022]], c, { st: h * 0.05, bend: 0.2 });
    for (const d of [-1, 1]) K.ball(tip[0] + d * h * 0.05, tip[1] + h * 0.05, h * 0.045, h * 0.045, lit('#8a5a36'), { st: h * 0.04 });
  } else {   // a cloud of wool on a trunk of twisted cord
    const rope = (pts, r) => K.cord(pts, h * r, lit('#a37a50'), { cols: 2, st: h * r * 1.1, row: h * r * 0.9 });
    rope([[x, y], [x, y - h * 0.34], [x + h * 0.01, y - h * 0.62]], 0.035); rope([[x, y - h * 0.42], [x - h * 0.13, y - h * 0.62]], 0.02); rope([[x, y - h * 0.46], [x + h * 0.14, y - h * 0.64]], 0.02);
    const st = h * 0.052, o = { st, kind: 'loop', fuzz: 0.9, shadow: 0.22 }; for (const [dx, dy, r] of [[-0.21, -0.72, 0.15], [0.22, -0.72, 0.15], [0, -0.7, 0.17], [-0.11, -0.88, 0.16], [0.12, -0.9, 0.165]]) K.ball(x + dx * h, y + dy * h, r * h, r * h * 0.94, c, o);
  }
  if (dim > -h * 0.1) { const g = K.home(), gr = g.createLinearGradient(0, -dim - h * 0.24, 0, -dim); gr.addColorStop(0, 'rgba(22,14,28,0)'); gr.addColorStop(1, 'rgba(22,14,28,0.34)'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(-h, -h * 1.4, h * 2, h * 1.6); g.restore(); }
}
function flower(K, f, lit, z) {
  const { x, y, s } = f, c = lit(f.c), o = { st: s * 0.34, row: s * 0.3, fuzz: 0.2, shadow: 0.4 };
  K.cord([[x, y], [x + Math.sin(f.a) * 2, y + s * 0.8], [x, y + s * 1.7]], s * 0.13, lit('#4a7d3c'), { shadow: 0.3 }); K.tube([[x, y + s * 1.4, s * 0.1], [x + s * 0.5, y + s * 1.05, s * 0.2], [x + s * 0.9, y + s * 0.95, s * 0.08]], lit('#5f9a4c'), { st: s * 0.28, shadow: 0.3 });
  for (let i = 0; i < 5; i++) { const a = f.a + (i / 5) * TAU; K.tube([[x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3, s * 0.2], [x + Math.cos(a) * s * 0.74, y + Math.sin(a) * s * 0.74, s * 0.33]], c, o); }
  K.disc(x, y, s * 0.36, lit(f.c === '#f0c042' || f.c === '#f3c23c' || f.c === '#f3cb35' ? '#a8622b' : '#f0b93a'), { st: s * 0.26 });
}

// one wave of the sea, wider than the page so it can rock: a scalloped edge of foam over rows of blue
export function paintWave(K, w, L, W, H, i, lit) {
  const c = lit(L.S.sea[i]), f = lit(L.S.foam), alt = lit(mixHex(L.S.sea[i], '#e6f6f4', 0.16)), m = w.amp * 2 + 20, top = x => 14 * L.z + w.amp * 0.32 * (1 - Math.abs(Math.sin(((x + w.ph * 40) / w.len) * Math.PI)) ** 0.8) * 1.6;
  K.field(top, () => w.h, { x0: 0, x1: W + m * 2, st: w.st, roll: 4, seed: i + 20, col: (x, y, d, a, j) => (j < 2 ? f : j % 6 === 4 ? alt : c), light: (x, y, d) => 0.05 * Math.sin((x / w.len) * TAU + d / 30) - Math.min(0.16, d / (330 * L.z)) });
}
