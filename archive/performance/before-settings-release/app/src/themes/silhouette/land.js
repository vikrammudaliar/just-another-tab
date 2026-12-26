// The lands the animals live in, one for each season, painted as flat layers that step from pale far off to the ink of
// the near ground: ridges, mesas and karst towers, lakes, and the trees of each place. Everything here is drawn once per
// hour, weather, season and size; engine.js adds what moves.

export const TAU = Math.PI * 2;
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
export const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
const smooth = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));

// how full the broad trees are
const LEAF = { summer: 1, hot: 0.55, monsoon: 1, postmonsoon: 1, autumn: 0.75, winter: 0.2, cool: 0.7, plum: 0.6, sakura: 1, spring: 0.95 };

/* ---------- marks ---------- */

// a tapered limb through points, a width at each, with round ends; always wound the same way so overlaps never cancel
export function limb(g, pts, w) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, k = w[i] / 2 / d;
    L.push([x - (by - ay) * k, y + (bx - ax) * k]); R.push([x + (by - ay) * k, y - (bx - ax) * k]);
  }
  poly(g, [...L, ...R.reverse()]);
  dot(g, ...pts[0], w[0] / 2); dot(g, ...pts[n - 1], w[n - 1] / 2);
}
function poly(g, pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; area += ax * by - bx * ay; }
  if (area < 0) pts = pts.reverse();
  pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
}
const dot = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
export const ellipse = (g, x, y, rx, ry, rot = 0) => { g.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };

// a mass of leaves: a lumpy outline with loose leaves at its edge
function clump(g, x, y, rx, ry, r, loose = 8) {
  const n = 11, pts = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 0.8 + r() * 0.38; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.moveTo(...mid(pts[n - 1], pts[0]));
  pts.forEach((p, i) => g.quadraticCurveTo(...p, ...mid(p, pts[(i + 1) % n])));
  g.closePath();
  for (let i = 0; i < loose; i++) { const a = r() * TAU, k = 0.92 + r() * 0.28, s = Math.min(rx, ry) * (0.1 + r() * 0.12); ellipse(g, x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k, s * 1.5, s * 0.8, r() * 3); }
}

/* ---------- trees ---------- */

/** A spruce: boughs that droop and widen toward the ground, ragged at their tips; snow on them if given a colour. */
export function conifer(g, x, y, h, r, snow) {
  const n = clamp(Math.round(h / 5), 7, 30), w = h * (0.17 + r() * 0.05), top = y - h, lean = (r() - 0.5) * h * 0.02, caps = [];
  const side = s => {
    const pts = [];
    for (let i = 1; i <= n; i++) {
      const u = i / n, py = top + h * 0.95 * u, out = w * (0.1 + 0.9 * u ** 0.85) * (0.62 + r() * 0.5), droop = h * 0.022 * (0.5 + u);
      const tip = [x + lean * (1 - u) + s * out, py + droop], inn = [x + lean * (1 - u) + s * out * (0.34 + r() * 0.16), py - h * 0.004];
      pts.push(tip, inn); if (snow && i > 1) caps.push([s, tip, [x + lean * (1 - u) + s * out * 0.2, py - h * 0.95 / n * 0.75]]);
    }
    return pts;
  };
  g.beginPath(); poly(g, [[x + lean, top - h * 0.02], ...side(1), ...side(-1).reverse()]); g.rect(x - h * 0.013, y - h * 0.08, h * 0.026, h * 0.09); g.fill();
  if (snow) {
    const ink = g.fillStyle; g.fillStyle = snow; g.beginPath();
    for (const [, tip, inn] of caps) if (r() < 0.78) { const mx = lerp(inn[0], tip[0], 0.55), my = lerp(inn[1], tip[1], 0.55); g.moveTo(...inn); g.quadraticCurveTo(mx, my - h * 0.012, ...tip); g.quadraticCurveTo(mx, my + h * 0.012, ...inn); }
    g.fill(); g.fillStyle = ink;
  }
}

/**
 * A broad tree: a trunk that forks into crooked limbs, and masses of leaves at their ends. `leaf` colours the crown
 * apart from the wood, `lit` a paler touch on its upper side. Returns somewhere a bird could sit.
 */
