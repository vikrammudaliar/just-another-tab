// The poly forest's lands: each season has one of its own. What stands far off, the water in the clearing, which trees
// grow, what people have left there, and which animals live there. Everything is cut into facets and lit as the rest of
// the forest is; the functions here take the scene (`E`) and draw with its light.

const TAU = Math.PI * 2;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;

// far: the skyline; water: 'lake', 'ice', 'river' or 'pool'; trees: [far bands, near band], kinds with their weights;
// frame: the tall trees at the edges; props: [what, across, down, size]; herd: who grazes in the clearing; swim: who is on the water
export const LAND = {
  winter: { far: 'peaks', cap: 0.92, water: 'ice', trees: [{ pine: 1 }, { pine: 1 }], frame: 'pine', props: [['cabin', 0.27, 0.752, 1], ['snowman', 0.365, 0.79, 0.8]], herd: 'stag' },
  plum: { far: 'hills', water: 'river', trees: [{ pine: 2, round: 1 }, { round: 2, pine: 1 }], frame: 'pine', bridge: '#b8433a', props: [], herd: 'doe' },
  sakura: { far: 'cone', cap: 0.45, water: 'lake', trees: [{ round: 2, pine: 1 }, { round: 4, pine: 1 }], frame: 'broad', props: [['torii', 0.415, 0.708, 1]], herd: 'doe', swim: 'swan' },
  summer: { far: 'peaks', cap: 0.3, water: 'lake', trees: [{ pine: 4, round: 1 }, { pine: 2, round: 1 }], frame: 'pine', props: [['tent', 0.3, 0.775, 1], ['fire', 0.385, 0.8, 1], ['canoe', 0.6, 0.752, 1]], herd: 'bear', swim: 'duck' },
  autumn: { far: 'hills', water: 'river', trees: [{ round: 3, pine: 1 }, { round: 4, birch: 2, pine: 1 }], frame: 'pine', bridge: '#8a5f3c', props: [['cabin', 0.3, 0.748, 0.95]], herd: 'stag' },
  cool: { far: 'hills', water: 'river', trees: [{ round: 3, palm: 1 }, { round: 2, palm: 1 }], frame: 'broad', bridge: '#7a5a3a', props: [['hut', 0.3, 0.75, 0.95]], herd: 'elephant' },
  spring: { far: 'hills', water: 'pool', trees: [{ round: 3, pine: 1 }, { flame: 3, round: 2 }], frame: 'broad', props: [['hut', 0.29, 0.752, 1]], herd: 'chital', swim: 'duck' },
  hot: { far: 'mesa', water: 'pool', trees: [{ acacia: 3, round: 1 }, { acacia: 3, flame: 1 }], frame: 'broad', props: [], herd: 'elephant' },
  monsoon: { far: 'falls', water: 'river', trees: [{ round: 3, palm: 1 }, { palm: 2, round: 2 }], frame: 'broad', bridge: '#6a4c34', props: [['hut', 0.29, 0.752, 1]], herd: 'elephant' },
  postmonsoon: { far: 'terraces', water: 'lake', trees: [{ palm: 1, round: 2 }, { palm: 2, round: 2 }], frame: 'broad', props: [['hut', 0.29, 0.768, 0.95]], lotus: true, herd: 'chital', swim: 'duck' },
};

/* ---------- the skyline ---------- */

