// Silhouettes: a savanna printed in layered tones under a big sun, its animals standing out against it in silhouette.
// The hills step from pale far off to the darkest near, with mist lying between them, a few distant acacias on them and
// a fine grain over all; the sky is the hour's: gold by day, peach at dawn, orange into purple at dusk, deep teal at
// night under a large cratered moon in its phase. An umbrella acacia spreads at the left, its crown lacy and flat-topped
// (thick in the rains, thin in the dry and the cold), and a giraffe browses at it, strolling a few steps out now and
// then to look about or nibble low. A termite mound and thorn bushes stand on the near ground. On the crest at the right a group
// rests: lions, elephants with a calf, impala, zebras or an ostrich, and every few minutes they get up and go and
// another comes; herds file across the nearer hill now and then, smaller and in its tone. Vultures circle high by day,
// birds cross in flocks, bats
// come out at dusk, an owl sits in the acacia at night, fireflies glow on warm nights, and the weather comes through as
// rain, snow, dust, fog or lightning. Click an animal and it answers (a lion roars, an elephant trumpets, an impala
// leaps); click anywhere else and birds start up from the grass.
//
// Drawn on a plain 2D canvas. The sky, sun, hills and distant trees are painted once per hour, weather, season and size,
// and the near ground and the acacia onto a layer of their own, so the herds on the hill pass behind them; each frame
// adds the grass, the animals, the clouds and everything that flies or falls.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const gauss = r => (r() + r() + r() - 1.5) / 1.5;   // roughly normal, within ±1

// the hour: sky from the top down, four hills far to near, the silhouettes, the sun or moon and its glow
const HOUR = {
  dawn: { sky: ['#d99aa8', '#f2bba6', '#fbe0c2'], hills: ['#efb89c', '#df9c88', '#c47b78', '#925468'], ink: '#3b2134', sun: '#fff4de', glow: '#ffe2c0', cloud: '#f6cdb8' },
  day: { sky: ['#f1b34c', '#f6cb6e', '#fbe5aa'], hills: ['#f1b05a', '#e29149', '#c8723d', '#9c5233'], ink: '#4b2519', sun: '#fff7dc', glow: '#fff1b4', cloud: '#fbdc96' },
  dusk: { sky: ['#5f3672', '#d4565c', '#f6a056'], hills: ['#c5566b', '#983f63', '#6d2d57', '#491f46'], ink: '#23112a', sun: '#ffd89e', glow: '#ffb070', cloud: '#e98073' },
  night: { sky: ['#0b2230', '#174b57', '#367f7b'], hills: ['#2b6969', '#21545b', '#19404a', '#122f39'], ink: '#06141b', sun: '#f3dfac', glow: '#bfe3d2', cloud: '#20515a', night: true },
};
// the weather: a grey to mix in, how much, how much the far hills fade, how much of the sun shows
const WX = {
  clear: { grey: null, k: 0, fog: 0, sun: 1, clouds: 2 },
  cloudy: { grey: '#a9a3a6', k: 0.18, fog: 0.08, sun: 0.75, clouds: 6 },
  fog: { grey: '#d9d6d2', k: 0.3, fog: 0.6, sun: 0.4, clouds: 1 },
  haze: { grey: '#e4c79d', k: 0.22, fog: 0.3, sun: 0.75, clouds: 1 },
  dust: { grey: '#c99a64', k: 0.35, fog: 0.42, sun: 0.55, clouds: 1, dust: 1 },
  rain: { grey: '#7f8691', k: 0.36, fog: 0.22, sun: 0.2, clouds: 7, rain: 1 },
  snow: { grey: '#e3e6ec', k: 0.32, fog: 0.25, sun: 0.4, clouds: 5, snow: 1 },
  storm: { grey: '#4b4b5a', k: 0.5, fog: 0.15, sun: 0, clouds: 8, rain: 1.6 },
};
// how thick the acacia's crown is: full in the rains, thin in the dry and the cold
const LEAF = { winter: 0.45, cool: 0.8, plum: 0.85, sakura: 0.95, spring: 0.9, summer: 1, hot: 0.55, monsoon: 1, autumn: 0.7, postmonsoon: 1 };
const FALLING = { sakura: '#f2b8c6', plum: '#e895b0', spring: '#f0c63a', autumn: '#d9772e', hot: '#e9a43a' };
// who may rest on the crest at each hour, and who may file across the hill
const RESTERS = { lions: ['dawn', 'day', 'dusk', 'night'], elephants: ['dawn', 'day', 'dusk', 'night'], impala: ['dawn', 'day', 'dusk'], zebras: ['dawn', 'day', 'dusk'], ostrich: ['dawn', 'day'] };
const HERDS = { elephants: ['dawn', 'day', 'dusk', 'night'], zebras: ['dawn', 'day', 'dusk'], impala: ['dawn', 'day', 'dusk'], giraffes: ['dawn', 'day', 'dusk'], ostriches: ['day'], lions: ['dusk', 'night'], wildebeest: ['dawn', 'day', 'dusk'] };
// each kind's height at the shoulder in centimetres (its drawing is 100 units there), and its box for clicks
const SHOULDER = { giraffe: 300, elephant: 290, zebra: 135, impala: 85, ostrich: 135, lion: 110, wildebeest: 135 };
const BOX = { giraffe: [80, 200], elephant: [120, 130], zebra: [80, 135], impala: [70, 140], ostrich: [80, 190], lion: [110, 110], wildebeest: [90, 120] };

// the animals' shapes, in units with the ground at y = 0, facing left, about 100 high at the shoulder; made into paths
// when first drawn (Path2D is a browser's, so nothing here runs on import)
const SHAPES = {
  giraffe: 'M -40 -92 C -38 -104 -28 -110 -14 -108 C 4 -104 22 -96 34 -90 C 41 -86 43 -76 40 -69 C 36 -62 27 -61 17 -62 C 3 -63 -12 -61 -25 -63 C -35 -67 -41 -80 -40 -92 Z',
  giraffeHead: 'M 4 -4 C 2 -9 -6 -10 -12 -8 C -18 -6 -24 -2 -27 2 C -28 5 -25 7 -21 7 C -14 7 -6 6 0 4 C 4 2 5 -1 4 -4 Z',
  elephant: 'M -32 -98 C -24 -111 -6 -112 8 -106 C 20 -102 32 -106 41 -100 C 50 -92 52 -76 48 -64 C 45 -55 39 -50 31 -48 C 15 -44 -6 -44 -22 -48 C -32 -52 -37 -66 -37 -78 C -37 -87 -35 -94 -32 -98 Z',
  elephantHead: 'M -26 -102 C -32 -118 -52 -122 -63 -110 C -71 -100 -72 -84 -67 -73 C -63 -65 -55 -61 -47 -63 C -38 -69 -31 -84 -26 -102 Z',
  elephantEar: 'M -40 -106 C -24 -114 -8 -104 -9 -86 C -10 -71 -17 -57 -29 -52 C -36 -55 -41 -65 -43 -77 C -45 -90 -45 -101 -40 -106 Z',
  zebra: 'M -30 -86 C -24 -97 -6 -95 10 -93 C 24 -93 34 -91 38 -83 C 42 -73 38 -61 30 -59 C 18 -57 -6 -57 -20 -59 C -30 -61 -34 -75 -30 -86 Z',
  zebraHead: 'M 6 -4 C 2 -10 -6 -10 -10 -6 C -16 0 -22 10 -26 18 C -28 22 -25 26 -20 25 C -14 23 -8 16 -2 10 C 3 5 8 1 6 -4 Z',
  impala: 'M -28 -84 C -20 -94 6 -94 22 -90 C 32 -86 34 -76 29 -68 C 20 -63 -6 -63 -18 -65 C -27 -68 -31 -77 -28 -84 Z',
  impalaHead: 'M 4 -3 C 1 -7 -6 -7 -10 -4 C -15 0 -19 5 -20 9 C -19 12 -15 12 -11 9 C -6 6 -1 3 3 1 C 5 0 5 -2 4 -3 Z',
  ostrich: 'M -30 -98 C -26 -114 0 -120 22 -114 C 36 -110 44 -98 40 -86 C 34 -78 12 -74 -6 -76 C -22 -78 -32 -86 -30 -98 Z',
  ostrichTail: 'M 34 -112 C 46 -118 56 -110 54 -98 C 49 -101 44 -104 38 -102 Z',
  lion: 'M -30 -84 C -22 -94 6 -92 26 -90 C 38 -88 46 -78 44 -66 C 42 -58 34 -56 22 -56 L -14 -56 C -26 -58 -33 -70 -30 -84 Z',
  lionLying: 'M -30 -40 C -22 -52 6 -52 26 -48 C 40 -46 48 -36 46 -22 C 44 -8 30 -2 10 -1 L -40 -1 C -48 -6 -40 -30 -30 -40 Z',
  lionHead: 'M 6 -10 C 0 -14 -10 -14 -16 -10 C -22 -6 -26 0 -26 4 C -24 10 -16 12 -8 12 C 0 12 6 8 8 2 C 9 -3 9 -7 6 -10 Z',
  wildebeest: 'M -32 -96 C -24 -106 -8 -100 8 -94 C 22 -90 34 -88 38 -80 C 42 -70 38 -60 30 -58 C 18 -56 -6 -56 -20 -58 C -30 -62 -36 -82 -32 -96 Z',
  owl: 'M 0 0 C -9 0 -13 -10 -13 -19 C -13 -27 -10 -32 -7 -34 L -9 -42 L -2 -36 C -1 -36.5 1 -36.5 2 -36 L 9 -42 L 7 -34 C 10 -32 13 -27 13 -19 C 13 -10 9 0 0 0 Z',
};
const cache = {};
const shape = k => cache[k] || (cache[k] = new Path2D(SHAPES[k]));