export function broadleaf(g, x, y, h, r, { dense = 1, leaf, lit, spread = 1, depth = 4, lean = 0 } = {}) {
  const segs = [], tips = []; let perch = null;
  const grow = (p, ang, len, w, d) => {
    const bend = (r() - 0.5) * 0.7, a2 = ang + bend, mid = [p[0] + Math.cos(ang) * len * 0.5, p[1] + Math.sin(ang) * len * 0.5], end = [mid[0] + Math.cos(a2) * len * 0.5, mid[1] + Math.sin(a2) * len * 0.5];
    segs.push([[p, mid, end], [w, w * 0.84, w * 0.68]]);
    if (!perch && d === depth - 2 && Math.cos(a2) > 0.3) perch = mid;
    if (d <= 1) tips.push([...end, len]);
    if (d === 0) return;
    const n = r() < 0.4 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(end, clamp(a2 + (i / (n - 1) - 0.5) * 1.15 * spread + (r() - 0.5) * 0.35, -Math.PI * 1.04, 0.04), len * (0.66 + r() * 0.16), w * (0.56 + r() * 0.1), d - 1);
  };
  const wood = g.fillStyle, w0 = h * 0.062;
  g.beginPath();
  for (const s of [-1, 1]) { g.moveTo(x + s * w0 * 1.5, y); g.quadraticCurveTo(x + s * w0 * 0.5, y - h * 0.03, x + s * w0 * 0.42, y - h * 0.12); g.lineTo(x, y - h * 0.12); g.lineTo(x, y); g.closePath(); }
  g.fill();
  grow([x, y], -Math.PI / 2 + lean, h * 0.34, w0, depth);
  g.beginPath(); for (const [pts, w] of segs) limb(g, pts, w); g.fill();
  if (dense > 0.05) {
    const keep = tips.filter(() => r() < 0.25 + dense * 0.8);
    if (leaf) g.fillStyle = leaf;
    g.beginPath(); for (const [tx, ty] of keep) clump(g, tx, ty, h * (0.055 + r() * 0.05) * (0.6 + dense * 0.5), h * (0.038 + r() * 0.03) * (0.6 + dense * 0.5), r, 9); g.fill();
    if (lit) { g.fillStyle = lit; g.beginPath(); for (const [tx, ty] of keep) if (r() < 0.65) clump(g, tx - h * 0.012, ty - h * 0.022, h * (0.026 + r() * 0.028), h * (0.014 + r() * 0.014), r, 6); g.fill(); }
    g.fillStyle = wood;
  }
  return perch || [x + h * 0.1, y - h * 0.5];
}