export function far(E, keep, r, mesh) {
  const { W, H, pal: P, land: L } = E, S = P.S, base = H * 0.615, side = x => 0.42 + Math.min(1, Math.abs(x / W - 0.5) * 2.1) * 0.62;   // lower in the middle, where the time is
  const range = (height, { col, cap = 0, haze, steps = 3, cell = W / 22, rough = 1 }) => {
    const ridge = [], rows = [];
    for (let x = -cell; x <= W + cell * 1.5; x += cell) { const xx = x + (r() - 0.5) * cell * 0.3; ridge.push([xx, height(xx)]); }
    for (let j = 0; j <= steps; j++) rows.push(ridge.map(([x, h]) => ({ x: x + (j && j < steps ? (r() - 0.5) * cell * 0.5 : 0), y: base + H * 0.02 - (h + H * 0.02) * (1 - j / steps) + (j && j < steps ? (r() - 0.5) * h * 0.18 : 0), z: h * (1 - j / steps * 0.7) * 0.5 + (r() - 0.5) * H * 0.03 * rough })));
    const tall = Math.max(...ridge.map(q => q[1])), white = E.base('#f4f8fc');
    for (const tri of mesh(rows)) { const cy = (tri[0].y + tri[1].y + tri[2].y) / 3, up = (base - cy) / tall; keep(tri, mix(E.shade(tri, up > 1 - cap ? white : col, P.amb + (up > 1 - cap ? 0.22 : 0.12), 1.15), P.sky[2], haze + P.X.fog * 0.35)); }
  };
  const bumps = (n, h0, h1, w0, w1, pow = 1) => { const list = Array.from({ length: n }, (_, i) => ({ x: (i + 0.2 + r() * 0.6) / n * W, h: lerp(h0, h1, r()) * H, w: lerp(w0, w1, r()) * W })); return x => list.reduce((m, p) => Math.max(m, p.h * Math.max(0, 1 - Math.abs(x - p.x) / p.w) ** pow), H * 0.012) * side(x); };
  const hill = mix(E.base(S.snow ? '#dfe8f0' : S.pine), P.sky[2], 0.2), rock = E.base(P.night ? '#6d7898' : '#7d86a6');
  if (L.far === 'peaks') { range(bumps(7, 0.22, 0.34, 0.1, 0.16), { col: rock, cap: L.cap, haze: 0.4, steps: 4, cell: W / 30 }); range(bumps(6, 0.15, 0.27, 0.1, 0.16), { col: mix(rock, hill, 0.3), cap: L.cap * 0.8, haze: 0.2, steps: 4, cell: W / 26 }); }
  else if (L.far === 'cone') {   // one great snow-capped cone, alone over low hills
    const cx = W * 0.215, top = H * 0.27, cell = W / 34; range(x => Math.max(H * 0.01, Math.min(top, H * 0.292 * Math.max(0, 1 - Math.abs(x - cx) / (W * 0.27)) ** 1.55 * 1.04)), { col: E.base(P.night ? '#4c5c8c' : '#7f93bd'), cap: L.cap, haze: 0.24, steps: 5, cell, rough: 0.7 });
    range(bumps(6, 0.03, 0.07, 0.12, 0.2), { col: hill, haze: 0.3 });
  } else if (L.far === 'mesa') { const t = Array.from({ length: 6 }, (_, i) => ({ x: (i + 0.15 + r() * 0.7) / 6 * W, h: H * (0.16 + r() * 0.12), w: W * (0.035 + r() * 0.05) })); range(x => t.reduce((m, q) => Math.max(m, q.h * clamp(1 - (Math.abs(x - q.x) - q.w) / (W * 0.022), 0, 1)), H * 0.018) * side(x), { col: E.base('#c9794c'), haze: 0.24, steps: 4, cell: W / 44, rough: 0.6 }); }
  else if (L.far === 'terraces' || L.far === 'falls') {
    range(bumps(5, 0.22, 0.32, 0.14, 0.2, 0.8), { col: mix(E.base('#4c8a72'), P.sky[1], 0.2), haze: 0.34, steps: 4 });
    const f = bumps(5, 0.18, 0.25, 0.16, 0.24, 0.7), col = E.base('#4f9a52'), pale = E.base('#a4d070'), step = H * 0.017;
    if (L.far === 'falls') range(f, { col, haze: 0.16 });
    else for (let j = 14; j >= 0; j--) {   // rice terraces: each step a lit edge over a shaded face
      const lift = x => clamp(Math.floor(f(x) / step), 0, 99) >= j;
      for (let x = -20; x < W + 20; x += W / 60) if (lift(x + W / 120)) { const y = base - j * step, w = W / 60 + 1, tilt = Math.sin(x * 0.012 + j) * step * 0.25; const q = [{ x, y: y - step + tilt, z: 6 }, { x: x + w, y: y - step + tilt, z: 6 }, { x: x + w, y: y + tilt + 2, z: 0 }, { x, y: y + tilt + 2, z: 0 }], m = { x: x + w, y: y - step * 0.62 + tilt, z: 6 }, n = { x, y: y - step * 0.62 + tilt, z: 6 }; const c1 = mix(pale.map(v => clamp(v * (P.amb + 0.45), 0, 255)), P.sky[2], 0.16 + j * 0.02), c2 = mix(col.map(v => clamp(v * (P.amb + 0.2 + r() * 0.08), 0, 255)), P.sky[2], 0.16 + j * 0.02); keep([n, m, q[2]], c2); keep([n, q[2], q[3]], c2); keep([q[0], q[1], m], c1); keep([q[0], m, n], c1); }
    }
    if (L.far === 'falls') E.fall = { x: W * 0.24, y0: base - f(W * 0.24) * 0.9, y1: base + H * 0.012, w: H * 0.05 };
  } else { range(bumps(6, 0.15, 0.25, 0.14, 0.22, 0.85), { col: hill, haze: 0.42 }); range(bumps(5, 0.11, 0.18, 0.14, 0.22, 0.85), { col: S.crown ? mix(hill, E.base(S.crown[0]), 0.45) : hill, haze: 0.24 }); }
}

