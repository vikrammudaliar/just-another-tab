// Paper lighthouse: a coast in cut paper, set in a shadow box. A sheet of paper with a wavy window cut in it stands in
// front, with two more behind it cut a little smaller, so the scene sits at the end of a short paper tunnel. Inside,
// sheets of matte coloured paper stand one in front of another, each throwing a soft shade onto the ones behind and
// catching the light along its cut edge: a cream sky with a paper sun or moon (and stars cut through it at night), cream
// clouds with flat bottoms, layered hills, a cliff with a striped lighthouse, the keeper's cottage, a pine and the
// season's tree, and a sea of overlapping cut waves, some capped with scalloped foam. At dusk and night, and in fog and
// storms, the lighthouse is lit and its beam sweeps round. Birds by day; rain, snow and fog fall between the sheets,
// haze hangs between the far sheets and the near ones, and a dust storm blows grit through. Storms raise the sea.
// The sheets sway a little; move the pointer and the scene shifts behind the frame; click and a swell runs through the
// sea. Ships pass along the horizon and a whale comes up to blow (life.js). The season colours the cliff top and the tree, and blows its petals or leaves across in little paper cut-outs.
//
// It moves as cut-paper stop motion does: twelve frames a second, each one a new pose, and every piece that moves set
// down by hand a hair off from where it was meant to be, so the waves, clouds, boat and birds shiver slightly from frame
// to frame while the set itself stays put.
//
// Drawn on a plain 2D canvas. Each sheet is cut once (per size, hour, weather and season) into its own canvas, every
// piece on it with its own shade, lit edge and paper grain; each frame only lays the sheets down, offset for depth and
// the motion of the sea.

import { CoastLife } from './life.js';

const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const TAU = Math.PI * 2;
const FPS = 12;   // stop motion's frame rate

// the papers for each hour: the frame, the sky top to horizon, the sun, the clouds, the hills back to front, the sea's
// six tones light to dark, foam, the cliff, and the lighthouse and cottage
const HOURS = {
  dawn: { frame: ['#f4e9e4', '#e8d6d6', '#d4bcc8'], sky: ['#ecdfe4', '#f4e4dc', '#f8e8d8'], sun: '#ef7a4e', cloud: '#fbf2ec', hills: ['#e2c6d2', '#c9a8c2', '#a98cb1'], sea: ['#b9c8e2', '#97acd5', '#7792c6', '#5f7bb2', '#4b659e', '#3a5288'], foam: '#fbf4ec', rock: ['#b4a2b6', '#978aa4', '#7a7090'], grass: '#8aa47e', white: '#fbf2ea', red: '#c9504a', roof: '#6a4a5a', dark: '#3a3852' },
  day: { frame: ['#f5f0e6', '#e6e0d2', '#cfd9d6'], sky: ['#e4ece9', '#f2eee3', '#f7f0e1'], sun: '#ec6b2d', cloud: '#fbf8f0', hills: ['#c4d8cb', '#a3c3b2', '#83ab98'], sea: ['#a0d0dc', '#6fb4cc', '#3f93b8', '#2c75a1', '#205a88', '#17436d'], foam: '#f8f3e6', rock: ['#d3b78f', '#b49673', '#91775c'], grass: '#86b26a', white: '#fbf8f0', red: '#d1463b', roof: '#38404c', dark: '#2b3540' },
  dusk: { frame: ['#f6e6da', '#e9cdbf', '#c9a2ac'], sky: ['#ab9cc6', '#eeae98', '#f7d2a2'], sun: '#df4c26', cloud: '#f9e0cf', hills: ['#d8a9b5', '#bb8ca7', '#987597'], sea: ['#cda3b2', '#a98ab5', '#8476aa', '#656299', '#4e5086', '#3a3e70'], foam: '#f8e8de', rock: ['#9b7a93', '#7f647f', '#64506c'], grass: '#7d8a62', white: '#f7e8de', red: '#c04848', roof: '#3c2c44', dark: '#2e2a44' },
  night: { frame: ['#1c2646', '#16203d', '#111a33'], sky: ['#0f1838', '#1b2952', '#2b3b69'], sun: '#f3eedf', cloud: '#34436f', hills: ['#2b3a64', '#24325a', '#1c294d'], sea: ['#35517f', '#2c4572', '#243b65', '#1d3158', '#17274b', '#111d3c'], foam: '#aebad3', rock: ['#2c3658', '#232c4b', '#1b233e'], grass: '#26394c', white: '#c9cfe0', red: '#7a3446', roof: '#1e1c34', dark: '#121729' },
};
const SEASONS = {
  plum: { grass: '#8db070', tree: '#f1c6d2', bare: false, drift: ['#f6d6de', '#fbeef0'] }, sakura: { grass: '#92bd6e', tree: '#f4b6c8', bare: false, drift: ['#f4b6c8', '#f9d2dc'] },
  summer: { grass: '#6fa85a', tree: '#5e9a4c', bare: false }, autumn: { grass: '#b9984e', tree: '#e8742e', bare: false, drift: ['#e8742e', '#c9542a', '#e6a03a'], leaf: true },
  winter: { grass: '#eef3f8', tree: '#e9eef4', bare: true },
  cool: { grass: '#a3ac78', tree: '#7f9a5a', bare: false, drift: ['#c9a64a', '#b88a3a'], leaf: true }, spring: { grass: '#9ab868', tree: '#e8622a', bare: false, drift: ['#e8622a', '#f08a3a'] },
  hot: { grass: '#c4b06a', tree: '#d8402c', bare: false, drift: ['#d8402c', '#f2c12e', '#e2552e'] }, monsoon: { grass: '#4f9a4c', tree: '#3e8a3e', bare: false },
  postmonsoon: { grass: '#7fae5a', tree: '#5e9a4c', bare: false, drift: ['#fbf8f2', '#f6efe2'] },
};

// a tile of paper grain: fibres and flecks around mid-grey, laid over each piece lightly
function grainTile() {
  const S = 240, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rngOf(23);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 5200; i++) { const v = Math.round(92 + r() * 76); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * S, r() * S, 1 + r() * 1.2, 1 + r() * 1.2); }
  g.lineWidth = 0.7;
  for (let i = 0; i < 260; i++) { const v = Math.round(98 + r() * 70), x = r() * S, y = r() * S, a = r() * TAU, l = 5 + r() * 16; g.strokeStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  return c;
}

