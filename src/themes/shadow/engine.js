// Shadow wall: a plaster wall in a quiet room, and the sun coming in through a window to lie on it. The light falls as
// a slanted patch crossed by the window's bars and by the shadows of a branch outside, which sway in the wind; the
// edges of the shadows are soft, and softer the further their leaf is from the glass. The patch follows the sun: long,
// low and rosy at dawn, high and white by day, long and golden at dusk, and at night a faint cool square of moonlight,
// as bright as the moon is full. The branch follows the season (bare in winter, blossom in spring, full in summer,
// thinning in autumn with leaves drifting down), and the weather comes in too: clouds dim the patch as they pass, rain
// beads on the glass and throws bright-centred drops and trickles onto the wall, snow falls past outside, storms
// flash. Dust turns in the beam. On the sill stand the season's things, and a sheer curtain breathes beside them. A cat
// comes along the sill, a bicycle, a walker or a kite goes by outside, and rarely something stranger (things.js). Click
// and a gust shakes the branch; now and then a bird lands on it, and flies off if you do; the cat has its own ideas.
//
// Drawn on a plain 2D canvas: the wall is painted once in shade and once in light; each frame the light is let through
// a small soft mask of the patch, its bars and the branch's shadows.

import { FOLIAGE, PETAL, VISITORS, drawCurtain, drawSill, drawVisitor } from './things.js';

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the hour: the wall in shade, the light, how strong, and where the patch lies (centre, size, slant of its sides)
const HOUR = {
  dawn: { shade: '#bba9a6', light: '#ffcfaa', I: 0.9, patch: u => ({ cx: 0.68 - 0.08 * u, cy: 0.46, w: 0.4, h: 0.62, sl: -0.3, lean: 0.12 }) },
  day: { shade: '#c5bdb1', light: '#fff0d4', I: 1, patch: u => ({ cx: 0.64 - 0.1 * u, cy: 0.52, w: 0.36, h: 0.74, sl: -0.12 + 0.24 * u, lean: 0.04 }) },
  dusk: { shade: '#c4ac9d', light: '#ffb871', I: 0.95, patch: u => ({ cx: 0.4 - 0.06 * u, cy: 0.44, w: 0.44, h: 0.6, sl: 0.32, lean: -0.12 }) },
  night: { shade: '#30333f', light: '#b8c8ea', I: 0.32, patch: u => ({ cx: 0.62 - 0.08 * u, cy: 0.48, w: 0.3, h: 0.56, sl: 0.1, lean: 0.06 }), night: true },
};
// the weather: how much light, how soft, the wind, and a tint
const WX = {
  clear: { I: 1, soft: 1, wind: 0.35 },
  cloudy: { I: 0.75, soft: 1.5, wind: 0.5, passing: 1 },
  fog: { I: 0.3, soft: 3, wind: 0.2, tint: '#e9edf2' },
  haze: { I: 0.7, soft: 1.8, wind: 0.3, tint: '#f6d9b0' },
  dust: { I: 0.55, soft: 2.2, wind: 1.1, tint: '#f0c48a' },
  rain: { I: 0.36, soft: 2, wind: 0.7, rain: 1 },
  snow: { I: 0.5, soft: 1.8, wind: 0.4, tint: '#e6eefb', snow: 1 },
  storm: { I: 0.16, soft: 2.4, wind: 1.4, rain: 1.6 },
};