/* ---------- the water ---------- */

export function river(E, y) { const p = E.pathAt(y), u = clamp((y - E.H * 0.655) / (E.H * 0.345), 0, 1); return { x: p.x + Math.sin(u * 7) * E.W * 0.012, w: E.W * 0.009 + u ** 1.25 * Math.min(E.W, E.H * 1.6) * 0.1 }; }
export function isWater(E, x, y) {
  const { W, H, land: L } = E;
  if (L.water === 'river') { if (y < H * 0.648) return false; const p = river(E, y); return Math.abs(x - p.x) < p.w; }
  const [cx, cy, rx, ry] = L.water === 'pool' ? [0.55, 0.725, 0.11, 0.03] : [0.49, 0.704, 0.2, 0.048];
  return ((x / W - cx) / rx) ** 2 + ((y / H - cy) / ry) ** 2 < 1;
}
export function waterColour(E, y, r) {
  const { H, pal: P, land: L } = E, d = clamp((y / H - 0.65) / 0.35, 0, 1);
  if (L.water === 'ice') return mix(E.base('#cfe4f2'), E.base('#a9cbe4'), r()).map(v => v * (P.night ? 0.62 : 1));
  const deep = E.base(P.night ? '#24407a' : '#3f9ec4'), sky = mix(P.sky[1], P.sky[2], 0.45);
  return mix(sky, deep, clamp(0.3 + d * 0.25 + (r() - 0.5) * 0.24, 0, 1)).map(v => clamp(v * (P.night ? 1.05 : 1), 0, 255));
}

/* ---------- the other trees ---------- */