// a tapered limb or tail through points, from width w0 to w1 (or a width at each point)
function limb(g, pts, w0, w1) {
  const n = pts.length, L = [], R = [], wid = i => (Array.isArray(w0) ? w0[i] : w0 + (w1 - w0) * i / (n - 1));
  if (Array.isArray(w0)) w1 = w0[n - 1];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)];
    let dx = bx - ax, dy = by - ay; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    const w = wid(i) / 2;
    L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]);
  }
  // one outline, always wound clockwise like the round caps and ellipses, so overlapping parts never cancel into holes
  let poly = [...L, ...R.reverse()], area = 0;
  for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length]; area += ax * by - bx * ay; }
  if (area < 0) poly = poly.reverse();
  g.moveTo(poly[0][0], poly[0][1]);
  for (const [x, y] of poly.slice(1)) g.lineTo(x, y);
  g.closePath();
  for (const [[x, y], rad] of [[pts[0], wid(0) / 2], [pts[n - 1], w1 / 2]]) { g.moveTo(x + rad, y); g.arc(x, y, rad, 0, TAU); }
}
const ellipse = (g, x, y, rx, ry, rot = 0) => { g.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
// points turned about a pivot
const turn = (pts, px, py, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]); };

// a leg from the hip to the ground, walking: the foot swings by the stride and lifts on its way forward; a foreleg's
// knee pushes forward as it folds, a hind leg's hock stays back
function leg(g, hx, hy, ph, walk, stride, lift, w, hind, tuck = 0) {
  const L = -hy, sw = Math.sin(ph), up = Math.min(1, Math.max(0, Math.cos(ph)) * walk + tuck);
  let fx = hx + stride * sw * walk, fy = -up * lift;
  if (!hind) fx += up * L * 0.22;
  const mx = (hx + fx) / 2, my = (hy + fy) / 2;
  const kx = hind ? mx + L * 0.12 + up * L * 0.08 : mx - up * L * 0.16, ky = hind ? my - L * 0.06 : my;
  limb(g, [[hx, hy], [kx, ky], [fx, fy]], w);
}