export class PaperCoast {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.t = 0; this.flashV = 0; this.swell = []; this.drops = []; this.birds = [];
    this.pointer = { x: 0, y: 0, on: false, lastMove: -99 }; this.par = { x: 0, y: 0 };
    this.r = rngOf((Date.now() & 0xffff) + 3);
    this.raf = 0; this.last = 0; this.frame = 0;
    this.onMove = e => { const r = canvas.getBoundingClientRect(); Object.assign(this.pointer, { x: e.clientX - r.left, y: e.clientY - r.top, on: true, lastMove: this.t }); };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) this.pulse(1, e.clientX, e.clientY); };
    this.onLeave = () => { this.pointer.on = false; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.life = new CoastLife(this);
    this.resize();
  }

  resize() {
    this.budget ??= 1.7e7;   // pixels in the picture: fewer on a computer that cannot keep up
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const k = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k;
    this.cut();
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const before = JSON.stringify([this.look.time, this.look.wx, this.look.season]);
    Object.assign(this.look, look);
    if (JSON.stringify([this.look.time, this.look.wx, this.look.season]) !== before) this.cut();
    if (!this.raf) this.render();
  }

  // the papers for now: the hour's, greyed by cloud and rain, whitened by snow and fog
  papers() {
    const { time, wx, season } = this.look, P = JSON.parse(JSON.stringify(HOURS[time] || HOURS.day)), S = SEASONS[season] || SEASONS.summer, night = time === 'night';
    P.grass = night ? mixHex(S.grass, '#1a2546', 0.7) : mixHex(S.grass, P.grass, 0.3);
    P.tree = night ? mixHex(S.tree, '#1a2546', 0.62) : time === 'dusk' ? mixHex(S.tree, '#b06a7a', 0.18) : S.tree; P.bare = S.bare;
    const grey = { cloudy: 0.2, rain: 0.4, storm: 0.55, fog: 0.4, snow: 0.25, haze: 0.2, dust: 0.42 }[wx] || 0;
    const to = night ? (wx === 'dust' ? '#3a3040' : '#1c2440') : wx === 'storm' ? '#5d6878' : wx === 'snow' || wx === 'fog' ? '#e2e6ea' : wx === 'haze' ? '#e0d2b6' : wx === 'dust' ? '#c49a66' : '#a9b2bd';
    if (grey) {
      const g = c => mixHex(c, to, grey);
      P.sky = P.sky.map(g); P.cloud = g(P.cloud); P.hills = P.hills.map(g); P.sea = P.sea.map(c => mixHex(c, to, grey * 0.5)); P.sun = g(P.sun);
    }
    P.lit = night || time === 'dusk' || wx === 'fog' || wx === 'storm' || wx === 'dust';
    P.drift = S.drift; P.leaf = S.leaf;
    return P;
  }

  /* ---------- cutting the sheets ---------- */

  cut() {
    const W = this.W, H = this.H, k = this.k, M = Math.min(W, H), P = this.P = this.papers(), r = rngOf(Math.round(W * 3 + H)), { time, wx, season } = this.look, night = time === 'night';
    const grain = this.grain || (this.grain = grainTile());
    // a sheet: a canvas holding pieces of paper laid one after another. The light comes from the upper left and a
    // little in front, and each piece stands a few millimetres proud of what lies behind it, so it throws a soft shadow
    // down and to the right onto whatever is already there, keeps a little of the room's light off the paper just round
    // its edge, catches a fine line of light along the edges that face the light, and shows its grain. `depth` is how
    // far a piece stands proud: the further, the further its shadow falls and the softer it is.
    const shade = night ? '#04081a' : '#262338', canBlur = 'filter' in document.createElement('canvas').getContext('2d');
    const sheet = (x0, y0, w, h, pieces, depth = 1) => {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
      const g = c.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
      const s = tmp.getContext('2d'), pat = g.createPattern(grain, 'repeat');
      // shadows are worked out at a third of the size, which is plenty for something this soft
      const q = 3, lo = document.createElement('canvas'); lo.width = Math.ceil(c.width / q); lo.height = Math.ceil(c.height / q);
      const l = lo.getContext('2d');
      // a piece may say where it lies (`box`, in page pixels), and then only that part of the sheet is worked on
      let R = [0, 0, c.width, c.height];
      const shadow = (blur, dx, dy, a) => {
        const [rx, ry, rw, rh] = R, lx = Math.floor(rx / q), ly = Math.floor(ry / q), lw = Math.ceil(rw / q) + 1, lh = Math.ceil(rh / q) + 1;
        l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.clearRect(lx, ly, lw, lh);
        const px = (blur * k) / q;
        if (canBlur) { l.filter = `blur(${px.toFixed(2)}px)`; l.drawImage(tmp, lx * q, ly * q, lw * q, lh * q, lx, ly, lw, lh); l.filter = 'none'; }
        else {   // without canvas filters: shrink it and grow it back, which blurs it nearly as well
          const f = Math.max(2, px), sm = document.createElement('canvas'); sm.width = Math.ceil(lw / f) + 2; sm.height = Math.ceil(lh / f) + 2;
          sm.getContext('2d').drawImage(tmp, lx * q, ly * q, lw * q, lh * q, 1, 1, lw / f, lh / f);
          l.imageSmoothingQuality = 'high'; l.drawImage(sm, lx - f, ly - f, sm.width * f, sm.height * f);
        }
        l.globalCompositeOperation = 'source-in'; l.fillStyle = shade; l.fillRect(lx, ly, lw, lh);
        g.imageSmoothingQuality = 'high'; g.globalAlpha = a; g.drawImage(lo, lx, ly, lw, lh, lx * q + dx * k, ly * q + dy * k, lw * q, lh * q); g.globalAlpha = 1;
      };
      for (const piece of [].concat(pieces)) {
        const d = piece.depth ?? depth, draw = piece.draw || piece, pad = 34;
        if (piece.box) {
          const [bx, by, bw, bh] = piece.box, rx = Math.max(0, Math.floor((bx - x0 - pad) * k)), ry = Math.max(0, Math.floor((by - y0 - pad) * k));
          R = [rx, ry, Math.min(c.width, Math.ceil((bx - x0 + bw + pad) * k)) - rx, Math.min(c.height, Math.ceil((by - y0 + bh + pad) * k)) - ry];
        } else R = [0, 0, c.width, c.height];
        const [rx, ry, rw, rh] = R;
        if (rw <= 0 || rh <= 0) continue;
        s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(rx, ry, rw, rh);
        s.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); draw(s, r);
        s.setTransform(1, 0, 0, 1, 0, 0);
        s.globalCompositeOperation = 'source-atop'; s.globalAlpha = 0.12; s.fillStyle = pat; s.fillRect(rx, ry, rw, rh); s.globalAlpha = 1;
        if (d) {
          shadow(9 * d, 0, 0, night ? 0.3 : 0.2);                         // the room's light kept off the paper round it
          shadow(3 + 4 * d, 2.2 * d, 3.6 * d, night ? 0.45 : 0.3);        // the shadow it throws from the light above left
        }
        g.drawImage(tmp, rx, ry, rw, rh, rx, ry, rw, rh);
        if (d) {   // the light along its cut edges: what's left of the piece after taking away itself moved down and right
          s.globalCompositeOperation = 'destination-out'; s.drawImage(tmp, rx, ry, rw, rh, rx + 0.6 * k, ry + 1.1 * k, rw, rh);
          s.globalCompositeOperation = 'source-in'; s.fillStyle = night ? 'rgba(190,205,240,0.12)' : 'rgba(255,255,250,0.32)'; s.fillRect(rx, ry, rw, rh);
          g.drawImage(tmp, rx, ry, rw, rh, rx, ry, rw, rh);
        }
      }
      return { c, x: x0, y: y0, w, h };
    };
    const S = this.sheets = {};
    // the shadow box's window: a wavy opening, the front sheet's the largest, the two behind cut a little smaller
    const win = this.win = { left: W * 0.035, right: W * 0.035, top: H * 0.115, bottom: H * 0.14 };
    const opening = (inset, ph) => {
      const cx = W / 2, cy = (win.top + H - win.bottom) / 2, rx = W / 2 - win.left - inset, ry = (H - win.bottom - win.top) / 2 - inset, path = new Path2D();
      for (let j = 0; j <= 240; j++) {
        const a = (j / 240) * TAU, c = Math.cos(a), s = Math.sin(a), n = 5.5;
        const x = Math.sign(c) * Math.abs(c) ** (2 / n), y = Math.sign(s) * Math.abs(s) ** (2 / n);
        const wob = M * (0.011 * Math.sin(a * 2 + ph) + 0.006 * Math.sin(a * 5 + ph * 1.7));
        j ? path.lineTo(cx + x * rx + c * wob, cy + y * ry + s * wob) : path.moveTo(cx + x * rx + c * wob, cy + y * ry + s * wob);
      }
      path.closePath();
      return path;
    };
    const frame = (inset, col, ph) => g => { const p = new Path2D(); p.rect(-40, -40, W + 80, H + 80); p.addPath(opening(inset, ph)); g.fillStyle = col; g.fill(p, 'evenodd'); };
    S.frame = sheet(0, 0, W, H, [{ draw: frame(M * 0.045, P.frame[2], 2.1), depth: 2.4 }, { draw: frame(M * 0.022, P.frame[1], 4.3), depth: 1.3 }, { draw: frame(0, P.frame[0], 0.7), depth: 1.3 }]);
    // the sky: graded paper
    S.sky = sheet(-60, -40, W + 120, H + 80, g => {
      const lg = g.createLinearGradient(0, win.top, 0, H * 0.62); P.sky.forEach((c, i) => lg.addColorStop(i / (P.sky.length - 1), c));
      g.fillStyle = lg; g.fillRect(-60, -40, W + 120, H + 80);
    }, 0);
    // the sun or moon: a disc of paper, shaded like a ball; low and to the left at dawn and dusk, behind the hills
    const sun = this.sun = { x: W * (time === 'dawn' ? 0.17 : time === 'dusk' ? 0.23 : 0.19), y: H * (time === 'dawn' || time === 'dusk' ? 0.5 : 0.27), r: M * (night ? 0.055 : 0.075) };
    const hidden = wx === 'rain' || wx === 'storm' || wx === 'fog';
    S.sun = hidden ? null : sheet(sun.x - sun.r * 1.8, sun.y - sun.r * 1.8, sun.r * 3.6, sun.r * 3.6, g => {
      const gr = g.createRadialGradient(sun.x - sun.r * 0.35, sun.y - sun.r * 0.4, sun.r * 0.1, sun.x, sun.y, sun.r);
      gr.addColorStop(0, mixHex(P.sun, '#ffffff', 0.22)); gr.addColorStop(0.7, P.sun); gr.addColorStop(1, mixHex(P.sun, '#000000', 0.12));
      g.fillStyle = gr; g.beginPath(); g.arc(sun.x, sun.y, sun.r, 0, TAU); g.fill();
      if (night) { g.fillStyle = mixHex(P.sun, '#9aa3be', 0.3); for (const [dx, dy, rr] of [[-0.3, -0.2, 0.2], [0.25, 0.15, 0.15], [0.05, 0.42, 0.11], [-0.38, 0.35, 0.08]]) { g.beginPath(); g.arc(sun.x + dx * sun.r, sun.y + dy * sun.r, rr * sun.r, 0, TAU); g.fill(); } }
    }, 0.9);
    // stars cut through the night sky
    this.stars = night && (wx === 'clear' || wx === 'cloudy') ? Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: r() * W, y: win.top + r() * H * 0.45, s: 1 + r() ** 3 * 3, ph: r() * TAU })).filter(s => Math.hypot(s.x - sun.x, s.y - sun.y) > sun.r * 2) : [];
    // clouds: cream paper with flat bottoms, in tiers, clear of the clock
    const nClouds = { clear: 3, cloudy: 6, rain: 7, storm: 7, snow: 5, fog: 3, haze: 2, dust: 4 }[wx] || 3, clock = (x, y) => x > W * 0.3 && x < W * 0.7 && y < H * 0.48;
    this.clouds = [];
    for (let tries = 0; this.clouds.length < nClouds && tries < 300; tries++) {
      const cw = M * (0.16 + r() * 0.12), cx = W * 0.06 + r() * W * 0.88, cy = H * (0.2 + r() * 0.24);
      if (clock(cx - cw * 0.7, cy) || clock(cx + cw * 0.7, cy) || clock(cx, cy) || this.clouds.some(o => Math.abs(o.x - cx) < (o.w + cw) * 0.55 && Math.abs(o.y - cy) < M * 0.09)) continue;
      const piece = (dx, dy, scale, col) => {
        const nb = 3 + Math.floor(r() * 2), bumps = Array.from({ length: nb }, (_, j) => ({ u: (j + 0.5) / nb, rr: 0.17 + r() * 0.13 }));
        return g => {
          const w = cw * scale, x0 = cx + dx, y0 = cy + dy;
          g.fillStyle = col; g.beginPath();
          for (const b of bumps) { const rr = b.rr * w * (b.u > 0.3 && b.u < 0.7 ? 1.3 : 1); g.moveTo(x0 + (b.u - 0.5) * w + rr, y0); g.arc(x0 + (b.u - 0.5) * w, y0, rr, Math.PI, 0); }
          g.fill(); g.beginPath(); g.moveTo(x0 - w * 0.58, y0); g.lineTo(x0 + w * 0.58, y0); g.lineTo(x0 + w * 0.5, y0 - w * 0.12); g.lineTo(x0 - w * 0.5, y0 - w * 0.12); g.fill();
        };
      };
      this.clouds.push({ x: cx, y: cy, w: cw, sway: 8 + r() * 14, ph: r() * TAU, depth: 0.5 + r() * 0.5,
        sheet: sheet(cx - cw * 1.2, cy - cw * 0.75, cw * 2.4, cw * 1, [piece(cw * 0.25, -cw * 0.13, 0.75, mixHex(P.cloud, P.sky[1], 0.45)), piece(0, 0, 1, P.cloud), piece(-cw * 0.3, cw * 0.06, 0.55, mixHex(P.cloud, '#ffffff', 0.4))], 1.6) });
    }
    // hills: three layers on the left, the sun setting behind them
    const sea0 = H * 0.6;
    this.hills = P.hills.map((col, i) => {
      const top = sea0 - H * (0.14 - i * 0.035), right = W * (0.52 - i * 0.08), ph = r() * TAU;
      return { depth: 5 + i * 4, sheet: sheet(-80, top - 40, right + 180, sea0 - top + 70, g => {
        g.fillStyle = col; g.beginPath(); g.moveTo(-80, sea0 + 30);
        for (let x = -80; x <= right + 80; x += 6) { const u = (x + 80) / (right + 160); g.lineTo(x, sea0 - (sea0 - top) * Math.sin(Math.min(1, u * 1.12) * Math.PI) ** 0.75 * (0.86 + 0.14 * Math.sin(x * 0.011 + ph))); }
        g.lineTo(right + 80, sea0 + 30); g.fill();
      }, 0.9) };
    });
    // the cliff in strata, the grass on top, and on it the lighthouse, the cottage, a pine and the season's tree
    const L = this.light = { x: W * 0.755, base: H * 0.565, top: H * 0.255, bw: Math.max(30, W * 0.042), tw: Math.max(20, W * 0.028) };
    L.lamp = [L.x, L.top - L.tw * 0.75];
    const ground = x => H * 0.565 + Math.sin(x * 0.02) * 3 + Math.max(0, (W * 0.66 - x) / (W * 0.1)) ** 1.6 * H * 0.055;
    S.rock = sheet(W * 0.55, H * 0.46, W * 0.5, H * 0.32, [
      ...P.rock.map((col, i) => g => {
        g.fillStyle = col; g.beginPath(); g.moveTo(W * 0.6 + i * W * 0.03, H * 0.75);
        for (let x = W * 0.6 + i * W * 0.03; x <= W + 10; x += 8) g.lineTo(x, ground(x) + 6 + i * H * 0.035 + Math.sin(x * 0.05 + i * 2) * 3);
        g.lineTo(W + 10, H * 0.76); g.fill();
      }),
      g => {
        g.fillStyle = P.grass; g.beginPath(); g.moveTo(W * 0.615, ground(W * 0.615) + 8);
        for (let x = W * 0.615; x <= W + 10; x += 5) g.lineTo(x, ground(x) - 2 - Math.abs(Math.sin(x * 0.22)) * 3);
        for (let x = W + 10; x >= W * 0.615; x -= 12) g.lineTo(x, ground(x) + 10 + Math.sin(x * 0.11) * 3);
        g.fill();
      },
    ], 1);
    const hx = W * 0.865, hw = W * 0.062, hh = H * 0.065, hb = ground(hx) + 3, pine = W * 0.822, tree = W * 0.925, th = H * 0.15;
    const win2 = P.lit ? '#ffd27a' : mixHex(P.dark, P.sky[1], 0.25);
    S.land = sheet(W * 0.55, H * 0.12, W * 0.48, H * 0.5, [
      // the pine: tiers of dark paper
      g => { g.fillStyle = mixHex(P.dark, '#000000', 0.1); const pb = ground(pine), ph = H * 0.15; for (let j = 0; j < 4; j++) { const ty = pb - ph * (0.24 + j * 0.21), tw = ph * (0.3 - j * 0.06); g.beginPath(); g.moveTo(pine, ty - ph * 0.3); g.lineTo(pine + tw, ty + ph * 0.07); g.lineTo(pine + tw * 0.4, ty + ph * 0.04); g.lineTo(pine - tw * 0.4, ty + ph * 0.04); g.lineTo(pine - tw, ty + ph * 0.07); g.fill(); } g.fillRect(pine - 2, pb - ph * 0.25, 4, ph * 0.25); },
      // the cottage's walls, with an arched door and windows
      g => {
        g.fillStyle = P.white; g.beginPath(); g.moveTo(hx - hw / 2, hb); g.lineTo(hx - hw / 2, hb - hh); g.lineTo(hx, hb - hh * 1.7); g.lineTo(hx + hw / 2, hb - hh); g.lineTo(hx + hw / 2, hb); g.fill();
        g.fillStyle = win2;
        const arch = (x, y, w, h) => { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.fill(); };
        arch(hx + hw * 0.24, hb - hh * 0.35, hw * 0.16, hh * 0.32); arch(hx, hb - hh * 1.05, hw * 0.12, hh * 0.28);
        g.fillStyle = P.dark; arch(hx - hw * 0.2, hb, hw * 0.17, hh * 0.58);
      },
      // its roof and chimney
      g => {
        g.fillStyle = P.roof; g.fillRect(hx + hw * 0.18, hb - hh * 1.85, hw * 0.1, hh * 0.5);
        g.beginPath(); g.moveTo(hx - hw * 0.66, hb - hh * 0.92); g.lineTo(hx, hb - hh * 1.82); g.lineTo(hx + hw * 0.66, hb - hh * 0.92); g.lineTo(hx + hw * 0.58, hb - hh * 0.84); g.lineTo(hx, hb - hh * 1.66); g.lineTo(hx - hw * 0.58, hb - hh * 0.84); g.fill();
        if (season === 'winter') { g.fillStyle = '#f4f7fb'; g.beginPath(); g.moveTo(hx - hw * 0.68, hb - hh * 0.95); g.lineTo(hx, hb - hh * 1.86); g.lineTo(hx + hw * 0.68, hb - hh * 0.95); g.lineTo(hx + hw * 0.6, hb - hh * 1.0); g.lineTo(hx, hb - hh * 1.74); g.lineTo(hx - hw * 0.6, hb - hh * 1.0); g.fill(); }
      },
      // the season's tree: an oval crown of paper (or none in winter), and in front its dark trunk and branches
      ...(P.bare ? [] : [g => { g.fillStyle = P.tree; g.beginPath(); g.ellipse(tree, ground(tree) - th * 0.68, th * 0.21, th * 0.36, 0, 0, TAU); g.fill(); }]),
      g => {
        const tb = ground(tree); g.strokeStyle = mixHex(P.dark, '#000000', 0.2); g.lineCap = 'round';
        g.lineWidth = 3.2; g.beginPath(); g.moveTo(tree, tb); g.lineTo(tree, tb - th * 0.92); g.stroke();
        g.lineWidth = 1.7; for (const [h, a, l] of [[0.45, -0.8, 0.2], [0.52, 0.7, 0.19], [0.64, -0.6, 0.17], [0.72, 0.55, 0.16], [0.82, -0.45, 0.12], [0.86, 0.4, 0.1]]) { const bx = tree + Math.sin(a) * th * l, by = tb - th * (h + l * 0.7); g.beginPath(); g.moveTo(tree, tb - th * h); g.lineTo(bx, by); g.stroke(); g.lineWidth = 1.1; g.beginPath(); g.moveTo((tree + bx) / 2 + Math.sin(a) * 2, (tb - th * h + by) / 2); g.lineTo(bx + Math.sin(a) * th * 0.04, by - th * 0.06); g.stroke(); g.lineWidth = 1.7; }
      },
      // the lighthouse: a tapering white tower with red bands
      g => {
        const tower = new Path2D(); tower.moveTo(L.x - L.bw / 2, L.base); tower.lineTo(L.x - L.tw / 2, L.top); tower.lineTo(L.x + L.tw / 2, L.top); tower.lineTo(L.x + L.bw / 2, L.base); tower.closePath();
        g.fillStyle = P.white; g.fill(tower);
        g.save(); g.clip(tower); g.fillStyle = P.red;
        for (let i = 0; i < 3; i++) { const y = L.top + (L.base - L.top) * (0.12 + i * 0.3); g.fillRect(L.x - L.bw, y, L.bw * 2, (L.base - L.top) * 0.14); }
        g.fillStyle = 'rgba(0,0,30,0.12)'; g.fillRect(L.x + L.tw * 0.1, L.top, L.bw, L.base - L.top);
        g.restore();
        g.fillStyle = P.dark; g.beginPath(); g.moveTo(L.x - L.bw * 0.14, L.base); g.lineTo(L.x - L.bw * 0.14, L.base - L.bw * 0.45); g.arc(L.x, L.base - L.bw * 0.45, L.bw * 0.14, Math.PI, 0); g.lineTo(L.x + L.bw * 0.14, L.base); g.fill();
        for (const u of [0.42, 0.72]) { g.fillStyle = P.lit ? '#ffd27a' : P.dark; g.fillRect(L.x - L.bw * 0.06, L.top + (L.base - L.top) * u, L.bw * 0.12, L.bw * 0.22); }
      },
      // its gallery, lantern room and roof
      g => {
        g.fillStyle = P.dark; g.fillRect(L.x - L.tw * 0.78, L.top - L.tw * 0.12, L.tw * 1.56, L.tw * 0.16);
        g.fillRect(L.x - L.tw * 0.78, L.top - L.tw * 0.38, L.tw * 1.56, L.tw * 0.05);
        for (let i = 0; i <= 6; i++) g.fillRect(L.x - L.tw * 0.78 + i * L.tw * 0.25, L.top - L.tw * 0.38, 1.3, L.tw * 0.28);
        g.fillStyle = P.lit ? '#ffe9a8' : mixHex(P.sky[1], '#ffffff', 0.4); g.fillRect(L.x - L.tw * 0.36, L.top - L.tw * 1.05, L.tw * 0.72, L.tw * 0.7);
        g.fillStyle = P.dark; for (const u of [-0.36, -0.06, 0.24]) g.fillRect(L.x + u * L.tw, L.top - L.tw * 1.05, L.tw * 0.12, L.tw * 0.7);
        g.fillStyle = P.red; g.beginPath(); g.moveTo(L.x - L.tw * 0.55, L.top - L.tw * 1.02); g.quadraticCurveTo(L.x, L.top - L.tw * 1.8, L.x + L.tw * 0.55, L.top - L.tw * 1.02); g.fill();
        g.fillStyle = P.dark; g.beginPath(); g.arc(L.x, L.top - L.tw * 1.48, L.tw * 0.08, 0, TAU); g.fill(); g.fillRect(L.x - 0.7, L.top - L.tw * 1.78, 1.4, L.tw * 0.3);
      },
    ], 1);
    // the sea: rows of overlapping cut waves, back to front, each wave a piece of paper humped toward a crest and
    // dipping at its ends so the row behind shows between; some carry a cap of scalloped foam with bubbles
    const tones = P.sea, rowsY = [0, 0.035, 0.075, 0.125, 0.185, 0.25], storm = wx === 'storm';
    this.rough = { storm: 2.4, rain: 1.4, dust: 1.6 }[wx] || 1;
    this.rows = rowsY.map((dy, i) => {
      const y = sea0 + dy * H, waves = [];
      for (let x = -150 - r() * 120, j = 0; x < W + 80; j++) {
        const w = W * (0.26 + r() * 0.3), A = H * (0.022 + i * 0.008) * (0.7 + r() * 0.6) * (storm ? 1.5 : 1), tone = Math.max(0, Math.min(tones.length - 1, i + (j % 2 ? -1 : 0) + (r() < 0.25 ? 1 : 0)));
        waves.push({ x0: x, x1: x + w, crest: 0.3 + r() * 0.4, A, tone, ph: r() * TAU, foam: storm ? i >= 1 && r() < 0.7 : i >= 3 && i <= 4 && r() < 0.4 });   // a storm whips up whitecaps everywhere
        x += w * (0.5 + r() * 0.3);
      }
      const top = (wv, x) => {
        const t = (x - wv.x0) / (wv.x1 - wv.x0); if (t < 0 || t > 1) return null;
        const u = t < wv.crest ? (0.5 * t) / wv.crest : 0.5 + (0.5 * (t - wv.crest)) / (1 - wv.crest);
        return y + wv.A * 0.45 - wv.A * Math.sin(u * Math.PI) ** 0.85 - wv.A * 0.1 * Math.sin(t * 9 + wv.ph);
      };
      const edge = x => { let best = y + H; for (const wv of waves) { const v = top(wv, x); if (v != null && v < best) best = v; } return best; };
      const y0 = y - H * 0.08, sh = sheet(-170, y0, W + 340, H * 0.95 - y0, waves.map(wv => ({ box: [wv.x0, y - wv.A * 1.7, wv.x1 - wv.x0, H], draw: g => {
        g.fillStyle = tones[wv.tone]; g.beginPath(); g.moveTo(wv.x0, H);
        for (let x = wv.x0; x <= wv.x1; x += 4) g.lineTo(x, top(wv, x));
        g.lineTo(wv.x1, H); g.fill();
        if (!wv.foam) return;
        // foam along the crest: a chain of round tufts growing toward the crest, where it tumbles over the front in a
        // curl; spray above it, and holes where the sea shows through
        const span = wv.x1 - wv.x0, cx = wv.x0 + span * wv.crest, from = cx - span * 0.34, cy = top(wv, cx);
        g.fillStyle = P.foam;
        g.beginPath(); for (let x = from; x <= cx; x += 2) g.lineTo(x, top(wv, x) - 0.5); for (let x = cx; x >= from; x -= 2) { const u = (x - from) / (cx - from); g.lineTo(x, top(wv, x) + wv.A * 0.3 * u ** 1.5 + 1); } g.fill();
        for (let x = from; x <= cx; x += wv.A * 0.09) { const u = (x - from) / (cx - from), rr = wv.A * (0.04 + u * u * 0.17); g.beginPath(); g.arc(x, top(wv, x) + rr * 0.3, rr, 0, TAU); g.fill(); }
        const R = wv.A * 0.26;
        for (let a = -Math.PI / 2; a <= Math.PI * 0.75; a += 0.3) { const u = (a + Math.PI / 2) / (Math.PI * 1.25); g.beginPath(); g.arc(cx + R * 0.4 + Math.cos(a) * R, cy + R + Math.sin(a) * R, wv.A * (0.2 - u * 0.12), 0, TAU); g.fill(); }
        for (let j = 0; j < 12; j++) { const x = from + (0.3 + r() * 0.85) * (cx - from), rr = 0.9 + r() * wv.A * 0.04; g.beginPath(); g.arc(x, top(wv, Math.min(x, wv.x1)) - wv.A * (0.2 + r() * 0.4), rr, 0, TAU); g.fill(); }
        g.fillStyle = tones[wv.tone];
        for (let j = 0; j < 4; j++) { const x = from + (0.5 + r() * 0.45) * (cx - from); g.beginPath(); g.arc(x, top(wv, x) + wv.A * 0.1, 0.9 + r() * 1.3, 0, TAU); g.fill(); }
      } })), 1);
      return { sheet: sh, edge, sway: 6 + i * 4, bob: H * (0.0015 + i * 0.001), ph: r() * TAU, depth: 16 + i * 7 };
    });
    // the boat rides the third row
    this.boat = { row: 2, u: 0.55, size: M * 0.05 };
    this.birds = night || hidden || wx === 'dust' ? [] : Array.from({ length: 3 }, (_, i) => ({ x: W * (0.32 + i * 0.07), y: H * (0.17 + (i % 2) * 0.04), v: 14 + r() * 8, ph: r() * TAU, s: 7 + r() * 4 }));
    this.mist = wx === 'fog' ? [0, 1, 2].map(i => ({ y: H * (0.44 + i * 0.11), v: 8 + i * 6, a: 0.35 - i * 0.05 }))
      : time === 'dawn' && (season === 'cool' || season === 'winter') ? [0, 1].map(i => ({ y: H * (0.5 + i * 0.1), v: 6 + i * 5, a: 0.2 - i * 0.05 })) : [];   // a cold morning's mist on the water
    // the air: haze between the far sheets and the near, a dust storm's colour and its grit
    this.air = wx === 'haze' ? (night ? 'rgba(60,62,80,0.18)' : 'rgba(238,226,200,0.3)') : wx === 'dust' ? (night ? 'rgba(70,56,52,0.3)' : 'rgba(206,164,106,0.38)') : null;
    this.grit = wx === 'dust' ? Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * H, v: 260 + r() * 300, s: 0.6 + r() * 1.2 })) : [];
    // the season's petals or leaves, blown off the tree and across in little paper cut-outs
    const blown = P.drift && wx !== 'rain' && wx !== 'storm' && wx !== 'snow';
    this.drift = blown ? Array.from({ length: 14 }, () => this.leafy(r, true)) : [];
  }

  leafy(r, anywhere) {
    const W = this.W, H = this.H, tree = W * 0.925, cols = this.P.drift;
    return { x: anywhere ? r() * W : tree + (r() - 0.5) * W * 0.04, y: anywhere ? H * (0.15 + r() * 0.5) : H * (0.4 + r() * 0.06), v: 30 + r() * 40, fall: 6 + r() * 10, ph: r() * TAU, rot: r() * TAU, spin: (r() - 0.5) * 3, s: (this.P.leaf ? 8 : 5.5) * (0.8 + r() * 0.5) * Math.max(0.8, Math.min(W, H) / 900), c: cols[Math.floor(r() * cols.length)] };
  }

  /** a click sends a swell through the sea, and dolphins up out of it; the whale, the boat, a ship and the lighthouse answer for themselves */
  pulse(strength = 1, x, y = 0) {
    if (x == null) return;
    const rc = this.canvas.getBoundingClientRect();
    if (this.life.poke(x - rc.left, y - rc.top)) return;
    this.swell.push({ x: x - rc.left, t0: this.t, s: strength });
    this.cue?.('wash', (x - rc.left) / this.W);
  }
  thunder() { this.flashV = 1; }

  /** a rare sighting: 'serpent', 'ghost' or 'crane', or whichever suits the hour and weather */
  sight(name, now) { this.life.sight(name, now); }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, { wx } = this.look, p = this.pointer;
    this.flashV *= Math.exp(-dt * 4);
    this.life.step(dt);
    // the scene shifts behind the frame with the pointer, and drifts a little on its own
    const tx = p.on ? (p.x / W - 0.5) : Math.sin(t * 0.07) * 0.15, ty = p.on ? (p.y / H - 0.5) : Math.cos(t * 0.05) * 0.1;
    this.par.x += (tx - this.par.x) * Math.min(1, dt * 2.5); this.par.y += (ty - this.par.y) * Math.min(1, dt * 2.5);
    this.swell = this.swell.filter(s => t - s.t0 < 5);
    for (const b of this.birds) { b.x += b.v * dt; b.y += Math.sin(t * 0.6 + b.ph) * 4 * dt; if (b.x > W + 40) { b.x = -40; b.y = H * (0.16 + r() * 0.12); } }
    // rain and snow fall between the sheets
    const rate = { rain: 70, storm: 140, snow: 40 }[wx] || 0;
    for (let n = Math.floor(rate * dt + r()); n > 0; n--) if (this.drops.length < 400) this.drops.push({ x: r() * (W + 200) - 100, y: -10, v: wx === 'snow' ? 40 + r() * 40 : 700 + r() * 300, depth: r(), ph: r() * TAU });
    for (const d of this.drops) { d.y += d.v * dt * (0.6 + d.depth * 0.6); d.x += (wx === 'snow' ? Math.sin(t + d.ph) * 20 : 160) * dt; }
    this.drops = this.drops.filter(d => d.y < H + 20);
    for (const m of this.grit) { m.x += m.v * dt; m.y += 18 * dt + Math.sin(t * 3 + m.x * 0.01) * 10 * dt; if (m.x > W + 20) { m.x = -20; m.y = r() * H; } }
    for (const d of this.drift) {
      d.x -= d.v * dt; d.y += d.fall * dt + Math.sin(t * 1.4 + d.ph) * 14 * dt; d.rot += d.spin * dt;
      if (d.x < -20 || d.y > H * 0.95) Object.assign(d, this.leafy(r, false));
    }
  }

  /** How far off its mark a moving piece was set down this frame, by hand: a fraction of a pixel to a pixel or so. */
  jig(id, amp = 1) { if (!this.running) return [0, 0, 0]; const r = rngOf(this.frame * 7919 + id * 104729); return [(r() - 0.5) * 1.1 * amp, (r() - 0.5) * 0.8 * amp, (r() - 0.5) * 0.008 * amp]; }
  // where a row of sea sits now: swaying side to side, bobbing, shifted for depth, lifted by any swell passing, set a
  // little off its mark each frame
  place(s) { const t = this.t, k = this.rough || 1, [jx, jy] = this.jig(11 + (s.i ?? 0), 0.8); return [Math.sin(t * 0.21 * (k > 1.5 ? 1.8 : 1) + s.ph) * s.sway * k - this.par.x * s.depth + jx, Math.sin(t * 0.6 * (k > 1.5 ? 1.6 : 1) + s.ph) * s.bob * k * k - this.par.y * s.depth * 0.35 + jy]; }
  lift(i, x) {
    let y = 0;
    for (const w of this.swell) { const u = this.t - w.t0, front = w.x + (x > w.x ? 1 : -1) * u * 260, d = Math.abs(x - front); y += w.s * Math.exp(-u * 0.8) * Math.exp(-(d * d) / 9000) * this.H * 0.02 * (0.5 + i * 0.2); }
    return y;
  }
  sea(i, x) { const s = this.rows[i], [dx, dy] = this.place(s); return s.edge(x - dx) + dy - this.lift(i, x); }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, t = this.t, S = this.sheets, P = this.P, night = this.look.time === 'night', px = this.par.x, py = this.par.y;
    this.rows.forEach((s, i) => { s.i = i; });
    g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const lay = (sh, dx = 0, dy = 0) => sh && g.drawImage(sh.c, sh.x + dx, sh.y + dy, sh.w, sh.h);
    lay(S.sky, -px * 4, -py * 3);
    for (const s of this.stars) {   // stars twinkle through their cuts
      const a = 0.55 + 0.45 * Math.sin(t * (0.8 + s.s * 0.3) + s.ph);
      g.fillStyle = `rgba(255,244,214,${a.toFixed(3)})`; g.beginPath();
      const x = s.x - px * 4, y = s.y - py * 3, R = s.s;
      for (let j = 0; j < 8; j++) { const rr = j % 2 ? R * 0.35 : R, a2 = (j / 8) * TAU; j ? g.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr) : g.moveTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr); }
      g.fill();
    }
    if (S.sun) {
      const sx = this.sun.x - px * 6, sy = this.sun.y - py * 4, gl = g.createRadialGradient(sx, sy, this.sun.r, sx, sy, this.sun.r * 3.5);
      gl.addColorStop(0, night ? 'rgba(210,220,255,0.16)' : 'rgba(255,228,190,0.3)'); gl.addColorStop(1, 'rgba(255,228,190,0)');
      g.fillStyle = gl; g.fillRect(sx - this.sun.r * 3.5, sy - this.sun.r * 3.5, this.sun.r * 7, this.sun.r * 7);
      lay(S.sun, -px * 6, -py * 4);
    }
    this.clouds.forEach((c, i) => { const [jx, jy] = this.jig(31 + i, 0.7); lay(c.sheet, Math.sin(t * 0.05 + c.ph) * c.sway - px * 10 * c.depth + jx, -py * 4 * c.depth + jy); });
    this.life.sky(g);
    this.birds.forEach((b, i) => {   // birds: dark paper silhouettes, wings beating slowly, a pose a frame
      const [jx, jy] = this.jig(51 + i, 1.2), f = Math.sin(t * 4 + b.ph), x = b.x - px * 10 + jx, y = b.y - py * 6 + jy, s = b.s;
      g.fillStyle = night ? '#c9cfe0' : P.dark; g.beginPath();
      g.moveTo(x - s, y - s * 0.45 * f); g.quadraticCurveTo(x - s * 0.45, y - s * 0.35 - s * 0.2 * f, x, y); g.quadraticCurveTo(x + s * 0.45, y - s * 0.35 - s * 0.2 * f, x + s, y - s * 0.45 * f);
      g.quadraticCurveTo(x + s * 0.4, y - s * 0.12, x + s * 0.1, y + s * 0.2); g.lineTo(x - s * 0.1, y + s * 0.2); g.quadraticCurveTo(x - s * 0.4, y - s * 0.12, x - s, y - s * 0.45 * f); g.fill();
    });
    for (const h of this.hills) lay(h.sheet, -px * h.depth, -py * h.depth * 0.4);
    if (this.air) { g.fillStyle = this.air; g.fillRect(0, 0, W, H); }
    this.life.horizon(g);
    this.row(g, 0);
    lay(S.rock, -px * 15, -py * 6); lay(S.land, -px * 15, -py * 6);
    // the beam: it turns round the lamp, long when it points across, a flare when it points at us
    if (P.lit || this.life.lamp) {
      const L = this.light, [lx0, ly0] = L.lamp, lx = lx0 - px * 15, ly = ly0 - py * 6, a = t * 0.55, c = Math.cos(a), toward = Math.sin(a);
      const len = W * 0.85 * Math.abs(c) ** 0.6, spread = H * 0.045 + (1 - Math.abs(c)) * H * 0.05, dir = c < 0 ? -1 : 1, strength = night ? 1 : P.lit ? 0.6 : Math.min(0.9, this.life.lamp);
      g.globalCompositeOperation = 'screen';
      if (len > 10) {
        const gr = g.createLinearGradient(lx, ly, lx + dir * len, ly); gr.addColorStop(0, `rgba(255,236,170,${(0.42 * strength * (0.5 + 0.5 * Math.abs(c))).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,236,170,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(lx, ly - 3); g.lineTo(lx + dir * len, ly - spread); g.lineTo(lx + dir * len, ly + spread * 0.7); g.lineTo(lx, ly + 3); g.fill();
      }
      const flare = Math.max(0, toward) ** 6, R = L.tw * (1.2 + flare * 5);
      const fg = g.createRadialGradient(lx, ly, 0, lx, ly, R); fg.addColorStop(0, `rgba(255,244,200,${(0.6 + flare * 0.4) * strength})`); fg.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = fg; g.fillRect(lx - R, ly - R, R * 2, R * 2);
      g.globalCompositeOperation = 'source-over';
    }
    for (const m of this.mist) { const off = (t * m.v) % (W + 400); g.fillStyle = `rgba(236,240,244,${m.a})`; g.beginPath(); for (let x = -400; x <= W + 400; x += 40) g.lineTo(x + off - 200, m.y + Math.sin((x + off) * 0.01) * 8); g.lineTo(W + 400, m.y + 40); g.lineTo(-400, m.y + 40); g.fill(); }
    for (let i = 1; i < this.rows.length; i++) { this.row(g, i); if (i === this.boat.row) this.drawBoat(g); this.life.between(g, i); }
    // rain and snow
    if (this.drops.length) {
      const snow = this.look.wx === 'snow';
      g.strokeStyle = night ? 'rgba(200,210,240,0.45)' : 'rgba(255,255,255,0.6)'; g.fillStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 1;
      g.beginPath();
      for (const d of this.drops) { if (snow) { g.moveTo(d.x + 1.5 + d.depth * 2, d.y); g.arc(d.x, d.y, 1.5 + d.depth * 2, 0, TAU); } else { g.moveTo(d.x, d.y); g.lineTo(d.x - 4, d.y - 18); } }
      snow ? g.fill() : g.stroke();
    }
    this.drift.forEach((d, i) => {   // a cut-out petal or leaf, its little shadow just behind it
      const [jx, jy, jr] = this.jig(71 + i, 1);
      g.save(); g.translate(d.x - px * 18 + jx, d.y - py * 7 + jy); g.rotate(d.rot + jr * 8);
      for (const [o, col] of [[1, 'rgba(20,20,40,0.2)'], [0, d.c]]) {
        g.fillStyle = col; g.beginPath();
        if (this.P.leaf) { g.moveTo(o - d.s, o * 1.6); g.quadraticCurveTo(o, o * 1.6 - d.s * 0.7, o + d.s, o * 1.6); g.quadraticCurveTo(o, o * 1.6 + d.s * 0.7, o - d.s, o * 1.6); }
        else g.ellipse(o, o * 1.6, d.s, d.s * 0.6, 0, 0, TAU);
        g.fill();
      }
      g.restore();
    });
    if (this.air && this.grit.length) {
      g.fillStyle = this.air; g.globalAlpha = 0.5; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      g.strokeStyle = night ? 'rgba(150,130,110,0.4)' : 'rgba(150,104,52,0.5)'; g.lineWidth = 1; g.beginPath();
      for (const m of this.grit) { g.moveTo(m.x, m.y); g.lineTo(m.x - 6 * m.s, m.y - 0.5); }
      g.stroke();
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,240,255,${(this.flashV * 0.45).toFixed(3)})`; g.fillRect(0, 0, W, H); }
    lay(S.frame);   // the shadow box's frame stands still in front of it all
  }
  row(g, i) {
    const s = this.rows[i], [dx, dy] = this.place(s), sh = s.sheet;
    if (!this.swell.length) { g.drawImage(sh.c, sh.x + dx, sh.y + dy, sh.w, sh.h); return; }
    // a swell lifts the row where it passes: draw it in strips
    const step = 24;
    for (let x = 0; x < this.W; x += step) {
      const sx = (x - (sh.x + dx)) * this.k;
      g.drawImage(sh.c, sx, 0, (step + 1) * this.k, sh.c.height, x, sh.y + dy - this.lift(i, x), step + 1, sh.h);
    }
  }
  drawBoat(g) {
    const b = this.boat, W = this.W, s = b.size, x = W * b.u + Math.sin(this.t * 0.03) * W * 0.06 - this.par.x * this.rows[b.row].depth;
    b.at = [x, this.sea(b.row, x)];
    const y = b.at[1] - Math.sin(Math.PI * (b.hop || 0)) * s * 0.7, slope = (this.sea(b.row, x + 8) - this.sea(b.row, x - 8)) / 16, P = this.P, [jx, jy, jr] = this.jig(91, 1);
    g.save(); g.translate(x + jx, y + s * 0.1 + jy); g.rotate(Math.atan(slope) * 0.6 + Math.sin(this.t * 1.3) * 0.04 + jr * 2 + Math.sin((b.hop || 0) * 9) * 0.25 * (b.hop || 0));
    g.fillStyle = 'rgba(20,20,50,0.25)'; g.beginPath(); g.ellipse(2, s * 0.16, s * 0.6, s * 0.06, 0, 0, TAU); g.fill();
    g.fillStyle = P.dark; g.beginPath(); g.moveTo(-s * 0.6, -s * 0.1); g.lineTo(s * 0.6, -s * 0.1); g.lineTo(s * 0.42, s * 0.14); g.lineTo(-s * 0.45, s * 0.14); g.fill();
    g.fillStyle = P.red; g.fillRect(-s * 0.6, -s * 0.1, s * 1.2, s * 0.06);
    g.fillStyle = P.dark; g.fillRect(-1, -s * 1.05, 2, s * 0.95);
    g.fillStyle = P.white; g.beginPath(); g.moveTo(2, -s * 1.0); g.lineTo(s * 0.5, -s * 0.18); g.lineTo(2, -s * 0.18); g.fill();
    g.fillStyle = mixHex(P.white, P.sky[1], 0.25); g.beginPath(); g.moveTo(-2, -s * 0.85); g.lineTo(-s * 0.36, -s * 0.18); g.lineTo(-2, -s * 0.18); g.fill();
    g.restore();
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < 1 / FPS - 0.004) return;   // a new pose twelve times a second, held in between
      this.last = now; this.frame++; this.late = dt > 1 / 7 ? (this.late || 0) + 1 : Math.max(0, (this.late || 0) - 1);
      if (this.late > 10 && this.budget > 6e5) { this.budget = Math.max(5e5, this.canvas.width * this.canvas.height * 0.6); this.late = 0; this.resize(); }
      this.step(Math.min(dt, 0.2)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off). */
  renderStill() { this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