export const TREES = {
  // a flat-topped acacia: a forked trunk under a wide, shallow gem
  acacia(E, keep, { x, y, h, haze }, r) {
    const P = E.pal, fog = c => mix(c, P.sky[2], haze + P.X.fog * haze), bark = E.base('#6a4a34'), col = mix(E.base(P.S.crown[r() * P.S.crown.length | 0]), E.base('#6f8a3a'), 0.35), top = y - h * 0.72;
    for (const [dx, w] of [[-0.24, 0.026], [0.26, 0.026], [0.02, 0.03]]) for (const T of E.limbOf([x, y - h * 0.3], [x + dx * h, top + h * 0.06], h * w * 1.4, h * w)) keep(T, fog(E.shade(T, bark, P.amb)));
    for (const tri of E.trunk(x, y + 1, y - h * 0.34, h * 0.035, h * 0.028)) keep(tri, fog(E.shade(tri, bark, P.amb)));
    for (const [dx, dy, k] of [[-0.24, 0.02, 0.8], [0.27, 0, 0.85], [0, -0.07, 1]]) gem(E, keep, x + dx * h, top + dy * h, h * 0.34 * k, h * 0.13 * k, col, fog, r);
  },
  palm(E, keep, { x, y, h, haze }, r) {
    const P = E.pal, fog = c => mix(c, P.sky[2], haze + P.X.fog * haze), lean = (r() - 0.5) * h * 0.3, col = E.base('#3f8f45'), bark = E.base('#8a6a4a'); let px = x, py = y + 1;
    for (let i = 1; i <= 4; i++) { const u = i / 4, nx = x + lean * u * u, ny = y - h * 0.8 * u; for (const T of E.limbOf([px, py], [nx, ny], h * (0.06 - u * 0.02), h * (0.055 - u * 0.02))) keep(T, fog(E.shade(T, bark, P.amb))); px = nx; py = ny; }
    const n = 8, a0 = r();
    for (let i = 0; i < n; i++) { const a = Math.PI * (0.94 + (i + a0 * 0.5) / (n - 0.5) * 1.12), l = h * (0.34 + r() * 0.08), m = { x: px + Math.cos(a) * l * 0.55, y: py + Math.sin(a) * l * 0.55 - l * 0.1, z: l * 0.2 }, e = { x: px + Math.cos(a) * l, y: py + Math.sin(a) * l * 0.62 + l * 0.34, z: 0 }, w = l * 0.13, c = { x: px, y: py, z: l * 0.1 }; for (const [T, s] of [[[c, { x: m.x, y: m.y - w, z: 0 }, m], 1.12], [[m, { x: m.x, y: m.y - w, z: 0 }, e], 1.12], [[c, m, { x: m.x, y: m.y + w, z: 0 }], 0.78], [[m, e, { x: m.x, y: m.y + w, z: 0 }], 0.78]]) keep(T, fog(E.shade(T, col.map(v => v * s), P.amb + 0.1))); }
    for (const dx of [-0.02, 0.025]) gem(E, keep, px + dx * h, py + h * 0.02, h * 0.024, h * 0.024, E.base('#8a5a30'), fog, r);
  },
  birch(E, keep, t, r) { E.roundTree(keep, t, r, '#ece6da'); },
  flame(E, keep, t, r) { E.roundTree(keep, t, r, '#5e4030', ['#e8562a', '#f07a30', '#d8402a']); },
};
// a rounded mass of facets
export function gem(E, keep, cx, cy, rx, ry, col, fog, r, n = 8) {
  const P = E.pal, a0 = r() * TAU, out = [], inn = [];
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, q = 0.88 + r() * 0.22, b = a + Math.PI / n; out.push({ x: cx + Math.cos(a) * rx * q, y: cy + Math.sin(a) * ry * q, z: 0 }); inn.push({ x: cx + Math.cos(b) * rx * 0.55, y: cy + Math.sin(b) * ry * 0.5, z: Math.min(rx, ry) * 0.75 }); }
  const mid = { x: cx + P.L[0] * rx * 0.12, y: cy - ry * 0.12, z: Math.min(rx, ry) };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const T of [[out[i], out[j], inn[i]], [inn[i], out[j], inn[j]], [mid, inn[i], inn[j]]]) keep(T, fog(E.shade(T, col, P.amb, 1.1))); }
}

/* ---------- what people have left there ---------- */

// a flat side of something built: its colour, and how much of the light it gets
function side(E, g, pts, col, m) { const P = E.pal, c = E.base(col).map((v, i) => clamp(v * (P.amb + (1 - P.amb) * 1.15 * m) * (0.75 + 0.25 * P.light[i] / Math.max(...P.light)) * P.dim, 0, 255)); for (let i = 1; i < pts.length - 1; i++) E.fillTri(g, [pts[0], pts[i], pts[i + 1]].map(([x, y]) => ({ x, y })), c.map(v => clamp(v * (1 + (i % 2 ? 0.02 : -0.02)), 0, 255))); }

