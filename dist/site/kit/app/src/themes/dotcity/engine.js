// Dot city: a city printed in dots. Three rows of towers made of dot grids stand one behind another (pale and fine
// far off, black and bold up close) and roll past at their own speeds, each tower coming apart into loose dots
// towards its foot. A little red car made of dots drives along the road in front, shedding dots behind it as it goes;
// where it is along the road tells the time of day: the left at dawn, the middle at midday, the right by dusk;
// street lamps and trees go by on the far kerb, and now and then a van or a bus comes the other way. The sun, the moon
// (in its phase), the stars, the clouds, rain, snow and lightning are dots too, on one even grid like a dot-matrix
// sign. At night the city goes dark: windows light up and go out, lamps throw cones of dots onto the road, the car's
// lights come on, and red lights blink on the masts. Click the road and the car hops; click the sky for fireworks.
//
// Drawn on a plain 2D canvas. Every tower, cloud, lamp, tree and vehicle is drawn once into a small picture of its
// own and slid across each frame; the sky (its glow and the sun or moon) is drawn once per hour, weather and size.

import { Rare } from './rare.js';

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const pickW = (r, table) => { let x = r() * table.reduce((s, [, w]) => s + w, 0); for (const [v, w] of table) if ((x -= w) <= 0) return v; return table[0][0]; };
const rr = (g, x, y, w, h, rad) => { if (g.roundRect) g.roundRect(x, y, w, h, rad); else g.rect(x, y, w, h); };
const circ = (g, x, y, rad) => { g.moveTo(x + rad, y); g.arc(x, y, rad, 0, TAU); };
const RED = '#d8453b';

// the hour: the paper, the dots of the far, middle and near towers, how many windows are lit, the sun (or moon), the
// glow along the skyline, clouds, the car and the road
const HOUR = {
  dawn: { bg: '#f3ede7', dots: ['#d8cfcc', '#9c939a', '#27232c'], lit: 0.04, sun: '#e2794c', glow: '#ec9f78', cloud: '#d3c8c4', car: RED, road: '#27232c', glass: '#c9c0c2' },
  day: { bg: '#f4f3ef', dots: ['#cfd1d5', '#8d9199', '#17191e'], lit: 0, sun: '#e79d3c', glow: null, cloud: '#c6c9ce', car: RED, road: '#17191e', glass: '#bfc3ca' },
  dusk: { bg: '#f1e5de', dots: ['#d6c6c4', '#978993', '#221e29'], lit: 0.1, sun: RED, glow: '#ea8c69', cloud: '#cfb8b3', car: RED, road: '#221e29', glass: '#c7b5b5' },
  night: { bg: '#0b0d13', dots: ['#141822', '#1d2230', '#282e3c'], lit: 0.34, sun: '#f1eee4', glow: '#4a3a30', cloud: '#1a1f2a', car: '#e0574b', road: '#3b4253', glass: '#262b38', night: true },
};
const WINDOWS = ['#f6d58c', '#f6d58c', '#f1c36a', '#fbe7b5', '#cfe0ff'];
// the weather: how many clouds and how big and dark, how much of the sun shows, how faint the far and middle towers are
const WX = {
  clear: { clouds: 2, size: 0.8, dark: 0, sun: 1, far: 1, mid: 1 },
  cloudy: { clouds: 6, size: 1, dark: 0.12, sun: 0.7, far: 1, mid: 1 },
  fog: { clouds: 3, size: 1.1, dark: 0, sun: 0.3, far: 0.25, mid: 0.5, fog: 1 },
  haze: { clouds: 2, size: 0.9, dark: 0, sun: 0.7, far: 0.55, mid: 0.85, fog: 0.4 },
  dust: { clouds: 2, size: 0.9, dark: 0.05, sun: 0.55, far: 0.45, mid: 0.8, dust: 1, fog: 0.3 },
  rain: { clouds: 9, size: 0.95, dark: 0.32, sun: 0.12, far: 0.75, mid: 0.92, rain: 1 },
  snow: { clouds: 7, size: 0.9, dark: 0.1, sun: 0.3, far: 0.7, mid: 0.9, snow: 1 },
  storm: { clouds: 10, size: 1.05, dark: 0.55, sun: 0, far: 0.7, mid: 0.9, rain: 1.7 },
};
// the trees on the kerb, by season (none: bare branches)
const LEAVES = { winter: null, cool: null, plum: '#c96f8c', sakura: '#eba3b5', spring: '#e0663f', summer: '#6f9a5c', hot: '#8f9a55', monsoon: '#3f8b5c', autumn: '#d88a3c', postmonsoon: '#78a05e' };

// the three rows of towers, far to near: speed (share of the road's), where their feet stand (above the road, share of
// the height), how tall (share of the height), the dot pitch (thousandths of the height), how many columns, the gap to
// the next tower, how much of each comes apart at the foot, and the highest a roof may reach (share of the height)
const LAYERS = [
  { speed: 0.14, base: 0.085, h: [0.1, 0.235], pitch: [6.4, 7.8], cols: [6, 15], gap: [-6, 10], dissolve: [0.28, 0.42], top: 0.47 },
  { speed: 0.32, base: 0.05, h: [0.11, 0.25], pitch: [8.4, 10.6], cols: [5, 12], gap: [-3, 22], dissolve: [0.28, 0.42], top: 0.49 },
  { speed: 0.6, base: 0.022, h: [0.12, 0.24], pitch: [10.5, 13], cols: [5, 10], gap: [16, 90], dissolve: [0.3, 0.44], top: 0.53 },
];
const KINDS = [['grid', 38], ['fine', 14], ['dots', 12], ['bands', 20], ['stripes', 16]];
const ROOFS = [['flat', 34], ['tiers', 22], ['mast', 16], ['curved', 12], ['step', 16]];

