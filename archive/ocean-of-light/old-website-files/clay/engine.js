// Clay village: a little village modelled in plasticine. Every piece is pressed out of clay and lit like it: soft
// rounded edges, a gloss where the light catches, fingerprints and the odd thumb-press. Three hills roll one behind
// another; a windmill turns on the far one; cottages with clay roofs and chimneys sit on the middle one among round
// trees and pines; a path winds up the near one, where sheep graze among clay flowers. The clay sun hangs in a clay
// sky, or at night a clay moon in its phase among star beads, and the cottage windows glow. Clouds drift by as clay
// puffs; rain falls as glossy blue beads, snow as white balls (and lies on the hills and roofs in winter), fog is a
// haze, storms bring a flash. The seasons repaint the trees and hills and flowers. Click a sheep and it hops and
// bleats; click a cottage and its chimney puffs; click the windmill and it spins up.
//
// Drawn on a plain 2D canvas. Each piece is drawn flat, then "inflated": its outline blurred into a height field, read
// back as a surface and lit from the upper left, with a fingerprint texture pressed into it. The still village is
// sculpted once per hour, weather, season and size; the sails, smoke, sheep, clouds and weather move over it.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the hour: sky top and bottom, the key light's colour and strength, the ambient light, the sun or moon
const HOUR = {
  dawn: { sky: ['#f3b9b6', '#ffe1c2'], light: '#ffd8b8', key: 0.8, amb: '#c4b2d0', sun: '#ffc27a' },
  day: { sky: ['#86c8f0', '#d4efff'], light: '#fff7ea', key: 0.9, amb: '#b4cbe0', sun: '#ffd25e' },
  dusk: { sky: ['#dc8478', '#ffcf8f'], light: '#ffcb9c', key: 0.88, amb: '#b7a6cc', sun: '#ff9a52' },
  night: { sky: ['#1a2246', '#384774'], light: '#b3c4ee', key: 0.5, amb: '#46548a', sun: '#f3ecd6', night: true },
};
const WX = {
  clear: { clouds: 3, dim: 0, cloud: '#ffffff' }, cloudy: { clouds: 7, dim: 0.12, cloud: '#eef0f3' }, fog: { clouds: 2, dim: 0.15, cloud: '#e9ecef', fog: 0.5 },
  haze: { clouds: 2, dim: 0.08, cloud: '#f6eee2', fog: 0.25 }, dust: { clouds: 2, dim: 0.15, cloud: '#ead7bd', fog: 0.3, dust: 1 },
  rain: { clouds: 8, dim: 0.28, cloud: '#c3c8d0', rain: 1 }, snow: { clouds: 6, dim: 0.12, cloud: '#f2f4f7', snow: 1 }, storm: { clouds: 9, dim: 0.42, cloud: '#9aa0ab', rain: 1.6 },
};
// the season: the hills near to far, the trees' crowns, the flowers
const SEASON = {
  winter: { hills: ['#eef1f4', '#dfe6ec', '#cfd9e3'], crown: null, flowers: [], snow: true },
  cool: { hills: ['#7fb06a', '#93bd7e', '#a9c99a'], crown: '#4f9a52', flowers: ['#f5c242', '#f08a2e'] },
  plum: { hills: ['#86b56c', '#9cc285', '#b2cd9f'], crown: '#e48ab0', flowers: ['#ffffff', '#f2c4d8'] },
  sakura: { hills: ['#7cbf63', '#94c97e', '#acd49b'], crown: '#f7b4cc', flowers: ['#ffffff', '#f7b4cc', '#f5d94a'] },
  spring: { hills: ['#8cbd62', '#a3c77b', '#b8d297'], crown: '#ef6b3a', flowers: ['#f5d94a', '#ef6b3a'] },
  summer: { hills: ['#5fb04f', '#7cbd62', '#9bcb85'], crown: '#3f9a45', flowers: ['#ffffff', '#f5d94a', '#e85d75'] },
  hot: { hills: ['#b8b45a', '#c6bf72', '#d2ca8c'], crown: '#7a9a3a', flowers: ['#f2a93b'] },
  monsoon: { hills: ['#3f9a4e', '#58a861', '#78b97c'], crown: '#2f8a45', flowers: ['#e85d75', '#ffffff'] },
  autumn: { hills: ['#a8b45a', '#bcbd72', '#cdc78e'], crown: '#e0742e', flowers: ['#f2a93b', '#c94a2e'] },
  postmonsoon: { hills: ['#6cb55a', '#86c070', '#a1cc8d'], crown: '#4aa04f', flowers: ['#ffffff', '#f5d94a'] },
};
const WALLS = ['#f3e4c8', '#f4d58a', '#b5d6e6', '#f3c0b6', '#e8e0f2'];
const ROOFS = ['#d4573f', '#4f7fb5', '#b0673d', '#3f8f86', '#c9a03a'];