export const PROPS = {
  cabin(E, g, x, y, s) {
    const h = E.H * 0.125 * s, w = h * 0.95, d = h * 0.55, S = E.pal.S, lx = E.pal.L[0] > 0, roof = S.snow ? '#eef4fa' : '#7a4a38', wall = '#9a6a44', p = (a, b) => [x + a * w, y - b * h];
    const f = lx ? 1 : 0.5, e = lx ? 0.55 : 1;
    side(E, g, [p(-0.5, 0), p(-0.5, 0.5), p(-0.05, 0.92), p(0.4, 0.5), p(0.4, 0)], wall, e);   // the gable end
    for (let i = 1; i < 5; i++) side(E, g, [p(-0.5, i * 0.1), p(0.4, i * 0.1), p(0.4, i * 0.1 + 0.015), p(-0.5, i * 0.1 + 0.015)], '#6f4a2e', e * 0.7);
    const q = (a, b) => [x + 0.4 * w + a * d * 1.5, y - b * h - a * d * 0.12];
    side(E, g, [q(0, 0), q(0, 0.5), q(1, 0.5), q(1, 0)], '#8a5e3c', f);
    side(E, g, [p(0.28, 0.98), [q(1, 0)[0] - w * 0.12, q(1, 0.98)[1]], [q(1, 0)[0] + w * 0.09, q(1, 0.42)[1]], p(0.5, 0.42)].map((v, i) => (i === 0 ? p(-0.05, 1) : v)), roof, lx ? 1.05 : 0.7);
    side(E, g, [p(-0.05, 1), p(-0.62, 0.45), p(-0.57, 0.38), p(-0.05, 0.9), p(0.44, 0.4), p(0.5, 0.42)], roof, 0.85);
    side(E, g, [p(-0.16, 0), p(-0.16, 0.32), p(0.06, 0.32), p(0.06, 0)], '#4a3020', 0.8);
    const cx = x + w * 0.62, cy = y - h * 1.2; side(E, g, [[cx - w * 0.07, y - h * 0.85], [cx - w * 0.07, cy], [cx + w * 0.07, cy], [cx + w * 0.07, y - h * 0.85]], '#8d8a88', 0.8);
    const lit = E.pal.night || E.look.time === 'dusk' || S.snow;
    E.windows.push([[p(-0.4, 0.2), p(-0.4, 0.36), p(-0.25, 0.36), p(-0.25, 0.2)], [q(0.3, 0.18), q(0.3, 0.36), q(0.62, 0.36), q(0.62, 0.18)]]); if (!lit) for (const v of E.windows.at(-1)) side(E, g, v, '#4a5a70', 0.7);
    E.lit = E.lit || lit;
    E.smokes.push({ x: cx, y: cy, s: h * 0.07 }); E.spots.push({ x: x + w * 0.2, y: y - h * 0.4, r: h * 0.75, kind: 'home' });
  },
  hut(E, g, x, y, s) {
    const h = E.H * 0.12 * s, w = h * 0.62, p = (a, b) => [x + a * w, y - b * h], lx = E.pal.L[0] > 0;
    side(E, g, [p(-0.8, 0), p(-0.8, 0.45), p(0, 0.45), p(0, 0)], '#c98a5a', lx ? 0.55 : 1); side(E, g, [p(0, 0), p(0, 0.45), p(0.8, 0.45), p(0.8, 0)], '#d79a68', lx ? 1 : 0.6);
    for (const [a, b, m] of [[-1.15, -0.42, 0.55], [-0.42, 0.32, 0.8], [0.32, 1.15, 1]]) side(E, g, [p(a, 0.38), p(0, 1.05), p(b, 0.38 - (Math.abs(a + b) < 0.4 ? 0.05 : 0))], '#d2a85a', lx ? m : 1.55 - m);
    side(E, g, [p(-0.22, 0), p(-0.22, 0.32), p(0.16, 0.32), p(0.16, 0)], '#54382a', 0.8);
    E.windows.push([[p(0.36, 0.16), p(0.36, 0.3), p(0.58, 0.3), p(0.58, 0.16)]]); const lit = E.pal.night || E.look.time === 'dusk'; if (!lit) side(E, g, E.windows.at(-1)[0], '#54382a', 0.7); E.lit = E.lit || lit;
    E.smokes.push({ x: x + w * 0.05, y: y - h * 1.02, s: h * 0.045 }); E.spots.push({ x, y: y - h * 0.45, r: h * 0.7, kind: 'home' });
  },
  torii(E, g, x, y, s) { const h = E.H * 0.13 * s, p = (a, b) => [x + a * h, y - b * h], red = '#e0452e'; for (const a of [-0.42, 0.34]) { side(E, g, [p(a, -0.02), p(a + 0.012, 0.86), p(a + 0.055, 0.86), p(a + 0.045, -0.02)], red, 1); side(E, g, [p(a + 0.045, -0.02), p(a + 0.055, 0.86), p(a + 0.085, 0.86), p(a + 0.09, -0.02)], red, 0.35); } side(E, g, [p(-0.5, 0.64), p(-0.5, 0.71), p(0.55, 0.71), p(0.55, 0.64)], red, 0.8); side(E, g, [p(-0.62, 0.92), p(-0.55, 0.82), p(0.6, 0.82), p(0.67, 0.92), p(0.02, 0.86)], red, 1); side(E, g, [p(-0.66, 0.97), p(-0.62, 0.9), p(0.02, 0.86), p(0.67, 0.9), p(0.71, 0.97), p(0.02, 0.92)], '#3a3440', 1); },
  tent(E, g, x, y, s) { const h = E.H * 0.1 * s, p = (a, b) => [x + a * h, y - b * h], o = '#f0862e'; side(E, g, [p(0.12, 1), p(0.95, 0.86), p(1.5, 0.02), p(0.7, 0)], o, 0.95); side(E, g, [p(-0.55, 0), p(0.12, 1), p(0.05, 0)], o, 0.75); side(E, g, [p(0.05, 0), p(0.12, 1), p(0.7, 0)], o, 1.1); side(E, g, [p(-0.16, 0), p(0.12, 0.8), p(0.34, 0)], '#4a2a28', 0.8); side(E, g, [p(-0.16, 0), p(0.12, 0.8), p(-0.02, 0)], '#ffc27a', 0.9); E.spots.push({ x: x + h * 0.4, y: y - h * 0.4, r: h * 0.7, kind: 'tent' }); E.tent = { x: x + h * 0.35, y: y - h * 0.35, r: h * 0.9 }; },
  fire(E, g, x, y, s) { const h = E.H * 0.03 * s; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; side(E, g, [[x + Math.cos(a) * h * 1.1 - h * 0.25, y + Math.sin(a) * h * 0.35], [x + Math.cos(a) * h * 1.1, y + Math.sin(a) * h * 0.35 - h * 0.35], [x + Math.cos(a) * h * 1.1 + h * 0.27, y + Math.sin(a) * h * 0.35]], '#9a9aa0', 0.6 + (i % 3) * 0.2); } for (const d of [-1, 1]) side(E, g, [[x - d * h * 0.7, y], [x + d * h * 0.55, y - h * 0.45], [x + d * h * 0.65, y - h * 0.25], [x - d * h * 0.6, y + h * 0.15]], '#6a4630', 0.8); E.fires.push({ x, y: y - h * 0.15, s: h }); E.spots.push({ x, y: y - h * 0.6, r: h * 1.8, kind: 'fire' }); },
  canoe(E, g, x, y, s) { const h = E.H * 0.07 * s, p = (a, b) => [x + a * h, y - b * h]; side(E, g, [p(-1, 0.32), p(-0.6, 0), p(0.6, -0.06), p(1.05, 0.26), p(0.5, 0.14), p(-0.5, 0.18)], '#c8402e', 0.95); side(E, g, [p(-1, 0.32), p(-0.5, 0.18), p(0.5, 0.14), p(1.05, 0.26), p(0.4, 0.22), p(-0.5, 0.26)], '#7a4a30', 0.7); },
  snowman(E, g, x, y, s) { const h = E.H * 0.07 * s, fog = c => c, r = E.rngOf(5), keep = (T, c) => E.fillTri(g, T, c), w = E.base('#f4f8fc'); gem(E, keep, x, y - h * 0.28, h * 0.32, h * 0.3, w, fog, r); gem(E, keep, x, y - h * 0.68, h * 0.23, h * 0.22, w, fog, r); gem(E, keep, x, y - h * 0.98, h * 0.16, h * 0.16, w, fog, r); side(E, g, [[x, y - h * 1.0], [x + h * 0.26, y - h * 0.95], [x, y - h * 0.93]], '#f08a30', 1); side(E, g, [[x - h * 0.2, y - h * 1.08], [x + h * 0.2, y - h * 1.08], [x + h * 0.2, y - h * 1.12], [x - h * 0.2, y - h * 1.12]], '#2a2c3a', 0.8); side(E, g, [[x - h * 0.13, y - h * 1.1], [x - h * 0.12, y - h * 1.32], [x + h * 0.12, y - h * 1.32], [x + h * 0.13, y - h * 1.1]], '#2a2c3a', 0.9); side(E, g, [[x - h * 0.18, y - h * 0.86], [x + h * 0.18, y - h * 0.86], [x + h * 0.17, y - h * 0.79], [x - h * 0.17, y - h * 0.79]], '#d8402e', 1); for (const d of [-0.05, 0.06]) side(E, g, [[x + d * h - 1.2, y - h * 1.03], [x + d * h + 1.2, y - h * 1.03], [x + d * h, y - h * 0.99]], '#20222c', 0.6); },
};
export function bridge(E, g, col) {   // planks over the river, where the fox crosses
  const { H } = E, y = H * 0.815, q = river(E, y), w = q.w + H * 0.03, s = H * 0.03, x0 = q.x - w, x1 = q.x + w, n = 9, arch = u => Math.sin(u * Math.PI) * s * 0.35, X = u => lerp(x0, x1, u);
  side(E, g, [[x0 + 4, y + s * 0.5], ...Array.from({ length: n + 1 }, (_, i) => [X(i / n), y - arch(i / n) + s * 0.45]), [x1 - 4, y + s * 0.5]], '#3a2a20', 0.4);
  for (let i = 0; i < n; i++) side(E, g, [[X(i / n), y - arch(i / n) - s * 0.42], [X((i + 1) / n) - 1, y - arch((i + 1) / n) - s * 0.42], [X((i + 1) / n) - 1, y - arch((i + 1) / n) + s * 0.4], [X(i / n), y - arch(i / n) + s * 0.4]], col, 0.75 + (i % 3) * 0.16);
  const rail = off => { for (let i = 0; i <= 4; i++) { const u = i / 4, x = X(u), b = y - arch(u) + off; side(E, g, [[x - 2, b], [x - 2, b - s], [x + 2, b - s], [x + 2, b]], col, 0.7); } for (let i = 0; i < 8; i++) { const u = i / 8, v = (i + 1) / 8; side(E, g, [[X(u), y - arch(u) + off - s], [X(v), y - arch(v) + off - s], [X(v), y - arch(v) + off - s * 0.8], [X(u), y - arch(u) + off - s * 0.8]], col, 1); } };
  rail(-s * 0.42);
}