/** An umbrella acacia: a leaning trunk forking low, limbs reaching out and up, a flat lacy crown. */
export function acacia(g, x, y, height, r, dense = 1) {
  const crown = y - height, segs = [], tips = []; let perch = null;
  const lean = (r() - 0.5) * height * 0.08, fork = [x + lean, y - height * 0.34];
  segs.push([[[x, y], [x + lean * 0.4, y - height * 0.18], fork], [height * 0.075, height * 0.06, height * 0.05]]);
  const grow = (p, ang, len, w, depth) => {
    const bend = (r() - 0.5) * 0.5, below = v => Math.max(v, crown + height * 0.04), kink = (r() - 0.5) * len * 0.26;   // nothing pokes up through the crown
    const mid = [p[0] + Math.cos(ang) * len * 0.5 - Math.sin(ang) * kink, below(p[1] + Math.sin(ang) * len * 0.5 + Math.cos(ang) * kink)], a2 = ang + (ang < -Math.PI / 2 ? 0.35 : -0.35) * (depth > 1 ? 0.6 : 1) + bend * 0.4;
    let end = [mid[0] + Math.cos(a2) * len * 0.5, below(mid[1] + Math.sin(a2) * len * 0.5)];
    if (depth === 0) end = [end[0], clamp(end[1], crown + height * 0.02, crown + height * 0.14)];
    segs.push([[p, mid, end], [w, w * 0.8, w * 0.62]]);
    if (!perch && depth === 2 && end[0] > x + height * 0.2) perch = [lerp(p[0], end[0], 0.62), lerp(p[1], end[1], 0.62)];
    if (depth === 0) { tips.push(end); return; }
    const n = 2 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) grow(end, a2 + (i / (n - 1) - 0.5) * 0.9 + (r() - 0.5) * 0.25, len * (0.62 + r() * 0.12), w * 0.62, depth - 1);
  };
  for (let i = 0; i < 4; i++) grow(fork, -Math.PI / 2 + (i / 3 - 0.5) * 2.1 + (r() - 0.5) * 0.2, height * (0.36 + r() * 0.1), height * 0.04, 2);
  g.beginPath(); for (const [pts, w] of segs) limb(g, pts, w); g.fill();
  g.beginPath();
  const leaf = Math.max(1, height * 0.022), xs = tips.map(t => t[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2, half = (x1 - x0) / 2 + height * 0.1, holes = r() * 100;
  const layer = (mx, half, top, thick, count) => {
    for (let i = 0; i < count; i++) {
      const u = r() * 2 - 1, edge = Math.abs(u), px = mx + u * half;
      if (r() < edge ** 3 * 0.7) continue;   // thinner toward the ends, with gaps of sky
      if (Math.sin(px / height * 36 + holes) * Math.sin(px / height * 12 + holes * 2) > 0.55 && r() < 0.8) continue;
      const py = top + u * u * height * 0.05 + (r() - 0.5) * leaf + r() ** 1.7 * thick * (1 - edge * edge * 0.55), sz = leaf * (0.8 + r() * 1.1) * (1 - edge * 0.35);
      ellipse(g, px, py, sz * (1.5 + r() * 0.8), sz * (0.55 + r() * 0.3), (r() - 0.5) * 0.35);
    }
  };
  layer(cx, half, crown + height * 0.02, height * 0.14, Math.round(900 * dense * half / height));
  for (const sd of [-1, 1]) if (r() < 0.75) layer(cx + sd * half * (0.62 + r() * 0.2), half * (0.22 + r() * 0.12), crown + height * (0.14 + r() * 0.06), height * 0.07, Math.round(160 * dense));
  g.fill();
  return perch || [x + height * 0.3, y - height * 0.7];
}

/** A coconut palm: a curved ringed trunk and arching fronds with hanging leaflets. */
export function palm(g, x, y, h, r, lean = (r() - 0.5) * 0.5) {
  const top = [x + lean * h, y - h], c = [x + lean * h * 0.15, y - h * 0.55], at = u => [(1 - u) ** 2 * x + 2 * u * (1 - u) * c[0] + u * u * top[0], (1 - u) ** 2 * y + 2 * u * (1 - u) * c[1] + u * u * top[1]];
  g.beginPath();
  limb(g, [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(at), [h * 0.05, h * 0.036, h * 0.031, h * 0.028, h * 0.026, h * 0.024, h * 0.023, h * 0.024]);
  for (let i = 0; i < 4; i++) dot(g, top[0] + (r() - 0.5) * h * 0.06, top[1] + h * 0.02 + r() * h * 0.02, h * 0.016);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 1.12 + i / (n - 1) * Math.PI * 1.24 + (r() - 0.5) * 0.16, len = h * (0.36 + r() * 0.1), ex = top[0] + Math.cos(a) * len, ey = top[1] + Math.sin(a) * len * 0.62 + len * 0.4;
    const mx = top[0] + Math.cos(a) * len * 0.55, my = top[1] + Math.sin(a) * len * 0.72 - len * 0.08, q = u => [(1 - u) ** 2 * top[0] + 2 * u * (1 - u) * mx + u * u * ex, (1 - u) ** 2 * top[1] + 2 * u * (1 - u) * my + u * u * ey];
    limb(g, [q(0), q(0.3), q(0.6), q(1)], [h * 0.012, h * 0.01, h * 0.007, h * 0.002]);
    for (let j = 1; j < 17; j++) {
      const u = j / 17, [px, py] = q(u), [nx, ny] = q(u + 0.03), d = Math.hypot(nx - px, ny - py) || 1, tx = (nx - px) / d, ty = (ny - py) / d, l = len * 0.24 * Math.sin(Math.PI * (0.15 + u * 0.8));
      for (const s of [-1, 1]) { const ox = tx * 0.55 - ty * s * 0.75, oy = ty * 0.55 + tx * s * 0.75 + 0.45; poly(g, [[px - tx * h * 0.006, py - ty * h * 0.006], [px + tx * h * 0.006, py + ty * h * 0.006], [px + ox * l, py + oy * l]]); }
    }
  }
  g.fill();
}

/** A bush, a fern or a tuft, by the land. */
function bush(g, x, y, h, r, kind) {
  g.beginPath();
  if (kind === 'fern') {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI + 0.3 + i / 7 * (Math.PI - 0.6), len = h * (0.8 + r() * 0.4), ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.8 + len * 0.18, mx = x + Math.cos(a) * len * 0.5, my = y + Math.sin(a) * len * 1.05;
      const q = u => [(1 - u) ** 2 * x + 2 * u * (1 - u) * mx + u * u * ex, (1 - u) ** 2 * y + 2 * u * (1 - u) * my + u * u * ey];
      limb(g, [q(0), q(0.4), q(0.7), q(1)], [h * 0.04, h * 0.03, h * 0.02, h * 0.008]);
      for (let j = 2; j < 12; j++) { const u = j / 12, [px, py] = q(u), l = h * 0.2 * (1 - u * 0.8); for (const s of [-1, 1]) poly(g, [[px - h * 0.02, py], [px + h * 0.02, py], [px + Math.cos(a) * l * 0.5 + s * l * 0.5 * Math.sin(a), py - s * l * 0.5 * Math.cos(a) + l * 0.35]]); }
    }
  } else {
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI + 0.35 + i / 10 * (Math.PI - 0.7) + (r() - 0.5) * 0.2, len = h * (0.6 + r() * 0.5), bx = x + (r() - 0.5) * h * 0.3, ex = bx + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.85;
      limb(g, [[bx, y], [bx + Math.cos(a) * len * 0.5 + (r() - 0.5) * h * 0.15, y + Math.sin(a) * len * 0.5], [ex, ey]], [h * 0.05, h * 0.035, h * 0.016]);
      if (kind === 'leafy') clump(g, ex, ey, h * 0.17, h * 0.12, r, 5); else if (kind !== 'bare') for (let j = 0; j < 3; j++) ellipse(g, ex + (r() - 0.5) * h * 0.25, ey + (r() - 0.5) * h * 0.15, h * 0.08, h * 0.04, (r() - 0.5) * 0.6);
    }
  }
  g.fill();
}

/* ---------- ridges ---------- */

// a broken line from p to q
function jag(p, q, rough, depth, r) {
  if (depth === 0) return [p];
  const m = [(p[0] + q[0]) / 2 + (r() - 0.5) * rough * 0.5, (p[1] + q[1]) / 2 + (r() - 0.5) * rough];
  return [...jag(p, m, rough * 0.52, depth - 1, r), ...jag(m, q, rough * 0.52, depth - 1, r)];
}

