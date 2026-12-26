// The glass itself. A piece starts as a flat picture in colour: a petal, a carrot, a wing. Furnace.piece() blows it up:
// the outline is inflated into a smooth pillow, and every pixel of that is shaded as glass. The light is absorbed by the
// thickness it crosses, so edges are deep and thin places pale; it gathers on the side away from the sun; the rim darkens
// and then catches the sky; and a window is reflected in the shoulder nearest the light.
//
// The pillow is the solution of a Poisson equation inside the outline (its square root is an exact half-ball for a
// circle), worked out on a coarse grid, since it is smooth; the shading is done at full size. A piece is made once and
// then only laid down, so nothing here runs while the scene plays.

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
export const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const smooth = (a, b, x) => { const u = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return u * u * (3 - 2 * u); };

// the light a piece is made in: its colour, how much there is, how strongly it gathers, how bright the window in the
// highlight is, and how much the glass glows of itself
export const DAYLIGHT = { light: [1, 1, 1], amb: 0.98, gather: 0.75, spec: 1, sky: [0.93, 0.97, 1], glow: 0, frost: 0 };

const GRID = 84;   // the longest side of the coarse grid
const P = new Float32Array((GRID + 6) * (GRID + 6)), IN = new Uint8Array((GRID + 6) * (GRID + 6));

export class Furnace {
  constructor() { this.env = DAYLIGHT; this.scratch = document.createElement('canvas'); this.sx = this.scratch.getContext('2d', { willReadFrequently: true }); this.balls = new Map(); }
  /** New light: the balls kept for stamping were made in the old one. */
  set light(env) { this.env = { ...DAYLIGHT, ...env }; this.balls.clear(); }

