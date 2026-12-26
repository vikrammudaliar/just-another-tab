// Cozy room: a desk by a big window, in the soft flat colours of a lo-fi picture. Through the window the real sky:
// its colour by the hour, the sun or the moon in its phase, clouds drifting, rooftops with windows that light up at
// night, a tree outside in the season's leaves (blossom, green, red and gold, bare), and the weather: rain beading and
// running down the glass, snow, fog, dust, lightning. In the room, curtains, plants on the sill, a picture and a shelf
// with a candle; on the desk a lamp, a stack of books, a notebook, a mug steaming, and a cat. By day the window throws a
// patch of light across the desk; at dusk the lamp comes on, and at night the room is dim and warm, fairy lights
// along the curtain rod, the candle lit, and the cat sits up to watch the window. Click the lamp to switch it, the mug
// for a fresh pour, the cat to wake it (it stretches and mews), the window for a bird going by (a shooting star at
// night), the curtains to stir them.
//
// Drawn on a plain 2D canvas: the view outside and the room are painted once per hour, weather, season and size, the
// room on a layer of its own with the window cut out of it; each frame adds what moves.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

// the hour: the sky outside (top, horizon), the rooftops, the room's light (a colour laid over it, and how strongly)
const HOUR = {
  dawn: { sky: ['#9fb4dc', '#f6c9b4'], roofs: '#8f8aa6', sun: '#fff1d8', shade: '#6a5a78', dim: 0.12, light: '#ffd9b8' },
  day: { sky: ['#7fb6e6', '#d2e9f6'], roofs: '#94a9bf', sun: '#fffbe8', shade: '#6d6a7a', dim: 0, light: '#fff3d6' },
  dusk: { sky: ['#5a4f8f', '#f4a774'], roofs: '#6f5878', sun: '#ffd49a', shade: '#5a3f5c', dim: 0.22, light: '#ffc08a' },
  night: { sky: ['#0f1530', '#2d3560'], roofs: '#1b2038', sun: '#f2ecd8', shade: '#1a1726', dim: 0.58, light: '#ffcf8a', night: true },
};
const WX = {
  clear: { grey: 0, clouds: 2 }, cloudy: { grey: 0.3, clouds: 6 }, fog: { grey: 0.45, clouds: 2, fog: 1 }, haze: { grey: 0.2, clouds: 1, fog: 0.5, warm: 1 },
  dust: { grey: 0.35, clouds: 1, fog: 0.6, warm: 1, dust: 1 }, rain: { grey: 0.5, clouds: 7, rain: 1 }, snow: { grey: 0.3, clouds: 5, snow: 1 }, storm: { grey: 0.65, clouds: 8, rain: 1.6 },
};
// the tree outside, by season: its leaves (or none), and what falls
const TREE = {
  winter: { leaf: null }, cool: { leaf: ['#7a9a52', '#a3a24c'] }, plum: { leaf: ['#e7a1bf', '#f3c3d6'], fall: '#f0b6cc' }, sakura: { leaf: ['#f4b9cc', '#fbd6e1'], fall: '#f7c8d6' },
  spring: { leaf: ['#8fc76a', '#b2d97a'] }, summer: { leaf: ['#5ea55a', '#7cbc63'] }, hot: { leaf: ['#9aa451', '#c1b45c'], fall: '#c9a64e' }, monsoon: { leaf: ['#4f9e58', '#6cb565'] },
  autumn: { leaf: ['#e07a3a', '#f0b04a', '#c8502e'], fall: '#e48a3c' }, postmonsoon: { leaf: ['#62ab5c', '#88c46a'] },
};