export class Silhouettes {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.flashV = 0; this.bolt = null;
    this.seed = (Date.now() & 0xffff) + 101; this.r = rngOf(this.seed);
    this.resters = null; this.herds = []; this.flocks = []; this.bats = []; this.motes = []; this.fall = []; this.nextFlock = 3; this.nextHerd = 6; this.restFor = 150 + this.r() * 120;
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
    this.W = w; this.H = h; this.k = k;
    this.heroX = w * 0.77;   // the crest: right of the search box, under the sun
    this.cm = h * 0.16 / 290;   // a centimetre on the near ground: an elephant's shoulder a sixth of the height
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, this.look.south].join();
    const before = key(), u0 = this.look.u;
    Object.assign(this.look, look);
    // the first look tells the hour: who rests on the crest, and a herd already part way across
    if (!this.known && look.time) { this.known = true; this.settle(this.pickResters(), true); this.herd(true); }
    if (key() !== before) this.build();
    else if (Math.abs((this.look.u ?? 0.5) - (u0 ?? 0.5)) > 0.002) this.paint();
    if (!this.raf) this.render();
  }

  /* ---------- the picture ---------- */

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night;
    const grade = c => (X.grey ? mixHex(c, night ? mixHex(X.grey, '#0b1820', 0.7) : X.grey, X.k) : c);
    const winter = this.look.season === 'winter' || this.look.season === 'cool' || this.look.wx === 'snow';
    const sky = H0.sky.map(c => grade(winter && !night ? mixHex(c, '#dfe4ec', 0.18) : c));
    const cold = c => (winter ? mixHex(c, night ? '#3d5a6e' : '#d9dfe9', night ? 0.15 : 0.22) : c);
    const ink = X.grey ? mixHex(H0.ink, X.grey, X.k * 0.4) : H0.ink, hills = H0.hills.map((c, i) => cold(mixHex(grade(c), sky[2], X.fog * (1 - i * 0.22))));
    this.pal = { ...H0, X, night, sky, hills, ink, cloud: grade(H0.cloud), herd: mixHex(hills[3], ink, 0.55) };
    const r = rngOf(this.seed + 3), W = this.W, H = this.H;
    // the hills: long low swells, far to near, each its own sum of slow waves
    this.bands = [0.53, 0.6, 0.67, 0.74].map((base, i) => ({ base: base * H, amp: (0.028 + i * 0.004) * H, waves: [0, 1, 2].map(j => [(1 + r() * 1.4) * (j + 1) * TAU / W, r() * TAU, (0.6 / (j + 1)) * (0.7 + r() * 0.6)]) }));
    this.groundWaves = [0, 1].map(j => [(1 + r()) * (j + 1) * TAU / W, r() * TAU, 0.5 / (j + 1)]);
    this.makeTree(); this.makeClouds(); this.paint();
    if (this.known && (!this.resters || !RESTERS[this.resters.kind].includes(this.look.time))) this.settle(this.pickResters(), true);
    if (!this.giraffe) this.giraffe = this.critter('giraffe', 'near', this.tree.x + H * 0.18, -1, { st: 'browse', head: 0.2 });
    this.owl = night ? this.owl || { s: 0.0018 * H, t: 0, turn: 0, flap: 0, next: 3 } : null;
    this.stars = night && X.clouds < 6 ? Array.from({ length: 110 }, () => ({ x: r() * W, y: r() ** 1.5 * H * 0.5, s: 0.5 + r() * 1.1, ph: r() * TAU, f: 0.5 + r() * 2 })) : [];
    this.bats = this.look.time === 'dusk' || (night && X.clouds < 7) ? Array.from({ length: 3 + Math.floor(r() * 3) }, () => ({ x: W * (0.04 + r() * 0.3), y: H * (0.28 + r() * 0.2), ph: r() * TAU, f: 0.3 + r() * 0.4 })) : [];
    this.vultures = !night && X.clouds < 7 ? Array.from({ length: 2 }, () => ({ cx: W * (0.1 + r() * 0.14), cy: H * (0.17 + r() * 0.08), rad: H * (0.03 + r() * 0.02), a: r() * TAU, w: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.1), s: H * 0.012 })) : [];
    this.motes = []; this.fall = [];
    if (!this.raf) this.render();
  }

  bandY(b, x) { let y = b.base; for (const [f, ph, a] of b.waves) y -= Math.sin(x * f + ph) * a * b.amp; return y; }
  // the ground the animals stand on: low on the left, a crest at the right
  groundY(x) {
    const H = this.H, c = (x - this.heroX) / (this.W * 0.22);
    let y = H * 0.83 - Math.exp(-c * c) * H * 0.075;
    for (const [f, ph, a] of this.groundWaves) y -= Math.sin(x * f + ph) * a * H * 0.01;
    return y;
  }
  laneY(lane, x) { return lane === 'near' ? this.groundY(x) + 1 : this.bandY(this.bands[3], x) + 1; }

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H, x0 = this.heroX;
    if (time === 'dawn') return [x0 + W * 0.03, H * (0.55 - 0.15 * u), H * 0.12];
    if (time === 'day') return [x0 - W * 0.05 + W * 0.14 * u, H * (0.3 - 0.07 * Math.sin(Math.PI * u)), H * 0.105];
    if (time === 'dusk') return [x0 + W * 0.02, H * (0.38 + 0.17 * u), H * 0.125];
    return [x0 - W * 0.05 + W * 0.14 * u, H * (0.26 - 0.06 * Math.sin(Math.PI * u)), H * 0.095];
  }

  // the still parts: sky, glow, sun or moon, hills with mist and far acacias, a grain over it; and on a layer of its own
  // the near ground and the acacia, in the ink
  paint() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X;
    const c = this.back || (this.back = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.75);
    sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.55, P.sky[1]); sky.addColorStop(1, P.sky[2]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const [sx, sy, R] = this.sunAt(), strength = P.night ? Math.max(0.35, X.sun) : X.sun;
    if (strength > 0.03) {
      const glow = g.createRadialGradient(sx, sy, R * 0.8, sx, sy, R * 4.2);
      glow.addColorStop(0, rgba(P.glow, 0.55 * strength)); glow.addColorStop(1, rgba(P.glow, 0));
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      g.globalAlpha = strength;
      if (P.night) this.moon(g, sx, sy, R); else { g.fillStyle = P.sun; g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    const far = rngOf(this.seed + 31);
    this.bands.forEach((b, i) => {
      const top = b.base - b.amp * 1.3, grad = g.createLinearGradient(0, top, 0, H);
      grad.addColorStop(0, mixHex(P.hills[i], '#ffffff', 0.06)); grad.addColorStop(0.35, P.hills[i]); grad.addColorStop(1, mixHex(P.hills[i], '#000000', 0.12));
      g.fillStyle = grad; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, this.bandY(b, x));
      g.lineTo(W, H); g.closePath(); g.fill();
      // a distant acacia or two on the middle hills, in a deeper tone of their own
      if (i === 1 || i === 2) {
        g.fillStyle = mixHex(P.hills[i], P.ink, 0.35);
        for (const fx of i === 1 ? [0.9] : [0.4, 0.62]) { const x = W * (fx + (far() - 0.5) * 0.04); this.acacia(g, x, this.bandY(b, x) + H * 0.004, H * (i === 1 ? 0.045 : 0.07), far, 0.5); }
      }
      // mist at its foot, the sky's colour, before the next hill
      const next = this.bands[i + 1]?.base ?? H * 0.8, mist = g.createLinearGradient(0, next - H * 0.1, 0, next + H * 0.02);
      mist.addColorStop(0, rgba(P.sky[2], 0)); mist.addColorStop(1, rgba(P.sky[2], 0.22 + X.fog * 0.4));
      g.fillStyle = mist; g.fillRect(0, next - H * 0.1, W, H * 0.12);
    });
    const n = this.grainTile();
    g.globalAlpha = P.night ? 0.05 : 0.07; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    // the near ground and the acacia, from the top of the crown down
    const top = Math.max(0, Math.floor(this.tree.top - H * 0.02)), f = this.front || (this.front = document.createElement('canvas'));
    f.width = Math.round(W * k); f.height = Math.max(1, Math.round((H - top) * k)); this.frontTop = top;
    const h = f.getContext('2d'); h.setTransform(k, 0, 0, k, 0, -top * k);
    h.fillStyle = P.ink;
    this.drawTree(h);
    h.beginPath(); h.moveTo(0, H);
    for (let x = 0; x <= W + 6; x += 6) h.lineTo(x, this.groundY(x));
    h.lineTo(W, H); h.closePath(); h.fill();
    // on the near ground, between the acacia and the crest: a termite mound and a thorn bush or two
    const br = rngOf(this.seed + 51);
    this.mound(h, W * 0.47, this.groundY(W * 0.47) + H * 0.004, H * 0.072);
    for (const fx of [0.34, 0.58]) this.bush(h, W * fx, this.groundY(W * fx) + H * 0.003, H * (0.03 + br() * 0.012), br);
    h.globalCompositeOperation = 'source-atop'; h.globalAlpha = P.night ? 0.05 : 0.07; h.fillStyle = h.createPattern(n, 'repeat'); h.fillRect(0, top, W, H - top);
  }

  grainTile() {
    if (this._grain) return this._grain;
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'), img = g.createImageData(160, 160), r = rngOf(17);
    for (let i = 0; i < img.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = r() * 255; }
    g.putImageData(img, 0, 0);
    return (this._grain = c);
  }

  // a large pale moon in its phase, with darker craters on its lit part
  moon(g, x, y, R) {
    const m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south, P = this.pal;
    g.fillStyle = mixHex(P.sun, P.sky[1], 0.78); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();   // the dark of the moon, faint
    if (m.lit < 0.03) return;
    g.save(); g.beginPath();
    const tx = (1 - 2 * m.lit) * R;   // the terminator: an ellipse across the disc
    if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
    else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
    g.clip();
    g.fillStyle = P.sun; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.fillStyle = mixHex(P.sun, '#a88f62', 0.22);
    const r = rngOf(9);
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.78, cr = R * (0.04 + r() ** 2 * 0.14); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, cr, 0, TAU); g.fill(); }
    g.restore();
  }

  // the umbrella acacia at the left: a trunk that forks low, limbs curving up and out, and a flat-topped crown of lacy
  // pads at their tips
  makeTree() {
    const H = this.H, W = this.W, x = W * (W / H > 1.2 ? 0.075 : 0.06), base = this.groundY(x) + H * 0.01, height = H * 0.33;
    this.tree = { x, base, height, top: base - height - H * 0.03, perch: null };
  }

  // an acacia at x, rooted at y, so tall; dense from 0 (bare) to 1 (full); fills in the current colour. Returns where
  // a bird could sit.
  acacia(g, x, y, height, r, dense = LEAF[this.look.season] ?? 0.85) {
    const H = this.H, crown = y - height, spread = height * 0.95, segs = [], tips = [];
    let perch = null;
    // the trunk, leaning a little, forking a third of the way up
    const lean = (r() - 0.5) * height * 0.08, fork = [x + lean, y - height * 0.34];
    segs.push([[[x, y], [x + lean * 0.4, y - height * 0.18], fork], [height * 0.075, height * 0.06, height * 0.05]]);
    // limbs that reach out and up, then turn up to the crown, branching as they go
    const grow = (p, ang, len, w, depth) => {
      const bend = (r() - 0.5) * 0.5, below = y => Math.max(y, crown + height * 0.04), kink = (r() - 0.5) * len * 0.26;   // nothing pokes up through the crown; each limb kinks partway
      const mid = [p[0] + Math.cos(ang) * len * 0.5 - Math.sin(ang) * kink, below(p[1] + Math.sin(ang) * len * 0.5 + Math.cos(ang) * kink)];
      const a2 = ang + (ang < -Math.PI / 2 ? 0.35 : -0.35) * (depth > 1 ? 0.6 : 1) + bend * 0.4;
      let end = [mid[0] + Math.cos(a2) * len * 0.5, below(mid[1] + Math.sin(a2) * len * 0.5)];
      if (depth === 0) end = [end[0], Math.max(crown + height * 0.02, Math.min(end[1], crown + height * 0.14))];   // twigs stop at the crown
      segs.push([[p, mid, end], [w, w * 0.8, w * 0.62]]);
      if (!perch && depth === 2 && end[0] > x + height * 0.2) perch = [lerp(p[0], end[0], 0.62), lerp(p[1], end[1], 0.62)];
      if (depth === 0) { tips.push(end); return; }
      const n = 2 + (r() < 0.35 ? 1 : 0);
      for (let i = 0; i < n; i++) grow(end, a2 + (i / (n - 1) - 0.5) * 0.9 + (r() - 0.5) * 0.25, len * (0.62 + r() * 0.12), w * 0.62, depth - 1);
    };
    const limbs = 4;
    for (let i = 0; i < limbs; i++) grow(fork, -Math.PI / 2 + (i / (limbs - 1) - 0.5) * 2.1 + (r() - 0.5) * 0.2, height * (0.36 + r() * 0.1), height * 0.04, 2);
    g.beginPath();
    for (const [pts, w] of segs) limb(g, pts, w);
    g.fill();
    // the crown: one broad layer over the tips, flat on top and a little domed, ragged and gappy below, lacy at its
    // edges; a smaller tier or two hangs lower at the sides
    if (dense > 0.05) {
      g.beginPath();
      const leaf = Math.max(1, height * 0.022), xs = tips.map(t => t[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2, half = (x1 - x0) / 2 + height * 0.1;
      const holes = r() * 100, layer = (mx, half, top, thick, count) => {
        for (let i = 0; i < count; i++) {
          const u = r() * 2 - 1;
          if (r() < Math.abs(u) ** 3 * 0.7) continue;   // thinner toward the ends
          const px = mx + u * half, edge = Math.abs(u);
          if (Math.sin(px * 0.11 + holes) * Math.sin(px * 0.037 + holes * 2) > 0.55 && r() < 0.8) continue;   // gaps of sky
          const t = top + u * u * height * 0.05 + (r() - 0.5) * leaf, th = thick * (1 - edge * edge * 0.55), py = t + r() ** 1.7 * th;
          const sz = leaf * (0.8 + r() * 1.1) * (1 - edge * 0.35);
          ellipse(g, px, py, sz * (1.5 + r() * 0.8), sz * (0.55 + r() * 0.3), (r() - 0.5) * 0.35);
        }
      };
      layer(cx, half, crown + height * 0.02, height * 0.14, Math.round(900 * dense * half / height));
      for (const sd of [-1, 1]) if (r() < 0.75) layer(cx + sd * half * (0.62 + r() * 0.2), half * (0.22 + r() * 0.12), crown + height * (0.14 + r() * 0.06), height * 0.07, Math.round(160 * dense));
      g.fill();
    }
    return perch;
  }

  // a termite mound: a lumpy tower of earth with a lower spire beside it
  mound(g, x, y, h) {
    const w = h * 0.45;
    g.beginPath(); g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 0.8, y - h * 0.3, x - w * 0.55, y - h * 0.55, x - w * 0.36, y - h * 0.7);
    g.bezierCurveTo(x - w * 0.3, y - h * 0.86, x - w * 0.22, y - h, x - w * 0.08, y - h);
    g.bezierCurveTo(x + w * 0.04, y - h * 0.98, x + w * 0.06, y - h * 0.8, x + w * 0.12, y - h * 0.66);
    g.bezierCurveTo(x + w * 0.22, y - h * 0.72, x + w * 0.36, y - h * 0.74, x + w * 0.44, y - h * 0.6);
    g.bezierCurveTo(x + w * 0.52, y - h * 0.45, x + w * 0.7, y - h * 0.3, x + w * 0.78, y - h * 0.2);
    g.bezierCurveTo(x + w * 0.88, y - h * 0.12, x + w, y - h * 0.05, x + w * 1.12, y);
    g.closePath(); g.fill();
  }

  // a thorn bush: twiggy stems fanning up from the ground, small leaves at their tips
  bush(g, x, y, h, r) {
    g.beginPath();
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI + 0.35 + (i / 10) * (Math.PI - 0.7) + (r() - 0.5) * 0.2, len = h * (0.6 + r() * 0.5), bx = x + (r() - 0.5) * h * 0.3;
      const mx = bx + Math.cos(a) * len * 0.5 + (r() - 0.5) * h * 0.15, my = y + Math.sin(a) * len * 0.5, ex = bx + Math.cos(a) * len, ey = y + Math.sin(a) * len * 0.8;
      limb(g, [[bx, y], [mx, my], [ex, ey]], Math.max(1, h * 0.06), Math.max(0.6, h * 0.02));
      for (let j = 0; j < 3; j++) ellipse(g, ex + (r() - 0.5) * h * 0.25, ey + (r() - 0.5) * h * 0.15, h * 0.09, h * 0.045, (r() - 0.5) * 0.6);
    }
    g.fill();
  }

  drawTree(g) {
    const T = this.tree;
    T.perch = this.acacia(g, T.x, T.base, T.height, rngOf(this.seed + 13)) || [T.x + T.height * 0.3, T.base - T.height * 0.7];
  }

  makeClouds() {
    const r = rngOf(this.seed + 21), P = this.pal, W = this.W, H = this.H, k = this.k;
    this.clouds = Array.from({ length: P.X.clouds }, () => {
      const w = H * (0.18 + r() * 0.24), h = H * (0.025 + r() * 0.02), c = document.createElement('canvas');
      c.width = Math.ceil(w * k); c.height = Math.ceil(h * 3 * k);
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = P.cloud; g.globalAlpha = P.night ? 0.6 : 0.85;
      g.beginPath();
      for (let i = 0; i < 3; i++) {   // long lenses, pointed at both ends, laid over one another
        const len = w * (0.55 + r() * 0.45), x0 = (w - len) * r(), cy = h * (1.1 + i * 0.55 + r() * 0.3), th = h * (0.35 + r() * 0.3);
        g.moveTo(x0, cy); g.quadraticCurveTo(x0 + len * 0.45, cy - th * 1.6, x0 + len, cy); g.quadraticCurveTo(x0 + len * 0.55, cy + th * 0.9, x0, cy);
      }
      g.fill();
      return { c, w, h: h * 3, x: r() * (W + w) - w, y: H * (0.07 + r() * 0.28), v: -(4 + r() * 8) * H / 1000 };
    });
  }

  /* ---------- the animals ---------- */

  // one animal: its kind, the lane it walks (the near ground, or the hill behind it), where, which way it faces
  critter(kind, lane, x, dir, extra = {}) {
    const r = this.r;
    return { kind, lane, x, dir, size: 1, ph: r() * TAU, walk: 0, speed: 0, st: 'stand', head: 0, headTo: 0, ear: 0, tail: 0, act: 0, hop: 0, hv: 0, trunk: r() * TAU, next: 2 + r() * 5, male: r() < 0.5, ...extra };
  }

  pickResters() {
    const ok = Object.keys(RESTERS).filter(k => RESTERS[k].includes(this.look.time) && k !== this.resters?.kind);
    return ok[Math.floor(this.r() * ok.length)];
  }

  // a group for the crest: who, and where each stands around it
  groupOf(kind, x, dir) {
    const H = this.H, boost = { lions: 1.75, impala: 1.45, zebras: 1.3, ostrich: 1.25, elephants: 1.1 }[kind], c = (dx, extra) => this.critter(kind, 'near', x + dx * H * boost, dir, { boost, ...extra });
    switch (kind) {
      case 'lions': return [c(0.02, { kind: 'lion', male: true, st: 'lie' }), c(-0.1, { kind: 'lion', male: false, size: 0.85, st: 'lie' })];
      case 'elephants': return [c(0.02, { kind: 'elephant', male: false }), c(-0.1, { kind: 'elephant', size: 0.5 })];
      case 'impala': return [c(0, { kind: 'impala', male: true }), c(-0.07, { kind: 'impala', male: false, st: 'graze', size: 0.92 }), c(0.07, { kind: 'impala', male: false, st: 'graze', size: 0.9 })];
      case 'zebras': return [c(0.02, { kind: 'zebra' }), c(-0.08, { kind: 'zebra', st: 'graze' }), c(-0.15, { kind: 'zebra', size: 0.62 })];
      default: return [c(0, { kind: 'ostrich', male: true })];
    }
  }

  // a group settles on the crest: already there (when the tab opens), or walking in from one side
  settle(kind, already) {
    const dir = this.r() < 0.5 ? -1 : 1, members = this.groupOf(kind, this.heroX, dir < 0 ? -1 : 1);
    if (!already) for (const m of members) { m.home = m.x; m.x = dir < 0 ? this.W + this.H * 0.25 + (m.x - this.heroX) : -this.H * 0.25 + (m.x - this.heroX); m.st = 'arrive'; m.rest = m.kind === 'lion' ? 'lie' : m.st === 'graze' ? 'graze' : 'stand'; }
    else for (const m of members) m.home = m.x;
    for (const m of members) m.dir = dir < 0 ? -1 : 1;
    this.resters = { kind, members };
    this.restFor = 150 + this.r() * 150;
  }

  // a herd filing across the hill behind the crest, in its tone; `midway` when it is already part way over
  herd(midway, which) {
    const r = this.r, W = this.W, H = this.H, ok = Object.keys(HERDS).filter(k => HERDS[k].includes(this.look.time)), kind = which || ok[Math.floor(r() * ok.length)], dir = r() < 0.5 ? -1 : 1;
    const one = { elephants: 'elephant', zebras: 'zebra', impala: 'impala', giraffes: 'giraffe', ostriches: 'ostrich', lions: 'lion', wildebeest: 'wildebeest' }[kind];
    const n = { elephants: 3 + (r() * 2 | 0), zebras: 3 + (r() * 3 | 0), impala: 4 + (r() * 4 | 0), giraffes: 2 + (r() * 2 | 0), ostriches: 2, lions: 2, wildebeest: 5 + (r() * 4 | 0) }[kind];
    const start = midway ? W * (dir < 0 ? 0.75 : 0.3) : dir < 0 ? W + H * 0.1 : -H * 0.1;
    let gap = 0;
    const members = Array.from({ length: n }, (_, i) => {
      const size = (kind === 'elephants' || kind === 'zebras') && i === n - 1 ? 0.55 : 0.85 + r() * 0.2;
      const m = this.critter(one, 'mid', start - dir * gap, dir, { st: 'walk', size, male: i === 0 });
      gap += H * (0.035 + r() * 0.03) * (SHOULDER[one] / 150) * 0.6 + H * 0.02;
      return m;
    });
    this.herds.push({ kind, members });
  }

  /* ---------- living ---------- */

  poke(x, y) {
    const hit = this.everyone().filter(c => c.lane === 'near' && c.box && x > c.box[0] && x < c.box[2] && y > c.box[1] && y < c.box[3] + 6).pop()
      || this.everyone().filter(c => c.lane === 'mid' && c.box && x > c.box[0] && x < c.box[2] && y > c.box[1] && y < c.box[3] + 6).pop();
    if (hit) { this.answer(hit); return; }
    if (this.owl && this.tree.perch) { const [px, py] = this.tree.perch; if (Math.hypot(x - px, y - (py - 20 * this.owl.s)) < 40 * this.owl.s) { this.owl.flap = 1; this.owl.turn = 1; this.cue?.('hoot', px / this.W); return; } }
    if (y > this.H * 0.45) this.flock(x, this.groundY(x), true);
  }

  everyone() { return [this.giraffe, ...(this.resters?.members || []), ...this.herds.flatMap(h => h.members)].filter(Boolean); }

  // an animal answers a click: a lion roars, an elephant trumpets, an impala leaps, a zebra tosses its head, a giraffe
  // swings its neck round, an ostrich flaps
  answer(c) {
    const pan = c.x / this.W;
    c.act = 2.4;
    if (c.kind === 'lion') { this.cue?.('roar', pan); if (c.st === 'lie') c.head = 0; }
    else if (c.kind === 'elephant') this.cue?.('trumpet', pan);
    else if (c.kind === 'impala') { c.hv = -this.H * (c.lane === 'near' ? 0.42 : 0.25); this.cue?.('gust', pan); for (const o of this.everyone()) if (o !== c && o.kind === 'impala' && o.lane === c.lane && o.hop >= 0) o.hv = -this.H * (c.lane === 'near' ? 0.32 : 0.2); }
    else if (c.kind === 'zebra' || c.kind === 'wildebeest') { c.hv = -this.H * 0.08; this.cue?.('yip', pan); }
    else if (c.kind === 'giraffe') { c.headTo = -0.55; this.cue?.('mist', pan); }
    else if (c.kind === 'ostrich') this.cue?.('flutter', pan);
  }

  /** birds: a flock crossing high up, or (startled) rising from the grass and away */
  flock(x, y, startled) {
    const r = this.r, W = this.W, H = this.H, dir = startled ? (r() < 0.5 ? -1 : 1) : x < W / 2 ? 1 : -1, n = startled ? 5 + (r() * 4 | 0) : 5 + (r() * 5 | 0);
    const birds = Array.from({ length: n }, (_, i) => {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      return startled ? { x: x + (r() - 0.5) * H * 0.08, y: y - r() * H * 0.02, vx: dir * (60 + r() * 60) * H / 1000, vy: -(90 + r() * 70) * H / 1000, ph: r() * TAU, s: (5 + r() * 2) * H / 1000 }
        : { x: x - dir * row * H * 0.03, y: y + side * row * H * 0.016, vx: dir * 55 * H / 1000, vy: (r() - 0.5) * 4 * H / 1000, ph: r() * TAU, s: (6 + r() * 2) * H / 1000 };
    });
    this.flocks.push({ birds, age: 0 });
  }

  thunder() {
    this.flashV = 1; const W = this.W, H = this.H, r = this.r, pts = [[W * (0.15 + r() * 0.4), 0]];
    for (let i = 1; i < 9; i++) pts.push([pts[i - 1][0] + (r() - 0.5) * W * 0.04, i * H * 0.065]);
    this.bolt = { pts, until: this.t + 0.25 };
    for (const c of this.everyone()) if (c.lane === 'near') { c.act = Math.max(c.act, 1.2); if (c.kind === 'impala') c.hv = -this.H * 0.3; }
  }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X;
    this.flashV *= Math.exp(-dt * 5);
    if (this.bolt && t > this.bolt.until) this.bolt = null;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x + c.w < 0) c.x = W; }
    if (!P.night && X.clouds < 7 && (this.nextFlock -= dt) <= 0) { this.nextFlock = 14 + r() * 20; this.flock(r() < 0.5 ? -H * 0.1 : W + H * 0.1, H * (0.12 + r() * 0.22), false); }
    for (const f of this.flocks) { f.age += dt; for (const b of f.birds) { b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * 9; if (b.vy < 0) b.vy *= Math.exp(-dt * 0.4); } }
    this.flocks = this.flocks.filter(f => f.age < 40 && f.birds.some(b => b.x > -60 && b.x < W + 60 && b.y > -60));

    // the crest's group: rests a while, then gets up and walks off, and another comes
    const R = this.resters;
    if (R && (this.restFor -= dt) <= 0 && R.members.every(m => m.st !== 'arrive')) {
      const dir = r() < 0.5 ? -1 : 1;
      for (const m of R.members) { m.st = 'leave'; m.dir = dir; m.head = 0; m.headTo = 0; }
      this.leaving = R; this.settle(this.pickResters(), false);
    }
    if (this.leaving && this.leaving.members.every(m => m.x < -H * 0.4 || m.x > W + H * 0.4)) this.leaving = null;
    // herds on the hill: one now and then, never more than two at once
    if ((this.nextHerd -= dt) <= 0) { this.nextHerd = 25 + r() * 30; if (this.herds.length < 2) this.herd(false); }
    this.herds = this.herds.filter(h => h.members.some(m => m.x > -H * 0.3 && m.x < W + H * 0.3) || h.members.every(m => (m.dir > 0 ? m.x < 0 : m.x > W)));
    for (const c of [...this.everyone(), ...(this.leaving?.members || [])]) this.live(c, dt);

    if (this.owl) {
      const o = this.owl; o.t += dt; o.flap *= Math.exp(-dt * 2.5); o.turn *= Math.exp(-dt * 1.5);
      if ((o.next -= dt) <= 0) { o.next = 3 + r() * 6; o.turn = (r() - 0.5) * 2; }
    }
    for (const b of this.bats) b.ph += dt * b.f;
    for (const v of this.vultures) v.a += v.w * dt;

    // what falls: rain, snow, dust, the season's blossom or leaves, fireflies on warm nights
    const want = X.rain ? Math.round(150 * X.rain * W / 1440) : X.snow ? Math.round(160 * W / 1440) : X.dust ? 90 : 0;
    if (this.motes.length < want) for (let i = this.motes.length; i < want; i++) this.motes.push(this.mote(true));
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) {
      m.y += m.vy * dt; m.x += (m.vx + (X.snow ? Math.sin(t * m.f + m.ph) * 10 * H / 1000 : 0)) * dt;
      if (m.y > H + 10 || m.x < -20 || m.x > W + 20) Object.assign(m, this.mote(false));
    }
    const petal = FALLING[this.look.season], T = this.tree;
    if (petal && !X.rain && this.fall.length < 14 && r() < dt * 1.2) this.fall.push({ x: T.x + (r() - 0.5) * T.height * 1.1, y: T.base - T.height * (0.85 + r() * 0.12), vx: (8 + r() * 14) * H / 1000, vy: (12 + r() * 10) * H / 1000, ph: r() * TAU, col: petal });
    for (const f of this.fall) { f.x += (f.vx + Math.sin(t * 2 + f.ph) * 10 * H / 1000) * dt; f.y += f.vy * dt; f.ph += dt * 3; }
    this.fall = this.fall.filter(f => f.y < this.groundY(f.x) + 4);
    if (!this.flies && P.night && ['summer', 'monsoon', 'postmonsoon', 'hot'].includes(this.look.season) && !X.rain && !X.snow) this.flies = Array.from({ length: 16 }, () => ({ x: r() * W, y: H * (0.65 + r() * 0.25), ph: r() * TAU, vx: 0, vy: 0 }));
    if (this.flies && !P.night) this.flies = null;
    if (this.flies) for (const f of this.flies) { f.vx += (r() - 0.5) * 30 * dt; f.vy += (r() - 0.5) * 30 * dt; f.vx *= 0.97; f.vy *= 0.97; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt; if (f.y < H * 0.55) f.vy += 6 * dt; }
  }

  // one animal's moment: walking in, resting, grazing, looking about, walking off; a hop when startled
  live(c, dt) {
    const r = this.r, H = this.H, s = this.cm * SHOULDER[c.kind] / 100 * c.size * (c.lane === 'mid' ? 0.5 : c.boost || 1);
    c.s = s;
    if (c.hv < 0 || c.hop < 0) { c.hv += H * 1.6 * dt; c.hop += c.hv * dt; if (c.hop >= 0) { c.hop = 0; c.hv = 0; } }
    c.act = Math.max(0, c.act - dt); c.ear *= Math.exp(-dt * 3);
    const pace = { giraffe: 26, elephant: 22, zebra: 30, impala: 32, ostrich: 40, lion: 26, wildebeest: 30 }[c.kind];   // units a second
    // the giraffe at the acacia browses a while, then strolls a few steps out, turns to look about or to nibble low,
    // and strolls back (never far: its head stays clear of the search box)
    if (c === this.giraffe) {
      const home = this.tree.x + H * 0.18;
      if (c.st === 'stroll') {
        if (Math.abs(c.to - c.x) < s * 2) { c.x = c.to; c.st = c.to === home ? 'browse' : 'stand'; c.stay = c.st === 'browse' ? 20 + r() * 25 : 8 + r() * 10; c.dir = -1; c.next = 0.5; }
      } else if ((c.stay = (c.stay ?? 10 + r() * 10) - dt) <= 0 && c.act <= 0) {
        // out to the right if there is room before the search box, else back under the crown
        const room = this.W * 0.32 - H * 0.02 - 64 * s - home;
        c.to = c.st !== 'browse' ? home : room > H * 0.05 ? home + Math.min(room, H * (0.04 + r() * 0.05)) : home - H * (0.04 + r() * 0.04);
        c.st = 'stroll'; c.dir = Math.sign(c.to - c.x) || 1;
      }
    }
    let walking = c.st === 'walk' || c.st === 'arrive' || c.st === 'leave' || c.st === 'stroll';
    if (c.st === 'arrive' && Math.abs(c.home - c.x) < s * 4) { c.x = c.home; c.st = c.rest; c.dir = r() < 0.5 ? -1 : 1; walking = false; }
    if (walking) { c.x += c.dir * pace * s * dt * (c.st === 'stroll' ? 0.55 : 1); if (c.st === 'arrive') c.dir = Math.sign(c.home - c.x) || c.dir; }
    c.walk = ease(c.walk, walking ? 1 : 0, 5, dt);
    c.ph += dt * pace / 22 * TAU * 0.5 * Math.max(c.walk, 0.0001);
    // now and then something small: the head goes down to graze or up to look, an ear, the tail
    if ((c.next -= dt) <= 0) {
      c.next = 3 + r() * 6;
      c.ear = 0.4 + r() * 0.3;
      if (!walking && c.kind !== 'lion' && c.kind !== 'ostrich') c.headTo = r() < (c.st === 'graze' ? 0.7 : 0.3) ? 1 : 0;
      if (c.kind === 'giraffe') {   // browsing, up into the crown; standing, it looks about, or lowers its neck to nibble
        c.next = 2 + r() * 3;
        c.headTo = c.st === 'browse' ? (r() < 0.75 ? 0.22 + r() * 0.16 : 0) : r() < 0.35 ? -1.25 : r() < 0.5 ? -0.25 : 0.1;
        if (c.st === 'stand' && r() < 0.35) c.dir = -c.dir;   // turns to look the other way
      }
      if (c.kind === 'lion') c.headTo = r() < 0.3 ? 0.4 : 0;
    }
    if (walking) c.headTo = c.kind === 'giraffe' ? -0.35 : 0.15;
    c.head = ease(c.head, c.act > 0.4 && c.kind !== 'giraffe' ? -0.15 : c.headTo, c.act > 0 ? 6 : 1.4, dt);
    c.tail = Math.sin(this.t * 1.3 + c.ph * 0.3) * 0.5 + (c.act > 0 ? Math.sin(this.t * 14) * 0.5 : 0);
    c.trunk += dt * (c.act > 0 ? 0 : 0.8);
  }

  mote(anywhere) {
    const r = this.r, W = this.W, H = this.H, X = this.pal.X, s = H / 1000;
    if (X.dust) return { x: anywhere ? r() * W : W + 10, y: H * (0.2 + r() * 0.7), vx: -(160 + r() * 140) * s, vy: (r() - 0.5) * 20 * s, f: 0, ph: 0, rad: (1 + r() * 1.5) * s };
    if (X.snow) return { x: r() * W, y: anywhere ? r() * H : -10, vx: -8 * s, vy: (28 + r() * 30) * s, f: 0.5 + r(), ph: r() * TAU, rad: (1.4 + r() * 2.2) * s };
    return { x: r() * (W + 60), y: anywhere ? r() * H : -20, vx: -60 * s * X.rain, vy: (650 + r() * 250) * s, f: 0, ph: 0, rad: 1 };
  }

  /* ---------- drawing ---------- */

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    if (this.stars.length) {
      g.fillStyle = '#f2ecd6'; g.beginPath();
      for (const s of this.stars) { const rad = s.s * (0.6 + 0.4 * Math.sin(t * s.f + s.ph)); g.moveTo(s.x + rad, s.y); g.arc(s.x, s.y, rad, 0, TAU); }
      g.fill();
    }
    for (const c of this.clouds) g.drawImage(c.c, c.x, c.y - c.h / 2, c.w, c.h);

    // birds and bats, in the ink
    g.fillStyle = P.ink; g.strokeStyle = P.ink; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    for (const f of this.flocks) for (const b of f.birds) this.bird(g, b.x, b.y, b.s, Math.sin(b.ph));
    for (const v of this.vultures) this.bird(g, v.cx + Math.cos(v.a) * v.rad, v.cy + Math.sin(v.a) * v.rad * 0.35, v.s * (0.9 + Math.sin(v.a) * 0.1), 0.12 + Math.cos(v.a * 2) * 0.05);   // vultures circling, wings held flat
    for (const b of this.bats) { const x = b.x + Math.sin(b.ph * 2.3) * H * 0.06 + Math.sin(b.ph * 5.1) * H * 0.01, y = b.y + Math.sin(b.ph * 3.1) * H * 0.03; this.bat(g, x, y, H * 0.009, Math.sin(t * 22 + b.ph * 7)); }
    g.fill();

    // the herds on the hill, then the near ground and the acacia in front of them
    for (const h of this.herds) for (const c of h.members) this.draw(g, c, P.herd);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.front, 0, Math.round(this.frontTop * k)); g.setTransform(k, 0, 0, k, 0, 0);

    // the ground's grass, swaying
    const wind = this.look.wx === 'storm' || this.look.wx === 'dust' ? 2.2 : this.look.wx === 'rain' ? 1.4 : 1;
    g.fillStyle = P.ink; g.beginPath();
    const step = H * 0.0075;
    for (let x = 0, i = 0; x < W; x += step, i++) {
      const y = this.groundY(x) + 1, near = Math.exp(-(((x - this.heroX) / (W * 0.25)) ** 2)), hgt = H * (0.006 + 0.012 * ((i * 7919 % 13) / 13) + 0.008 * near);
      const lean = Math.sin(t * 1.3 + x * 0.02) * 0.25 * wind + 0.1;
      g.moveTo(x - step * 0.45, y); g.quadraticCurveTo(x, y - hgt * 0.6, x + Math.sin(lean) * hgt, y - hgt * Math.cos(lean)); g.lineTo(x + step * 0.45, y);
    }
    g.fill();

    for (const c of [this.giraffe, ...(this.leaving?.members || []), ...(this.resters?.members || [])]) if (c) this.draw(g, c, P.ink);
    if (this.owl && this.tree.perch) this.drawOwl(g);

    // falling blossom and leaves, fireflies, rain, snow, dust
    for (const f of this.fall) { g.fillStyle = f.col; g.beginPath(); ellipse(g, f.x, f.y, H * 0.004, H * 0.0022, f.ph); g.fill(); }
    if (this.flies) for (const f of this.flies) { const a = 0.5 + 0.5 * Math.sin(f.ph * 2.2); g.fillStyle = `rgba(230,255,170,${a})`; g.beginPath(); g.arc(f.x, f.y, H * 0.0024, 0, TAU); g.fill(); g.fillStyle = `rgba(230,255,170,${a * 0.18})`; g.beginPath(); g.arc(f.x, f.y, H * 0.009, 0, TAU); g.fill(); }
    if (this.motes.length) {
      if (X.rain) { g.strokeStyle = rgba(P.night ? '#a9c7cc' : '#fff4e6', 0.35); g.lineWidth = 1; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x + m.vx * 0.022, m.y - m.vy * 0.022); } g.stroke(); }
      else { g.fillStyle = X.snow ? 'rgba(255,255,255,0.85)' : 'rgba(150,110,70,0.5)'; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x + m.rad, m.y); g.arc(m.x, m.y, m.rad, 0, TAU); } g.fill(); }
    }
    if (this.bolt) { g.strokeStyle = 'rgba(255,250,235,0.95)'; g.lineWidth = H * 0.003; g.beginPath(); this.bolt.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(255,248,235,${this.flashV * 0.35})`; g.fillRect(0, 0, W, H); }
  }

  bird(g, x, y, s, flap) {
    const lift = flap * s * 0.9;
    g.moveTo(x - s * 1.6, y - lift); g.quadraticCurveTo(x - s * 0.7, y - s * 0.5 - lift * 0.3, x, y); g.quadraticCurveTo(x + s * 0.7, y - s * 0.5 - lift * 0.3, x + s * 1.6, y - lift);
    g.quadraticCurveTo(x + s * 0.7, y - s * 0.15 - lift * 0.2, x, y + s * 0.32); g.quadraticCurveTo(x - s * 0.7, y - s * 0.15 - lift * 0.2, x - s * 1.6, y - lift);
  }

  bat(g, x, y, s, flap) {
    const f = flap * s * 0.8;
    g.moveTo(x, y);
    g.lineTo(x - s * 0.8, y - s * 0.4 - f); g.lineTo(x - s * 1.6, y - f * 1.2); g.lineTo(x - s * 1.2, y + s * 0.15 - f * 0.3); g.lineTo(x - s * 0.8, y + s * 0.05); g.lineTo(x - s * 0.4, y + s * 0.3);
    g.lineTo(x, y + s * 0.15);
    g.lineTo(x + s * 0.4, y + s * 0.3); g.lineTo(x + s * 0.8, y + s * 0.05); g.lineTo(x + s * 1.2, y + s * 0.15 - f * 0.3); g.lineTo(x + s * 1.6, y - f * 1.2); g.lineTo(x + s * 0.8, y - s * 0.4 - f);
    g.closePath();
  }

  // one animal, at its place on its lane, filled in the given tone; its box kept for clicks
  draw(g, c, col) {
    if (!c.s || c.x < -this.H * 0.5 || c.x > this.W + this.H * 0.5) { c.box = null; return; }
    const y = this.laneY(c.lane, c.x) + c.hop, s = c.s, [bw, bh] = BOX[c.kind];
    c.box = [c.x - bw * s * 0.6, y - bh * s, c.x + bw * s * 0.6, y];
    g.save(); g.translate(c.x, y); g.scale(c.dir > 0 ? -s : s, s); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
    const air = c.hop < 0 ? 1 : 0, W = c.walk, ph = c.ph, bob = -Math.abs(Math.sin(ph)) * 2 * W;
    const far = mixHex(col, this.pal.hills[1], c.lane === 'near' ? 0.17 : 0.12);   // the legs on the far side, and an ear's edge, a shade paler
    g.translate(0, bob);
    g.beginPath();
    switch (c.kind) {
      case 'giraffe': {   // pacing: the legs on one side together
        [[-20, -66, 0.5, 0, [8, 4.6, 3.4]], [31, -68, 0.5, 1, [13, 5, 3.4]], [-28, -66, 0, 0, [9, 5, 3.8]], [24, -68, 0, 1, [14, 5.5, 3.8]]].forEach(([hx, hy, o, hind, w], i) => { if (i === 2) this.farFill(g, far, col); leg(g, hx, hy, ph + o * TAU, W, 17, 9, w, hind); });
        g.fill(); g.fill(shape('giraffe'));
        g.beginPath(); limb(g, [[38, -86], [43 + c.tail * 3, -68], [44 + c.tail * 5, -50]], 2.4, 1.4); ellipse(g, 44 + c.tail * 5, -46, 2.6, 5.5); g.fill();
        // the neck and head turn about the shoulders: up into the crown to browse (tugging at the leaves now and then),
        // forward as it walks, down to nibble low, round when startled; the jaw works as it chews
        const tug = c.st === 'browse' && c.walk < 0.2 ? Math.max(0, Math.sin(this.t * 1.1 + c.ph)) ** 6 * 0.08 : 0;
        const a = c.head * 0.55 + Math.sin(this.t * 0.6 + c.ph) * 0.03 - tug + (W ? Math.sin(ph * 2) * 0.04 : 0);
        const neck = turn([[-30, -94], [-44, -138], [-58, -182]], -30, -94, a), mane = turn([[-23, -98], [-37, -140], [-52, -180]], -30, -94, a), [hx, hy] = neck[2];
        g.beginPath(); limb(g, neck, [25, 15, 9.5]); limb(g, mane, [5, 4, 3]); g.fill();
        const chew = c.walk < 0.3 && c.act <= 0 ? Math.sin(this.t * 5.5) * 0.035 : 0;
        g.save(); g.translate(hx, hy); g.rotate(a * 0.7 - (c.act > 0 ? 0.2 : 0) + chew); g.fill(shape('giraffeHead'));
        g.beginPath(); limb(g, [[0, -7], [1, -16]], 2.6, 2); limb(g, [[3, -6], [5, -15]], 2.6, 2); ellipse(g, 1, -16.5, 2.2, 2.2); ellipse(g, 5, -15.5, 2.2, 2.2);
        g.moveTo(5, -4); g.lineTo(14 + c.ear * 2, -9 - c.ear * 3); g.lineTo(7, -1); g.closePath(); g.fill();
        g.restore();
        break;
      }
      case 'elephant': {
        [[-16, -52, 0.75, 0, [17, 14, 15]], [36, -54, 0.25, 1, [19, 14, 15]], [-28, -52, 0.25, 0, [18, 15, 16]], [27, -54, 0.75, 1, [21, 15, 16]]].forEach(([hx, hy, o, hind, w], i) => { if (i === 2) this.farFill(g, far, col); leg(g, hx, hy, ph + o * TAU, W, 12, 6, w, hind); });
        g.fill(); g.fill(shape('elephant')); g.fill(shape('elephantHead'));
        g.beginPath(); limb(g, [[46, -82], [49 + c.tail * 2, -64], [49 + c.tail * 3, -52]], 2.8, 1.6); ellipse(g, 49 + c.tail * 3, -50, 2.2, 3.5); g.fill();
        // the ear flaps out from the head now and then; the trunk swings, or goes up to trumpet
        g.save(); g.translate(-40, -104); g.rotate(-0.1 - (Math.sin(this.t * 1.6 + c.ph) * 0.5 + 0.5) * 0.16 - c.ear * 0.3); g.translate(40, 104); g.fill(shape('elephantEar')); g.strokeStyle = far; g.lineWidth = 1.3; g.stroke(shape('elephantEar')); g.restore();
        const up = Math.min(1, c.act / 0.6) * (c.act > 0 ? 1 : 0), sw = Math.sin(c.trunk) * 6 * (1 - up);
        const trunk = [[-66, -76], [lerp(-70 + sw * 0.3, -80, up), lerp(-52, -98, up)], [lerp(-68 + sw * 0.8, -86, up), lerp(-28, -118, up)], [lerp(-62 + sw, -80, up), lerp(-6, -130, up)]];
        g.beginPath(); limb(g, trunk, [16, 11, 7.5, 5]); limb(g, [[-58, -66], [-74, -58], [-88, -64]], [6.5, 4.6, 2]); limb(g, [[-56, -68], [-68, -62], [-79, -67]], [5, 3.6, 1.6]); g.fill();   // the trunk and the tusks
        break;
      }
      case 'zebra': case 'wildebeest': {
        [[-17, -60, 0.75, 0, [7, 4.5, 3.6]], [33, -64, 0.25, 1, [11, 4.6, 3.6]], [-24, -60, 0.25, 0, [8, 5, 4]], [27, -64, 0.75, 1, [12, 5, 4]]].forEach(([hx, hy, o, hind, w], i) => { if (i === 2) this.farFill(g, far, col); leg(g, hx, hy, ph + o * TAU, W, 15, 9, w, hind); });
        g.fill(); g.fill(shape(c.kind));
        g.beginPath(); limb(g, [[38, -86], [43 + c.tail * 3, -66], [44 + c.tail * 4, -50]], 3, 2); ellipse(g, 44 + c.tail * 4, -47, 2.6, 5); g.fill();
        const a = -c.head * 1.15 + (c.act > 1.6 ? -Math.sin((2.4 - c.act) * 12) * 0.25 : 0), wb = c.kind === 'wildebeest';
        const neck = turn([[-24, -80], [-38, -96], [-52, -108]], -24, -80, a), mane = turn([[-19, -88], [-35, -104], [-50, -117]], -24, -80, a), [hx, hy] = neck[2];
        g.beginPath(); limb(g, neck, [24, 18, 13]); if (!wb) limb(g, mane, 7, 4); g.fill();
        g.save(); g.translate(hx, hy); g.rotate(a * 0.6 + 0.1); g.scale(1.25, 1.25); g.fill(shape('zebraHead'));
        g.beginPath(); g.moveTo(2, -8); g.lineTo(1 - c.ear * 3, -20); g.lineTo(6, -9); g.closePath(); g.moveTo(5, -7); g.lineTo(7, -19); g.lineTo(9, -6); g.closePath();
        if (wb) { limb(g, [[2, -6], [-6, -14], [-3, -20]], 3, 1.5); limb(g, [[4, -6], [12, -13], [10, -19]], 3, 1.5); limb(g, [[-8, 10], [-6, 22]], 6, 3); }   // horns and a beard
        g.fill(); g.restore();
        break;
      }
      case 'impala': {
        const tuck = air;
        [[-16, -66, 0.75, 0, [5.5, 3.2, 2.5]], [29, -68, 0.25, 1, [9, 3.4, 2.5]], [-22, -66, 0.25, 0, [6, 3.4, 2.6]], [24, -68, 0.75, 1, [10, 3.6, 2.6]]].forEach(([hx, hy, o, hind, w], i) => { if (i === 2) this.farFill(g, far, col); leg(g, hx, hy, ph + o * TAU, W, 16, 10, w, hind, tuck * 0.9); });
        g.fill(); g.fill(shape('impala'));
        g.beginPath(); limb(g, [[33, -84], [37, -77 + c.tail * 2]], 3.4, 2.4); g.fill();
        const a = -c.head * 1.25, neck = turn([[-22, -86], [-30, -104], [-36, -122]], -22, -86, a), [hx, hy] = neck[2];
        g.beginPath(); limb(g, neck, [13, 10, 8]); g.fill();
        g.save(); g.translate(hx, hy); g.rotate(a * 0.6); g.fill(shape('impalaHead'));
        g.beginPath(); g.moveTo(4, -4); g.lineTo(14 + c.ear * 2, -10 - c.ear * 3); g.lineTo(7, -1); g.closePath();
        if (c.male) for (const dx of [0, 3]) limb(g, [[dx, -5], [dx + 2, -20], [dx - 3, -34], [dx + 1, -46]], [3.2, 2.6, 1.9, 1.2]);
        g.fill(); g.restore();
        break;
      }
      case 'ostrich': {
        const run = W;
        [[6, 0.5], [-4, 0]].forEach(([hx, o], i) => { if (i === 1) this.farFill(g, far, col); leg(g, hx, -78, ph * 1.4 + o * TAU, run, 24, 16, [10, 4, 3.5], true); });
        g.fill(); g.fill(shape('ostrich')); g.fill(shape('ostrichTail'));
        const lean = run * 0.25 + (c.act > 0 ? Math.sin(this.t * 16) * 0.1 : 0), neck = turn([[-24, -100], [-34, -140], [-30, -178]], -24, -100, -lean), [hx, hy] = neck[2];
        g.beginPath(); limb(g, neck, [9, 5, 4]); ellipse(g, hx, hy - 2, 6, 5); g.moveTo(hx - 4, hy - 4); g.lineTo(hx - 16, hy - 1); g.lineTo(hx - 4, hy + 1); g.closePath();
        if (c.act > 0) { const f = Math.sin(this.t * 20) * 8; g.moveTo(-6, -104); g.lineTo(-30, -126 + f); g.lineTo(-20, -96); g.closePath(); }   // wings out
        g.fill();
        break;
      }
      case 'lion': {
        const lying = c.st === 'lie' && W < 0.5;
        if (lying) {   // lying on the crest, the head up, the forepaws out in front, the tail along the ground
          g.fill(shape('lionLying'));
          limb(g, [[-30, -10], [-56, -4], [-62, -2]], [12, 9, 8]); limb(g, [[-22, -8], [-46, -2], [-52, -1]], [10, 8, 7]);
          limb(g, [[44, -16], [62, -6], [80, -3], [90 + c.tail * 4, -6]], [4, 3, 2.6, 2.4]); ellipse(g, 92 + c.tail * 4, -7, 4, 3);
          limb(g, [[-22, -32], [-34, -52]], 20, 15);   // the neck, up off the paws
          g.fill(); g.beginPath();
          this.lionHead(g, c, -36, -56, -c.head * 0.5 - (c.act > 0.3 ? 0.35 : 0));
        } else {
          [[-16, -58, 0.75, 0, [11, 8, 7]], [32, -60, 0.25, 1, [15, 8, 7]], [-24, -58, 0.25, 0, [12, 8.5, 7.5]], [26, -60, 0.75, 1, [16, 8.5, 7.5]]].forEach(([hx, hy, o, hind, w], i) => { if (i === 2) this.farFill(g, far, col); leg(g, hx, hy, ph + o * TAU, W, 15, 8, w, hind); });
          g.fill(); g.fill(shape('lion'));
          g.beginPath(); limb(g, [[44, -80], [56, -66 + c.tail * 3], [60, -44], [66 + c.tail * 4, -32]], 3.2, 2.2); ellipse(g, 67 + c.tail * 4, -30, 3.5, 4.5); g.fill();
          g.beginPath();
          this.lionHead(g, c, -36, -86, -(c.act > 0.3 ? 0.35 : 0) + c.head * 0.3);
        }
        break;
      }
    }
    g.restore();
  }

  // fill what is drawn so far (the far legs) in the paler tone, and go on in the animal's own
  farFill(g, far, col) { g.fillStyle = far; g.fill(); g.fillStyle = col; g.beginPath(); }

  // a lion's head (a mane round it if male), at x, y in its frame, tipped back by a when it roars
  lionHead(g, c, x, y, a) {
    g.save(); g.translate(x, y); g.rotate(a);
    if (c.male) {
      const n = 22;
      for (let i = 0; i <= n; i++) { const t = i / n * TAU, rr = (i % 2 ? 21 : 24.5) + Math.sin(i * 2.7) * 1.6; g.lineTo(6 + Math.cos(t) * rr * 0.9, 2 + Math.sin(t) * rr); }
      g.closePath();
    }
    g.fill(); g.fill(shape('lionHead'));
    g.beginPath(); ellipse(g, 3, -12, 3.5, 3.5);
    if (c.act > 0.3) { g.moveTo(-24, 4); g.lineTo(-30, 10); g.lineTo(-18, 12); g.closePath(); }   // the jaw dropped, roaring
    g.fill();
    g.restore();
  }

  drawOwl(g) {
    const o = this.owl, [px, py] = this.tree.perch, s = o.s;
    g.save(); g.translate(px, py); g.scale(s * (1 - Math.abs(o.turn) * 0.08), s); g.fillStyle = this.pal.ink;
    g.fill(shape('owl'));
    if (o.flap > 0.05) {   // wings out
      const w = o.flap * 16;
      g.beginPath(); g.moveTo(-10, -26); g.lineTo(-10 - w, -30 + Math.sin(this.t * 20) * 4); g.lineTo(-10 - w * 0.6, -12); g.closePath();
      g.moveTo(10, -26); g.lineTo(10 + w, -30 + Math.sin(this.t * 20) * 4); g.lineTo(10 + w * 0.6, -12); g.closePath(); g.fill();
    }
    g.restore();
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.flocks.length || this.herds.length || this.leaving || this.everyone().some(c => c.hop < 0 || c.act > 0 || c.walk > 0.05) || this.flashV > 0.02 || this.motes.length > 0;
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
  /** A still frame (motion off): everyone where they are, at rest. */
  renderStill() { for (let i = 0; i < 30; i++) this.step(1 / 30); for (const c of this.everyone()) { c.hop = 0; c.hv = 0; } this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