// a mountain: two broken slopes from its summit, the side away from the sun a shade deeper, snow down from the top
function peak(g, x, y, h, wl, wr, r, { col, shade, snow, snowShade, light }) {
  const top = [x, y - h], a = [x - wl * (0.3 + r() * 0.22), y - h * (0.5 + r() * 0.2)], b = [x + wr * (0.3 + r() * 0.22), y - h * (0.48 + r() * 0.22)];
  const left = [...jag([x - wl, y], a, h * 0.16, 5, r), ...jag(a, top, h * 0.13, 4, r)], right = [...jag(top, b, h * 0.13, 4, r), ...jag(b, [x + wr, y], h * 0.16, 5, r)], out = [...left, ...right, [x + wr, y]];
  g.fillStyle = col; g.beginPath(); poly(g, out.slice()); g.fill();
  const fold = jag(top, [x + (light > 0 ? -wl : wr) * 0.12 + (r() - 0.5) * wr * 0.2, y], h * 0.2, 4, r);   // the ridge line down the face
  g.fillStyle = shade; g.beginPath(); poly(g, light > 0 ? [...left, ...fold, [x, y]] : [...fold, [x, y], [x + wr, y], ...right.slice().reverse()]); g.fill();
  if (snow) {
    const depth = h * (0.3 + r() * 0.1), cut = y - h + depth, edge = (line, s) => line.filter(p => p[1] < cut).map(p => p.slice()).sort((a, b) => a[1] - b[1]);
    const L = edge(left), R = edge(right), lx = L.length ? L[L.length - 1][0] : x, rx = R.length ? R[R.length - 1][0] : x, hem = [];
    for (let i = 0, n = 13; i <= n; i++) hem.push([lerp(rx, lx, clamp((i + (r() - 0.5) * 0.8) / n, 0, 1)), cut + (i % 2 ? h * (0.01 + r() ** 2 * 0.24) : -h * (0.02 + r() * 0.13))]);
    const cap = [top, ...R, ...hem, ...L.reverse()];
    g.save(); g.beginPath(); poly(g, out.slice()); g.clip();
    g.fillStyle = snow; g.beginPath(); poly(g, cap); g.fill();
    g.beginPath(); poly(g, light > 0 ? [...left, ...fold, [x, y]] : [...fold, [x, y], [x + wr, y], ...right.slice().reverse()]); g.clip();
    g.fillStyle = snowShade; g.beginPath(); poly(g, cap); g.fill();
    g.restore();
  }
}

/**
 * The still picture behind the animals.
 * @param {CanvasRenderingContext2D} g @param {object} s the scene: { W, H, P (palette, graded), land, season, seed, sun: [x, y, R], bank(x), fog, snowy }
 */