export class CozyRoom {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flashV = 0;
    this.seed = (Date.now() & 0xffff) + 307; this.r = rngOf(this.seed);
    this.lamp = null; this.lampV = 0; this.steam = []; this.pour = 0; this.sway = 0; this.drops = []; this.trickles = []; this.motes = []; this.birds = []; this.star = null; this.fall = [];
    this.cat = { awake: 0, blink: 0, nextBlink: 3, ear: 0, nextEar: 4, tail: 0 };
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
    // the window's glass, the sill, the desk; the things on it
    const gw = Math.min(w * 0.5, h * 0.95);
    this.glass = { x0: w / 2 - gw / 2, x1: w / 2 + gw / 2, y0: h * 0.1, y1: h * 0.58 };
    this.desk = h * 0.66;   // the desk's back edge; its front at the bottom
    this.lampAt = { x: Math.max(h * 0.12, w * 0.11), y: h * 0.8 };
    this.mugAt = { x: w * 0.62, y: h * 0.815 };
    this.catAt = { x: Math.min(w - h * 0.2, w * 0.79), y: h * 0.8 };
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, this.look.south].join();
    const before = key(), u0 = this.look.u;
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    else if (Math.abs((this.look.u ?? 0.5) - (u0 ?? 0.5)) > 0.004) this.paintView();
    if (!this.raf) this.render();
  }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night;
    const grey = night ? '#2a2c3a' : X.warm ? '#c9ab86' : '#a6adb8';
    this.pal = { ...H0, X, night, sky: H0.sky.map(c => mixHex(c, grey, X.grey * 0.75)), roofs: mixHex(H0.roofs, grey, X.grey * 0.5) };
    this.tree = TREE[this.look.season] || TREE.summer;
    if (this.lamp === null || this.lampFor !== this.look.time) { this.lamp = night || this.look.time === 'dusk' || X.grey > 0.45; this.lampFor = this.look.time; }
    this.paintView(); this.paintRoom();
    this.motes = []; this.fall = [];
    this.drops = X.rain ? Array.from({ length: Math.round(40 * X.rain) }, () => this.drop(true)) : [];
    if (!this.raf) this.render();
  }

  // a dimmed version of a room colour, for the hour
  room(c) { const P = this.pal; return mixHex(c, P.shade, P.dim); }

  /* ---------- outside ---------- */

  sunAt() {
    const G = this.glass, u = clamp(this.look.u ?? 0.5, 0, 1), w = G.x1 - G.x0, h = G.y1 - G.y0, time = this.look.time;
    if (time === 'dawn') return [G.x0 + w * 0.8, G.y0 + h * (0.72 - 0.25 * u)];
    if (time === 'dusk') return [G.x0 + w * 0.82, G.y0 + h * (0.45 + 0.25 * u)];
    return [G.x0 + w * (0.62 + 0.25 * u), G.y0 + h * (0.24 - 0.1 * Math.sin(Math.PI * u))];
  }

  // the view: sky, sun or moon, stars, rooftops, the tree; clouds, birds and weather move over it each frame
  paintView() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X, G = this.glass, r = rngOf(this.seed + 3);
    const c = this.view || (this.view = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const sky = g.createLinearGradient(0, G.y0, 0, G.y1);
    sky.addColorStop(0, P.sky[0]); sky.addColorStop(1, P.sky[1]);
    g.fillStyle = sky; g.fillRect(G.x0 - 4, G.y0 - 4, G.x1 - G.x0 + 8, G.y1 - G.y0 + 8);
    const [sx, sy] = this.sunAt(), R = (G.y1 - G.y0) * 0.075;
    if (P.night) {
      for (let i = 0; i < 70; i++) { const x = lerp(G.x0, G.x1, r()), y = lerp(G.y0, G.y1 - (G.y1 - G.y0) * 0.25, r() ** 1.3); g.fillStyle = `rgba(240,240,255,${0.3 + r() * 0.6})`; g.beginPath(); g.arc(x, y, 0.5 + r() * 1.1, 0, TAU); g.fill(); }
      if (X.grey < 0.55) this.moon(g, sx, sy, R);
    } else if (X.grey < 0.45) {
      const glow = g.createRadialGradient(sx, sy, R * 0.6, sx, sy, R * 5); glow.addColorStop(0, rgba(P.sun, 0.5 * (1 - X.grey))); glow.addColorStop(1, rgba(P.sun, 0));
      g.fillStyle = glow; g.fillRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0);
      g.fillStyle = rgba(P.sun, 1 - X.grey * 1.5); g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill();
    }
    // rooftops: a far row, paler, and a near row with chimneys and windows
    const base = G.y1 + 2, span = G.x1 - G.x0;
    for (const [far, col, hgt] of [[1, mixHex(P.roofs, P.sky[1], 0.45), 0.17], [0, P.roofs, 0.12]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(G.x0 - 4, base);
      let x = G.x0 - 4; const lit = [];
      while (x < G.x1 + 4) {
        const w = span * (0.07 + r() * 0.1), top = base - (G.y1 - G.y0) * hgt * (0.55 + r() * 0.6);
        if (r() < 0.45) { g.lineTo(x, top + w * 0.25); g.lineTo(x + w / 2, top); g.lineTo(x + w, top + w * 0.25); } else { g.lineTo(x, top); g.lineTo(x + w, top); }
        if (!far && r() < 0.5) { const cx = x + w * (0.2 + r() * 0.5); g.lineTo(x + w, top); g.moveTo(cx, top); g.rect(cx, top - w * 0.18, w * 0.09, w * 0.2); g.moveTo(x + w, top); }
        for (let i = 0; i < 3; i++) if (r() < 0.6) lit.push([x + w * (0.2 + r() * 0.6), top + (base - top) * (0.35 + r() * 0.45), w * 0.06]);
        x += w;
      }
      g.lineTo(G.x1 + 4, base); g.closePath(); g.fill();
      if (!far) this.windowsLit = lit;
    }
    // the tree outside, at the left of the view
    const tx = G.x0 + span * 0.12, ty = base, th = (G.y1 - G.y0) * 0.75;
    g.fillStyle = mixHex(P.night ? '#2a2230' : '#6a5242', P.sky[1], X.grey * 0.3);
    g.beginPath(); g.moveTo(tx - th * 0.03, ty); g.lineTo(tx - th * 0.015, ty - th * 0.55); g.lineTo(tx + th * 0.015, ty - th * 0.55); g.lineTo(tx + th * 0.03, ty); g.closePath(); g.fill();
    g.strokeStyle = g.fillStyle; g.lineCap = 'round';
    for (const [a, l, w] of [[-2.2, 0.32, 0.016], [-1.0, 0.3, 0.014], [-1.6, 0.36, 0.014], [-2.7, 0.22, 0.01], [-0.5, 0.22, 0.01]]) { g.lineWidth = th * w; g.beginPath(); g.moveTo(tx, ty - th * 0.45); g.lineTo(tx + Math.cos(a) * th * l, ty - th * 0.45 + Math.sin(a) * th * l); g.stroke(); }
    if (this.tree.leaf) {
      const cols = this.tree.leaf.map(c => mixHex(c, P.shade, P.night ? 0.55 : 0));
      for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()), x = tx + Math.cos(a) * d * th * 0.34, y = ty - th * 0.72 + Math.sin(a) * d * th * 0.26; g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(x, y, th * (0.07 + r() * 0.06), 0, TAU); g.fill(); }
    }
    if (X.fog) { g.fillStyle = rgba(mixHex(P.sky[1], X.warm ? '#d9b98a' : '#e6e9ee', 0.5), 0.45 * X.fog); g.fillRect(G.x0, G.y0, span, G.y1 - G.y0); }
    if (X.snow) { g.fillStyle = 'rgba(250,252,255,0.9)'; g.fillRect(G.x0, G.y1 - (G.y1 - G.y0) * 0.02, span, (G.y1 - G.y0) * 0.02); }   // snow along the outside sill
  }

  moon(g, x, y, R) {
    const m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south, P = this.pal;
    const glow = g.createRadialGradient(x, y, R * 0.8, x, y, R * 4); glow.addColorStop(0, rgba(P.sun, 0.18)); glow.addColorStop(1, rgba(P.sun, 0)); g.fillStyle = glow; g.fillRect(x - R * 4, y - R * 4, R * 8, R * 8);
    g.fillStyle = rgba(P.sun, 0.12); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    if (m.lit < 0.03) return;
    g.save(); g.beginPath();
    const tx = (1 - 2 * m.lit) * R;
    if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
    else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
    g.fillStyle = P.sun; g.fill(); g.restore();
  }

  /* ---------- the room ---------- */

  paintRoom() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, G = this.glass, r = rngOf(this.seed + 9);
    const c = this.roomCanvas || (this.roomCanvas = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const fw = (G.y1 - G.y0) * 0.045;   // the frame's width
    // the wall, with the window cut out; a soft vignette toward the corners
    const wall = g.createLinearGradient(0, 0, 0, H);
    wall.addColorStop(0, this.room('#e6d3bf')); wall.addColorStop(1, this.room('#dcc4ad'));
    g.fillStyle = wall; g.fillRect(0, 0, W, H);
    g.clearRect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0);
    const vig = g.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, Math.hypot(W, H) * 0.6);
    vig.addColorStop(0, 'rgba(60,40,40,0)'); vig.addColorStop(1, `rgba(60,40,40,${0.18 + P.dim * 0.3})`);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(G.x1, G.y0, G.x0 - G.x1, G.y1 - G.y0); g.clip('evenodd'); g.fillStyle = vig; g.fillRect(0, 0, W, H); g.restore();
    // the window frame, a transom bar across the top pane, and the sill
    const wood = this.room('#f4efe8'), woodShade = this.room('#d9d0c4');
    g.fillStyle = wood;
    g.fillRect(G.x0 - fw, G.y0 - fw, G.x1 - G.x0 + fw * 2, fw); g.fillRect(G.x0 - fw, G.y0, fw, G.y1 - G.y0); g.fillRect(G.x1, G.y0, fw, G.y1 - G.y0);
    const tb = G.y0 + (G.y1 - G.y0) * 0.17; g.fillRect(G.x0, tb, G.x1 - G.x0, fw * 0.55);
    for (const fx of [1 / 3, 2 / 3]) g.fillRect(lerp(G.x0, G.x1, fx) - fw * 0.25, G.y0, fw * 0.5, tb - G.y0);
    g.fillStyle = woodShade; g.fillRect(G.x0, G.y0, G.x1 - G.x0, fw * 0.25);
    const sill = { y: G.y1, x0: G.x0 - fw * 2.2, x1: G.x1 + fw * 2.2 };
    g.fillStyle = wood; g.fillRect(sill.x0, sill.y, sill.x1 - sill.x0, fw * 0.9);
    g.fillStyle = woodShade; g.fillRect(sill.x0, sill.y + fw * 0.9, sill.x1 - sill.x0, fw * 0.4);
    // a picture on the wall at the left, a shelf with a plant, books and a candle at the right
    const px0 = W * 0.05, pw = Math.min(W * 0.11, H * 0.16), py0 = H * 0.2;
    if (G.x0 - fw * 3 > px0 + pw) {
      g.fillStyle = this.room('#8a6a52'); g.fillRect(px0, py0, pw, pw * 1.25);
      g.fillStyle = this.room('#f1e6d4'); g.fillRect(px0 + pw * 0.08, py0 + pw * 0.08, pw * 0.84, pw * 1.09);
      g.fillStyle = this.room('#a9c2c8'); g.fillRect(px0 + pw * 0.16, py0 + pw * 0.16, pw * 0.68, pw * 0.93);
      g.fillStyle = this.room('#e5a073'); g.beginPath(); g.arc(px0 + pw * 0.62, py0 + pw * 0.5, pw * 0.1, 0, TAU); g.fill();
      g.fillStyle = this.room('#6e8f7a'); g.beginPath(); g.moveTo(px0 + pw * 0.16, py0 + pw * 1.09); g.lineTo(px0 + pw * 0.4, py0 + pw * 0.62); g.lineTo(px0 + pw * 0.58, py0 + pw * 0.85); g.lineTo(px0 + pw * 0.7, py0 + pw * 0.72); g.lineTo(px0 + pw * 0.84, py0 + pw * 1.09); g.closePath(); g.fill();
    }
    const shx1 = W - W * 0.04, shw = Math.min(W * 0.13, H * 0.2), shx0 = shx1 - shw, shy = H * 0.36;
    if (shx0 > G.x1 + fw * 3) {
      g.fillStyle = this.room('#a07a5a'); g.fillRect(shx0, shy, shw, H * 0.012);
      const bc = ['#c4614f', '#5f84a8', '#e2b04a', '#7a9a6a'];
      for (let i = 0; i < 4; i++) { g.fillStyle = this.room(bc[i]); g.fillRect(shx0 + shw * 0.06 + i * shw * 0.075, shy - H * (0.06 + (i % 2) * 0.012), shw * 0.065, H * (0.06 + (i % 2) * 0.012)); }
      g.fillStyle = this.room('#d98f6a'); g.beginPath(); g.moveTo(shx0 + shw * 0.5, shy); g.lineTo(shx0 + shw * 0.47, shy - H * 0.04); g.lineTo(shx0 + shw * 0.66, shy - H * 0.04); g.lineTo(shx0 + shw * 0.63, shy); g.closePath(); g.fill();
      g.fillStyle = this.room('#6f9a64'); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.4; g.beginPath(); g.ellipse(shx0 + shw * 0.565 + Math.cos(a) * H * 0.02, shy - H * 0.05 + Math.sin(a) * H * 0.02, H * 0.016, H * 0.007, a, 0, TAU); g.fill(); }
      g.fillStyle = this.room('#f3ece0'); g.fillRect(shx0 + shw * 0.8, shy - H * 0.035, shw * 0.07, H * 0.035);
      this.candle = { x: shx0 + shw * 0.835, y: shy - H * 0.035 };
    } else this.candle = null;
    // the curtain rod and the curtains, gathered at either side of the window
    const rodY = G.y0 - fw * 2.2;
    g.fillStyle = this.room('#8a6a52'); g.fillRect(G.x0 - fw * 5, rodY, G.x1 - G.x0 + fw * 10, fw * 0.45);
    this.curtains = [];
    for (const side of [-1, 1]) {
      const inner = side < 0 ? G.x0 + (G.x1 - G.x0) * 0.06 : G.x1 - (G.x1 - G.x0) * 0.06, outer = side < 0 ? G.x0 - fw * 5 : G.x1 + fw * 5, bottom = G.y1 + fw * 6;
      this.curtains.push({ side, inner, outer, top: rodY, bottom });
    }
    // the desk: its top, rising to the wall, and its front edge
    const D = this.desk;
    const top = g.createLinearGradient(0, D, 0, H * 0.9);
    top.addColorStop(0, this.room('#b9865c')); top.addColorStop(1, this.room('#a87650'));
    g.fillStyle = top; g.fillRect(0, D, W, H * 0.9 - D);
    g.strokeStyle = rgba(this.room('#7a5236'), 0.25); g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { const y = D + (H * 0.9 - D) * (i + r()) / 9; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 6, W * 0.7, y + (r() - 0.5) * 6, W, y + (r() - 0.5) * 4); g.stroke(); }
    g.fillStyle = this.room('#8e5f3e'); g.fillRect(0, H * 0.9, W, H * 0.1);
    g.fillStyle = this.room('#c8966a'); g.fillRect(0, H * 0.9, W, H * 0.006);
    g.fillStyle = rgba('#3a2418', 0.18); g.fillRect(0, D, W, H * 0.008);   // the shadow along the wall
    // by day the window's light across the desk
    if (!P.night) {
      const a = (P.X.grey < 0.5 ? 0.2 : 0.07) * (this.look.time === 'day' ? 1 : 0.8), lean = this.look.time === 'dawn' ? -0.25 : this.look.time === 'dusk' ? 0.25 : 0.05;
      const patch = g.createLinearGradient(0, D, 0, H * 0.9); patch.addColorStop(0, rgba(P.light, a)); patch.addColorStop(1, rgba(P.light, a * 0.15));
      g.fillStyle = patch; g.beginPath();
      g.moveTo(G.x0 + (G.x1 - G.x0) * 0.08, D); g.lineTo(G.x1 - (G.x1 - G.x0) * 0.08, D);
      g.lineTo(G.x1 + (G.x1 - G.x0) * (0.12 + lean), H * 0.9); g.lineTo(G.x0 + (G.x1 - G.x0) * (-0.12 + lean), H * 0.9); g.closePath(); g.fill();
    }
    // on the desk: a notebook and pencil, a stack of books with a little plant; the lamp's base
    const nbx = W * 0.33, nby = H * 0.82;
    g.fillStyle = this.room('#3f5f7a'); g.beginPath(); g.moveTo(nbx - H * 0.09, nby); g.lineTo(nbx + H * 0.06, nby - H * 0.012); g.lineTo(nbx + H * 0.075, nby + H * 0.045); g.lineTo(nbx - H * 0.075, nby + H * 0.058); g.closePath(); g.fill();
    g.fillStyle = this.room('#f4efe6'); g.beginPath(); g.moveTo(nbx - H * 0.082, nby + H * 0.004); g.lineTo(nbx + H * 0.055, nby - H * 0.007); g.lineTo(nbx + H * 0.068, nby + H * 0.04); g.lineTo(nbx - H * 0.068, nby + H * 0.052); g.closePath(); g.fill();
    g.strokeStyle = this.room('#d8b23c'); g.lineWidth = H * 0.006; g.beginPath(); g.moveTo(nbx - H * 0.02, nby + H * 0.05); g.lineTo(nbx + H * 0.08, nby + H * 0.008); g.stroke();
    const bx = Math.min(W * 0.9, this.catAt.x + H * 0.16), by = H * 0.84, cols = ['#c4614f', '#e7c26b', '#5f84a8'];
    if (bx + H * 0.08 < W) {
      for (let i = 0; i < 3; i++) { g.fillStyle = this.room(cols[i]); g.fillRect(bx - H * (0.075 - i * 0.006), by - H * 0.022 * (i + 1), H * (0.15 - i * 0.012), H * 0.02); g.fillStyle = this.room('#f1e8d8'); g.fillRect(bx - H * (0.07 - i * 0.006), by - H * 0.022 * (i + 1) + H * 0.004, H * 0.006, H * 0.012); }
      g.fillStyle = this.room('#d98f6a'); g.fillRect(bx - H * 0.02, by - H * 0.1, H * 0.04, H * 0.034);
      g.fillStyle = this.room('#6f9a64'); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; g.beginPath(); g.ellipse(bx + Math.cos(a) * H * 0.025, by - H * 0.1 + Math.sin(a) * H * 0.028, H * 0.02, H * 0.008, a, 0, TAU); g.fill(); }
    }
  }

  // the curtains, which can stir; drawn each frame since they move
  drawCurtains(g) {
    const H = this.H, t = this.t, P = this.pal, cloth = this.room('#c98a6e'), fold = this.room('#a86a52');
    for (const c of this.curtains) {
      const n = 6, sw = Math.sin(t * 1.4 + c.side) * this.sway * H * 0.015;
      g.fillStyle = cloth; g.beginPath(); g.moveTo(c.outer, c.top);
      for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(c.outer, c.inner, u); g.lineTo(x + Math.sin(u * 9) * H * 0.002, c.top + (i % 2) * H * 0.004); }
      // gathered toward a tie a third of the way up, flaring at the hem
      const tieY = lerp(c.top, c.bottom, 0.62), tieX = lerp(c.outer, c.inner, 0.35);
      g.quadraticCurveTo(c.inner + sw, lerp(c.top, tieY, 0.6), tieX + sw * 0.6, tieY);
      g.quadraticCurveTo(lerp(tieX, c.inner, 0.4) + sw, lerp(tieY, c.bottom, 0.6), lerp(c.outer, c.inner, 0.55) + sw, c.bottom);
      g.lineTo(c.outer, c.bottom); g.closePath(); g.fill();
      g.strokeStyle = fold; g.lineWidth = H * 0.004;
      for (let i = 1; i < 4; i++) { const u = i / 4, x0 = lerp(c.outer, c.inner, u * 0.9); g.beginPath(); g.moveTo(x0, c.top + H * 0.01); g.quadraticCurveTo(lerp(x0, tieX, 0.7) + sw * 0.5, tieY - H * 0.04, lerp(tieX, c.outer, 0.15 + u * 0.1), tieY); g.stroke(); }
      g.fillStyle = this.room('#e2b04a'); g.fillRect(tieX - H * 0.006 + sw * 0.6 - (c.side < 0 ? 0 : H * 0.03), tieY - H * 0.008, H * 0.04, H * 0.016);
    }
    void P;
  }

  /* ---------- living ---------- */

  drop(anywhere) {
    const G = this.glass, r = this.r;
    return { x: lerp(G.x0, G.x1, r()), y: anywhere ? lerp(G.y0, G.y1, r()) : G.y0 + r() * (G.y1 - G.y0) * 0.3, s: (G.y1 - G.y0) * (0.004 + r() * 0.009), v: 0 };
  }

  poke(x, y) {
    const H = this.H, G = this.glass, pan = x / this.W, L = this.lampAt, M = this.mugAt, C = this.catAt;
    if (Math.hypot(x - L.x, y - (L.y - H * 0.16)) < H * 0.12) { this.lamp = !this.lamp; this.cue?.('drip', pan); return; }
    if (Math.hypot(x - M.x, y - M.y) < H * 0.06) { this.pour = 1; this.cue?.('pour', pan); return; }
    if (Math.hypot(x - C.x, y - (C.y - H * 0.04)) < H * 0.09) { this.cat.awake = 7; this.cat.ear = 1; this.cue?.('meow', pan); return; }
    if (x > G.x0 && x < G.x1 && y > G.y0 && y < G.y1) {
      if (this.pal.night) { this.star = { x: lerp(G.x0, G.x1, 0.2 + this.r() * 0.5), y: lerp(G.y0, G.y1, 0.1 + this.r() * 0.2), age: 0 }; this.cue?.('tinkle', pan); }
      else { this.birds.push({ x: G.x0 - H * 0.03, y: lerp(G.y0, G.y1, 0.25 + this.r() * 0.3), v: H * 0.18, ph: 0 }); this.cue?.('flutter', pan); }
      return;
    }
    for (const c of this.curtains) if (x > Math.min(c.inner, c.outer) && x < Math.max(c.inner, c.outer) && y < c.bottom) { this.sway = 1; this.cue?.('gust', pan); return; }
  }

  thunder() { this.flashV = 1; if (this.cat.awake <= 0) { this.cat.awake = 3; this.cat.ear = 1; } }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X, G = this.glass;
    this.flashV *= Math.exp(-dt * 5);
    this.lampV = ease(this.lampV, this.lamp ? 1 : 0, 8, dt);
    this.pour = Math.max(0, this.pour - dt * 0.4); this.sway = Math.max(0, this.sway - dt * 0.35);
    // steam from the mug: wisps rising and curling, more after a pour
    if (r() < dt * (2.2 + this.pour * 6)) this.steam.push({ x: this.mugAt.x + (r() - 0.5) * H * 0.02, y: this.mugAt.y - H * 0.045, age: 0, life: 2.2 + r() * 1.2, ph: r() * TAU });
    for (const s of this.steam) { s.age += dt; s.y -= dt * H * 0.04; s.x += Math.sin(t * 1.3 + s.ph) * dt * H * 0.012; }
    this.steam = this.steam.filter(s => s.age < s.life);
    // the cat: asleep and breathing, or awake a while after a click; ears flick, it blinks
    const cat = this.cat;
    cat.awake = Math.max(0, cat.awake - dt); cat.ear *= Math.exp(-dt * 3);
    if ((cat.nextEar -= dt) <= 0) { cat.nextEar = 3 + r() * 6; cat.ear = 0.6; }
    if ((cat.nextBlink -= dt) <= 0) { cat.nextBlink = 2 + r() * 4; cat.blink = 0.15; }
    cat.blink = Math.max(0, cat.blink - dt);
    // outside: clouds drift, birds pass, rain beads and runs down the glass, snow and dust fly
    if (!P.night && !X.rain && r() < dt / 18) this.birds.push({ x: G.x0 - H * 0.03, y: lerp(G.y0, G.y1, 0.15 + r() * 0.35), v: H * (0.06 + r() * 0.04), ph: 0 });
    for (const b of this.birds) { b.x += b.v * dt; b.ph += dt * 10; }
    this.birds = this.birds.filter(b => b.x < G.x1 + H * 0.05);
    if (this.star) { this.star.age += dt; if (this.star.age > 1.2) this.star = null; }
    if (X.rain) {
      while (this.drops.length < 40 * X.rain) this.drops.push(this.drop(false));
      for (const d of this.drops) { if (d.v === 0 && r() < dt * 0.05 * X.rain) d.v = H * (0.05 + r() * 0.08); d.y += d.v * dt; if (d.v) this.trickles.push({ x: d.x, y: d.y, age: 0 }); }
      this.drops = this.drops.filter(d => d.y < G.y1); this.trickles.forEach(tr => (tr.age += dt)); this.trickles = this.trickles.filter(tr => tr.age < 1.5).slice(-400);
    }
    const want = X.rain ? Math.round(70 * X.rain) : X.snow ? 70 : X.dust ? 40 : 0;
    while (this.motes.length < want) this.motes.push({ x: lerp(G.x0, G.x1, r()), y: lerp(G.y0, G.y1, r()), v: (X.rain ? 0.9 + r() * 0.3 : X.dust ? 0.02 : 0.06 + r() * 0.05) * (G.y1 - G.y0), a: r() * TAU });
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) { m.y += m.v * dt * (X.dust ? 0.3 : 1); m.x += (X.dust ? -0.15 : X.rain ? -0.05 : Math.sin(t + m.a) * 0.02) * (G.y1 - G.y0) * dt; if (m.y > G.y1 || m.x < G.x0) { m.y = X.dust ? lerp(G.y0, G.y1, r()) : G.y0; m.x = X.dust ? G.x1 : lerp(G.x0, G.x1, r()); } }
    const leafFall = this.tree.fall && !X.rain;
    if (leafFall && this.fall.length < 6 && r() < dt * 0.6) this.fall.push({ x: G.x0 + (G.x1 - G.x0) * (0.02 + r() * 0.2), y: G.y1 - (G.y1 - G.y0) * 0.7, ph: r() * TAU });
    for (const f of this.fall) { f.y += dt * (G.y1 - G.y0) * 0.06; f.x += Math.sin(t * 2 + f.ph) * dt * H * 0.01 + dt * H * 0.006; f.ph += dt * 3; }
    this.fall = this.fall.filter(f => f.y < G.y1);
    void W;
  }

  /* ---------- drawing ---------- */

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, t = this.t, G = this.glass;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.view, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    // outside, moving: clouds, the lit windows, birds, a shooting star, weather
    g.save(); g.beginPath(); g.rect(G.x0, G.y0, G.x1 - G.x0, G.y1 - G.y0); g.clip();
    const cr = rngOf(this.seed + 21), span = G.x1 - G.x0, cloud = P.night ? rgba('#4a5072', 0.6) : rgba(mixHex('#ffffff', P.sky[1], 0.2 + X.grey * 0.5), 0.9);
    g.fillStyle = cloud;
    for (let i = 0; i < X.clouds; i++) { const w = span * (0.18 + cr() * 0.18), x = G.x0 - w + ((cr() * (span + w) + t * span * 0.004 * (0.5 + cr())) % (span + w)), y = lerp(G.y0, G.y1, 0.12 + cr() * 0.35); g.beginPath(); g.ellipse(x + w * 0.5, y, w * 0.5, w * 0.12, 0, 0, TAU); g.ellipse(x + w * 0.35, y - w * 0.07, w * 0.2, w * 0.12, 0, 0, TAU); g.ellipse(x + w * 0.62, y - w * 0.09, w * 0.24, w * 0.15, 0, 0, TAU); g.fill(); }
    if (P.night && this.windowsLit) { for (const [x, y, s] of this.windowsLit) { const on = Math.sin(x * 13.1 + Math.floor(t / 9 + x) * 2.3) > -0.2; if (on) { g.fillStyle = 'rgba(255,214,140,0.85)'; g.fillRect(x, y, s, s * 1.3); } } }
    g.strokeStyle = P.night ? '#c9cde0' : '#3a3a4a'; g.lineWidth = H * 0.0022;
    for (const b of this.birds) { const f = Math.sin(b.ph) * H * 0.006; g.beginPath(); g.moveTo(b.x - H * 0.01, b.y - f); g.quadraticCurveTo(b.x - H * 0.005, b.y - H * 0.006, b.x, b.y); g.quadraticCurveTo(b.x + H * 0.005, b.y - H * 0.006, b.x + H * 0.01, b.y - f); g.stroke(); }
    if (this.star) { const s = this.star, u = s.age / 1.2, x = s.x + u * span * 0.3, y = s.y + u * span * 0.12; const tr = g.createLinearGradient(x - span * 0.08, y - span * 0.03, x, y); tr.addColorStop(0, 'rgba(255,255,255,0)'); tr.addColorStop(1, `rgba(255,255,255,${1 - u})`); g.strokeStyle = tr; g.lineWidth = H * 0.003; g.beginPath(); g.moveTo(x - span * 0.08, y - span * 0.03); g.lineTo(x, y); g.stroke(); }
    for (const f of this.fall) { g.fillStyle = this.tree.fall; g.beginPath(); g.ellipse(f.x, f.y, H * 0.005, H * 0.0028, f.ph, 0, TAU); g.fill(); }
    if (this.motes.length) {
      if (X.rain) { g.strokeStyle = P.night ? 'rgba(170,185,220,0.35)' : 'rgba(255,255,255,0.45)'; g.lineWidth = 1; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x - H * 0.003, m.y - H * 0.02); } g.stroke(); }
      else { g.fillStyle = X.snow ? 'rgba(255,255,255,0.9)' : 'rgba(170,130,80,0.5)'; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x + 2, m.y); g.arc(m.x, m.y, X.snow ? H * 0.003 : H * 0.0015, 0, TAU); } g.fill(); }
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,240,255,${this.flashV * 0.6})`; g.fillRect(G.x0, G.y0, span, G.y1 - G.y0); }
    // the glass: a faint sheen, and raindrops on it with the trails they leave
    const sheen = g.createLinearGradient(G.x0, G.y0, G.x1, G.y1); sheen.addColorStop(0, 'rgba(255,255,255,0.07)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(0.62, 'rgba(255,255,255,0.05)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fillRect(G.x0, G.y0, span, G.y1 - G.y0);
    if (this.drops.length) {
      g.fillStyle = P.night ? 'rgba(200,210,235,0.18)' : 'rgba(255,255,255,0.22)';
      for (const tr of this.trickles) { g.fillRect(tr.x - 0.6, tr.y, 1.2, 2); }
      for (const d of this.drops) { g.fillStyle = P.night ? 'rgba(180,195,230,0.35)' : 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(d.x, d.y, d.s * 0.8, d.s, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(d.x - d.s * 0.25, d.y - d.s * 0.3, d.s * 0.22, 0, TAU); g.fill(); }
    }
    g.restore();
    // the room
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.roomCanvas, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    this.drawCurtains(g);
    if (P.night) this.fairyLights(g);
    this.drawLamp(g);
    this.drawMug(g);
    this.drawCat(g);
    if (this.candle && (P.night || this.look.time === 'dusk')) { const c = this.candle, f = 1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.08; const glow = g.createRadialGradient(c.x, c.y - H * 0.01, 0, c.x, c.y - H * 0.01, H * 0.05); glow.addColorStop(0, 'rgba(255,200,120,0.35)'); glow.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = glow; g.fillRect(c.x - H * 0.05, c.y - H * 0.06, H * 0.1, H * 0.1); g.fillStyle = '#ffd58a'; g.beginPath(); g.ellipse(c.x, c.y - H * 0.009 * f, H * 0.0035, H * 0.008 * f, 0, 0, TAU); g.fill(); }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(225,232,255,${this.flashV * 0.18})`; g.fillRect(0, 0, W, H); }
  }

  fairyLights(g) {
    const G = this.glass, H = this.H, t = this.t, fw = (G.y1 - G.y0) * 0.045, y0 = G.y0 - fw * 1.6, x0 = G.x0 + (G.x1 - G.x0) * 0.08, x1 = G.x1 - (G.x1 - G.x0) * 0.08, n = 15;
    g.strokeStyle = 'rgba(60,50,40,0.6)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = lerp(x0, x1, u), y = y0 + Math.abs(Math.sin(u * Math.PI * 3)) * fw * 1.2; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = lerp(x0, x1, u), y = y0 + Math.abs(Math.sin(u * Math.PI * 3)) * fw * 1.2 + H * 0.004, a = 0.65 + 0.35 * Math.sin(t * 1.5 + i * 1.7);
      const gl = g.createRadialGradient(x, y, 0, x, y, H * 0.018); gl.addColorStop(0, `rgba(255,214,140,${0.5 * a})`); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(x - H * 0.018, y - H * 0.018, H * 0.036, H * 0.036);
      g.fillStyle = `rgba(255,230,170,${0.8 + 0.2 * a})`; g.beginPath(); g.arc(x, y, H * 0.0035, 0, TAU); g.fill();
    }
  }

  // the lamp: a base, two arms and a shade; lit, a warm cone onto the desk and a glow round it
  drawLamp(g) {
    const H = this.H, L = this.lampAt, v = this.lampV, P = this.pal, metal = this.room('#2f4f5c'), hi = this.room('#3f6676');
    const elbow = [L.x - H * 0.03, L.y - H * 0.17], head = [L.x + H * 0.07, L.y - H * 0.27], mouth = [head[0] + H * 0.03, head[1] + H * 0.04];
    if (v > 0.01) {
      const glow = g.createRadialGradient(mouth[0], mouth[1], 0, mouth[0], mouth[1], H * 0.45);
      glow.addColorStop(0, rgba(P.light, 0.32 * v * (P.night ? 1 : 0.5))); glow.addColorStop(1, rgba(P.light, 0));
      g.fillStyle = glow; g.fillRect(mouth[0] - H * 0.45, mouth[1] - H * 0.45, H * 0.9, H * 0.9);
      const beam = g.createLinearGradient(mouth[0], mouth[1], mouth[0] + H * 0.08, L.y + H * 0.04);
      beam.addColorStop(0, rgba(P.light, 0.2 * v)); beam.addColorStop(1, rgba(P.light, 0.03 * v));
      g.fillStyle = beam; g.beginPath(); g.moveTo(mouth[0] - H * 0.035, mouth[1] - H * 0.005); g.lineTo(mouth[0] + H * 0.04, mouth[1] - H * 0.03);
      g.lineTo(mouth[0] + H * 0.19, L.y + H * 0.035); g.lineTo(mouth[0] - H * 0.04, L.y + H * 0.05); g.closePath(); g.fill();
      const pool = g.createRadialGradient(mouth[0] + H * 0.07, L.y + H * 0.03, 0, mouth[0] + H * 0.07, L.y + H * 0.03, H * 0.16);
      pool.addColorStop(0, rgba(P.light, 0.22 * v)); pool.addColorStop(1, rgba(P.light, 0)); g.fillStyle = pool; g.fillRect(mouth[0] - H * 0.1, L.y - H * 0.13, H * 0.34, H * 0.32);
    }
    g.strokeStyle = metal; g.lineWidth = H * 0.009;
    g.beginPath(); g.moveTo(L.x, L.y - H * 0.012); g.lineTo(elbow[0], elbow[1]); g.lineTo(head[0], head[1]); g.stroke();
    g.fillStyle = hi; g.beginPath(); g.arc(elbow[0], elbow[1], H * 0.008, 0, TAU); g.fill();
    g.fillStyle = metal; g.beginPath(); g.ellipse(L.x, L.y, H * 0.055, H * 0.014, 0, 0, TAU); g.fill();
    g.save(); g.translate(head[0], head[1]); g.rotate(-0.65);
    g.fillStyle = hi; g.beginPath(); g.moveTo(-H * 0.015, -H * 0.02); g.lineTo(H * 0.015, -H * 0.02); g.lineTo(H * 0.05, H * 0.05); g.lineTo(-H * 0.05, H * 0.05); g.closePath(); g.fill();
    g.fillStyle = v > 0.05 ? `rgba(255,236,190,${0.4 + 0.6 * v})` : this.room('#3a3a3a'); g.beginPath(); g.ellipse(0, H * 0.05, H * 0.05, H * 0.012, 0, 0, TAU); g.fill();
    g.restore();
  }

  drawMug(g) {
    const H = this.H, M = this.mugAt, w = H * 0.034, h = H * 0.05, body = this.room('#f1ece4'), band = this.room('#d76a55');
    g.fillStyle = rgba('#3a2418', 0.2); g.beginPath(); g.ellipse(M.x + H * 0.008, M.y + h * 0.5, w * 1.4, H * 0.008, 0, 0, TAU); g.fill();
    g.strokeStyle = body; g.lineWidth = H * 0.008; g.beginPath(); g.arc(M.x + w, M.y, h * 0.24, -1.2, 1.2); g.stroke();
    g.fillStyle = body; g.fillRect(M.x - w, M.y - h * 0.5, w * 2, h); g.beginPath(); g.ellipse(M.x, M.y + h * 0.5, w, H * 0.007, 0, 0, TAU); g.fill();
    g.fillStyle = band; g.fillRect(M.x - w, M.y - h * 0.1, w * 2, h * 0.2);
    g.fillStyle = this.room('#7a4a2e'); g.beginPath(); g.ellipse(M.x, M.y - h * 0.5, w, H * 0.007, 0, 0, TAU); g.fill();
    // the steam
    g.lineWidth = H * 0.004;
    for (const s of this.steam) { const a = Math.sin(s.age / s.life * Math.PI) * 0.35; g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(s.x, s.y); g.quadraticCurveTo(s.x + Math.sin(s.ph + this.t * 2) * H * 0.012, s.y - H * 0.02, s.x, s.y - H * 0.04); g.stroke(); }
  }

  // the cat: a ginger loaf asleep on the desk by day, breathing; awake, its head up and eyes open; at night it sits
  // with its back to us, watching the window
  drawCat(g) {
    const H = this.H, C = this.catAt, t = this.t, cat = this.cat, P = this.pal, fur = this.room('#e3995b'), dark = this.room('#b86f39'), pale = this.room('#f6dcc0');
    const watching = P.night && cat.awake <= 0, s = H * 0.001;
    g.fillStyle = rgba('#3a2418', 0.2); g.beginPath(); g.ellipse(C.x, C.y + s * 6, s * 95, s * 12, 0, 0, TAU); g.fill();
    if (watching) {   // sitting, from behind: a pear of a body, the head up, ears, the tail round its feet swishing
      const sw = Math.sin(t * 1.3) * s * 10;
      g.fillStyle = fur; g.beginPath(); g.moveTo(C.x - s * 45, C.y); g.bezierCurveTo(C.x - s * 52, C.y - s * 60, C.x - s * 26, C.y - s * 92, C.x, C.y - s * 92); g.bezierCurveTo(C.x + s * 26, C.y - s * 92, C.x + s * 52, C.y - s * 60, C.x + s * 45, C.y); g.closePath(); g.fill();
      g.beginPath(); g.arc(C.x, C.y - s * 108, s * 26, 0, TAU); g.fill();
      g.beginPath(); for (const sd of [-1, 1]) { g.moveTo(C.x + sd * s * 24, C.y - s * 116); g.lineTo(C.x + sd * s * 20, C.y - s * 144); g.lineTo(C.x + sd * s * 6, C.y - s * 128); } g.fill();
      g.strokeStyle = dark; g.lineWidth = s * 6; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(C.x - s * 30 + i * s * 8, C.y - s * 70 + i * s * 4); g.quadraticCurveTo(C.x, C.y - s * 78 + i * s * 10, C.x + s * 30 - i * s * 8, C.y - s * 70 + i * s * 4); } g.stroke();
      g.strokeStyle = fur; g.lineWidth = s * 13; g.beginPath(); g.moveTo(C.x + s * 40, C.y - s * 4); g.quadraticCurveTo(C.x + s * 80 + sw, C.y - s * 6, C.x + s * 74 + sw * 1.5, C.y - s * 34); g.stroke();
      return;
    }
    const awake = Math.min(1, cat.awake * 2), breathe = 1 + Math.sin(t * 1.7) * 0.025 * (1 - awake);
    // the body: a loaf, with stripes
    g.fillStyle = fur; g.beginPath(); g.ellipse(C.x + s * 10, C.y - s * 30 * breathe, s * 85, s * 34 * breathe, 0, 0, TAU); g.fill();
    g.strokeStyle = dark; g.lineWidth = s * 7; g.beginPath();
    for (let i = 0; i < 4; i++) { const x = C.x + s * (-10 + i * 24); g.moveTo(x - s * 6, C.y - s * 60 * breathe); g.quadraticCurveTo(x + s * 4, C.y - s * 40, x - s * 2, C.y - s * 14); }
    g.stroke();
    // the tail wrapped round the front, its tip twitching
    g.strokeStyle = fur; g.lineWidth = s * 15; g.beginPath(); g.moveTo(C.x + s * 90, C.y - s * 22); g.quadraticCurveTo(C.x + s * 70, C.y + s * 6, C.x + s * 10, C.y + s * 2); g.quadraticCurveTo(C.x - s * 30, C.y, C.x - s * 46 + Math.sin(t * 2.5) * s * 4 * (awake ? 3 : 1), C.y - s * 6); g.stroke();
    g.strokeStyle = dark; g.lineWidth = s * 15; g.beginPath(); g.moveTo(C.x - s * 30, C.y + s * 0.5); g.lineTo(C.x - s * 46 + Math.sin(t * 2.5) * s * 4 * (awake ? 3 : 1), C.y - s * 6); g.stroke();
    // the head: down on the paws asleep, up when awake
    const hx = C.x - s * 62, hy = C.y - s * lerp(26, 62, awake);
    g.fillStyle = fur; g.beginPath(); g.ellipse(hx, hy, s * 30, s * 26, 0, 0, TAU); g.fill();
    const ear = cat.ear * 0.3;
    g.beginPath(); g.moveTo(hx - s * 26, hy - s * 10); g.lineTo(hx - s * 26 - ear * s * 10, hy - s * 42); g.lineTo(hx - s * 6, hy - s * 22); g.closePath();
    g.moveTo(hx + s * 4, hy - s * 24); g.lineTo(hx + s * 20 + ear * s * 6, hy - s * 46); g.lineTo(hx + s * 26, hy - s * 10); g.closePath(); g.fill();
    g.fillStyle = pale; g.beginPath(); g.ellipse(hx - s * 6, hy + s * 12, s * 14, s * 9, 0, 0, TAU); g.fill();
    g.strokeStyle = this.room('#5a3a28'); g.lineWidth = s * 3.5;
    if (awake > 0.5 && cat.blink <= 0) {
      g.fillStyle = this.room('#2c2a20'); for (const ex of [-14, 8]) { g.beginPath(); g.ellipse(hx + s * ex, hy - s * 2, s * 4.5, s * 7, 0, 0, TAU); g.fill(); }
    } else { g.beginPath(); for (const ex of [-14, 8]) { g.moveTo(hx + s * (ex - 7), hy - s * 2); g.quadraticCurveTo(hx + s * ex, hy + s * 4, hx + s * (ex + 7), hy - s * 2); } g.stroke(); }
    g.fillStyle = this.room('#c9706a'); g.beginPath(); g.moveTo(hx - s * 6, hy + s * 6); g.lineTo(hx - s * 1, hy + s * 6); g.lineTo(hx - s * 3.5, hy + s * 9); g.closePath(); g.fill();
    if (cat.awake > 0 && !P.night) { g.fillStyle = fur; g.beginPath(); g.ellipse(hx + s * 10, C.y - s * 4, s * 16, s * 7, 0, 0, TAU); g.fill(); }   // a paw out, stretching
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < 1 / 31) return;
      this.last = now;
      this.slow = dt > 1 / 22 ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off). */
  renderStill() { for (let i = 0; i < 40; i++) this.step(1 / 30); this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