export class ClayVillage {
  static supported() { try { return !!document.createElement('canvas').getContext('2d', { willReadFrequently: true }); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.2e6; this.slow = 0; this.flashV = 0;
    this.seed = (Date.now() & 0xffff) + 71; this.r = rngOf(this.seed);
    this.spin = 0; this.spinV = 0.6; this.smoke = []; this.drops = [];
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) addEventListener('pointerdown', this.onDown, { passive: true });
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k; this.u = h / 1000;
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), Math.round((this.look.u ?? 0.5) * 20)].join();
    const before = key();
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    if (!this.raf) this.render();
  }

  /* ---------- clay ---------- */

  // the fingerprint texture pressed into every piece: fine ridges and soft lumps, as heights in a tile
  bumps() {
    if (this._bumps) return this._bumps;
    const N = 256, out = new Float32Array(N * N), r = rngOf(29);
    const grid = (n, amp) => { const g = Array.from({ length: n * n }, () => r() - 0.5); return (x, y) => { const fx = x / N * n, fy = y / N * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), at = (i, j) => g[((j % n + n) % n) * n + ((i % n + n) % n)]; return amp * ((at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy); }; };
    const lumps = grid(8, 1), fine = grid(40, 0.35);
    const prints = Array.from({ length: 6 }, () => [r() * N, r() * N, 18 + r() * 30]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = lumps(x, y) + fine(x, y);
      for (const [px, py, pr] of prints) {   // whorls of a fingertip
        let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy);
        const d = Math.hypot(dx, dy * 1.3);
        if (d < pr) v += Math.sin(d * 0.9) * 0.18 * (1 - d / pr);
      }
      out[y * N + x] = v;
    }
    return (this._bumps = { N, v: out });
  }

  /**
   * A piece of clay: draw() fills its shape (CSS px, origin at the top left of a w×h box); it comes back inflated and
   * lit, as a canvas with a margin of `pad` round the box. round: how soft its edges are (CSS px).
   */
  sculpt(w, h, draw, col, round, { gloss = 0.35, press = 1, flat = false, glow = false, emit = 0 } = {}) {
    const k = this.k, pad = Math.ceil(round * 0.6 + 2), cw = Math.max(2, Math.ceil((w + pad * 2) * k)), ch = Math.max(2, Math.ceil((h + pad * 2) * k));
    const mask = document.createElement('canvas'); mask.width = cw; mask.height = ch;
    const mg = mask.getContext('2d', { willReadFrequently: true }); mg.setTransform(k, 0, 0, k, pad * k, pad * k); mg.fillStyle = '#fff'; mg.strokeStyle = '#fff'; draw(mg);
    const out = document.createElement('canvas'); out.width = cw; out.height = ch;
    const og = out.getContext('2d');
    if (glow) { og.drawImage(mask, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = col; og.fillRect(0, 0, cw, ch); return { c: out, pad, w, h }; }
    const soft = document.createElement('canvas'); soft.width = cw; soft.height = ch;
    const sg = soft.getContext('2d', { willReadFrequently: true }); sg.filter = `blur(${Math.max(1, round * k * 0.5).toFixed(1)}px)`; sg.drawImage(mask, 0, 0);
    const A = mg.getImageData(0, 0, cw, ch).data, B = sg.getImageData(0, 0, cw, ch).data;
    const hgt = new Float32Array(cw * ch), bump = this.bumps(), N = bump.N, bscale = 1.6 / k, amp = 0.025 * press;
    for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i++) {
      if (!A[i * 4 + 3]) continue;
      const b = B[i * 4 + 3] / 255;
      hgt[i] = (flat ? 1 : Math.sqrt(clamp((b - 0.5) * 2, 0, 1))) + amp * bump.v[(((y * bscale) | 0) % N) * N + (((x * bscale) | 0) % N)];
    }
    const L = this.light, img = og.createImageData(cw, ch), D = img.data, base = hex(col), hs = round * k * 0.75;
    const lx = -0.45, ly = -0.68, lz = 0.58, ln = Math.hypot(lx, ly, lz), Lx = lx / ln, Ly = ly / ln, Lz = lz / ln;
    const hx = Lx, hy = Ly, hz = Lz + 1, hn = Math.hypot(hx, hy, hz), Hx = hx / hn, Hy = hy / hn, Hz = hz / hn;
    for (let y = 1, i; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) {
      i = y * cw + x;
      const a = A[i * 4 + 3];
      if (!a) continue;
      const dx = (hgt[i + 1] - hgt[i - 1]) * hs * 0.5, dy = (hgt[i + cw] - hgt[i - cw]) * hs * 0.5;
      const nl = Math.hypot(dx, dy, 1), nx = -dx / nl, ny = -dy / nl, nz = 1 / nl;
      const diff = Math.max(0, nx * Lx + ny * Ly + nz * Lz), spec = Math.max(0, nx * Hx + ny * Hy + nz * Hz) ** 28 * gloss;
      const ao = 0.72 + 0.28 * Math.min(1, hgt[i]);
      for (let c = 0; c < 3; c++) D[i * 4 + c] = clamp(base[c] * ((L.amb[c] * 0.55 + L.key[c] * diff * 0.95) * ao * (1 - emit) + emit * (0.85 + 0.25 * diff)) + 255 * spec * L.key[c], 0, 255);
      D[i * 4 + 3] = a;
    }
    og.putImageData(img, 0, 0);
    return { c: out, pad, w, h };
  }

  // a sculpted piece laid down with a soft shadow under it
  place(g, piece, x, y, shadow = 1) {
    const k = this.k;
    g.save();
    if (shadow) { g.shadowColor = `rgba(30,20,40,${0.28 * shadow * (this.pal.night ? 0.6 : 1)})`; g.shadowBlur = 10 * this.u * k; g.shadowOffsetX = 3 * this.u * k; g.shadowOffsetY = 6 * this.u * k; }
    g.drawImage(piece.c, x - piece.pad, y - piece.pad, piece.c.width / k, piece.c.height / k);
    g.restore();
  }

  /* ---------- the village ---------- */

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night;
    const S = SEASON[this.look.season] || SEASON.summer, snowy = S.snow || X.snow;
    const dim = c => mixHex(c, night ? '#1c2240' : '#8f96a3', X.dim);
    this.pal = { ...H0, X, night, S, snowy, sky: H0.sky.map(dim) };
    const unit = c => hex(c).map(v => v / 255);
    this.light = { key: unit(H0.light).map(v => v * H0.key * (1 - X.dim * 0.6)), amb: unit(H0.amb) };
    const r = rngOf(this.seed + 1), W = this.W, H = this.H, u = this.u;
    // the land: three hills, the far one highest
    this.hills = [0.55, 0.65, 0.79].map((base, i) => ({ base: base * H, waves: [0, 1].map(j => [(1 + r() * 1.4) * (j + 1) * TAU / W, r() * TAU, (0.03 - i * 0.006) * H / (j + 1)]) }));
    const cottages = [], spots = [0.11, 0.2, 0.28, 0.73, 0.81, 0.9].filter(() => r() < 0.85);
    for (const x of spots) cottages.push({ x: x * W, wall: WALLS[r() * WALLS.length | 0], roof: ROOFS[r() * ROOFS.length | 0], w: (90 + r() * 40) * u, h: (70 + r() * 25) * u, chimney: r() < 0.8, flip: r() < 0.5, lit: r() < 0.75 });
    this.cottages = cottages;
    this.trees = [];
    for (let i = 0; i < 9; i++) { const x = r() * W; if (Math.abs(x - W / 2) < W * 0.2) continue; this.trees.push({ x, pine: r() < 0.35, s: 0.8 + r() * 0.5, hill: r() < 0.5 ? 0 : 1 }); }
    this.mill = { x: W * (W / H > 1.2 ? 0.055 : 0.07) };
    this.sheep = [0.36, 0.47, 0.6].filter(() => r() < 0.9).map(x => ({ x: x * W, flip: r() < 0.5, ph: r() * TAU, hop: 0, hv: 0, nod: 0, next: 2 + r() * 5 }));
    this.paint();
    this.sprites();
    this.drops = []; this.smoke = [];
    if (!this.raf) this.render();
  }

  hillY(i, x) { const h = this.hills[i]; let y = h.base; for (const [f, ph, a] of h.waves) y -= Math.sin(x * f + ph) * a; return y; }

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H;
    if (time === 'dawn') return [W * (0.74 + 0.06 * u), H * (0.42 - 0.18 * u), H * 0.06];
    if (time === 'dusk') return [W * (0.72 + 0.06 * u), H * (0.24 + 0.2 * u), H * 0.065];
    return [W * (0.68 + 0.18 * u), H * (0.2 - 0.06 * Math.sin(Math.PI * u)), H * (time === 'night' ? 0.05 : 0.058)];
  }

  // the still village, sculpted once
  paint() {
    const W = this.W, H = this.H, k = this.k, u = this.u, P = this.pal, S = P.S, X = P.X, r = rngOf(this.seed + 9);
    const c = this.back || (this.back = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    // the sky: a sheet of clay smoothed with a thumb, lighter toward the hills
    const sky = g.createLinearGradient(0, 0, 0, H * 0.7); sky.addColorStop(0, P.sky[0]); sky.addColorStop(1, P.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.5; g.drawImage(this.smudge(), 0, 0, W, H); g.globalAlpha = 1;
    if (P.night) { g.fillStyle = '#fff6d8'; for (let i = 0; i < 70; i++) { const x = r() * W, y = r() ** 1.4 * H * 0.5, s = (1 + r() * 2) * u; g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    // the sun or moon, a ball of clay with a glow behind it
    const [sx, sy, R] = this.sunAt(), show = P.night ? 0.9 : Math.max(0, 1 - X.dim * 2.4);
    if (show > 0.05) {
      const glow = g.createRadialGradient(sx, sy, R, sx, sy, R * 3.5); glow.addColorStop(0, rgba(P.sun, 0.35 * show)); glow.addColorStop(1, rgba(P.sun, 0));
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      const moon = P.night ? this.look.moon || { lit: 1, waxing: true } : null;
      const ball = this.sculpt(R * 2, R * 2, gg => {
        if (moon && moon.lit < 0.97) {   // the moon's lit part only, a clay crescent or gibbous
          const right = moon.waxing !== !!this.look.south, tx = (1 - 2 * moon.lit) * R;
          gg.beginPath();
          if (right) { gg.arc(R, R, R, -Math.PI / 2, Math.PI / 2); gg.ellipse(R, R, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
          else { gg.arc(R, R, R, Math.PI / 2, -Math.PI / 2); gg.ellipse(R, R, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
          gg.fill();
        } else { gg.beginPath(); gg.arc(R, R, R, 0, TAU); gg.fill(); }
      }, P.sun, R * 0.8, { gloss: 0.15, press: 1.3, emit: P.night ? 0.55 : 0.75 });
      g.globalAlpha = show; this.place(g, ball, sx - R, sy - R, 0.4); g.globalAlpha = 1;
    }
    // far hill, the windmill's tower, the middle hill with the cottages and trees, the near hill with the path
    const hill = (i, col) => {
      const top = Math.min(...Array.from({ length: 33 }, (_, j) => this.hillY(i, j * W / 32))) - 4;
      const piece = this.sculpt(W + 40, H - top + 40, gg => {
        gg.beginPath(); gg.moveTo(0, H - top + 40);
        for (let x = 0; x <= W + 40; x += 10) gg.lineTo(x, this.hillY(i, x - 20) - top);
        gg.lineTo(W + 40, H - top + 40); gg.closePath(); gg.fill();
      }, col, H * 0.07, { gloss: 0.18, press: 0.45 });
      this.place(g, piece, -20, top, 0.8);
      if (P.snowy && !S.snow) {   // snow on a green hill: a white blanket along its top
        const cap = this.sculpt(W + 40, H * 0.05, gg => { gg.beginPath(); for (let x = 0; x <= W + 40; x += 10) gg.lineTo(x, this.hillY(i, x - 20) - top); for (let x = W + 40; x >= 0; x -= 10) gg.lineTo(x, this.hillY(i, x - 20) - top + H * 0.018 + Math.sin(x * 0.05) * H * 0.004); gg.closePath(); gg.fill(); }, '#f4f6f8', H * 0.012, { gloss: 0.3 });
        this.place(g, cap, -20, top - 2, 0.3);
      }
    };
    hill(0, S.hills[2]);
    this.drawMillTower(g);
    for (const t of this.trees.filter(t => t.hill === 0)) this.drawTree(g, t, this.hillY(0, t.x) + 6 * u, 0.75);
    hill(1, S.hills[1]);
    for (const t of this.trees.filter(t => t.hill === 1)) this.drawTree(g, t, this.hillY(1, t.x) + 8 * u, 0.95);
    this.windows = [];
    for (const h of this.cottages) this.drawCottage(g, h);
    hill(2, S.hills[0]);
    // the path: from the bottom up toward the cottages on the right
    const path = this.sculpt(W * 0.4, H * 0.24, gg => { gg.lineWidth = H * 0.05; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(W * 0.12, H * 0.25); gg.bezierCurveTo(W * 0.02, H * 0.15, W * 0.36, H * 0.12, W * 0.3, H * 0.01); gg.lineWidth = H * 0.03; gg.stroke(); }, P.snowy ? '#f2f2f0' : '#e6cf9e', H * 0.012, { gloss: 0.15, flat: true });
    this.place(g, path, W * 0.4, this.hillY(2, W * 0.6) - H * 0.005, 0.25);
    // flowers on the near hill, little beads of clay
    if (S.flowers.length && !P.snowy) {
      const beads = S.flowers.map(col => this.sculpt(12 * u, 12 * u, gg => { gg.beginPath(); gg.arc(6 * u, 6 * u, 6 * u, 0, TAU); gg.fill(); }, col, 5 * u, { gloss: 0.6 }));
      for (let i = 0; i < 60; i++) { const x = r() * W; if (Math.abs(x - W * 0.47) < W * 0.08) continue; const y = this.hillY(2, x) + H * (0.02 + r() * 0.16); this.place(g, beads[i % beads.length], x, y, 0.3); }
    }
    if (X.fog) { const f = g.createLinearGradient(0, H * 0.35, 0, H); f.addColorStop(0, rgba(P.sky[1], 0)); f.addColorStop(0.45, rgba(P.sky[1], X.fog * 0.8)); f.addColorStop(1, rgba(P.sky[1], X.fog * 0.4)); g.fillStyle = f; g.fillRect(0, 0, W, H); }
  }

  // a soft smear texture, as of a thumb drawn across clay
  smudge() {
    if (this._smudge) return this._smudge;
    const c = document.createElement('canvas'), N = 160; c.width = N; c.height = Math.round(N * 0.56);
    const g = c.getContext('2d'), img = g.createImageData(c.width, c.height), b = this.bumps();
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i++) {
      const v = b.v[(y * 3 % b.N) * b.N + (x * 3 % b.N)], s = clamp(128 + v * 140, 0, 255);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = s; img.data[i * 4 + 3] = 40;
    }
    g.putImageData(img, 0, 0);
    return (this._smudge = c);
  }

  drawMillTower(g) {
    const u = this.u, H = this.H, x = this.mill.x, base = this.hillY(0, x) + 8 * u, th = H * 0.21, bw = 64 * u, tw = 40 * u;
    const tower = this.sculpt(bw, th, gg => { gg.beginPath(); gg.moveTo((bw - tw) / 2, 0); gg.lineTo((bw + tw) / 2, 0); gg.lineTo(bw, th); gg.lineTo(0, th); gg.closePath(); gg.fill(); }, this.pal.snowy ? '#f1ece2' : '#efe2cc', 14 * u, { gloss: 0.3 });
    this.place(g, tower, x - bw / 2, base - th);
    const cap = this.sculpt(tw * 1.3, tw * 0.8, gg => { gg.beginPath(); gg.ellipse(tw * 0.65, tw * 0.8, tw * 0.65, tw * 0.8, 0, Math.PI, 0); gg.fill(); }, '#c9503c', 12 * u, { gloss: 0.45 });
    this.place(g, cap, x - tw * 0.65, base - th - tw * 0.62);
    const door = this.sculpt(16 * u, 24 * u, gg => { gg.beginPath(); gg.roundRect ? gg.roundRect(0, 0, 16 * u, 24 * u, [8 * u, 8 * u, 1, 1]) : gg.rect(0, 0, 16 * u, 24 * u); gg.fill(); }, '#8a5a3a', 4 * u);
    this.place(g, door, x - 8 * u, base - 24 * u, 0.4);
    this.mill.hub = [x, base - th - tw * 0.1];
  }

  drawTree(g, t, base, size) {
    const u = this.u * t.s * size, P = this.pal, crown = P.S.crown;
    const trunk = this.sculpt(12 * u, 46 * u, gg => { gg.fillRect(0, 0, 12 * u, 46 * u); }, '#8b5e3c', 5 * u, { gloss: 0.15 });
    if (t.pine) {
      const col = P.snowy ? '#e9eef2' : '#2f7a4f';
      this.place(g, trunk, t.x - 6 * u, base - 30 * u);
      const pine = this.sculpt(64 * u, 100 * u, gg => { for (let i = 0; i < 3; i++) { const y = i * 26 * u, w = (34 + i * 14) * u; gg.beginPath(); gg.moveTo(32 * u, y); gg.lineTo(32 * u + w / 2, y + 44 * u); gg.lineTo(32 * u - w / 2, y + 44 * u); gg.closePath(); gg.fill(); } }, col, 9 * u, { gloss: 0.25 });
      this.place(g, pine, t.x - 32 * u, base - 118 * u);
      return;
    }
    this.place(g, trunk, t.x - 6 * u, base - 46 * u);
    if (!crown) {   // winter: bare, with snow on top if it is snowing
      if (P.snowy) { const snow = this.sculpt(52 * u, 40 * u, gg => { gg.beginPath(); gg.arc(26 * u, 22 * u, 20 * u, 0, TAU); gg.arc(12 * u, 26 * u, 12 * u, 0, TAU); gg.arc(40 * u, 26 * u, 12 * u, 0, TAU); gg.fill(); }, '#f2f5f8', 12 * u, { gloss: 0.3 }); this.place(g, snow, t.x - 26 * u, base - 82 * u); }
      return;
    }
    const ball = this.sculpt(78 * u, 66 * u, gg => { gg.beginPath(); for (const [x, y, rr] of [[39, 30, 28], [20, 40, 20], [58, 40, 20], [39, 46, 22]]) { gg.moveTo((x + rr) * u, y * u); gg.arc(x * u, y * u, rr * u, 0, TAU); } gg.fill(); }, crown, 18 * u, { gloss: 0.3, press: 1.4 });
    this.place(g, ball, t.x - 39 * u, base - 104 * u);
  }

  drawCottage(g, h) {
    const u = this.u, P = this.pal, base = this.hillY(1, h.x) + 10 * u, w = h.w, hh = h.h, x0 = h.x - w / 2, top = base - hh;
    const wall = this.sculpt(w, hh, gg => { if (gg.roundRect) { gg.beginPath(); gg.roundRect(0, 0, w, hh, 6 * u); gg.fill(); } else gg.fillRect(0, 0, w, hh); }, h.wall, 12 * u, { gloss: 0.2 });
    this.place(g, wall, x0, top);
    // windows and a door, pressed in; the windows glow at night
    const win = [[x0 + w * 0.18, top + hh * 0.28], [x0 + w * 0.58, top + hh * 0.28]], ws = 20 * u, door = h.flip ? x0 + w * 0.12 : x0 + w * 0.62;
    const glowing = P.night && h.lit;
    for (const [wx, wy] of h.flip ? [win[1]] : [win[0]]) {
      const pane = this.sculpt(ws, ws, gg => { if (gg.roundRect) { gg.beginPath(); gg.roundRect(0, 0, ws, ws, 4 * u); gg.fill(); } else gg.fillRect(0, 0, ws, ws); }, glowing ? '#ffd56a' : '#86aac6', 4 * u, { gloss: 0.8, glow: glowing });
      this.place(g, pane, wx, wy, glowing ? 0 : 0.4);
      if (glowing) this.windows.push([wx + ws / 2, wy + ws / 2, ws]);
      const bar = this.sculpt(ws, ws, gg => { gg.fillRect(ws / 2 - 1.6 * u, 0, 3.2 * u, ws); gg.fillRect(0, ws / 2 - 1.6 * u, ws, 3.2 * u); }, '#f6f1e6', 1.8 * u, { gloss: 0.3 });
      this.place(g, bar, wx, wy, 0.2);
    }
    const dw = w * 0.24, dh = hh * 0.55;
    const doorP = this.sculpt(dw, dh, gg => { gg.beginPath(); if (gg.roundRect) gg.roundRect(0, 0, dw, dh, [dw / 2, dw / 2, 2, 2]); else gg.rect(0, 0, dw, dh); gg.fill(); }, '#9a5f3a', 6 * u, { gloss: 0.25 });
    this.place(g, doorP, door, base - dh, 0.35);
    // the roof, overhanging, and the chimney behind it
    const rw = w * 1.22, rh = hh * 0.72;
    if (h.chimney) {
      const cx = h.flip ? x0 + w * 0.22 : x0 + w * 0.7, cw = 16 * u, chh = rh * 0.9;
      const chim = this.sculpt(cw, chh, gg => gg.fillRect(0, 0, cw, chh), '#b5735a', 4 * u, { gloss: 0.2 });
      this.place(g, chim, cx, top - chh * 1.05);
      h.smokeAt = [cx + cw / 2, top - chh * 1.05];
    }
    const roof = this.sculpt(rw, rh, gg => { gg.beginPath(); gg.moveTo(rw * 0.5, 0); gg.lineTo(rw, rh); gg.lineTo(0, rh); gg.closePath(); gg.fill(); }, P.snowy ? '#f2f5f8' : h.roof, 12 * u, { gloss: 0.35 });
    this.place(g, roof, h.x - rw / 2, top - rh + 6 * u);
    h.box = [x0 - 10 * u, top - rh, w + 20 * u, hh + rh];
  }

  // the moving pieces, sculpted once each
  sprites() {
    const u = this.u, P = this.pal, r = rngOf(this.seed + 17), W = this.W, H = this.H;
    this.cloudsP = Array.from({ length: P.X.clouds }, () => {
      const s = (0.7 + r() * 0.6) * u, w = 190 * s, h = 90 * s;
      const piece = this.sculpt(w, h, gg => { gg.beginPath(); for (const [x, y, rr] of [[50, 58, 30], [88, 42, 40], [130, 54, 32], [160, 66, 22], [100, 68, 28]]) { gg.moveTo((x + rr) * s, y * s); gg.arc(x * s, y * s, rr * s, 0, TAU); } gg.fill(); }, P.night ? mixHex(P.X.cloud, '#4a5684', 0.55) : P.X.cloud, 26 * s, { gloss: 0.2, press: 0.9, emit: P.night ? 0 : 0.2 });
      return { piece, x: r() * W, y: H * (0.06 + r() * 0.24), v: -(5 + r() * 7) * u, w };
    });
    const sw = 150 * u;
    this.sails = this.sculpt(sw, sw, gg => {
      gg.save(); gg.translate(sw / 2, sw / 2);
      for (let i = 0; i < 4; i++) { gg.rotate(Math.PI / 2); gg.fillRect(-4 * u, -sw * 0.48, 8 * u, sw * 0.42); gg.fillRect(4 * u, -sw * 0.47, 22 * u, sw * 0.33); }
      gg.beginPath(); gg.arc(0, 0, 9 * u, 0, TAU); gg.fill(); gg.restore();
    }, P.snowy ? '#f0ece4' : '#f3e8d4', 5 * u, { gloss: 0.35 });
    this.puff = this.sculpt(28 * u, 28 * u, gg => { gg.beginPath(); gg.arc(14 * u, 14 * u, 14 * u, 0, TAU); gg.fill(); }, P.night ? '#8d93a8' : '#dcd9d4', 12 * u, { gloss: 0.15 });
    this.bead = this.sculpt(9 * u, 13 * u, gg => { gg.beginPath(); gg.moveTo(4.5 * u, 0); gg.quadraticCurveTo(9 * u, 8 * u, 4.5 * u, 13 * u); gg.quadraticCurveTo(0, 8 * u, 4.5 * u, 0); gg.fill(); }, '#7fbfee', 4 * u, { gloss: 0.9 });
    this.ball = this.sculpt(10 * u, 10 * u, gg => { gg.beginPath(); gg.arc(5 * u, 5 * u, 5 * u, 0, TAU); gg.fill(); }, '#ffffff', 4 * u, { gloss: 0.4 });
    // a sheep: a woolly body of lumps, a dark head on its own so it can graze, four little legs
    this.sheepBody = this.sculpt(84 * u, 58 * u, gg => { gg.beginPath(); for (const [x, y, rr] of [[22, 28, 16], [40, 20, 18], [58, 24, 16], [66, 36, 14], [44, 38, 18], [24, 40, 13]]) { gg.moveTo((x + rr) * u, y * u); gg.arc(x * u, y * u, rr * u, 0, TAU); } gg.fill(); }, '#f6f2ea', 9 * u, { gloss: 0.25, press: 2 });
    this.sheepHead = this.sculpt(30 * u, 26 * u, gg => { gg.beginPath(); gg.ellipse(14 * u, 14 * u, 13 * u, 10 * u, 0.3, 0, TAU); gg.fill(); gg.beginPath(); gg.ellipse(24 * u, 6 * u, 6 * u, 3.5 * u, -0.5, 0, TAU); gg.fill(); }, '#3e3632', 7 * u, { gloss: 0.4 });
    this.sheepLeg = this.sculpt(7 * u, 20 * u, gg => gg.fillRect(0, 0, 7 * u, 20 * u), '#3e3632', 3 * u, { gloss: 0.3 });
    void W;
  }

  /* ---------- living ---------- */

  poke(x, y) {
    const u = this.u;
    for (const s of this.sheep) { const sy = this.hillY(2, s.x) + 30 * u; if (Math.abs(x - s.x) < 50 * u && Math.abs(y - (sy - 30 * u)) < 40 * u) { if (s.hop === 0) s.hv = -this.H * 0.4; this.cue?.('baa', s.x / this.W); return; } }
    for (const h of this.cottages) { const [bx, by, bw, bh] = h.box || [0, 0, 0, 0]; if (x > bx && x < bx + bw && y > by && y < by + bh) { if (h.smokeAt) for (let i = 0; i < 6; i++) this.smoke.push(this.puffAt(h.smokeAt, 1.4, i * 0.12)); this.cue?.('mist', x / this.W); return; } }
    const [mx, my] = this.mill.hub || [0, 0];
    if (Math.hypot(x - mx, y - my) < 90 * u) { this.spinV += 4; this.cue?.('gust', mx / this.W); }
  }

  puffAt([x, y], big = 1, delay = 0) { const r = this.r, u = this.u; return { x, y, vx: (6 + r() * 6) * u, vy: -(16 + r() * 10) * u, age: -delay, life: 3.5 + r() * 2, s: (0.45 + r() * 0.25) * big }; }

  thunder() { this.flashV = 1; for (const s of this.sheep) if (s.hop === 0) s.hv = -this.H * 0.25; }

  step(dt) {
    const t = (this.t += dt), r = this.r, u = this.u, X = this.pal.X, W = this.W, H = this.H;
    this.flashV *= Math.exp(-dt * 5);
    const wind = X.rain ? 1.4 : X.dust ? 1.6 : 1;
    this.spinV += (0.6 * wind - this.spinV) * dt * 0.4; this.spin += this.spinV * dt;
    for (const c of this.cloudsP) { c.x += c.v * dt; if (c.x + c.w < -20) c.x = W + 20; }
    for (const h of this.cottages) if (h.smokeAt && r() < dt * (this.pal.night ? 0.9 : 0.6)) this.smoke.push(this.puffAt(h.smokeAt));
    for (const p of this.smoke) { p.age += dt; if (p.age > 0) { p.x += p.vx * dt * wind; p.y += p.vy * dt; } }
    this.smoke = this.smoke.filter(p => p.age < p.life);
    for (const s of this.sheep) {
      if (s.hv < 0 || s.hop < 0) { s.hv += H * 2 * dt; s.hop += s.hv * dt; if (s.hop >= 0) { s.hop = 0; s.hv = 0; } }
      if ((s.next -= dt) <= 0) { s.next = 3 + r() * 6; s.grazing = !s.grazing; }
      s.nod += ((s.grazing ? 1 : 0) - s.nod) * Math.min(1, dt * 2);
    }
    const want = X.rain ? Math.round(110 * X.rain * W / 1440) : X.snow ? 90 : 0;
    while (this.drops.length < want) this.drops.push({ x: r() * W, y: r() * H, v: (X.rain ? 420 + r() * 160 : 40 + r() * 30) * u, ph: r() * TAU });
    if (this.drops.length > want) this.drops.length = want;
    for (const d of this.drops) { d.y += d.v * dt; if (X.snow) d.x += Math.sin(t + d.ph) * 14 * u * dt; if (d.y > H + 10) { d.y = -10; d.x = r() * W; } }
  }

  /* ---------- drawing ---------- */

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, u = this.u, t = this.t, P = this.pal;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    for (const c of this.cloudsP) this.place(g, c.piece, c.x, c.y + Math.sin(t * 0.3 + c.x * 0.01) * 2 * u, 0.25);
    // the windmill's sails turning on the hub
    if (this.mill.hub) { const [hx, hy] = this.mill.hub, s = this.sails; g.save(); g.translate(hx, hy); g.rotate(this.spin); g.shadowColor = 'rgba(30,20,40,0.22)'; g.shadowBlur = 8 * u * k; g.shadowOffsetY = 5 * u * k; g.drawImage(s.c, -s.w / 2 - s.pad, -s.h / 2 - s.pad, s.c.width / k, s.c.height / k); g.restore(); }
    // chimney smoke, puffs of clay that swell and fade as they rise
    for (const p of this.smoke) {
      if (p.age < 0) continue;
      const q = p.age / p.life, s = p.s * (0.6 + q * 1.4), pc = this.puff;
      g.globalAlpha = Math.min(1, (1 - q) * 1.4) * 0.9;
      g.drawImage(pc.c, p.x - (pc.w / 2 + pc.pad) * s, p.y - (pc.h / 2 + pc.pad) * s, pc.c.width / k * s, pc.c.height / k * s);
    }
    g.globalAlpha = 1;
    // lit windows: a warm glow round each, breathing a little
    if (P.night && this.windows.length) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y, s] of this.windows) { const a = 0.32 + 0.06 * Math.sin(t * 1.3 + x); const gl = g.createRadialGradient(x, y, 0, x, y, s * 2.2); gl.addColorStop(0, `rgba(255,190,90,${a})`); gl.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gl; g.fillRect(x - s * 2.2, y - s * 2.2, s * 4.4, s * 4.4); }
      g.globalCompositeOperation = 'source-over';
    }
    for (const s of this.sheep) this.drawSheep(g, s);
    // rain beads and snow balls
    if (this.drops.length) {
      const piece = P.X.snow ? this.ball : this.bead;
      for (const d of this.drops) g.drawImage(piece.c, d.x - piece.pad, d.y - piece.pad, piece.c.width / k, piece.c.height / k);
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(255,250,235,${this.flashV * 0.4})`; g.fillRect(0, 0, W, H); }
  }

  drawSheep(g, s) {
    const u = this.u, k = this.k, base = this.hillY(2, s.x) + 32 * u + s.hop, bob = Math.sin(this.t * 1.5 + s.ph) * 0.8 * u;
    g.save(); g.translate(s.x, base); if (s.flip) g.scale(-1, 1);
    g.shadowColor = 'rgba(30,20,40,0.25)'; g.shadowBlur = 8 * u * k; g.shadowOffsetY = 4 * u * k;
    const L = this.sheepLeg, B = this.sheepBody, Hd = this.sheepHead;
    for (const lx of [-26, -12, 8, 20]) g.drawImage(L.c, lx * u - L.pad, -22 * u - L.pad, L.c.width / k, L.c.height / k);
    g.drawImage(B.c, -42 * u - B.pad, -66 * u + bob - B.pad, B.c.width / k, B.c.height / k);
    g.save(); g.translate(-34 * u, -46 * u + bob); g.rotate(-0.15 + s.nod * 0.7); g.drawImage(Hd.c, -24 * u - Hd.pad, -12 * u - Hd.pad, Hd.c.width / k, Hd.c.height / k); g.restore();
    g.restore();
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.sheep.some(s => s.hop < 0) || this.flashV > 0.02 || this.spinV > 1;
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;
      this.last = now;
      this.slow = dt > (busy ? 1 / 40 : 1 / 22) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): smoke rising, the sheep at rest. */
  renderStill() { for (let i = 0; i < 120; i++) this.step(1 / 30); for (const s of this.sheep) { s.hop = 0; s.hv = 0; } this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
