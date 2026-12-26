// Yarn: the stitches everything in the knitted world is made of. A stitch is a small picture (a V of two plump, plied
// legs; a loop of bouclé), shaded for one colour at one brightness and kept; a surface is thousands of them, each laid
// where the surface puts it, leaning and narrowing as it turns away, as bright as the light finds it there.
//
//   tube    rounds of stitches along a spine with a changing radius: a leg, a neck, a body, a tier of a tree
//   ball    a tube fat in the middle
//   field   a hillside: rows that follow its crest, columns running down it
//   disc    crochet worked in rounds from the middle: the sun, an eye patch
//   skein   a wound ball of yarn

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };

// a canvas for something made once and shown often: kept in memory, where thousands of small stitches go down quickest
export const ctxOf = c => c.getContext('2d', { willReadFrequently: true });

const LEVELS = 14, KINDS = { knit: 0, loop: 1, sc: 2, plain: 3 };
const LIGHT = [-0.36, -0.68, 0.64];   // from the upper left, and in front
// a colour at brightness v (0.5 as it is): shade is deeper and a little cooler, light a little warmer
const shade = (col, v) => {
  if (v >= 0.5) return mixHex(col, '#fff7e6', Math.min(0.62, (v - 0.5) * 1.05));
  const [r, g, b] = hex(col), deep = '#' + [r * 0.24 + 8, g * 0.18 + 5, b * 0.2 + 13].map(x => Math.round(Math.min(255, x)).toString(16).padStart(2, '0')).join('');
  return mixHex(col, deep, Math.min(0.95, (0.5 - v) * 1.55));
};

export class Knitter {
  constructor() { this.kept = new Map(); }

  // work on this canvas: D device pixels to a unit, (ox, oy) its origin in device pixels
  begin(g, D, ox = 0, oy = 0) { this.g = g; this.D = D; this.ox = ox; this.oy = oy; g.setTransform(D, 0, 0, D, ox, oy); return this; }
  home() { this.g.setTransform(this.D, 0, 0, this.D, this.ox, this.oy); return this.g; }