export function paintLand(g, s) {
  const { W, H, P, land, season, sun, bank, fog } = s, r = rngOf(s.seed + 41), light = sun[0] > W / 2 ? 1 : -1;
  const tone = t => { const c = t < 0.5 ? mixHex(P.hills[0], P.hills[1], t * 2) : mixHex(P.hills[1], P.hills[2], t * 2 - 1); return fog ? mixHex(c, P.sky[2], fog * (1 - t * 0.75)) : c; };
  const mist = (y, h, a) => { const m = g.createLinearGradient(0, y - h, 0, y); m.addColorStop(0, rgba(P.sky[2], 0)); m.addColorStop(1, rgba(P.sky[2], Math.min(0.9, a + fog * 0.4))); g.fillStyle = m; g.fillRect(0, y - h, W, h + 1); };
  const swell = (base, amp, n, seed) => { const q = rngOf(s.seed + seed), w = [1, 2, 3].map(j => [(n * (0.7 + q() * 0.6)) * j * TAU / W, q() * TAU, (0.65 + q() * 0.5) / j]); return x => base - w.reduce((a, [f, p, k]) => a + Math.sin(x * f + p) * k, 0) * amp * 0.6; };
  const hill = (fn, col, to = H) => { const m = g.createLinearGradient(0, fn(W / 2) - H * 0.06, 0, fn(W / 2) + H * 0.16); m.addColorStop(0, mixHex(col, '#ffffff', 0.05)); m.addColorStop(0.4, col); m.addColorStop(1, mixHex(col, P.sky[2], 0.18)); g.fillStyle = m; g.beginPath(); g.moveTo(0, to); for (let x = 0; x <= W + 8; x += 6) g.lineTo(x, fn(x)); g.lineTo(W + 8, to); g.closePath(); g.fill(); };
  const snowOf = t => (P.night ? mixHex(tone(t), '#cfe0f5', 0.5) : mixHex(tone(t), P.sun, 0.72));
  const range = (t, base, h, count, capped) => {   // a chain of peaks, the tall ones behind
    const list = Array.from({ length: count }, (_, i) => { const x = W * ((i + 0.5 + (r() - 0.5) * 0.7) / count), side = Math.abs(x / W - 0.5) * 2; return [x, H * h * (0.5 + r() * 0.35 + side * 0.28)]; }).sort((a, b) => b[1] - a[1]);
    for (const [x, ph] of list) peak(g, x, H * base, ph, ph * (0.95 + r() * 0.5), ph * (0.95 + r() * 0.5), r, { col: tone(t), shade: mixHex(tone(t), P.ink, 0.1), snow: capped && ph > H * h * 0.62 ? snowOf(t) : null, snowShade: mixHex(snowOf(t), tone(t), 0.45), light });
  };
  // trees along a line, the more toward the sides, so the middle stays open behind the search box
  const wood = (fn, count, draw, middle = 0.35) => { const list = Array.from({ length: count }, () => r() * W).filter(x => r() < middle + (1 - middle) * smooth((Math.abs(x / W - 0.5) - 0.12) / 0.2)); for (const x of list) draw(x, fn(x) + H * 0.004); };
  const lake = (y0, y1) => {
    const m = g.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, mixHex(P.sky[2], tone(0.3), 0.16)); m.addColorStop(1, mixHex(P.sky[1], tone(0.6), 0.25)); g.fillStyle = m; g.fillRect(0, y0, W, y1 - y0);
    const rf = g.createLinearGradient(0, y0, 0, y0 + H * 0.045); rf.addColorStop(0, rgba(tone(0.55), 0.6)); rf.addColorStop(1, rgba(tone(0.55), 0)); g.fillStyle = rf; g.fillRect(0, y0, W, H * 0.05);
    g.fillStyle = rgba(P.sun, P.night ? 0.12 : 0.3); g.beginPath();
    for (let i = 0; i < 26; i++) { const v = r(), len = W * (0.02 + r() * 0.08) * (0.4 + v); ellipse(g, r() * W, lerp(y0 + H * 0.008, y1, v), len, H * 0.0008 * (1 + v)); }
    g.fill();
  };

  if (land === 'alpine') {
    range(0, 0.66, 0.3, 7, true); mist(H * 0.66, H * 0.2, 0.4);
    range(0.3, 0.7, 0.17, 10, s.snowy); mist(H * 0.69, H * 0.12, 0.35);
    const a = swell(H * 0.655, H * 0.04, 1.2, 1); hill(a, tone(0.5)); g.fillStyle = tone(0.5); wood(a, W / H * 95, (x, y) => conifer(g, x, y, H * (0.035 + r() * 0.045), r), 0.7);
    lake(H * 0.7, H * 0.8);
    const b = swell(H * 0.716, H * 0.016, 1.6, 2), shore = x => b(x) + H * 0.05 * smooth((Math.abs(x / W - 0.47) < 0.24 ? 1 - Math.abs(x / W - 0.47) / 0.24 : 0) * 1.6);
    hill(shore, tone(0.68), H * 0.86); g.fillStyle = tone(0.72); wood(shore, W / H * 42, (x, y) => conifer(g, x, y, H * (0.06 + r() * 0.08), r, s.snowy ? mixHex(tone(0.72), snowOf(0.7), 0.5) : null), 0);
  } else if (land === 'savanna') {
    // a lone flat-topped mountain with snow on it, and mesas
    const mx = W * 0.24, my = H * 0.62, mh = H * 0.2, mw = H * 0.62;
    const top = []; for (let i = 0; i <= 40; i++) { const u = i / 20 - 1, e = Math.abs(u); top.push([mx + u * mw, my - mh * (e < 0.2 ? 1 - e * 0.12 : 0.976 * ((1 - e) / 0.8) ** 1.5) + (r() - 0.5) * H * 0.004]); }
    g.fillStyle = tone(0); g.beginPath(); poly(g, [...top, [mx + mw, my + H * 0.1], [mx - mw, my + H * 0.1]]); g.fill();
    g.save(); g.clip(); g.fillStyle = snowOf(0); g.beginPath(); const hem = [[mx + mw * 0.42, my - mh * 1.2], [mx - mw * 0.42, my - mh * 1.2]]; for (let i = 0; i <= 16; i++) hem.push([mx + mw * (-0.42 + (i + (r() - 0.5) * 0.7) / 16 * 0.84), my - mh * (1 - (i % 2 ? 0.48 - r() ** 0.6 * 0.24 : 0.22 - r() * 0.12) * (1 - Math.abs(i / 8 - 1) ** 3))]); poly(g, hem); g.fill(); g.restore();
    mist(H * 0.62, H * 0.12, 0.45);
    for (const [fx, w, h] of [[0.97, 0.17, 0.11], [0.68, 0.09, 0.065], [0.03, 0.1, 0.06]]) {
      const x = W * fx, y = H * 0.65, hw = H * w, hh = H * h, pts = [[x - hw * 1.5, y], ...jag([x - hw * 1.08, y - hh * 0.42], [x - hw * 0.9, y - hh], H * 0.012, 3, r), ...jag([x - hw * 0.86, y - hh], [x + hw * 0.86, y - hh * 0.97], H * 0.006, 4, r), ...jag([x + hw * 0.9, y - hh * 0.95], [x + hw * 1.1, y - hh * 0.4], H * 0.012, 3, r), [x + hw * 1.6, y]];
      g.fillStyle = tone(0.22); g.beginPath(); poly(g, pts.slice()); g.fill();
      g.save(); g.clip(); g.fillStyle = mixHex(tone(0.22), P.ink, 0.1); for (let i = 0; i < 7; i++) { const bx = x + (r() * 2 - 1) * hw * 0.9, bw = hw * (0.03 + r() * 0.07); g.fillRect(bx, y - hh, bw, hh * (0.4 + r() * 0.25)); } g.restore();
    }
    const a = swell(H * 0.625, H * 0.016, 1, 1); hill(a, tone(0.36)); g.fillStyle = tone(0.55); wood(a, W / H * 9, (x, y) => acacia(g, x, y, H * (0.028 + r() * 0.022), r, 0.45), 0.6); mist(H * 0.69, H * 0.07, 0.3);
    const b = swell(H * 0.68, H * 0.02, 1.2, 2); hill(b, tone(0.6)); g.fillStyle = tone(0.8); wood(b, W / H * 7, (x, y) => acacia(g, x, y, H * (0.06 + r() * 0.045), r, 0.5), 0.35);
    g.fillStyle = tone(0.72); wood(b, W / H * 26, (x, y) => bush(g, x, y, H * (0.008 + r() * 0.01), r, 'leafy'), 0.8); mist(H * 0.76, H * 0.07, 0.24);
  } else if (land === 'jungle') {
    const karst = (t, base, h, n) => { for (let i = 0; i < n; i++) { const x = W * ((i + r()) / n), side = Math.abs(x / W - 0.5) * 2, ph = H * h * (0.45 + r() * 0.3 + side * 0.35), pw = ph * (0.3 + r() * 0.16); g.fillStyle = tone(t); g.beginPath(); g.moveTo(x - pw * 1.5, H * base); g.bezierCurveTo(x - pw * 0.95, H * base - ph * 0.35, x - pw * 0.95, H * base - ph * 0.98, x - pw * 0.05, H * base - ph); g.bezierCurveTo(x + pw * 0.8, H * base - ph, x + pw * 0.85, H * base - ph * 0.4, x + pw * 1.5, H * base); g.closePath(); g.fill(); g.beginPath(); for (let j = 0; j < 16; j++) { const u = r() * 1.6 - 0.8; clump(g, x + u * pw * 0.72, H * base - ph * (0.99 - Math.abs(u) ** 2.4 * 0.62), ph * 0.05, ph * 0.032, r, 4); } g.fill(); } };
    karst(0, 0.68, 0.36, 7); mist(H * 0.68, H * 0.22, 0.45); karst(0.3, 0.7, 0.24, 7);
    mist(H * 0.7, H * 0.12, 0.4);
    const a = swell(H * 0.65, H * 0.035, 1.3, 1); hill(a, tone(0.5)); g.fillStyle = tone(0.5); g.beginPath(); for (let x = 0; x < W; x += H * 0.014) clump(g, x, a(x), H * (0.012 + r() * 0.014), H * (0.009 + r() * 0.012), r, 3); g.fill();
    wood(a, W / H * 20, (x, y) => palm(g, x, y, H * (0.06 + r() * 0.05), r), 0.4); mist(H * 0.72, H * 0.05, 0.3);
    lake(H * 0.71, H * 0.8);
    const b = swell(H * 0.73, H * 0.012, 1.6, 2), shore = x => b(x) + H * 0.05 * (1 - smooth((Math.abs(x / W - 0.47) - 0.08) / 0.16));
    hill(shore, tone(0.72), H * 0.86); g.fillStyle = tone(0.76); g.beginPath(); for (let x = 0; x < W; x += H * 0.018) if (Math.abs(x / W - 0.47) > 0.17) clump(g, x, shore(x), H * (0.016 + r() * 0.02), H * (0.012 + r() * 0.016), r, 4); g.fill();
    wood(shore, W / H * 13, (x, y) => (r() < 0.7 ? palm(g, x, y, H * (0.13 + r() * 0.09), r) : broadleaf(g, x, y, H * (0.13 + r() * 0.05), r, { depth: 3 })), 0);
  } else if (land === 'forest') {
    range(0, 0.66, 0.23, 8, false); mist(H * 0.66, H * 0.2, 0.45); range(0.2, 0.69, 0.13, 8, false); mist(H * 0.7, H * 0.1, 0.35);
    const a = swell(H * 0.665, H * 0.03, 1.2, 1); hill(a, tone(0.38)); g.fillStyle = tone(0.4);
    wood(a, W / H * 46, (x, y) => (r() < 0.45 ? conifer(g, x, y, H * (0.06 + r() * 0.06), r) : broadleaf(g, x, y, H * (0.055 + r() * 0.05), r, { depth: 2, leaf: r() < 0.4 ? mixHex(tone(0.42), P.leaf, 0.4) : null })), 0.6);
    mist(H * 0.72, H * 0.09, 0.35); lake(H * 0.715, H * 0.8);
    const b = swell(H * 0.725, H * 0.014, 1.5, 2), shore = x => b(x) + H * 0.05 * (1 - smooth((Math.abs(x / W - 0.47) - 0.08) / 0.16));
    hill(shore, tone(0.66), H * 0.86); g.fillStyle = tone(0.7);
    wood(shore, W / H * 17, (x, y) => (r() < 0.35 ? conifer(g, x, y, H * (0.16 + r() * 0.12), r) : broadleaf(g, x, y, H * (0.17 + r() * 0.1), r, { depth: 4, dense: LEAF[season], leaf: mixHex(tone(0.7), P.leaf, 0.55) })), 0);
  } else {   // blossom
    if (season === 'spring') range(0, 0.66, 0.24, 8, true);
    else {   // one great cone with snow on it
      const mx = W * 0.2, my = H * 0.66, mh = H * 0.29, mw = H * 0.62, side = s => Array.from({ length: 22 }, (_, i) => { const u = i / 21; return [mx + s * (mw * 0.07 + mw * 0.93 * u ** 1.0), my - mh * (1 - u) ** 1.55 + (r() - 0.5) * H * 0.002]; });
      const L = side(-1), R = side(1), out = [...L.slice().reverse(), ...R];
      g.fillStyle = tone(0.05); g.beginPath(); poly(g, out); g.fill(); g.save(); g.clip(); g.fillStyle = snowOf(0); const hem = [[mx + mw, my - mh * 1.1], [mx - mw, my - mh * 1.1]]; for (let i = 0; i <= 22; i++) hem.push([mx + mw * (-0.5 + (i + (r() - 0.5) * 0.7) / 22), my - mh * (1 - (i % 2 ? 0.66 - r() ** 0.6 * 0.26 : 0.4 - r() * 0.16) * (1 - Math.abs(i / 11 - 1) ** 3))]); g.beginPath(); poly(g, hem); g.fill(); g.restore();
    }
    mist(H * 0.66, H * 0.2, 0.45); range(0.24, 0.69, 0.13, 8, false); mist(H * 0.7, H * 0.09, 0.35);
    const a = swell(H * 0.662, H * 0.03, 1.2, 1); hill(a, tone(0.42)); g.fillStyle = tone(0.44); wood(a, W / H * 40, (x, y) => (r() < 0.4 ? conifer(g, x, y, H * (0.04 + r() * 0.04), r) : broadleaf(g, x, y, H * (0.045 + r() * 0.035), r, { depth: 2, leaf: mixHex(tone(0.42), P.leaf, 0.5) })), 0.6);
    mist(H * 0.72, H * 0.07, 0.3); lake(H * 0.71, H * 0.8);
    const b = swell(H * 0.728, H * 0.014, 1.5, 2), shore = x => b(x) + H * 0.05 * (1 - smooth((Math.abs(x / W - 0.47) - 0.08) / 0.16));
    hill(shore, tone(0.68), H * 0.86); g.fillStyle = tone(0.8);
    wood(shore, W / H * 13, (x, y) => broadleaf(g, x, y, H * (0.12 + r() * 0.08), r, { depth: 4, dense: LEAF[season], spread: 1.15, leaf: mixHex(tone(0.7), P.leaf, 0.7), lit: mixHex(P.leaf, P.sky[2], 0.35) }), 0);
  }
  // the bank the herds cross
  hill(bank, tone(0.92)); g.fillStyle = tone(0.92); g.beginPath();
  for (let x = 0; x < W; x += H * 0.006) { const y = bank(x) + 1, h = H * (0.003 + r() * 0.006); g.moveTo(x - H * 0.002, y); g.lineTo(x + (r() - 0.5) * H * 0.004, y - h); g.lineTo(x + H * 0.002, y); g.closePath(); }
  g.fill();
  if (s.snowy) { g.fillStyle = rgba(snowOf(0.9), 0.35); g.beginPath(); g.moveTo(0, bank(0)); for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, bank(x)); for (let x = W + 8; x >= 0; x -= 8) g.lineTo(x, bank(x) + H * (0.007 + 0.005 * Math.sin(x / H * 9))); g.closePath(); g.fill(); }
}