export class ShadowWall {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true } };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flashV = 0;
    this.seed = (Date.now() & 0xffff) + 41; this.r = rngOf(this.seed);
    this.gust = 0; this.drops = []; this.trails = []; this.flakes = []; this.falling = []; this.motes = []; this.bird = null; this.nextBird = 20;
    this.visitor = null; this.nextVisitor = 2.5 + this.r() * 3; this.lastVisitor = ''; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 14 : 180 + this.r() * 300;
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
    this.W = w; this.H = h; this.k = k; this.m = Math.min(0.75, 1300 / w);   // the mask's scale
    this.texture(); this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2)].join();
    const before = key(), u0 = this.look.u;
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    else if (Math.abs((this.look.u ?? 0.5) - (u0 ?? 0.5)) > 0.002) this.place();
    if (!this.raf) this.render();
  }

  /* ---------- the wall ---------- */

  // plaster: broad soft mottling, a fine grain and a few long trowel sweeps, as a grey to tint
  texture() {
    const W = this.W, H = this.H, k = this.k, r = rngOf(7);
    const c = this.plaster = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, W, H);
    const blot = document.createElement('canvas'); blot.width = 48; blot.height = Math.max(8, Math.round(48 * H / W));
    const bg = blot.getContext('2d'), img = bg.createImageData(blot.width, blot.height);
    for (let i = 0; i < img.data.length; i += 4) { const v = 225 + r() * 30; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    bg.putImageData(img, 0, 0);
    g.globalAlpha = 0.55; g.imageSmoothingQuality = 'high'; g.drawImage(blot, 0, 0, W, H); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {   // trowel sweeps, a little lighter
      const x = r() * W, y = r() * H, R = H * (0.2 + r() * 0.5), a = r() * TAU;
      g.lineWidth = H * (0.01 + r() * 0.03); g.beginPath(); g.arc(x, y, R, a, a + 0.3 + r() * 0.5); g.stroke();
    }
    const grain = document.createElement('canvas'); grain.width = grain.height = 128;
    const gg = grain.getContext('2d'), gi = gg.createImageData(128, 128);
    for (let i = 0; i < gi.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = r() * 40; }
    gg.putImageData(gi, 0, 0);
    g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H);
  }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night, W = this.W, H = this.H, k = this.k;
    const moon = this.look.moon?.lit ?? 1;
    const shade = X.rain && !night ? mixHex(H0.shade, '#d8d2cc', 0.42) : H0.shade;   // a wet day's flat light, so the page's small print still reads
    this.pal = { ...H0, shade, X, night, light: X.tint ? mixHex(H0.light, X.tint, 0.4) : H0.light, I: H0.I * X.I * (night ? 0.3 + 0.7 * moon : 1) };
    // the wall in shade and in light: the plaster tinted each way
    const tint = (col, out) => { out.width = Math.round(W * k); out.height = Math.round(H * k); const g = out.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, out.width, out.height); g.globalCompositeOperation = 'multiply'; g.drawImage(this.plaster, 0, 0); g.globalCompositeOperation = 'source-over'; return out; };
    this.shadeWall = tint(this.pal.shade, this.shadeWall || document.createElement('canvas'));
    // the light is added to the wall: what it adds is the lit colour less the shade, so the plaster's texture stays
    const lit = hex(mixHex(this.pal.light, '#ffffff', night ? 0 : 0.12)), sh = hex(this.pal.shade);
    this.lightCol = `rgb(${lit.map((v, i) => Math.max(0, Math.round((v - sh[i]) * (night ? 1 : 0.95)))).join(',')})`;
    // the room's own shade: the wall darker toward the top and the corners, away from the window's light
    { const g = this.shadeWall.getContext('2d'), cw = this.shadeWall.width, ch = this.shadeWall.height, v = g.createRadialGradient(cw * 0.55, ch * 0.55, ch * 0.2, cw * 0.5, ch * 0.5, Math.hypot(cw, ch) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${night ? 0.35 : 0.16})`); g.fillStyle = v; g.fillRect(0, 0, cw, ch); }
    this.makeBranch(); this.place();
    this.drops = []; this.trails = []; this.flakes = []; this.falling = [];
    const r = this.r;
    this.motes = night || X.rain ? [] : Array.from({ length: X.passing ? 40 : 60 }, () => ({ x: r(), y: r(), z: r(), ph: r() * TAU }));
    if (!this.raf) this.render();
  }

  // the window's patch on the wall for this moment: an affine map from the window (0..1 each way) to the wall
  place() {
    const W = this.W, H = this.H, P = this.pal.patch(clamp(this.look.u ?? 0.5, 0, 1));
    const w = P.w * W, h = P.h * H;
    // x across the window runs along the patch's slanted top; y down the window runs down, leaning a little
    this.map = { a: w, b: w * P.sl * 0.5, c: h * P.lean, d: h, e: P.cx * W - w / 2 - h * P.lean / 2, f: P.cy * H - h / 2 - w * P.sl * 0.25 };
    this.baseMask();
  }
  toWall([x, y]) { const M = this.map; return [M.a * x + M.c * y + M.e, M.b * x + M.d * y + M.f]; }

  // the light through the window, without the branch: the opening, softened, crossed by the frame's bars
  baseMask() {
    const m = this.m, W = this.W, H = this.H, M = this.map, X = this.pal.X;
    const c = this.base || (this.base = document.createElement('canvas'));
    c.width = Math.ceil(W * m); c.height = Math.ceil(H * m);
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const into = gg => gg.setTransform(m * M.a, m * M.b, m * M.c, m * M.d, m * M.e, m * M.f);
    const open = document.createElement('canvas'); open.width = c.width; open.height = c.height;
    const o = open.getContext('2d'); into(o);
    o.fillStyle = '#fff'; o.fillRect(0, 0, 1, 1);
    o.globalCompositeOperation = 'destination-out';
    const bar = 0.022, rail = 0.018;   // a window of six panes: one upright, two rails
    o.fillRect(0.5 - bar / 2, 0, bar, 1);
    for (const y of [1 / 3, 2 / 3]) o.fillRect(0, y - rail / 2, 1, rail);
    g.filter = `blur(${(1.2 * X.soft * m * W / 700).toFixed(2)}px)`; g.drawImage(open, 0, 0); g.filter = 'none';
    // a broad faint glow round the patch, light thrown about the room
    const s = this.spill || (this.spill = document.createElement('canvas')); s.width = c.width; s.height = c.height;
    const sg = s.getContext('2d'); sg.clearRect(0, 0, s.width, s.height); sg.filter = `blur(${Math.round(c.width * 0.05)}px)`; sg.drawImage(open, 0, 0); sg.filter = 'none';
    this.patchPoly = [[0, 0], [1, 0], [1, 1], [0, 1]].map(p => this.toWall(p));
  }

  // the branch outside: segments in window space, each turning on its joint in the wind; every twig carries leaves or
  // flowers along its length, alternately to each side
  makeBranch() {
    const r = rngOf(this.seed + 5), foliage = FOLIAGE[this.look.season], segs = [];
    const grow = (parent, ang, len, w, depth) => {
      const s = { parent, ang, len, w, depth, flex: 0.02 + (5 - depth) * 0.012, ph: r() * TAU, f: 0.7 + r() * 0.8, leaves: [] };
      segs.push(s);
      if (foliage && depth <= 3) {
        const n = Math.round(foliage.n * [1.3, 1, 0.9, 1][depth] + r() - 0.5);
        for (let i = 0; i < n; i++) s.leaves.push({ at: (i + 0.5 + r() * 0.5) / n, side: i % 2 ? 1 : -1, ang: 0.45 + r() * 0.75, size: foliage.size * (0.72 + r() * 0.5), ph: r() * TAU, k: r() * foliage.of.length | 0 });
        if (depth === 0) s.leaves.push({ at: 1, side: 1, ang: (r() - 0.5) * 0.4, size: foliage.size * (0.8 + r() * 0.4), ph: r() * TAU, k: 0 });
      }
      if (depth === 0) return;
      const kids = depth > 2 || !foliage ? 2 + (!foliage && r() < 0.5 ? 1 : 0) : 1 + (r() < 0.6 ? 1 : 0);
      for (let i = 0; i < kids; i++) grow(s, (i % 2 ? 1 : -1) * (0.4 + r() * 0.5) + (r() - 0.5) * 0.3 + 0.08, len * (0.66 + r() * 0.2), Math.max(0.0045, w * 0.62), depth - 1);
      if (r() < 0.5) grow(s, (r() - 0.5) * 0.4, len * 0.7, w * 0.7, depth - 1);
    };
    // it comes in from the top left of the window and reaches across, drooping
    grow(null, 0.34, 0.25, 0.034, foliage ? 5 : 6);
    this.branch = { foliage, segs, root: [-0.06, 0.03] };
    // light enough to see the wall by: a branch grown too thick loses some of its leaves
    let n = segs.reduce((k, s) => k + s.leaves.length, 0); const most = foliage ? (foliage.most || 6.6 / foliage.size) : 0;
    if (n > most) for (const s of segs) s.leaves = s.leaves.filter(() => r() < most / n);
  }

  /* ---------- living ---------- */

  // window units under a point on the wall
  toWindow(x, y) { const M = this.map, D = M.a * M.d - M.b * M.c, u = x - M.e, v = y - M.f; return [(M.d * u - M.c * v) / D, (M.a * v - M.b * u) / D]; }

  poke(x, y) {
    const r = this.r, v = this.visitor, pan = x == null ? 0.5 : x / this.W;
    if (v && x != null) {
      const [u, w] = this.toWindow(x, y), K = VISITORS[v.kind], top = K.air ? v.y - K.size * 0.6 : 1 - K.size * 1.15, low = K.air ? v.y + K.size * 0.6 : 1.05;
      if (Math.abs(u - v.x) < Math.max(0.06, K.size * v.q * 0.6) && w > top && w < low) {
        if (v.kind === 'cat') { if (v.sit > 0.5) { v.jump = 1; v.stay = 0; } else v.jump = 1; } else v.hurry = 1.5;
        this.cue?.(K.voice || 'gust', pan); return;
      }
    }
    this.gust = 1.6; this.cue?.('gust', pan);
    if (this.bird && this.bird.state === 'perched') { Object.assign(this.bird, { state: 'leaving', age: 0 }); this.cue?.('flutter', pan); }
    if (this.branch.foliage) for (let i = 0; i < 6; i++) this.falling.push(this.loose());
  }

  // a leaf or a petal let go
  loose() { const r = this.r, F = this.branch.foliage; return { x: 0.08 + r() * 0.65, y: 0.05 + r() * 0.35, vx: 0.02 + r() * 0.05, vy: 0.05 + r() * 0.04, ph: r() * TAU, a: r() * TAU, spin: (r() - 0.5) * 3, s: F.size < 0.09 ? 0.034 + r() * 0.014 : F.size * (0.6 + r() * 0.3), k: 0 }; }

  // who goes by next, by the hour, weather and season
  visit(kind, x) {
    const r = this.r, X = this.pal.X, wx = this.look.wx, night = this.pal.night, warm = !['winter', 'cool'].includes(this.look.season), dry = !X.rain && !X.snow && wx !== 'dust';
    const pool = ['cat', 'cat', ...(X.rain || X.snow ? ['umbrella', 'umbrella'] : []), ...(wx !== 'storm' && wx !== 'snow' ? ['bicycle', 'bicycle'] : []), ...(dry ? ['dogwalk'] : []), ...(dry && !night ? ['kite'] : []), ...(dry && !night && warm ? ['butterfly', 'butterfly'] : [])];
    let k = kind || pool[r() * pool.length | 0]; if (!kind && k === this.lastVisitor) k = pool[r() * pool.length | 0];
    this.lastVisitor = k;
    const dir = r() < 0.5 ? 1 : -1, K = VISITORS[k], q = this.map.d / this.map.a, edge = K.size * q * 0.75 + 0.05;
    this.visitor = { kind: k, dir, q, x: x ?? (dir > 0 ? -edge : 1 + edge), edge, y: K.air ? 0.3 + r() * 0.35 : 1, sit: 0, stopAt: 0.28 + r() * 0.34, stay: 8 + r() * 9, look: 0, told: !K.rare };
    if (k === 'kite') this.visitor.y = 0.22 + r() * 0.15;
    if (k === 'dragon') this.visitor.y = 0.62 + r() * 0.1;
    if (k === 'broom' || k === 'balloon') this.visitor.y = 0.36 + r() * 0.12;
  }

  /** a rare sighting: 'dragon', 'balloon' or 'broom', or whichever suits the hour and season */
  sight(name, now) {
    const night = this.pal.night, X = this.pal.X, dry = !X.rain && !X.snow, ok = ['dragon', ...(dry && !night ? ['balloon'] : []), ...(night ? ['broom'] : [])];
    this.nextRare = 180 + this.r() * 300;
    this.visit(ok.includes(name) ? name : ok[this.r() * ok.length | 0], now ? 0.45 : undefined);
  }

  /** A rare sighting on its way past: gentle motion waits for it before coming to rest. */
  get astir() { return !!VISITORS[this.visitor?.kind]?.rare; }

  stepVisitor(dt) {
    const r = this.r, v = this.visitor;
    this.nextRare -= dt;
    if (!v) { if (this.nextRare <= 0) this.sight(); else if ((this.nextVisitor -= dt) <= 0) this.visit(); return; }
    const K = VISITORS[v.kind];
    v.q = this.map.d / this.map.a;
    if (!v.told && v.x > 0.02 && v.x < 0.98) { v.told = true; this.cue?.('ting', this.toWall([v.x, 0])[0] / this.W); }
    v.hurry = Math.max(0, (v.hurry || 0) - dt);
    if (v.kind === 'cat') {
      if (!v.sat && (v.x - v.stopAt) * v.dir > 0) { v.sat = true; v.sit = 1; }
      if (v.sit) { v.stay -= dt; if ((v.lookT = (v.lookT ?? 1) - dt) < 0) { v.lookT = 1 + r() * 2; v.lookTo = [-1, 0, 1][r() * 3 | 0]; } v.look += ((v.lookTo || 0) - v.look) * Math.min(1, dt * 7); if (v.stay <= 0 && !v.jump) v.sit = 0; }
      if (v.jump) { v.jump = Math.max(0, v.jump - dt * 1.8); v.dy = -Math.sin(Math.PI * v.jump) * 0.13; if (!v.jump) v.sit = 0; } else v.dy = 0;
    }
    if (!v.sit || v.jump) v.x += v.dir * K.speed * (1 + (v.hurry ? 1.2 : 0) + (v.jump ? 0.8 : 0)) * dt;
    if (v.x < -v.edge - 0.02 || v.x > 1 + v.edge + 0.02) { if (!(v.kind === 'dragon' && (v.dir > 0 ? v.x < 2.6 : v.x > -1.6))) { this.visitor = null; this.nextVisitor = 9 + r() * 14; } }
  }

  thunder() { this.flashV = 1; this.gust = Math.max(this.gust, 1.2); }

  step(dt) {
    const t = (this.t += dt), r = this.r, X = this.pal.X;
    this.flashV *= Math.exp(-dt * 6);
    this.gust *= Math.exp(-dt * 0.9);
    // clouds passing: the patch dims and brightens
    this.cloud = X.passing ? 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.07 + Math.sin(t * 0.19) * 1.6)) : 1;
    // the season's leaves and petals let go now and then
    const shed = { autumn: 0.5, sakura: 0.7, plum: 0.3, spring: 0.25, hot: 0.15, postmonsoon: 0.1 }[this.look.season] || 0;
    if (this.branch.foliage && r() < dt * shed) this.falling.push(this.loose());
    for (const f of this.falling) { f.x += (f.vx + Math.sin(t * 1.4 + f.ph) * 0.05) * dt; f.y += f.vy * dt; f.a += f.spin * dt; }
    this.falling = this.falling.filter(f => f.y < 1.15);
    this.stepVisitor(dt);
    // rain on the glass: beads grow where they land; a heavy one runs down, leaving a trail
    if (X.rain) {
      if (this.drops.length < 70 * X.rain && r() < dt * 14 * X.rain) this.drops.push({ x: r(), y: r(), s: 0.004 + r() * 0.006, v: 0 });
      for (const d of this.drops) {
        d.s = Math.min(0.016, d.s + dt * 0.0006);
        if (d.v === 0 && d.s > 0.011 && r() < dt * 0.4) d.v = 0.06 + r() * 0.1;
        if (d.v) { this.trails.push({ x: d.x, y: d.y, age: 0 }); d.y += d.v * dt; d.x += Math.sin(t * 3 + d.x * 40) * 0.002; }
      }
      this.drops = this.drops.filter(d => d.y < 1.05);
      for (const tr of this.trails) tr.age += dt;
      this.trails = this.trails.filter(tr => tr.age < 3);
    }
    if (X.snow) {
      if (this.flakes.length < 70 && r() < dt * 30) this.flakes.push({ x: r() * 1.2 - 0.1, y: -0.05, vy: 0.05 + r() * 0.05, ph: r() * TAU, s: 0.006 + r() * 0.01 });
      for (const f of this.flakes) { f.y += f.vy * dt; f.x += Math.sin(t * 0.8 + f.ph) * 0.02 * dt; }
      this.flakes = this.flakes.filter(f => f.y < 1.1);
    }
    for (const m of this.motes) { m.x += Math.sin(t * 0.13 + m.ph) * 0.004 * dt; m.y += (Math.sin(t * 0.09 + m.ph * 2) * 0.006 - 0.002) * dt; if (m.y < 0) m.y += 1; }
    // a bird now and then, by day in fair weather: it flies in, hops about on the branch, and leaves
    if (!this.pal.night && !X.rain && !this.bird && (this.nextBird -= dt) <= 0) {
      const tips = this.tips || [];
      if (tips.length) this.bird = { state: 'coming', age: 0, at: tips[r() * Math.min(tips.length, 8) | 0], from: [1.3, -0.2 + r() * 0.3], hop: 0, stay: 6 + r() * 10 };
    }
    if (this.bird) {
      const b = this.bird; b.age += dt;
      if (b.state === 'coming' && b.age > 1.6) Object.assign(b, { state: 'perched', age: 0 });
      else if (b.state === 'perched') { if (r() < dt * 0.6) b.hop = 1; if (b.age > b.stay) Object.assign(b, { state: 'leaving', age: 0 }); }
      else if (b.state === 'leaving' && b.age > 1.6) { this.bird = null; this.nextBird = 25 + r() * 40; }
      if (b) b.hop *= Math.exp(-dt * 6);
    }
  }

  /* ---------- drawing ---------- */

  // the branch's shadow, posed for now, into a mask canvas in window space: the thick limbs further off (`far`), the
  // twigs and leaves nearer the glass
  drawBranch(g, far) {
    const t = this.t, B = this.branch, F = B.foliage, X = this.pal.X, wind = X.wind + this.gust, pos = new Map(), tips = [], ribs = [];
    g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineCap = 'round';
    for (const s of B.segs) {
      const [px, py, pa] = s.parent ? pos.get(s.parent) : [...B.root, 0];
      const sway = wind * s.flex * (Math.sin(t * s.f + s.ph) * 0.7 + Math.sin(t * s.f * 2.3 + s.ph * 1.7) * 0.3) + this.gust * s.flex * 0.4 * Math.sin(t * 9 + s.ph);
      const a = pa + s.ang + sway + (s.depth < 3 ? 0.05 : 0);   // the smaller twigs droop
      const x1 = px + Math.cos(a) * s.len, y1 = py + Math.sin(a) * s.len;
      pos.set(s, [x1, y1, a]);
      if ((s.depth >= 4) === far) { g.lineWidth = s.w; g.beginPath(); g.moveTo(px, py); g.lineTo(x1, y1); g.stroke(); }
      if (!far) for (const l of s.leaves) {
        const lx = px + (x1 - px) * l.at, ly = py + (y1 - py) * l.at, la = a + l.side * l.ang + 0.18 + Math.sin(t * 2.4 + l.ph) * 0.12 * wind + Math.sin(t * 11 + l.ph) * 0.1 * this.gust;
        this.leaf(g, F.of[l.k] || F.of[0], lx, ly, la, l.size, 0.72 + 0.28 * Math.sin(l.ph));
        if (F.rib) ribs.push([lx, ly, la, l.size]);
      }
      if (s.depth <= 1) tips.push([x1, y1]);
    }
    if (far) return;
    if (ribs.length) {   // light comes through a leaf along its middle rib
      g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.5; g.lineWidth = 0.0035; g.beginPath();
      for (const [x, y, a, s] of ribs) { const c = Math.cos(a) * s, n = Math.sin(a) * s; g.moveTo(x + c * 0.18, y + n * 0.18); g.lineTo(x + c * 0.86, y + n * 0.86); }
      g.stroke(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    this.tips = tips;
    if (this.bird) this.drawBird(g);
  }

  leaf(g, path, x, y, a, s, turn = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s * turn); g.fill(path); g.restore(); }

  drawBird(g) {
    const b = this.bird, [tx, ty] = b.at, q = Math.min(1, b.age / 1.6);
    let x, y, flying = true;
    if (b.state === 'coming') { x = b.from[0] + (tx - b.from[0]) * q; y = b.from[1] + (ty - b.from[1]) * q - Math.sin(q * Math.PI) * 0.08; }
    else if (b.state === 'perched') { x = tx; y = ty - b.hop * 0.02; flying = false; }
    else { x = tx - q * 1.2; y = ty - q * 0.5 - Math.sin(q * Math.PI) * 0.1; }
    const s = 0.03;
    g.save(); g.translate(x, y - s * 0.6);
    g.beginPath(); g.ellipse(0, 0, s * 0.9, s * 0.55, -0.2, 0, TAU); g.arc(-s * 0.85, -s * 0.45, s * 0.38, 0, TAU);   // body and head
    g.moveTo(-s * 1.2, -s * 0.5); g.lineTo(-s * 1.6, -s * 0.4); g.lineTo(-s * 1.2, -s * 0.3);   // beak
    g.moveTo(s * 0.7, -s * 0.1); g.lineTo(s * 1.7, s * 0.15); g.lineTo(s * 0.7, s * 0.25);   // tail
    if (flying) { const f = Math.sin(this.t * 22) * s; g.moveTo(-s * 0.2, -s * 0.2); g.lineTo(s * 0.4, -s * 1.4 - f); g.lineTo(s * 0.5, -s * 0.1); }
    g.fill(); g.restore();
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, M = this.map, m = this.m, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.shadeWall, 0, 0);
    // this frame's mask: the base, minus the branch's shadows (near ones sharper, far ones softer), the falling things
    const mask = this.mask || (this.mask = document.createElement('canvas'));
    if (mask.width !== this.base.width || mask.height !== this.base.height) { mask.width = this.base.width; mask.height = this.base.height; }
    const mg = mask.getContext('2d'); mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'copy'; mg.drawImage(this.base, 0, 0);
    // the shadows are drawn small and stretched: the stretching softens them, the far leaves (drawn smaller) the most;
    // softer still in hazy light
    const soft = clamp(X.soft, 1, 3);
    // the branch stands a little way off the glass: its shadow is a touch larger, and lower
    const into = (gg, f) => { gg.setTransform(m * f * M.a, m * f * M.b, m * f * M.c, m * f * M.d, m * f * M.e, m * f * M.f); gg.translate(0.5, 0.45); gg.scale(1.12, 1.12); gg.translate(-0.5, -0.45); };
    for (const far of [true, false]) {
      const f = far ? 0.34 / soft ** 0.8 : 0.85 / soft ** 0.55, key = far ? 'occFar' : 'occNear', occ = this[key] || (this[key] = document.createElement('canvas'));
      const ow = Math.max(8, Math.round(mask.width * f)), oh = Math.max(8, Math.round(mask.height * f));
      if (occ.width !== ow || occ.height !== oh) { occ.width = ow; occ.height = oh; }
      const og = occ.getContext('2d');
      og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, ow, oh); into(og, ow / mask.width);
      this.drawBranch(og, far);
      if (!far) {
        og.fillStyle = '#000';
        const F = this.branch.foliage, q = M.d / M.a;
        for (const f of this.falling) this.leaf(og, F && F.size >= 0.09 ? F.of[0] : PETAL, f.x, f.y, f.a, f.s, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.7 + f.ph)));
        // the sill, the curtain and whoever is passing: right at the window, so not grown or lowered as the branch is
        og.save(); og.setTransform(ow / mask.width * m * M.a, ow / mask.width * m * M.b, ow / mask.width * m * M.c, ow / mask.width * m * M.d, ow / mask.width * m * M.e, ow / mask.width * m * M.f);
        og.lineCap = og.lineJoin = 'round'; og.fillStyle = og.strokeStyle = '#000';
        if (this.visitor) drawVisitor(og, this.visitor, t);
        drawSill(og, q, this.look.season, t, X.wind + this.gust); drawCurtain(og, t, Math.min(1.6, X.wind + this.gust));
        og.restore();
        for (const f of this.flakes) { og.beginPath(); og.arc(f.x, f.y, f.s, 0, TAU); og.fill(); }
      }
      mg.globalCompositeOperation = 'destination-out'; mg.imageSmoothingQuality = 'low';
      mg.globalAlpha = far ? 0.9 : 0.95;
      mg.drawImage(occ, 0, 0, mask.width, mask.height);
      mg.globalAlpha = 1;
    }
    // the light: the mask coloured with the light, small, then laid over the wall in screen mode, so the plaster's
    // texture shows through it
    mg.globalCompositeOperation = 'source-in'; mg.fillStyle = this.lightCol; mg.fillRect(0, 0, mask.width, mask.height); mg.globalCompositeOperation = 'source-over';
    const I = P.I * (this.cloud ?? 1);
    g.imageSmoothingQuality = 'low'; g.globalCompositeOperation = 'lighter';
    g.globalAlpha = clamp(I, 0, 1); g.drawImage(mask, 0, 0, this.canvas.width, this.canvas.height);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = clamp(I * (P.night ? 0.12 : 0.08), 0, 1); g.globalCompositeOperation = 'lighter'; g.drawImage(this.spill, 0, 0, this.canvas.width, this.canvas.height);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.setTransform(k, 0, 0, k, 0, 0);
    // rain on the glass: each bead throws a soft shadow with a bright point where it focuses the light; trails behind
    if (X.rain && I > 0.05) {
      const into2 = () => g.setTransform(k * M.a, k * M.b, k * M.c, k * M.d, k * M.e, k * M.f);
      into2();
      g.fillStyle = 'rgba(40,36,34,0.16)';
      g.beginPath(); for (const tr of this.trails) { const s = 0.003 * (1 - tr.age / 3); g.moveTo(tr.x + s, tr.y); g.arc(tr.x, tr.y, s, 0, TAU); } g.fill();
      g.beginPath(); for (const d of this.drops) { g.moveTo(d.x + d.s, d.y); g.arc(d.x, d.y, d.s, 0, TAU); } g.fill();
      g.fillStyle = `rgba(255,252,240,${0.55 * I / 0.36})`;
      g.beginPath(); for (const d of this.drops) { g.moveTo(d.x + d.s * 0.3, d.y + d.s * 0.2); g.arc(d.x, d.y + d.s * 0.2, d.s * 0.3, 0, TAU); } g.fill();
      g.setTransform(k, 0, 0, k, 0, 0);
    }
    // dust turning in the beam: only where the light is
    if (this.motes.length && I > 0.2) {
      g.fillStyle = mixHex(P.light, '#ffffff', 0.5);
      for (const mo of this.motes) {
        const [x, y] = this.toWall([mo.x, mo.y]);
        if (!inside(this.patchPoly, x, y)) continue;
        g.globalAlpha = (0.25 + 0.35 * Math.sin(t * 0.8 + mo.ph) ** 2) * I; g.beginPath(); g.arc(x, y, (0.6 + mo.z * 1.2) * H / 1000, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
    if (this.flashV > 0.01) {   // lightning: a hard cold flash through the window, then gone
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = this.flashV * 0.75; g.globalCompositeOperation = 'screen';
      g.drawImage(this.base, 0, 0, this.canvas.width, this.canvas.height);
      g.globalAlpha = this.flashV * 0.2; g.fillStyle = '#dfe6ff'; g.fillRect(0, 0, this.canvas.width, this.canvas.height);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < 1 / 31) return;   // the light moves slowly: 30 frames a second is plenty
      this.last = now;
      this.slow = dt > 1 / 22 ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the branch at rest, the light where the sun is. */
  renderStill() { for (let i = 0; i < 20; i++) this.step(1 / 30); this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}

function inside(poly, x, y) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}