  // one stitch's picture; its cell is the middle half of it
  stitch(kind, col, level, px) {
    let by = this.kept.get(col); if (!by) this.kept.set(col, by = []);
    const size = Math.min(8, Math.ceil(px / 5)), i = (KINDS[kind] * 10 + size) * LEVELS + level;
    return by[i] || (by[i] = this.drawStitch(kind, col, 0.06 + (level / (LEVELS - 1)) * 0.82, size * 10));
  }
  drawStitch(kind, col, v, S) {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = ctxOf(c); g.setTransform(S / 2, 0, 0, S / 2, S / 2, S / 2); g.lineCap = 'round';
    const at = d => shade(col, clamp(v + d, 0, 1)), fine = S > 20;
    if (kind === 'loop') {   // a curl of bouclé: a fat strand turning back on itself
      const curl = (w, colour, dx = 0, dy = 0) => { g.strokeStyle = colour; g.lineWidth = w; g.beginPath(); g.arc(dx, dy, 0.3, -2.9, 0.7); g.stroke(); };
      g.fillStyle = at(-0.07); g.beginPath(); g.arc(0, 0, 0.6, 0, TAU); g.fill();
      curl(0.62, at(-0.17), 0.03, 0.07); curl(0.52, at(0.03)); curl(0.24, at(0.13), -0.05, -0.06);
      return c;
    }
    const flat = kind === 'sc', full = kind === 'plain', lean = flat ? 0.62 : full ? 0.42 : 0.36, rx = flat ? 0.25 : full ? 0.26 : 0.245, ry = flat ? 0.52 : full ? 0.7 : 0.66;
    if (!full) { g.fillStyle = at(-0.25); g.beginPath(); g.ellipse(0, 0, 0.56, 0.6, 0, 0, TAU); g.fill(); }   // a hillside is laid on its own shade instead
    for (const d of [-1, 1]) {
      g.save(); g.translate(d * 0.255, 0); g.rotate(d * lean);
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU);
      const gr = g.createLinearGradient(-rx, -0.1, rx, 0.1); gr.addColorStop(0, at(full ? -0.15 : 0.02 - d * 0.03)); gr.addColorStop(full ? 0.48 : 0.4, at(0.09 - d * 0.02)); gr.addColorStop(1, at(full ? -0.18 : -0.17));
      g.fillStyle = gr; g.fill();
      if (fine) {   // the plies twisting round the strand
        g.save(); g.clip(); g.lineWidth = 0.05; g.strokeStyle = at(-0.2); g.globalAlpha = 0.55;
        for (let y = -0.7; y < 0.75; y += 0.21) { g.beginPath(); g.moveTo(-rx, y + 0.13); g.quadraticCurveTo(0, y + 0.06, rx, y - 0.12); g.stroke(); }
        g.restore();
      }
      g.strokeStyle = at(-0.32); g.lineWidth = full ? 0.07 : 0.045; g.stroke();
      g.restore();
    }
    return c;
  }
  // lay a stitch at (x, y): (ax, ay) runs across it, (bx, by) down it, v is how bright
  lay(kind, col, v, x, y, ax, ay, bx, by, px) {
    const D = this.D;
    this.g.setTransform(D * ax, D * ay, D * bx, D * by, D * x + this.ox, D * y + this.oy);
    this.g.drawImage(this.stitch(kind, col, Math.round(clamp(v, 0, 1) * (LEVELS - 1)), px), -1, -1, 2, 2);
  }

  /**
   * Rounds of stitches along a spine.
   * @param {number[][]} pts [x, y, radius] down the spine, joined by a curve; round ends unless caps is 0 (or [start, end])
   * @param {string|((u: number, v: number, x: number, y: number) => string)} col u along it 0..1, v across it -1..1
   * bend: how much the rounds curve toward the far end (seen from a little above it); fuzz: stray fibres at the edge;
   * shadow: how dark a shade it throws on what this canvas already holds
   */
  tube(pts, col, { st = 3.6, row = st * 0.86, kind = 'knit', bend = 0.2, caps = 1, fuzz = 0.5, shadow = 0.5, cols, lift = 0, seed = 1, messy = kind === 'loop' ? 0.45 : 0.03 } = {}) {
    const [c0, c1] = Array.isArray(caps) ? caps : [caps, caps], P = [], r = rngOf(seed * 97 + Math.round(pts[0][0] * 31 + pts[0][1] * 17));
    const n = pts.length, at = i => pts[clamp(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < 12; j++) {
      const t = j / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      P.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
    P.push([...pts[n - 1]]);
    const cap = (e, i, size) => {   // a round end
      const [x, y, rad] = e; if (!size || rad < 0.2) return [];
      const dx = x - i[0], dy = y - i[1], l = Math.hypot(dx, dy) || 1;
      return Array.from({ length: 9 }, (_, q) => { const a = ((q + 1) / 9) * Math.PI / 2; return [x + (dx / l) * Math.sin(a) * rad * size, y + (dy / l) * Math.sin(a) * rad * size, Math.cos(a) * rad]; });
    };
    const Q = [...cap(P[0], P[1], c0).reverse(), ...P, ...cap(P[P.length - 1], P[P.length - 2], c1)], len = [0];
    for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1], Q[i][2] - Q[i - 1][2]));
    const L = len[Q.length - 1], rows = Math.max(1, Math.round(L / row)), g = this.g;
    if (shadow) this.shade(Q, shadow, st);
    let k = 1; const px = st * this.D * 1.1, hairs = [];
    const where = s => { while (k < Q.length - 1 && len[k] < s) k++; while (k > 1 && len[k - 1] > s) k--; const u = clamp((s - len[k - 1]) / (len[k] - len[k - 1] || 1), 0, 1), a = Q[k - 1], b = Q[k]; return [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * u); };
    for (let j = 0; j < rows; j++) {
      const s = (j + 0.5) * L / rows, p = where(s), a = where(Math.max(0, s - row * 0.6)), b = where(Math.min(L, s + row * 0.6));
      let tx = b[0] - a[0], ty = b[1] - a[1]; const run = Math.hypot(tx, ty) || 1e-3, dr = b[2] - a[2], full = Math.hypot(run, dr) || 1;
      if (run < 0.02) { const e = Q[k], f = Q[k - 1]; tx = e[0] - f[0]; ty = e[1] - f[1]; }
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = ty, ny = -tx, R = p[2]; if (R < st * 0.12) continue;
      const m = cols || Math.max(1, Math.round((Math.PI * R) / st)), dl = Math.PI / m, h = Math.max(0.42, run / full) * row * 1.32, facing = run / full, tip = -dr / full;
      for (let i = 0; i < m; i++) {
        let lon = m === 1 ? 0 : -Math.PI / 2 + (i + 0.5 + (kind === 'sc' && j % 2 ? 0.35 : 0)) * dl; if (lon > 1.52) lon = 1.52;
        const sn = Math.sin(lon), cs = Math.cos(lon), w = m === 1 ? 2 * R : Math.max(0.4 * st, 2 * R * Math.sin(dl / 2) * cs) * 1.1;
        let x = p[0] + nx * R * sn * 0.96 + tx * R * cs * bend, y = p[1] + ny * R * sn * 0.96 + ty * R * cs * bend;
        const lx = nx * sn * facing + tx * tip, ly = ny * sn * facing + ty * tip, lz = cs * facing;
        const v = 0.36 + lift + 0.36 * (lx * LIGHT[0] + ly * LIGHT[1] + lz * LIGHT[2]) + (r() - 0.5) * 0.05;
        const c = typeof col === 'function' ? col(s / L, sn, x, y) : col; if (!c) continue;
        if (kind === 'loop') {
          const turn = r() * TAU, z = st * (1.05 + r() * 0.4); x += (r() - 0.5) * st * messy; y += (r() - 0.5) * st * messy;
          this.lay('loop', c, v + 0.04 + (r() - 0.5) * 0.1, x, y, Math.cos(turn) * z, Math.sin(turn) * z, -Math.sin(turn) * z, Math.cos(turn) * z, px * 1.3);
        } else {
          const sag = -R * sn * dl * bend, lean = dr / (full * row) * sn * 0.5 * row;
          this.lay(kind, c, v, x, y, nx * w + tx * sag, ny * w + ty * sag, tx * h + nx * lean, ty * h + ny * lean, px);
        }
        if (fuzz && (i === 0 || i === m - 1 || r() < 0.06)) hairs.push([x + nx * sn * st * 0.3, y + ny * sn * st * 0.3, nx * sn + (r() - 0.5) * 1.2 + tx * (r() - 0.5), ny * sn + (r() - 0.5) * 1.2 + ty * (r() - 0.5), c]);
      }
    }
    this.home();
    if (fuzz) this.hairs(hairs, st * fuzz, r);
    return this;
  }
  // stray fibres, each the colour of its stitch
  hairs(list, len, r) {
    const g = this.g; g.save(); g.lineWidth = Math.max(0.35 / this.D, len * 0.07); g.lineCap = 'round'; g.globalAlpha = 0.5;
    for (const [x, y, dx, dy, c] of list) for (let q = 0; q < 2; q++) {
      const l = len * (0.6 + r()), b = (r() - 0.5) * len; g.strokeStyle = shade(c, 0.5 + (r() - 0.5) * 0.25);
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * l * 0.6 - dy * b, y + dy * l * 0.6 + dx * b, x + dx * l + (r() - 0.5) * len * 0.8, y + dy * l + (r() - 0.5) * len * 0.8); g.stroke();
    }
    g.restore();
  }
  // the shade a piece throws on whatever is under it, and only there
  shade(Q, a, st) {
    const g = this.home(), L = [], R = [];
    Q.forEach((p, i) => { const b = Q[Math.min(Q.length - 1, i + 1)], c = Q[Math.max(0, i - 1)]; let tx = b[0] - c[0], ty = b[1] - c[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; L.push([p[0] + ty * p[2], p[1] - tx * p[2]]); R.unshift([p[0] - ty * p[2], p[1] + tx * p[2]]); });
    g.save(); g.globalCompositeOperation = 'source-atop'; g.shadowColor = `rgba(24,12,20,${a})`; g.shadowBlur = st * 1.5 * this.D; g.shadowOffsetX = st * 0.25 * this.D; g.shadowOffsetY = st * 0.7 * this.D; g.fillStyle = `rgba(24,12,20,${a * 0.6})`;
    g.beginPath(); [...L, ...R].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.restore();
  }
  ball(cx, cy, rx, ry, col, o = {}) {
    const rot = o.rot || 0, pts = Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * Math.PI, d = Math.sin(a) * ry; return [cx - Math.sin(rot) * d, cy + Math.cos(rot) * d, Math.max(0.05, Math.cos(a) * rx)]; });
    return this.tube(pts, col, { ...o, caps: 0 });
  }
  // a single chain of stitches: a cord, a twig, a rope
  cord(pts, rad, col, o = {}) { return this.tube(pts.map(([x, y, s = 1]) => [x, y, rad * s]), col, { st: rad * 2, row: rad * 1.5, cols: 1, caps: 0, bend: 0, fuzz: 0.3, ...o }); }

  /**
   * A hillside between two edges.
   * @param {(x: number) => number} top its crest  @param {(x: number) => number} bottom where the next thing hides it
   * col(x, y, d, i, j) the colour of a stitch d below the crest; light(x, y, d, i) added to its brightness
   */
  field(top, bottom, { x0, x1, st, row = st * 0.82, col, light = () => 0, roll = 7, rough = 0.05, seed = 3 }) {
    const r = rngOf(seed), px = st * this.D * 1.1, g = this.home(), mid = (x0 + x1) / 2;
    g.fillStyle = shade(typeof col === 'string' ? col : col(mid, top(mid) + st * 30, st * 30, 5, 5), 0.24); g.beginPath(); g.moveTo(x0 - st, bottom(x0)); for (let x = x0 - st; x <= x1 + st; x += st) g.lineTo(x, top(x) + row * 0.5); for (let x = x1 + st; x >= x0 - st; x -= st) g.lineTo(x, Math.max(top(x), bottom(x))); g.fill();
    for (let i = 0, x = x0; x < x1 + st; x += st, i++) {
      const y0 = top(x), slope = clamp((top(x + st) - top(x - st)) / (2 * st), -1.6, 1.6), end = bottom(x);
      for (let j = 0, y = y0; y < end + row; j++) {
        const over = Math.min(1, (j + 1) / roll), h = row * (0.42 + 0.58 * Math.sqrt(over));   // the crest rolls away
        const c = typeof col === 'string' ? col : col(x, y, y - y0, i, j);
        const v = 0.5 - 0.1 * slope + 0.14 * (1 - over) * (j ? 1 : 0.2) + light(x, y, y - y0, i) + (r() - 0.5) * rough;
        this.lay('plain', c, v, x, y, st * 1.04, st * 1.04 * slope, 0, h * 1.3, px);
        y += h;
      }
    }
    return this.home();
  }
  disc(cx, cy, rad, col, { st = 4, dome = 0.7, lift = 0, squash = 1 } = {}) {
    const rounds = Math.max(1, Math.round(rad / (st * 0.86))), px = st * this.D * 1.1;
    for (let j = rounds - 1; j >= 0; j--) {
      const q = (j + 0.5) * rad / rounds, n = Math.max(5, Math.round((TAU * q) / st)), w = (TAU * q) / n, h = (rad / rounds) * 1.32;
      for (let i = 0; i < n; i++) {
        const a = ((i + (j % 2) * 0.5) / n) * TAU, cx1 = Math.cos(a), sn = Math.sin(a), tilt = (q / rad) * dome;
        const v = 0.38 + lift + 0.36 * (cx1 * tilt * LIGHT[0] + sn * tilt * LIGHT[1] + Math.sqrt(1 - tilt * tilt) * LIGHT[2]);
        this.lay('knit', typeof col === 'function' ? col(q / rad, a) : col, v, cx + cx1 * q, cy + sn * q * squash, -sn * w * 1.08, cx1 * w * 1.08 * squash, -cx1 * h, -sn * h * squash, px);
      }
    }
    this.home(); return this;
  }
  // a wound ball of yarn: bands of strands crossing over one another, and a loose end
  skein(cx, cy, rad, col, { seed = 1, w = rad * 0.1, tail = true } = {}) {
    const g = this.home(), r = rngOf(seed * 31 + 7);
    const strand = (path, v) => { g.strokeStyle = shade(col, v - 0.3); g.lineWidth = w * 1.2; g.setLineDash([]); g.stroke(path); g.strokeStyle = shade(col, v); g.lineWidth = w * 0.9; g.stroke(path); g.strokeStyle = shade(col, v + 0.17); g.lineWidth = w * 0.4; g.setLineDash([w * 0.55, w * 0.5]); g.stroke(path); g.setLineDash([]); };
    g.save(); g.lineCap = 'butt';
    if (tail) { const p = new Path2D(); p.moveTo(cx + rad * 0.5, cy + rad * 0.86); p.bezierCurveTo(cx + rad * 1.2, cy + rad * 1.1, cx + rad * 1.5, cy + rad * 0.7, cx + rad * 1.9, cy + rad * 0.98); strand(p, 0.5); }
    g.fillStyle = shade(col, 0.3); g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill(); g.clip();
    let turn = r() * 3;
    for (let b = 0; b < 5; b++, turn += 0.9 + r() * 0.7) {
      const from = b ? -0.75 + r() * 0.3 : -1, to = b ? from + 0.75 + r() * 0.35 : 1;
      for (let q = from; q <= to; q += (w * 1.02) / rad) {
        const p = new Path2D(), bow = q * rad; p.ellipse(cx, cy, Math.abs(bow) + 0.01, rad * 1.02, turn, bow > 0 ? -Math.PI / 2 : Math.PI / 2, bow > 0 ? Math.PI / 2 : Math.PI * 1.5);
        strand(p, 0.52 - 0.2 * Math.abs(q) + 0.12 * (-Math.cos(turn) * q));
      }
    }
    const sh = g.createRadialGradient(cx - rad * 0.35, cy - rad * 0.45, rad * 0.1, cx, cy, rad * 1.02); sh.addColorStop(0, 'rgba(255,246,226,0.28)'); sh.addColorStop(0.45, 'rgba(255,246,226,0)'); sh.addColorStop(1, 'rgba(26,12,24,0.5)');
    g.fillStyle = sh; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); g.restore();
    return this;
  }
}