  /** A picture w×h units, its origin at (ox, oy), at D pixels to a unit. draw(G) fills it; G.piece and G.ball blow glass. */
  make(w, h, ox, oy, D, draw) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * D)); c.height = Math.max(1, Math.ceil(h * D));
    const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, ox * D, oy * D);
    const G = { g, D, piece: (box, d, o) => this.piece(g, D, box, d, o), ball: (x, y, rx, ry, col, o) => this.ball(g, D, x, y, rx, ry, col, o) };
    draw(G);
    return { c, w, h, ox, oy };
  }

  /**
   * Blows one piece. box is [x0, y0, x1, y1] in units, draw(g) its flat picture.
   * o: solid (0 a hollow bubble .. 1 solid), flat (how much of the pillow's slope is kept), pane (0 for a plain highlight, no window bar), alpha (how much it hides),
   * facet (cut like crystal), deep (how strong the colour is), spec, streak (the ripples in it).
   */
  piece(g, D, box, draw, o = {}) {
    const [x0, y0, x1, y1] = box, w = Math.ceil((x1 - x0) * D) + 4, h = Math.ceil((y1 - y0) * D) + 4, s = this.scratch, c = this.sx;
    if (w < 3 || h < 3) return;
    if (s.width < w || s.height < h) { s.width = Math.max(s.width, w); s.height = Math.max(s.height, h); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w + 2, h + 2); c.save();
    c.setTransform(D, 0, 0, D, 2 - x0 * D, 2 - y0 * D); c.lineCap = c.lineJoin = 'round'; draw(c); c.restore();
    const img = c.getImageData(0, 0, w, h); this.shade(img, w, h, o); c.putImageData(img, 0, 0);
    g.drawImage(s, 0, 0, w, h, x0 - 2 / D, y0 - 2 / D, w / D, h / D);
  }

  shade(img, w, h, { solid = 0.6, flat = 1, alpha = 0.76, facet = 0, pane = 1, deep = 1, spec = 1, streak = 0.5, frost = 1 } = {}) {
    const d = img.data, E = this.env, st = Math.max(1, Math.max(w, h) / GRID), gw = Math.ceil(w / st) + 3, gh = Math.ceil(h / st) + 3;
    // the pillow, on the coarse grid
    let any = false;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = Math.round((i - 1) * st), y = Math.round((j - 1) * st), k = j * gw + i, a = x >= 0 && y >= 0 && x < w && y < h ? d[(y * w + x) * 4 + 3] : 0;
      IN[k] = a > 110 ? 1 : 0; P[k] = IN[k] ? 4 : 0; if (IN[k]) any = true;
    }
    if (!any) return;
    let top = 0;
    for (let n = 0; n < 46; n++) for (let q = 0; q < 2; q++) for (let j = 1; j < gh - 1; j++) for (let i = 1 + ((j + q) & 1); i < gw - 1; i += 2) {
      const k = j * gw + i; if (IN[k]) P[k] += 1.86 * ((P[k - 1] + P[k + 1] + P[k - gw] + P[k + gw] + 4) * 0.25 - P[k]);
    }
    // the coarse outline is stepped: smooth the steps out of the slope
    for (let n = 0; n < 2; n++) { for (let j = 1; j < gh - 1; j++) { let l = P[j * gw]; for (let i = 1; i < gw - 1; i++) { const k = j * gw + i, v = P[k]; P[k] = (l + 2 * v + P[k + 1]) * 0.25; l = v; } } for (let i = 1; i < gw - 1; i++) { let l = P[i]; for (let j = 1; j < gh - 1; j++) { const k = j * gw + i, v = P[k]; P[k] = (l + 2 * v + P[k + gw]) * 0.25; l = v; } } }
    for (let k = gw * gh; k--;) if (P[k] > top) top = P[k];
    const hm = Math.sqrt(top) || 1, [lr, lg, lb] = E.light, [kr, kg, kb] = E.sky, inv = 1 / st, sp = spec * E.spec, fr = E.frost * frost;
    for (let y = 0; y < h; y++) {
      const v = y * inv + 1, j = v | 0, fy = v - j;
      for (let x = 0; x < w; x++) {
        const m = (y * w + x) * 4, a = d[m + 3]; if (!a) continue;
        const u = x * inv + 1, i = u | 0, fx = u - i, k = j * gw + i;
        const p00 = P[k], p10 = P[k + 1], p01 = P[k + gw], p11 = P[k + gw + 1];
        const p = (p00 * (1 - fx) + p10 * fx) * (1 - fy) + (p01 * (1 - fx) + p11 * fx) * fy, H = Math.sqrt(p > 0 ? p : 0);
        // the slope, from the four corners' own slopes, so it does not break at the grid's lines
        const g0 = P[k + 1] - P[k - 1], g1 = P[k + 2] - P[k], g2 = P[k + gw + 1] - P[k + gw - 1], g3 = P[k + gw + 2] - P[k + gw];
        const s0 = P[k + gw] - P[k - gw || 0], s1 = P[k + 1 + gw] - P[k + 1 - gw], s2 = P[k + 2 * gw] - P[k], s3 = P[k + 1 + 2 * gw] - P[k + 1];
        let nx = -((g0 * (1 - fx) + g1 * fx) * (1 - fy) + (g2 * (1 - fx) + g3 * fx) * fy) * 0.5 * flat, ny = -((s0 * (1 - fx) + s1 * fx) * (1 - fy) + (s2 * (1 - fx) + s3 * fx) * fy) * 0.5 * flat, nz = 2 * H + 0.25;
        if (!(nx === nx) || !(ny === ny)) { nx = ny = 0; }
        let l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
        if (facet) { const t = Math.round(Math.atan2(ny, nx) / facet + (nz < 0.75 ? 0.5 : 0)) * facet - (nz < 0.75 ? facet / 2 : 0), R = nz > 0.93 ? 0.12 : nz > 0.75 ? 0.5 : nz > 0.45 ? 0.76 : 0.95; nx = nx * 0.25 + Math.cos(t) * R * 0.75; ny = ny * 0.25 + Math.sin(t) * R * 0.75; nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)); }
        const rim = 1 - nz, side = nx * 0.55 + ny * 0.83;   // the light comes from the upper left, and gathers lower right
        // how much glass the light crosses, and what is left of it
        const thick = deep * (solid * (0.75 + 0.75 * H / hm) + (1 - solid) * (0.72 + 1.3 * rim * rim) + 0.75 * smooth(0.4, 0.85, rim));
        const wave = streak * (Math.sin(nx * 9 + ny * 5 + H * 0.3) * 0.5 + Math.sin(ny * 13 - nx * 7) * 0.5) * (0.25 + rim);
        const edge = smooth(0.52, 0.86, rim) * (1 - 0.6 * smooth(0.88, 0.99, rim));
        const gath = smooth(-0.1, 0.75, side) * (1 - smooth(0.62, 0.95, rim));
        const L = (E.amb + E.gather * gath + wave * 0.28 + E.gather * 0.75 * smooth(0.6, 0.78, side) * (1 - smooth(0.8, 0.94, side)) - 0.2 * smooth(0.1, 0.8, -side) + E.glow * nz * nz) * (1 - 0.2 * edge);
        let r = d[m] / 255, gr = d[m + 1] / 255, b = d[m + 2] / 255;
        r = Math.pow(r + 0.012, thick) * L * lr; gr = Math.pow(gr + 0.012, thick) * L * lg; b = Math.pow(b + 0.012, thick) * L * lb;
        // the window in the shoulder, a softer one low on the far side, and the sky along the rim
        const rx = 2 * nz * nx, ry = 2 * nz * ny, wx = Math.abs(rx + 0.62 - (ry + 0.72) * 0.16), wy = Math.abs(ry + 0.72);
        let S = (1 - smooth(0.17, 0.215, wx)) * (1 - smooth(0.2, 0.25, wy)) * (pane ? 0.35 + 0.65 * smooth(0.012, 0.03, Math.abs(wx - 0.02)) : 0.8) * 0.95;
        S += (1 - smooth(0.05, 0.13, Math.abs(rx - 0.78))) * (1 - smooth(0.3, 0.6, Math.abs(ry - 0.15))) * 0.3;
        S = S * sp + smooth(0.86, 0.99, rim) * 0.3;
        let ice = 0; if (fr && ny < -0.15) ice = fr * smooth(0.15, 0.62, -ny + ((x * 7919 + y * 104729) % 97) / 700) * 0.85;
        S = S > 1 ? 1 : S; S = S + ice * (1 - S);
        const A = alpha + (1 - alpha) * (S > rim * 0.7 ? S : rim * 0.7);
        d[m] = (r + (kr - r) * S) * 255; d[m + 1] = (gr + (kg - gr) * S) * 255; d[m + 2] = (b + (kb - b) * S) * 255; d[m + 3] = a * (A > 1 ? 1 : A);
      }
    }
  }

  /** A bead of glass: seeds, kernels, berries. Made once for each colour and size, then stamped. */
  ball(g, D, x, y, rx, ry, col, o = {}) {
    const q = Math.max(3, Math.round(Math.max(rx, ry) * D)), key = [col, q, Math.round(ry / rx * 12), o.solid, o.alpha, o.deep, o.box].join();
    let c = this.balls.get(key);
    if (!c) {
      const k = q / Math.max(rx, ry), W = Math.ceil(rx * k * 2) + 2, H = Math.ceil(ry * k * 2) + 2; c = document.createElement('canvas'); c.width = W; c.height = H;
      this.piece(c.getContext('2d'), 1, [0, 0, W, H], s => { s.fillStyle = col; s.beginPath(); if (o.box) s.roundRect(1, 1, W - 2, H - 2, Math.min(W, H) * o.box); else s.ellipse(W / 2, H / 2, W / 2 - 1, H / 2 - 1, 0, 0, TAU); s.fill(); }, { streak: 0.2, ...o });
      this.balls.set(key, c);
    }
    if (o.turn) { g.save(); g.translate(x, y); g.rotate(o.turn); g.drawImage(c, -rx, -ry, rx * 2, ry * 2); g.restore(); } else g.drawImage(c, x - rx, y - ry, rx * 2, ry * 2);
  }
}

/** A glass rod along a curve, drawn live: a deep edge, the colour, light gathered down one side and a thin bright line. */
export function rod(g, path, w, c, a = 1) {
  g.lineCap = 'round'; g.globalAlpha = 0.9 * a;
  g.strokeStyle = c.deep; g.lineWidth = w; g.stroke(path);
  g.strokeStyle = c.mid; g.lineWidth = w * 0.68; g.stroke(path);
  g.save(); g.translate(w * 0.13, 0); g.strokeStyle = c.pale; g.lineWidth = w * 0.26; g.stroke(path); g.restore();
  g.save(); g.translate(-w * 0.2, 0); g.globalAlpha = 0.85 * a; g.strokeStyle = c.shine; g.lineWidth = Math.max(0.5, w * 0.12); g.stroke(path); g.restore();
  g.globalAlpha = 1;
}