// vehicles as dot pictures, front to the right: # body, o glass, h headlight, t tail light; the gaps in the lowest
// rows are the wheel arches, and the wheels go there
const VEHICLES = {
  car: [
    '        ###########         ',
    '      ##ooooo#ooooo##       ',
    '     ##oooooo#oooooo###     ',
    ' ##########################h',
    't###########################',
    't###########################',
    ' ####     ########     #### ',
    '  ##       ######       ##  ',
  ],
  van: [
    ' ###################     ',
    ' #ooooo#ooooo#oooo###    ',
    ' #ooooo#ooooo#ooooo###   ',
    ' ######################h ',
    't#######################h',
    't########################',
    ' ###     #########     ##',
    '  #       #######       #',
  ],
  bus: [
    ' ################################ ',
    ' #oooo#oooo#oooo#oooo#oooo#ooo### ',
    ' #oooo#oooo#oooo#oooo#oooo#oooo## ',
    ' ################################h',
    't################################h',
    't#################################',
    ' ####     ################     ###',
    '  ##       ##############       # ',
  ],
};

export class DotCity {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.flashV = 0; this.bolt = null;
    this.r = rngOf((Date.now() & 0xffff) + 31);
    this.layers = LAYERS.map(() => ({ off: 0, next: 0, list: [] }));
    this.kerb = { off: 0, next: 0, list: [], n: 0 };
    this.road = 0; this.speed = 1;
    this.car = { y: 0, vy: 0, sq: 0, spin: 0 };
    this.trail = []; this.dust = []; this.crumbs = []; this.sparks = []; this.rockets = []; this.traffic = []; this.drops = []; this.splashes = [];
    this.rare = new Rare(this);
    this.nextCar = 4; this.nextFlicker = 0; this.nextCrumb = 0;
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
    this.W = w; this.H = h; this.k = k; this.u = Math.min(h, w * 0.75) / 1000;
    this.yRoad = Math.round(h * 0.79);
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, this.look.south].join();
    const before = key(), u0 = this.look.u;
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    else if (Math.abs((this.look.u ?? 0.5) - (u0 ?? 0.5)) > 0.002) this.paintSky();
    if (!this.raf) this.render();
  }

  /* ---------- the picture's parts ---------- */

  // everything that depends on the size, the hour and the weather
  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night;
    const leaf = LEAVES[this.look.season];
    this.pal = {
      ...H0, X, night, bg: night ? H0.bg : mixHex(H0.bg, '#c7c8cc', X.dark * 0.4),
      cloud: night ? mixHex(H0.cloud, '#2f3646', X.dark) : mixHex(H0.cloud, '#7d8189', X.dark),
      leaf: leaf && (night ? mixHex(leaf, H0.bg, 0.6) : leaf),
    };
    this.paintSky(); this.makeClouds(); this.makeStars();
    this.layers.forEach((lay, L) => { lay.list = []; lay.next = lay.off - this.W * 0.1; this.fill(L); });
    Object.assign(this.kerb, { list: [], next: this.kerb.off - this.W * 0.1 }); this.fillKerb();
    this.carPic = this.vehicle('car', this.pal.car, 1.25);
    this.traffic = []; this.drops = []; this.lamplight = null; this.headlight = null;
    if (!this.raf) this.render();
  }

  // the sun or moon for the hour, and how far through it we are: the right of the sky, clear of the clock
  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H;
    if (time === 'day') return [W * (0.66 + 0.2 * u), H * (0.24 - 0.08 * Math.sin(Math.PI * u)), H * 0.05];
    if (time === 'dawn') return [W * (0.7 + 0.06 * u), H * (0.52 - 0.2 * u), H * 0.07];
    if (time === 'dusk') return [W * (0.72 + 0.06 * u), H * (0.32 + 0.22 * u), H * 0.075];
    return [W * (0.64 + 0.22 * u), H * (0.25 - 0.08 * Math.sin(Math.PI * u)), H * 0.055];
  }

  // the sky, on a dot grid like a sign: the paper, a glow of dots along the skyline (round the sun at dawn and dusk, the
  // city's own light at night) and the sun or moon as a halftone disc
  paintSky() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X;
    const c = this.sky || (this.sky = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
    const gs = this.gs = Math.max(6, 11 * this.u), [sx, sy, R] = this.sunAt();
    if (P.glow) {
      g.fillStyle = P.glow; g.beginPath();
      const peak = this.yRoad - H * 0.24;   // about where the roofs are
      for (let y = gs / 2; y < this.yRoad; y += gs) {
        const lift = y < peak ? (peak - y) / (H * 0.13) : (y - peak) / (H * 0.07);
        for (let x = gs / 2; x < W; x += gs) {
          const I = (P.night ? 0.24 * Math.exp(-lift * 1.3) : 0.55 * Math.exp(-lift) * (0.3 + 0.7 * Math.exp(-(((x - sx) / (W * 0.38)) ** 2)))) * (0.35 + 0.65 * X.sun);
          if (I > 0.02) circ(g, x, y, gs * 0.42 * I ** 0.62);   // the dots shrink away to nothing, no edge
        }
      }
      g.fill();
    }
    const moon = P.night ? this.look.moon || { lit: 1, waxing: true } : null, strength = P.night ? 0.25 + 0.75 * Math.max(X.sun, 0.35) : X.sun;
    if (strength < 0.05 || (moon && moon.lit < 0.03)) return;
    const fine = gs * 0.72, reach = R * 1.9, x0 = Math.floor((sx - reach) / fine) * fine + fine / 2, y0 = Math.floor((sy - reach) / fine) * fine + fine / 2;
    const right = moon && moon.waxing !== !!this.look.south;
    g.fillStyle = P.sun; g.beginPath();
    for (let y = y0; y < sy + reach; y += fine) for (let x = x0; x < sx + reach; x += fine) {
      const d = Math.hypot(x - sx, y - sy);
      let I;
      if (d <= R) {
        I = 1;
        if (moon) {   // the dark of the moon shows faintly
          const X1 = (x - sx) / R, Y1 = (y - sy) / R, s = Math.sqrt(Math.max(0, 1 - Y1 * Y1)), xt = (1 - 2 * moon.lit) * s;
          if (!(right ? X1 > xt : X1 < -xt)) I = 0.14;
        }
      } else I = Math.max(0, 1 - (d - R) / (R * 0.9)) ** 2 * (moon ? 0.26 : 0.5);
      I *= strength;
      if (I > 0.035) circ(g, x, y, fine * 0.47 * Math.sqrt(I));
    }
    g.fill();
  }

  // clouds: soft heaps of dots with a body of paper behind them, so the sun goes behind
  makeClouds() {
    const P = this.pal, X = P.X, r = this.r, u = this.u, W = this.W, H = this.H, k = this.k;
    this.clouds = [];
    for (let i = 0; i < X.clouds; i++) {
      const size = (40 + r() * 45) * u * X.size, n = 3 + (r() * 4 | 0), puffs = [];
      for (let j = 0; j < n; j++) { const a = j / (n - 1 || 1) - 0.5; puffs.push([a * size * 2.6 + (r() - 0.5) * size * 0.4, (r() - 0.3) * size * 0.35 - Math.cos(a * Math.PI) * size * 0.35, size * (0.55 + 0.45 * Math.cos(a * Math.PI) + r() * 0.15)]); }
      const xs = puffs.map(([x, , rad]) => [x - rad, x + rad]).flat(), ys = puffs.map(([, y, rad]) => [y - rad, y + rad]).flat();
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const c = document.createElement('canvas'); c.width = Math.ceil((maxX - minX) * k); c.height = Math.ceil((maxY - minY) * k);
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -minX * k, -minY * k);
      g.fillStyle = P.bg; g.beginPath(); for (const [x, y, rad] of puffs) circ(g, x, y, rad * 0.8); g.fill();
      const gp = 8.5 * u; g.fillStyle = P.cloud; g.beginPath();
      for (let y = Math.ceil(minY / gp) * gp; y < maxY; y += gp) for (let x = Math.ceil(minX / gp) * gp; x < maxX; x += gp) {
        let I = 0; for (const [px, py, rad] of puffs) I = Math.max(I, 1 - Math.hypot(x - px, y - py) / rad);
        if (I > 0.02) circ(g, x, y, gp * 0.44 * Math.min(1, I * 2.2) ** 0.7);
      }
      g.fill();
      this.clouds.push({ c, sx: minX, sy: minY, w: maxX - minX, x: -minX + r() * (W * 1.2), y: H * (0.1 + r() * 0.11), v: -(3 + r() * 7) * u * (X.rain ? 1.6 : 1) });
    }
  }

  makeStars() {
    const r = this.r, W = this.W, H = this.H, X = this.pal.X;
    this.stars = [];
    if (!this.pal.night || X.clouds > 6 || X.fog === 1) return;
    for (let i = 0; i < 150; i++) this.stars.push({ x: r() * W, y: r() ** 1.4 * H * 0.6, rad: (0.5 + r() * 1.2) * this.u, ph: r() * TAU, f: 0.6 + r() * 2 });
  }

  // keep a row of towers stocked from just off the left to past the right
  fill(L) {
    const lay = this.layers[L];
    while (lay.next < lay.off + this.W * 1.15) { const b = this.tower(L, lay.next); lay.list.push(b); lay.next += b.w + b.gap; }
    lay.list = lay.list.filter(b => b.x + b.w + b.pad > lay.off - 40);
  }

  tower(L, x) {
    const S = LAYERS[L], r = this.r, u = this.u, H = this.H, span = ([a, b]) => a + (b - a) * r();
    const kind = pickW(r, KINDS);
    let p = span(S.pitch) * u;
    if (kind === 'fine') p *= 0.66;
    const cols = Math.max(4, Math.round(span(S.cols) * (kind === 'fine' ? 1.45 : 1)));
    const base = this.yRoad - S.base * H, rows = Math.max(5, Math.round(Math.min(span(S.h) * H, base - S.top * H) / p));
    const b = { L, x, p, cols, rows, w: cols * p, h: rows * p, kind, base, gap: span(S.gap) * u, D: span(S.dissolve), pad: 2 * p, roof: pickW(r, ROOFS), seed: r() * 1e9 | 0 };
    this.shape(b); this.dots(b); this.draw(b);
    return b;
  }

  // the roofline: how many rows each column starts below the top
  shape(b) {
    const { cols, rows } = b, r = rngOf(b.seed), tops = b.tops = new Array(cols).fill(0);
    if (b.roof === 'tiers' && cols >= 6) {
      const m1 = 1 + (r() * 2 | 0), m2 = m1 + 1 + (r() * 2 | 0), d1 = Math.max(2, Math.round(rows * (0.12 + r() * 0.1))), d2 = Math.max(1, Math.round(d1 * 0.45));
      for (let c = 0; c < cols; c++) { const m = Math.min(c, cols - 1 - c); tops[c] = m < m1 ? d1 : m < m2 ? d2 : 0; }
    } else if (b.roof === 'curved') {
      for (let c = 0; c < cols; c++) { const q = (c + 0.5) / cols * 2 - 1; tops[c] = Math.round(rows * 0.14 * q * q * (1 + r() * 0.1)); }
    } else if (b.roof === 'step') {
      const split = Math.round(cols * (0.35 + r() * 0.25)), d = Math.max(2, Math.round(rows * (0.1 + r() * 0.22))), left = r() < 0.5;
      for (let c = 0; c < cols; c++) if (left ? c < split : c >= cols - split) tops[c] = d;
    } else if (b.roof === 'mast') b.mast = { c: cols >> 1, n: 4 + (r() * 6 | 0) };
  }

  // the tower's dots: whole up top; towards the foot they thin, shrink and fall loose
  dots(b) {
    const { cols, rows, p, h, D, kind } = b, r = rngOf(b.seed + 7), P = this.pal, out = [];
    const holes = { grid: 0.08, fine: 0.12, dots: 0.06, bands: 0.16, stripes: 0.1 }[kind], lit = P.lit * (b.L === 0 ? 0.8 : 1);
    const add = (c, row, run = 1) => {
      const v = (rows - 1 - row) / Math.max(1, rows - 1), q = v >= D ? 1 : smooth(v / D);
      if (r() > (v >= D ? 1 - holes : 0.05 + 0.85 * q * (1 - holes))) return;
      let x = (c + run / 2) * p, y = (row + 0.5) * p;
      if (v < D && r() < 0.5 * (1 - q)) { y += r() ** 2 * (1 - q) * h * 0.3; x += (r() - 0.5) * p * 0.8; }
      const on = r() < lit * (0.35 + 0.65 * q);
      out.push({ x, y, s: v >= D ? 1 : 0.45 + 0.55 * q, run, on, win: WINDOWS[r() * WINDOWS.length | 0] });
    };
    for (let row = 0; row < rows; row++) {
      if (kind === 'bands') {   // rows of long windows
        for (let c = 0; c < cols;) {
          let n = Math.min(cols - c, 2 + (r() * 3 | 0));
          while (n > 0 && row < Math.max(...b.tops.slice(c, c + n))) n--;
          if (n > 0) add(c, row, n);
          c += Math.max(1, n) + (r() < 0.35 ? 1 : 0);
        }
      } else for (let c = 0; c < cols; c++) if (row >= b.tops[c]) add(c, row);
    }
    for (let i = 0, n = Math.round(cols * (0.6 + r() * 1.4)); i < n; i++) out.push({ x: r() * b.w, y: h + r() ** 2.2 * h * 0.16, s: 0.3 + r() * 0.35, loose: true });
    b.dotList = out;
  }

  // a tower into its own picture: a body of paper (so what is behind does not show between its dots, thinning out at
  // the foot along with them), then its dots by colour, and a mast
  draw(b) {
    const k = this.k, P = this.pal, { p, w, h, pad } = b, above = b.mast ? (b.mast.n + 1) * p * 0.8 : 0, below = h * 0.2;
    const c = b.c || (b.c = document.createElement('canvas'));
    c.width = Math.ceil((w + pad * 2) * k); c.height = Math.ceil((h + above + below) * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, pad * k, above * k);
    b.sx = -pad; b.sy = -above;
    const solid = 1 - b.D * 0.9, grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, P.bg); grad.addColorStop(solid, P.bg); grad.addColorStop(Math.min(1, solid + b.D * 0.6), rgba(P.bg, 0)); grad.addColorStop(1, rgba(P.bg, 0));
    g.fillStyle = grad; g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i < b.cols; i++) { g.lineTo(i * p, b.tops[i] * p); g.lineTo((i + 1) * p, b.tops[i] * p); }
    g.lineTo(w, h); g.closePath(); g.fill();
    const base = P.dots[b.L], groups = new Map();
    for (const d of b.dotList) {
      const col = d.on && !d.loose ? (P.night ? mixHex(d.win, P.bg, [0.5, 0.22, 0][b.L]) : mixHex(d.win, '#c47a2c', 0.55)) : base;
      if (!groups.has(col)) groups.set(col, []);
      groups.get(col).push(d);
    }
    for (const [col, ds] of groups) { g.fillStyle = col; g.beginPath(); for (const d of ds) this.dot(g, b, d); g.fill(); }
    if (b.mast) {
      const x = (b.mast.c + 0.5) * p, y0 = (b.tops[b.mast.c] - 0.4) * p;
      g.fillStyle = base; g.beginPath();
      for (let i = 0; i < b.mast.n; i++) circ(g, x, y0 - i * p * 0.8, p * 0.17);
      g.fill();
      b.tip = [x, y0 - b.mast.n * p * 0.8];
    }
  }

  dot(g, b, d) {
    const p = b.p, s = d.s;
    if (d.loose) return circ(g, d.x, d.y, p * 0.26 * s);
    switch (b.kind) {
      case 'dots': return circ(g, d.x, d.y, p * 0.36 * s);
      case 'bands': { const ww = (d.run * p - p * 0.3) * (0.55 + 0.45 * s), hh = p * 0.48 * s; return rr(g, d.x - ww / 2, d.y - hh / 2, ww, hh, hh * 0.35); }
      case 'stripes': { const ww = p * 0.36 * s, hh = p * 0.86 * s; return rr(g, d.x - ww / 2, d.y - hh / 2, ww, hh, ww * 0.4); }
      default: { const e = p * (b.kind === 'fine' ? 0.66 : 0.74) * s; return rr(g, d.x - e / 2, d.y - e / 2, e, e, e * 0.26); }
    }
  }

  // lamps and trees on the far kerb
  fillKerb() {
    const kb = this.kerb, u = this.u, r = this.r;
    while (kb.next < kb.off + this.W * 1.15) {
      const lamp = kb.n++ % 2 === 0;
      kb.list.push(lamp ? this.lampPic(kb.next) : this.treePic(kb.next + (r() - 0.5) * 60 * u));
      kb.next += (lamp ? 150 + r() * 60 : 140 + r() * 80) * u;
    }
    kb.list = kb.list.filter(o => o.x + o.w > kb.off - 40);
  }

  pic(w, h, draw) {
    const k = this.k, c = document.createElement('canvas');
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); draw(g);
    return c;
  }

  lampPic(x) {
    const u = this.u, P = this.pal, hgt = 190 * u, step = 6 * u, arm = 28 * u;
    const c = this.pic(arm + 14 * u, hgt + 8 * u, g => {
      g.fillStyle = P.night ? '#3b4253' : P.road; g.beginPath();
      for (let y = hgt; y > 4 * u; y -= step) circ(g, 4 * u, y, 2 * u);
      for (let i = 1; i * step < arm; i++) circ(g, 4 * u + i * step, 4 * u + Math.sin(i / (arm / step) * 1.4) * 1.5 * u, 2 * u);
      g.fill();
      g.fillStyle = P.night ? '#fbe2a0' : P.road; g.beginPath();
      for (let i = -1; i <= 1; i++) circ(g, 4 * u + arm + i * 4.5 * u, 7 * u, 2.6 * u);
      g.fill();
    });
    return { kind: 'lamp', c, x, w: arm + 14 * u, h: hgt + 8 * u, head: [4 * u + arm, 9 * u] };
  }

  treePic(x) {
    const u = this.u, P = this.pal, r = this.r, R = (22 + r() * 12) * u, trunk = (34 + r() * 16) * u, gp = 6 * u;
    const w = R * 2 + 4 * u, h = R * 2 + trunk;
    const c = this.pic(w, h, g => {
      const cx = w / 2, cy = R + 2 * u;
      g.fillStyle = P.night ? '#2c3241' : P.road; g.beginPath();
      for (let y = h - 2 * u; y > cy; y -= 5 * u) circ(g, cx, y, 1.9 * u);
      if (!P.leaf) for (let a = 0; a < 5; a++) {   // bare branches
        const ang = -Math.PI / 2 + (a - 2) * 0.42;
        for (let i = 1; i < 6; i++) circ(g, cx + Math.cos(ang) * i * 5 * u, cy + R * 0.4 + Math.sin(ang) * i * 5 * u, 1.5 * u);
      }
      g.fill();
      if (!P.leaf) return;
      g.fillStyle = P.leaf; g.beginPath();
      for (let y = cy - R; y < cy + R; y += gp) for (let xx = cx - R; xx < cx + R; xx += gp) {
        const d = Math.hypot(xx - cx, y - cy) / R;
        if (d < 1 && r() < 1.05 - d * 0.55) circ(g, xx + (r() - 0.5) * 1.2 * u, y, gp * 0.42 * (1 - d * 0.45));
      }
      g.fill();
    });
    return { kind: 'tree', c, x, w, h };
  }

  // a vehicle as a dot picture (the body, without wheels) and where its wheels go
  vehicle(kind, col, sc, mirror = false) {
    const rows = VEHICLES[kind], u = this.u * sc, p = 7 * u, P = this.pal, r = this.r, n = rows[0].length, k = this.k;
    const wheels = [], low = rows[rows.length - 2];
    for (let i = 1; i < n; i++) if (low[i] === ' ' && low[i - 1] === '#') { let j = i; while (j < n && low[j] === ' ') j++; if (j < n) wheels.push((i + j) / 2); i = j; }
    const R = 2.3 * p, w = n * p, wheelY = (rows.length - 1.2) * p, h = wheelY + R * 0.78 + p * 0.36;
    const glass = kind === 'car' ? P.glass : P.night ? '#262b38' : mixHex(P.glass, P.bg, 0.3);
    const head = P.night ? '#fff1bf' : '#f5e9c9', tail = P.night ? '#ff5b4b' : '#8e2c25';
    const c = this.pic(w + 8 * p, h + p, g => {
      g.translate(6 * p, 0);
      if (mirror) { g.translate(w, 0); g.scale(-1, 1); }
      const groups = { '#': [col, []], o: [glass, []], h: [head, []], t: [tail, []] };
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (!groups[ch]) return;
        if (kind === 'car' && ch === '#' && x < 4 && r() > 0.5 + x * 0.14) return;   // the back comes apart into the trail
        groups[ch][1].push([(x + 0.5) * p, (y + 0.5) * p, ch === 'o' ? 0.62 : 0.8]);
      }));
      if (kind === 'car') for (let i = 0; i < 12; i++) groups['#'][1].push([-r() * 5 * p, (1 + r() * 5) * p, 0.25 + r() * 0.4]);   // loose dots behind
      for (const [fill, ds] of Object.values(groups)) { g.fillStyle = fill; g.beginPath(); for (const [x, y, s] of ds) rr(g, x - p * s / 2, y - p * s / 2, p * s, p * s, p * s * 0.28); g.fill(); }
    });
    return { c, w, h, p, R, ox: -6 * p, wheels: wheels.map(x => [(mirror ? n - x : x) * p, wheelY]), front: mirror ? 0 : w, lightY: 3.6 * p };
  }

  /* ---------- living ---------- */

  /** a click: in the sky a firework, on the city or the road the car hops */
  poke(x, y) {
    const H = this.H;
    if (y < this.yRoad - H * 0.3) {
      this.rockets.push({ x0: x + (this.r() - 0.5) * 60 * this.u, y0: this.yRoad - H * 0.18, x, y, age: 0, len: 0.55 });
      return;
    }
    if (this.car.y >= 0 && this.car.vy >= 0) { this.car.vy = -H * 0.5; this.cue?.('blip', this.carX() / this.W); }
  }

  /** a rare sighting: 'lizard', 'cat' or 'saucer', or whichever suits the hour */
  sight(name, now) { this.rare.sight(name, now); }

  thunder() {
    const W = this.W, H = this.H, r = this.r, x0 = W * (0.12 + r() * 0.76), pts = [[x0, H * 0.04]];
    let x = x0;
    for (let i = 1; i <= 10; i++) { x += (r() - 0.5) * W * 0.035; pts.push([x, H * 0.04 + (this.yRoad - H * 0.3) * i / 10]); }
    const at = pts[3 + (r() * 3 | 0)], fork = [at];
    for (let i = 1; i <= 4; i++) fork.push([at[0] + i * W * 0.012 * (r() < 0.5 ? -1 : 1) + (r() - 0.5) * W * 0.01, at[1] + i * H * 0.035]);
    this.bolt = { lines: [pts, fork], until: this.t + 0.32 };
    this.flashV = 1;
  }

  // how far through the day it is, 0 at first light to 1 before the next: the car crosses the picture once a day, at
  // the left at dawn, the middle at midday, the right by dusk, creeping on through the night
  dayAt() { const u = Math.max(0, Math.min(1, this.look.u ?? 0.5)); return { dawn: 0.1 * u, day: 0.1 + 0.6 * u, dusk: 0.7 + 0.1 * u, night: 0.8 + 0.2 * u }[this.look.time] ?? 0.4; }

  carX() { return this.W * (0.04 + 0.72 * (this.carAt ?? this.dayAt()) + 0.012 * Math.sin(this.t * 0.07)); }

  step(dt) {
    const t = (this.t += dt), W = this.W, H = this.H, u = this.u, r = this.r, P = this.pal, X = P.X, car = this.car;
    this.speed = 1 + 0.12 * Math.sin(t * 0.11) + 0.06 * Math.sin(t * 0.37 + 1);
    const V = H * 0.1 * this.speed;
    this.layers.forEach((lay, L) => { lay.off += V * LAYERS[L].speed * dt; this.fill(L); });
    this.kerb.off += V * 0.9 * dt; this.fillKerb();
    this.road += V * dt;
    this.flashV *= Math.exp(-dt * 6);
    if (this.bolt && t > this.bolt.until) this.bolt = null;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x + c.sx + c.w < -20) c.x = W + 20 - c.sx; }

    this.rare.step(dt);

    // the car: where the hour puts it (it drives there, or round again from the left at dawn), a hum of the road
    // through it, a hop when asked, a squash on landing
    const goal = this.dayAt();
    this.carAt = this.carAt == null || Math.abs(goal - this.carAt) > 0.5 ? goal : this.carAt + (goal - this.carAt) * (1 - Math.exp(-dt * 0.6));
    const pic = this.carPic;
    car.spin += V * dt / pic.R;
    if (car.y < 0 || car.vy < 0) {
      car.vy += H * 2.1 * dt; car.y += car.vy * dt;
      if (car.y >= 0) {
        car.y = 0; car.sq = Math.min(1, car.vy / (H * 0.5)); car.vy = 0;
        for (const [wx] of pic.wheels) for (let i = 0; i < 7; i++) this.dust.push({ x: this.carX() + pic.ox + 6 * pic.p + wx + (r() - 0.5) * pic.R, y: this.wheelBase(), vx: (r() - 0.6) * 90 * u - V * 0.4, vy: -(20 + r() * 50) * u, age: 0, life: 0.5 + r() * 0.4, rad: (1.2 + r() * 1.4) * u });
      }
    }
    car.sq *= Math.exp(-dt * 7);
    // dots shed from the back of the car, left behind on the road
    const cx = this.carX() + pic.ox + 6 * pic.p, top = this.wheelBase() + car.y - pic.h;
    for (let n = Math.round((dt * 40) + r() - 0.5); n > 0; n--) this.trail.push({ x: cx + r() * 3 * pic.p, y: top + pic.p * (1.2 + r() * 4.8), vx: -V * (0.55 + r() * 0.5) - 20 * u, vy: (r() - 0.5) * 14 * u, age: 0, life: 0.6 + r() * 0.9, rad: pic.p * (0.22 + r() * 0.16) });
    for (const list of [this.trail, this.dust]) for (const d of list) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; if (list === this.dust) d.vy += 260 * u * dt; }
    this.trail = this.trail.filter(d => d.age < d.life); this.dust = this.dust.filter(d => d.age < d.life);

    // now and then a van, a bus or a car comes the other way
    if ((this.nextCar -= dt) <= 0) {
      this.nextCar = 7 + r() * 12;
      const kind = pickW(r, [['car', 5], ['van', 3], ['bus', 2]]), col = P.night ? '#4a5266' : P.dots[1];
      this.traffic.push({ pic: this.vehicle(kind, col, 0.74, true), x: W + 40 * u, v: V * (0.9 + r() * 0.4), spin: 0 });
    }
    for (const o of this.traffic) { o.x -= (o.v + V) * dt; o.spin -= (o.v) * dt / o.pic.R; }
    this.traffic = this.traffic.filter(o => o.x + o.pic.w + 200 * u > 0);

    // dots coming loose from the feet of the towers and drifting down
    if ((this.nextCrumb -= dt) <= 0) {
      this.nextCrumb = 0.08 + r() * 0.14;
      const L = 1 + (r() < 0.6 ? 1 : 0), lay = this.layers[L], b = lay.list[r() * lay.list.length | 0];
      if (b && b.x - lay.off > -b.w && b.x - lay.off < W) this.crumbs.push({ L, x: b.x + r() * b.w, y: b.base - b.h * b.D * (0.2 + r() * 0.6), vy: (8 + r() * 16) * u, age: 0, life: 2 + r() * 2, rad: b.p * (0.14 + r() * 0.14) });
    }
    for (const d of this.crumbs) { d.age += dt; d.y += d.vy * dt; }
    this.crumbs = this.crumbs.filter(d => d.age < d.life);

    // at night a window goes on or off somewhere every moment
    if (P.night && (this.nextFlicker -= dt) <= 0) {
      this.nextFlicker = 0.25 + r() * 0.6;
      const L = 1 + (r() < 0.6 ? 1 : 0), lay = this.layers[L], seen = lay.list.filter(b => b.x - lay.off < W && b.x - lay.off + b.w > 0), b = seen[r() * seen.length | 0];
      const d = b && b.dotList[r() * b.dotList.length | 0];
      if (d && !d.loose) { d.on = !d.on; this.draw(b); }
    }

    // fireworks: a rocket climbs, bursts into a ball of dots, the dots fall and fade
    for (const k of this.rockets) {
      k.age += dt;
      if (k.age >= k.len && !k.done) {
        k.done = true; this.cue?.('pop', k.x / W);
        const cols = P.night ? ['#f6d58c', '#f1eee4', RED, '#9fd3e6'] : [RED, P.dots[2], '#e79d3c'], col = cols[r() * cols.length | 0], col2 = cols[r() * cols.length | 0];
        const n = 80 + (r() * 30 | 0), sp = H * (0.18 + r() * 0.07);
        for (let i = 0; i < n; i++) { const a = r() * TAU, s = sp * (i % 3 ? 0.85 + r() * 0.2 : 0.35 + r() * 0.4); this.sparks.push({ x: k.x, y: k.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 1.3 + r() * 0.8, col: i % 4 ? col : col2, rad: (1.7 + r() * 1.1) * u }); }
      }
    }
    this.rockets = this.rockets.filter(k => !k.done);
    for (const s of this.sparks) { s.age += dt; const drag = Math.exp(-dt * 1.6); s.vx *= drag; s.vy = s.vy * drag + H * 0.1 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.sparks = this.sparks.filter(s => s.age < s.life);

    // rain and snow
    const want = Math.round((X.rain ? 170 * X.rain : X.snow ? 220 : X.dust ? 130 : 0) * W / 1440);
    while (this.drops.length < want) this.drops.push(this.drop(true));
    if (this.drops.length > want) this.drops.length = want;
    const wind = X.dust ? -140 * u : X.rain ? -26 * u * X.rain : -12 * u;
    for (const d of this.drops) {
      d.y += d.vy * dt; d.x += (wind + (X.snow ? Math.sin(t * d.f + d.ph) * 14 * u : 0)) * dt;
      if (d.y > d.land) {
        if (X.rain && r() < 0.6) this.splashes.push({ x: d.x, y: d.land, age: 0 });
        Object.assign(d, this.drop(false));
      }
      if (d.x < -20) d.x += W + 40;
    }
    for (const s of this.splashes) s.age += dt;
    this.splashes = this.splashes.filter(s => s.age < 0.22);
  }

  drop(anywhere) {
    const r = this.r, u = this.u, X = this.pal.X, H = this.H;
    const y = anywhere ? r() * H : -10 * u - r() * 40 * u;
    if (X.dust) return { x: r() * (this.W + 40), y: H * (0.25 + r() * 0.7), vy: (r() - 0.5) * 8 * u, land: H + 99, rad: (0.8 + r() * 1.4) * u, f: 0, ph: 0 };
    return { x: r() * (this.W + 40), y, vy: X.snow ? (22 + r() * 30) * u : (520 + r() * 260) * u, land: this.yRoad + (X.snow ? 75 : r() * 70) * u, rad: (X.snow ? 1.3 + r() * 2 : 1.4) * u, f: 0.6 + r(), ph: r() * TAU };
  }

  wheelBase() { return this.yRoad + 64 * this.u; }

  /* ---------- drawing ---------- */

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, u = this.u, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(this.sky, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);

    if (this.stars.length) {
      g.fillStyle = '#d7dbe6'; g.beginPath();
      for (const s of this.stars) circ(g, s.x, s.y, s.rad * (0.55 + 0.45 * Math.sin(t * s.f + s.ph)) + 0.2);
      g.fill();
    }
    for (const c of this.clouds) g.drawImage(c.c, c.x + c.sx, c.y + c.sy, c.c.width / k, c.c.height / k);

    // fireworks, far behind the towers
    for (const kk of this.rockets) {
      const q = kk.age / kk.len, e = 1 - (1 - q) ** 2, x = kk.x0 + (kk.x - kk.x0) * e, y = kk.y0 + (kk.y - kk.y0) * e;
      g.fillStyle = P.night ? '#f6d58c' : P.dots[2]; g.beginPath();
      for (let i = 0; i < 6; i++) { const e2 = 1 - (1 - Math.max(0, q - i * 0.035)) ** 2; circ(g, kk.x0 + (kk.x - kk.x0) * e2, kk.y0 + (kk.y - kk.y0) * e2, (2.2 - i * 0.3) * u); }
      circ(g, x, y, 2.4 * u); g.fill();
    }
    for (const s of this.sparks) {   // each spark a dot with a tail of smaller dots behind it, so the burst has rays
      const q = s.age / s.life; g.globalAlpha = 1 - q * q; g.fillStyle = s.col; g.beginPath();
      for (let i = 0; i < 4; i++) circ(g, s.x - s.vx * 0.035 * i, s.y - s.vy * 0.035 * i, s.rad * (1 - q * 0.5) * (1 - i * 0.22));
      g.fill();
    }
    g.globalAlpha = 1;

    // the towers, far to near; mist at the feet of the far ones in fog and haze
    this.layers.forEach((lay, L) => {
      if (L === 2) this.rare.draw(g);
      g.globalAlpha = L === 0 ? X.far : L === 1 ? X.mid : 1;
      for (const b of lay.list) {
        const x = b.x - lay.off;
        if (x + b.w + b.pad < 0 || x - b.pad > W) continue;
        g.drawImage(b.c, x + b.sx, b.base - b.h + b.sy, b.c.width / k, b.c.height / k);
        if (b.tip && P.night && (t + (b.seed % 97) / 30) % 2.2 < 0.22) { g.fillStyle = '#ff4a3d'; g.beginPath(); circ(g, x + b.tip[0], b.base - b.h + b.tip[1], b.p * 0.28); g.fill(); }
      }
      g.globalAlpha = 1;
      for (const d of this.crumbs) if (d.L === L) { g.globalAlpha = (1 - d.age / d.life) * 0.8; g.fillStyle = P.dots[L]; g.beginPath(); circ(g, d.x - lay.off, d.y, d.rad); g.fill(); }
      g.globalAlpha = 1;
      if (X.fog && L < 2) {
        const y1 = this.yRoad - LAYERS[L].base * H, grad = g.createLinearGradient(0, y1 - H * 0.22, 0, y1 + H * 0.02);
        grad.addColorStop(0, rgba(P.bg, 0)); grad.addColorStop(1, rgba(P.bg, 0.75 * X.fog));
        g.fillStyle = grad; g.fillRect(0, y1 - H * 0.22, W, H * 0.24);
      }
    });

    // the far kerb: lamps and trees
    const kb = this.kerb, kerbY = this.yRoad + 3 * u;
    for (const o of kb.list) { const x = o.x - kb.off; if (x + o.w < 0 || x > W) continue; g.drawImage(o.c, x, kerbY - o.h, o.w, o.h); }

    // the road: the kerb in dots, the lane line, the near edge, loose dots beyond
    const ink = P.night ? '#3b4253' : P.road;
    g.fillStyle = ink; g.globalAlpha = 0.55; g.beginPath();
    const step = 6 * u;
    for (let x = -((kb.off) % step); x < W; x += step) circ(g, x, this.yRoad + 4 * u, 1.3 * u);
    g.fill(); g.globalAlpha = 0.85; g.beginPath();
    const period = 120 * u, dp = 7 * u;
    for (let x0 = -(this.road % period); x0 < W; x0 += period) for (let i = 0; i < 5; i++) rr(g, x0 + i * dp, this.yRoad + 36 * u, dp * 0.72, dp * 0.72, dp * 0.2);
    g.fill(); g.globalAlpha = 0.35; g.beginPath();
    for (let x = -(this.road % step); x < W; x += step) circ(g, x, this.yRoad + 74 * u, 1.2 * u);
    g.fill(); g.globalAlpha = 1;

    // traffic the other way, in the far lane
    for (const o of this.traffic) this.drawVehicle(g, o.pic, o.x, this.yRoad + 28 * u, 0, o.spin, 0, P.night ? '#4a5266' : P.dots[1]);

    // light at night: lamps throw cones of dots onto the road, the car's headlights reach ahead
    if (P.night) {
      const L = this.lamplight || (this.lamplight = this.light(140 * u, 250 * u, 70 * u, 0, g2 => { g2.fillStyle = '#f6d58c'; this.cone(g2, 70 * u, 0, 54 * u, 236 * u, 0.5); }));
      for (const o of kb.list) if (o.kind === 'lamp') { const x = o.x - kb.off + o.head[0]; if (x > -80 * u && x < W + 80 * u) g.drawImage(L.c, x - L.ox, kerbY - o.h + o.head[1] - L.oy, L.w, L.h); }
    }

    // the car, its trail and the dust of its landing
    for (const [list, col] of [[this.trail, P.car], [this.dust, ink]]) {
      g.fillStyle = col;
      for (const band of [0.25, 0.5, 0.75, 1]) {
        g.globalAlpha = band; g.beginPath();
        for (const d of list) { const a = 1 - d.age / d.life; if (a <= band && a > band - 0.25) circ(g, d.x, d.y, d.rad * (0.4 + 0.6 * a)); }
        g.fill();
      }
    }
    g.globalAlpha = 1;
    const cx = this.carX(), bob = Math.sin(t * 9) * 0.6 * u + Math.sin(t * 2.3) * 0.5 * u;
    if (P.night) {
      const pic = this.carPic, fx = cx + pic.ox + 6 * pic.p + pic.front, fy = this.wheelBase() + this.car.y - pic.h + pic.lightY;
      const B = this.headlight || (this.headlight = this.light(240 * u, 80 * u, 0, 20 * u, g2 => { g2.fillStyle = '#fbe7b5'; this.beam(g2, 0, 20 * u, 230 * u); }));
      g.drawImage(B.c, fx - B.ox, fy - B.oy, B.w, B.h);
    }
    this.drawVehicle(g, this.carPic, cx, this.wheelBase(), this.car.y + bob, this.car.spin, this.car.sq, P.night ? '#7e879a' : P.road);

    // weather
    if (this.drops.length) {
      if (X.snow) { g.fillStyle = P.night ? '#e6eaf2' : '#a3a8b1'; g.beginPath(); for (const d of this.drops) circ(g, d.x, d.y, d.rad); g.fill(); }
      else if (X.dust) { g.fillStyle = '#b39a74'; g.globalAlpha = 0.55; g.beginPath(); for (const d of this.drops) circ(g, d.x, d.y, d.rad); g.fill(); }
      else {
        g.fillStyle = P.night ? '#9aa6bf' : '#5d636e'; g.globalAlpha = P.night ? 0.7 : 0.7; g.beginPath();
        const sl = 0.045 * X.rain;   // the wind slants the streaks
        for (const d of this.drops) for (let i = 0; i < 4; i++) circ(g, d.x + i * 5 * u * sl, d.y - i * 5 * u, d.rad * (1 - i * 0.18));
        g.fill(); g.globalAlpha = 0.5; g.beginPath();
        for (const s of this.splashes) { const q = s.age / 0.22; for (const dx of [-1, 1]) circ(g, s.x + dx * q * 6 * u, s.y - Math.sin(q * Math.PI) * 4 * u, 1 * u); }
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (this.bolt) {
      g.fillStyle = P.night ? '#f4f1ff' : P.dots[2]; g.beginPath();
      for (const line of this.bolt.lines) for (let i = 1; i < line.length; i++) {
        const [x0, y0] = line[i - 1], [x1, y1] = line[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (5 * u));
        for (let j = 0; j < n; j++) circ(g, x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n, (line === this.bolt.lines[0] ? 2.4 : 1.6) * u);
      }
      g.fill();
    }
    if (this.flashV > 0.01) { g.fillStyle = P.night ? `rgba(200,210,240,${this.flashV * 0.28})` : `rgba(255,255,255,${this.flashV * 0.5})`; g.fillRect(0, 0, W, H); }
  }

  // a vehicle: its body picture over its wheels, which turn as it goes; it squashes a little on landing
  drawVehicle(g, pic, x, base, lift, spin, sq, tyre) {
    const top = base + lift - pic.h, p = pic.p;
    g.save();
    if (sq > 0.01) { g.translate(x + pic.w / 2, base); g.scale(1 + sq * 0.06, 1 - sq * 0.1); g.translate(-(x + pic.w / 2), -base); }
    g.drawImage(pic.c, x + pic.ox, top, pic.c.width / this.k, pic.c.height / this.k);
    g.fillStyle = tyre; g.beginPath();
    for (const [wx, wy] of pic.wheels) {
      const cx = x + pic.ox + 6 * p + wx, cy = top + wy;
      for (let i = 0; i < 12; i++) { const a = spin + i / 12 * TAU; circ(g, cx + Math.cos(a) * pic.R * 0.78, cy + Math.sin(a) * pic.R * 0.78, p * 0.36); }
      for (let i = 0; i < 3; i++) { const a = spin + i / 3 * TAU; circ(g, cx + Math.cos(a) * pic.R * 0.36, cy + Math.sin(a) * pic.R * 0.36, p * 0.22); }
      circ(g, cx, cy, p * 0.26);
    }
    g.fill();
    g.restore();
  }

  // a picture of light, drawn once: w by h, its source at ox, oy
  light(w, h, ox, oy, draw) { return { c: this.pic(w, h, draw), w, h, ox, oy }; }

  // a cone of light in dots, from a lamp straight down onto the road
  cone(g, x, y, half, toY, alpha) {
    const u = this.u, gp = 8 * u, len = toY - y;
    for (const band of [0.33, 0.66, 1]) {
      g.globalAlpha = alpha * band; g.beginPath();
      for (let yy = y + gp; yy < toY; yy += gp) {
        const q = (yy - y) / len, wdt = half * (0.25 + q);
        for (let xx = Math.ceil((x - wdt) / gp) * gp; xx < x + wdt; xx += gp) {
          const I = (1 - q * 0.7) * (1 - Math.abs(xx - x) / wdt) ** 0.6;
          if (I > band - 0.33 && I <= band) circ(g, xx, yy, gp * 0.34 * Math.sqrt(I));
        }
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // the car's headlights: a beam of dots reaching ahead along the road
  beam(g, x, y, len) {
    const u = this.u, gp = 8 * u;
    for (const band of [0.33, 0.66, 1]) {
      g.globalAlpha = 0.55 * band; g.beginPath();
      for (let xx = x + gp; xx < x + len; xx += gp) {
        const q = (xx - x) / len, spread = 10 * u + q * 34 * u;
        for (let yy = Math.ceil((y - spread * 0.4) / gp) * gp; yy < y + spread; yy += gp) {
          const I = (1 - q) * (1 - Math.abs(yy - y - spread * 0.3) / spread) ** 0.7;
          if (I > band - 0.33 && I <= band) circ(g, xx, yy, gp * 0.36 * Math.sqrt(I));
        }
      }
      g.fill();
    }
    g.globalAlpha = 1;
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < (this.gentle ? 1 / 31 : 1 / 61)) return;
      this.last = now;
      this.slow = dt > (this.gentle ? 1 / 22 : 1 / 40) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 30 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the city part way along, the car on the road. */
  renderStill() { for (let i = 0; i < 90; i++) this.step(1 / 30); this.car.y = 0; this.car.vy = 0; this.car.sq = 0; this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