/* ---------- what moves in the land: water glinting, smoke, fire, windows, a waterfall ---------- */

export function live(E, g) {
  const { t, H, pal: P } = E;
  if (E.wet?.length) {   // facets of the water catching the light in turn
    const ice = E.land.water === 'ice', bins = [[], [], [], [], []];
    for (const f of E.wet) { const a = Math.max(0, Math.sin(t * f.v + f.ph)) ** (ice ? 14 : 5); if (a > 0.12) bins[Math.min(4, a * 5 | 0)].push(f.p); }
    g.globalCompositeOperation = 'lighter';
    bins.forEach((l, i) => { if (!l.length) return; g.fillStyle = css(P.lightRGB, (P.night ? 0.035 : 0.05) * (i + 1)); g.beginPath(); for (const q of l) { g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.lineTo(q[2].x, q[2].y); g.closePath(); } g.fill(); });
    g.globalCompositeOperation = 'source-over';
  }
  if (E.fall) { const F = E.fall; g.fillStyle = css(mix(E.base('#eaf6fb'), P.sky[2], 0.15), 0.9); for (let i = 0; i < 9; i++) { const u = (i / 9 + t * 0.45) % 1, y = lerp(F.y0, F.y1, u), h = (F.y1 - F.y0) / 7, w = F.w * (0.4 + u * 0.35); g.globalAlpha = Math.min(1, u * 8, (1 - u) * 5) * 0.8; g.beginPath(); g.moveTo(F.x - w / 2, y); g.lineTo(F.x + w / 2, y - h * 0.2); g.lineTo(F.x + w * 0.45, y + h); g.lineTo(F.x - w * 0.4, y + h * 1.1); g.fill(); } g.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { const a = t * 1.3 + i * 2, s = F.w * (0.35 + 0.15 * Math.sin(a)); poly(g, F.x + Math.sin(i * 2.4) * F.w * 0.7, F.y1 - s * 0.4, s, 5, a * 0.2); } g.globalAlpha = 1; }
  for (const s of E.smokes) for (let i = 0; i < 6; i++) { const u = (i / 6 + t * 0.075) % 1, k = 1 + (E.puffed || 0); g.globalAlpha = 0.5 * Math.min(1, u * 6) * (1 - u) * (E.lit || E.puffed ? 1 : 0.55); g.fillStyle = css(E.base(P.night ? '#8a92b4' : '#f2f2f4')); poly(g, s.x + Math.sin(u * 5 + i) * s.s * 1.2 - u * s.s * 5, s.y - u * H * 0.1 * k, s.s * (0.8 + u * 2.4) * k, 6, u * 2 + i); g.globalAlpha = 1; }
  if (E.lit) { const f = 0.88 + 0.12 * Math.sin(t * 2.3); for (const list of E.windows) for (const q of list) { g.fillStyle = css(hex('#ffcf70'), f); g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); const [x, y] = q[0], R = H * 0.05; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,180,80,${0.09 * f})`; poly(g, x + 4, y - 4, R, 8, 0); poly(g, x + 4, y - 4, R * 0.55, 8, 0.3); g.globalCompositeOperation = 'source-over'; } }
  if (E.tentLit > 0 || E.tent && P.night) { const T = E.tent; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,150,60,${0.13 * (E.tentLit > 0 ? Math.min(1, E.tentLit) : 0.8)})`; for (const k of [1, 0.7, 0.4]) poly(g, T.x, T.y, T.r * k, 8, k); g.globalCompositeOperation = 'source-over'; }
  for (const f of E.fires) {
    const wet = P.X.rain ? 0.35 : 1, up = (1 + (E.flare || 0) * 1.3) * wet;
    if (P.night || E.look.time !== 'day') { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,140,50,${0.06 + 0.015 * Math.sin(t * 9)})`; for (const k of [5, 3.4, 2]) poly(g, f.x, f.y, f.s * k * up, 9, k); g.globalCompositeOperation = 'source-over'; }
    for (const [dx, k, col] of [[-0.35, 1.3, '#f0602a'], [0.32, 1.45, '#f0702a'], [0, 2, '#ff9a34'], [0.05, 1.2, '#ffe08a']]) { const h = f.s * k * up * (0.82 + 0.18 * Math.sin(t * 11 + dx * 20)), sw = Math.sin(t * 7 + dx * 9) * f.s * 0.18, x = f.x + dx * f.s; g.fillStyle = col; g.beginPath(); g.moveTo(x - f.s * 0.34, f.y); g.lineTo(x + sw, f.y - h); g.lineTo(x + f.s * 0.34, f.y); g.lineTo(x, f.y + f.s * 0.12); g.fill(); }
    g.fillStyle = '#ffb060'; for (let i = 0; i < 5; i++) { const u = (t * 0.55 + i * 0.21) % 1; g.globalAlpha = 1 - u; const s = f.s * 0.08; g.fillRect(f.x + Math.sin(i * 5 + u * 6) * f.s * 0.6, f.y - f.s * (1 + u * 3.4 * up), s, s); } g.globalAlpha = 1;
  }
}
const poly = (g, x, y, r, n, a0) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.86); } g.closePath(); g.fill(); };