/** The near ground and the tree that frames the scene at the left, in the ink. Returns { perch }. */
export function paintNear(g, s) {
  const { W, H, P, land, season, ground, tree, seed, ledge, snowy } = s, r = rngOf(seed + 13), ink = P.ink; let perch;
  g.fillStyle = ink;
  const back = mixHex(ink, P.hills[2], 0.35), snow = P.night ? mixHex(P.hills[1], '#dfeaf8', 0.45) : mixHex(P.hills[0], '#ffffff', 0.6);
  // a few more at the right edge, a step further back, behind the animals
  g.fillStyle = back;
  const right = (fx, h) => { const x = W * fx, y = ground(x) + H * 0.01; if (land === 'alpine') conifer(g, x, y, H * h, r, snowy ? mixHex(back, snow, 0.45) : null); else if (land === 'forest') conifer(g, x, y, H * h, r); else if (land === 'jungle') palm(g, x, y, H * h * 1.05, r, -0.12); else if (land === 'blossom') broadleaf(g, x, y, H * h * 0.9, r, { dense: LEAF[season], leaf: mixHex(back, P.leaf, 0.5), lit: mixHex(back, P.leaf, 0.8), lean: -0.2 }); };
  if (land !== 'savanna') { right(0.985, 0.36); if (land !== 'blossom') right(0.935, 0.22); }
  g.fillStyle = ink;
  const { x, base, height } = tree;
  if (land === 'savanna') perch = acacia(g, x, base, height, r, LEAF[season]);
  else if (land === 'alpine') {
    g.fillStyle = back; conifer(g, x + H * 0.19, ground(x + H * 0.19) + H * 0.01, height * 0.62, r, snowy ? mixHex(back, snow, 0.45) : null);
    g.fillStyle = ink; conifer(g, x - H * 0.03, base, height * 1.25, r, snowy ? mixHex(ink, snow, 0.6) : null); conifer(g, x + H * 0.1, base, height * 0.86, r, snowy ? mixHex(ink, snow, 0.6) : null);
    perch = [x + H * 0.1, base - height * 0.87];
  } else if (land === 'jungle') { perch = broadleaf(g, x - H * 0.02, base, height * 0.95, r, { spread: 1.25, depth: 5 }); palm(g, x + H * 0.13, ground(x + H * 0.13) + H * 0.01, height * 0.92, r, 0.24); }
  else if (land === 'blossom') perch = broadleaf(g, x, base, height * 1.04, r, { dense: LEAF[season], spread: 1.25, depth: 5, lean: 0.12, leaf: mixHex(P.leaf, ink, season === 'spring' ? 0.5 : 0.28), lit: mixHex(P.leaf, P.sky[2], 0.3) });
  else perch = broadleaf(g, x, base, height * 1.1, r, { dense: LEAF[season], spread: 1.15, depth: 5, lean: 0.08, leaf: mixHex(P.leaf, ink, 0.55), lit: mixHex(P.leaf, ink, 0.2) });

  g.fillStyle = ink; g.beginPath(); g.moveTo(0, H);
  for (let gx = 0; gx <= W + 4; gx += 3) g.lineTo(gx, ground(gx));
  g.lineTo(W + 4, H); g.closePath(); g.fill();
  if (ledge) {   // a lip of rock thrust out from the shelf, and a few faces of it catching the light
    const lx = W * ledge, y = ground(lx + H * 0.06), lip = [[lx + H * 0.09, y + H * 0.002], [lx - H * 0.02, y + H * 0.003], [lx - H * 0.052, y + H * 0.011], [lx - H * 0.043, y + H * 0.021], [lx - H * 0.018, y + H * 0.034], [lx - H * 0.012, y + H * 0.05], [lx + H * 0.012, y + H * 0.066], [lx + H * 0.016, y + H * 0.1], [lx + H * 0.12, y + H * 0.11]];
    g.beginPath(); poly(g, lip); g.fill();
    g.fillStyle = mixHex(ink, P.hills[2], 0.17);
    for (const f of [[[-0.04, 0.012], [0.05, 0.009], [0.012, 0.028], [-0.014, 0.028]], [[-0.008, 0.046], [0.018, 0.034], [0.07, 0.014], [0.03, 0.056], [0.012, 0.062]], [[0.045, 0.058], [0.09, 0.016], [0.15, 0.012], [0.105, 0.046], [0.064, 0.07]]]) { g.beginPath(); poly(g, f.map(([a, b]) => [lx + a * H, y + b * H])); g.fill(); }
  }
  if (snowy) { g.fillStyle = rgba(snow, 0.9); g.beginPath();
    const lie = (from, to, y) => { const n = []; for (let gx = from; gx <= to; gx += 4) n.push(gx); const deep = gx => H * (0.006 + 0.004 * Math.sin(gx / H * 21) + 0.003 * Math.sin(gx / H * 53)) * Math.min(1, (gx - from) / (H * 0.02), (to - gx) / (H * 0.02) + 0.02); n.forEach((gx, i) => g[i ? 'lineTo' : 'moveTo'](gx, y(gx) - 1)); for (const gx of n.reverse()) g.lineTo(gx, y(gx) + deep(gx)); g.closePath(); };
    if (ledge) { const lx = W * ledge, top = ground(lx + H * 0.06); lie(-H * 0.05, lx - H * 0.03, ground); lie(lx - H * 0.05, W + H * 0.05, gx => (gx < lx + H * 0.06 ? top + H * 0.01 * Math.max(0, (lx - H * 0.02 - gx) / (H * 0.03)) : ground(gx))); } else lie(-H * 0.05, W + H * 0.05, ground);
    g.fill();
  }
  g.fillStyle = ink;
  const kind = { savanna: 'thorn', jungle: 'fern', forest: 'fern', alpine: 'bare', blossom: 'leafy' }[land];
  for (const [fx, h] of [[0.33, 0.04], [0.4, 0.026], [0.52, 0.032], [0.575, 0.045], [0.24, 0.03]]) bush(g, W * fx, ground(W * fx) + H * 0.004, H * h * (0.8 + r() * 0.5), r, kind);
  return { perch };
}
