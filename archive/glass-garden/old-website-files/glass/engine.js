// Glass: a bright world seen through panes of glass. Behind, a sky in the hour's colours with the sun (or the moon in
// its phase) glowing in it, great soft blooms of colour drifting, and big leaves in the season's colours swaying up
// from the corners. In front, panes stand at different depths: a fluted arch whose ribs slice the world into narrow
// mirrored strips, a frosted panel behind the clock, a clear lens that magnifies, and a tall amber reeded pane. Each
// throws a soft shadow and catches a glint that follows the pointer; they shift a little as you move, as if you were
// walking past, and a click sets one wobbling with a chime. Rain beads on the glass (each bead a tiny lens with the
// world upside down in it) and runs down; snow falls behind and frosts the panes' edges; fog mists them over.
//
// Drawn on a plain 2D canvas: the world is drawn small each frame and blurred once for the frosted glass; each pane
// draws its piece of the world through its own optics.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the hour: the sky top to bottom, the blooms of colour, the sun or moon, and how bright the glass's light is
const HOUR = {
  dawn: { sky: ['#9b8be8', '#f3a6c0', '#ffd2a6'], blooms: ['#ff8fb1', '#ffc77d', '#9fb6ff', '#c49bff'], sun: '#fff1d6', glow: '#ffb48a', light: 0.9 },
  day: { sky: ['#2f86f0', '#62b8ff', '#bdeaff'], blooms: ['#36e0c8', '#ffd25e', '#5f7bff', '#ff8ab0'], sun: '#fffbe8', glow: '#fff0a0', light: 1 },
  dusk: { sky: ['#3c1d73', '#c4407a', '#ff9f52'], blooms: ['#ff5f8f', '#ffb347', '#8a4dff', '#ff7a45'], sun: '#ffe2a8', glow: '#ff8a50', light: 0.85 },
  night: { sky: ['#070b26', '#1b1660', '#40308f'], blooms: ['#3fd6c8', '#d44fd0', '#4a6bff', '#7c4dff'], sun: '#f2eedc', glow: '#9db6ff', light: 0.45, night: true },
};
const WX = {
  clear: { grey: 0, blur: 1 }, cloudy: { grey: 0.35, blur: 1.1 }, fog: { grey: 0.5, blur: 1.6, mist: 1 }, haze: { grey: 0.25, blur: 1.3, warm: 1 },
  dust: { grey: 0.35, blur: 1.4, warm: 1 }, rain: { grey: 0.45, blur: 1.2, rain: 1 }, snow: { grey: 0.3, blur: 1.2, snow: 1 }, storm: { grey: 0.6, blur: 1.3, rain: 1.6 },
};
// the leaves' colours by season
const LEAF = { winter: ['#2f6a7a', '#1d4a5c'], cool: ['#2f7a62', '#1d5a4a'], plum: ['#c24a86', '#7d2a5c'], sakura: ['#ff8fb8', '#d04f86'], spring: ['#f26b3a', '#b83c22'],
  summer: ['#1fa36a', '#0d6b48'], hot: ['#c9a23a', '#8a6a1e'], monsoon: ['#18a86a', '#0a6a52'], autumn: ['#ff7a2e', '#c2401c'], postmonsoon: ['#2fb37a', '#127a55'] };

export class GlassPanes {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 1.9e6; this.slow = 0; this.flashV = 0;
    this.seed = (Date.now() & 0xffff) + 61; this.r = rngOf(this.seed);
    this.pointer = { x: 0.35, y: 0.25, tx: 0.35, ty: 0.25 };   // as a share of the window
    this.beads = []; this.trails = []; this.flakes = [];
    this.onMove = e => { this.pointer.tx = e.clientX / this.W; this.pointer.ty = e.clientY / this.H; };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k; this.s = Math.min(0.8, 960 / w);   // the world is drawn at this scale, the frosted copy at a quarter of it
    for (const [key, f] of [['world', 1], ['soft', 0.25], ['air', 0.25]]) { const c = this[key] || (this[key] = document.createElement('canvas')); c.width = Math.ceil(w * this.s * f); c.height = Math.ceil(h * this.s * f); }
    this.layout(); this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2)].join();
    const before = key();
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    if (!this.raf) this.render();
  }

  // the panes, as shares of the window: a fluted arch at the left, a frosted panel behind the clock, a clear lens at the
  // right, a tall amber reeded pane at the far right
  layout() {
    const W = this.W, H = this.H, wide = W / H > 1.3;
    this.panes = [
      { kind: 'frosted', shape: 'rect', x: 0.29, y: 0.13, w: 0.43, h: 0.48, rad: 0.035, depth: 0.4 },
      { kind: 'fluted', shape: 'arch', x: wide ? 0.06 : 0.03, y: 0.1, w: wide ? 0.21 : 0.24, h: 0.74, depth: 0.9, rib: 0.022, mag: 2.3 },
      { kind: 'reeded', shape: 'rect', x: 0.84, y: 0.36, w: 0.11, h: 0.47, rad: 0.012, depth: 1.2, rib: 0.009, mag: 3, tint: '#ffb54a' },
      { kind: 'lens', shape: 'circle', x: 0.745, y: 0.1, w: 0.0, h: 0.0, rad: 0.15, depth: 0.7 },
    ].map(p => ({ ...p, X: p.x * W, Y: p.y * H, PW: p.w * W, PH: p.h * H, R: p.rad * H, ox: 0, oy: 0, wob: 0, wv: 0 }));
    const lens = this.panes[3]; lens.X = lens.x * W; lens.Y = lens.y * H; lens.PW = lens.PH = lens.R * 2;
  }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night, r = rngOf(this.seed + 3);
    const dull = c => mixHex(c, night ? '#2a2c3a' : '#9aa0aa', X.grey * 0.8);
    const warm = c => (X.warm ? mixHex(c, '#e0a868', 0.25) : c);
    this.pal = { ...H0, X, night, sky: H0.sky.map(c => warm(dull(c))), blooms: H0.blooms.map(c => warm(dull(c))), leaf: (LEAF[this.look.season] || LEAF.summer).map(c => dull(night ? mixHex(c, '#0a0d24', 0.55) : c)) };
    this.blooms = this.pal.blooms.concat(this.pal.blooms.slice(0, 2)).map((col, i) => ({ col, x: r(), y: 0.2 + r() * 0.7, R: 0.25 + r() * 0.2, f: 0.04 + r() * 0.05, ph: r() * TAU, i }));
    // the leaves: big rounded leaves on stems from the bottom corners, and long blades
    this.leaves = [];
    for (const [bx, dir, n] of [[0.02, 1, 4], [0.98, -1, 3]]) for (let i = 0; i < n; i++) {
      const blade = r() < 0.35;
      this.leaves.push({ bx, by: 1.04, ang: -Math.PI / 2 + dir * (0.25 + i * 0.32 + r() * 0.15), len: 0.28 + r() * 0.22, size: blade ? 0.05 : 0.11 + r() * 0.07, blade, ph: r() * TAU, f: 0.4 + r() * 0.3, col: this.pal.leaf[i % 2] });
    }
    this.stars = night && X.grey < 0.4 ? Array.from({ length: 90 }, () => ({ x: r(), y: r() * 0.6, s: 0.4 + r(), ph: r() * TAU })) : [];
    this.beads = []; this.trails = []; this.flakes = [];
    this.ribs = {};
    this.grain = this.grain || this.grainTile();
    if (!this.raf) this.render();
  }

  grainTile() {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), img = g.createImageData(96, 96), r = rngOf(5);
    for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = r() * 60; }
    g.putImageData(img, 0, 0);
    return c;
  }

  // a fluted pane's ribs: light on one side, shade on the other, as a tile one rib wide
  ribTile(w, k) {
    const key = w.toFixed(2) + '|' + k;
    if (this.ribs[key]) return this.ribs[key];
    const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = 4;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, c.width, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.06)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(0.92, 'rgba(0,0,0,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0.15)');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    return (this.ribs[key] = c);
  }

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1);
    if (time === 'dawn') return [0.8, 0.5 - 0.2 * u, 0.09];
    if (time === 'dusk') return [0.75, 0.3 + 0.25 * u, 0.1];
    if (time === 'day') return [0.74 + 0.1 * u, 0.27 - 0.05 * Math.sin(Math.PI * u), 0.08];
    return [0.74 + 0.1 * u, 0.27 - 0.05 * Math.sin(Math.PI * u), 0.075];
  }

  /* ---------- living ---------- */

  poke(x, y) {
    for (const p of [...this.panes].reverse()) if (this.hit(p, x, y)) { p.wv += 9; this.cue?.('tinkle', x / this.W); return; }
  }
  hit(p, x, y) {
    if (p.shape === 'circle') return Math.hypot(x - (p.X + p.R), y - (p.Y + p.R)) < p.R;
    return x > p.X && x < p.X + p.PW && y > p.Y && y < p.Y + p.PH;
  }

  thunder() { this.flashV = 1; for (const p of this.panes) p.wv += 3; }

  step(dt) {
    const t = (this.t += dt), r = this.r, X = this.pal.X, W = this.W, H = this.H, P = this.pointer;
    this.flashV *= Math.exp(-dt * 5);
    P.x += (P.tx - P.x) * Math.min(1, dt * 3); P.y += (P.ty - P.y) * Math.min(1, dt * 3);
    for (const p of this.panes) {   // parallax with the pointer, and a spring when tapped
      p.ox = (P.x - 0.5) * -p.depth * W * 0.012; p.oy = (P.y - 0.5) * -p.depth * H * 0.012;
      p.wv += (-p.wob * 90 - p.wv * 6) * dt; p.wob += p.wv * dt;
    }
    if (X.rain) {   // beads on the glass: they gather, and the big ones run down
      if (this.beads.length < 110 * X.rain && r() < dt * 30 * X.rain) this.beads.push({ x: r() * W, y: r() * H, s: (1.5 + r() * 2.5) * H / 1000, v: 0 });
      for (const b of this.beads) {
        b.s = Math.min(7 * H / 1000, b.s + dt * 0.25 * H / 1000);
        if (!b.v && b.s > 5.5 * H / 1000 && r() < dt * 0.5) b.v = (60 + r() * 90) * H / 1000;
        if (b.v) { this.trails.push({ x: b.x, y: b.y, s: b.s * 0.35, age: 0 }); b.y += b.v * dt; b.x += Math.sin(t * 4 + b.y * 0.05) * 0.3; }
      }
      this.beads = this.beads.filter(b => b.y < H + 10);
      for (const tr of this.trails) tr.age += dt;
      this.trails = this.trails.filter(tr => tr.age < 2.5);
    }
    if (X.snow) {
      if (this.flakes.length < 120 && r() < dt * 50) this.flakes.push({ x: r() * W, y: -10, vy: (25 + r() * 35) * H / 1000, ph: r() * TAU, s: (1.5 + r() * 3) * H / 1000 });
      for (const f of this.flakes) { f.y += f.vy * dt; f.x += Math.sin(t + f.ph) * 12 * dt; }
      this.flakes = this.flakes.filter(f => f.y < H + 10);
    }
  }

  /* ---------- drawing ---------- */

  // the world behind the glass, small: sky, blooms, the sun or moon, stars, leaves, snow
  drawWorld() {
    const c = this.world, g = c.getContext('2d'), w = c.width, h = c.height, P = this.pal, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // the sky and its blooms are nothing but soft gradients: drawn at a quarter size and stretched
    const ac = this.air, a = ac.getContext('2d'), aw = ac.width, ah = ac.height;
    const sky = a.createLinearGradient(0, 0, 0, ah); sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.55, P.sky[1]); sky.addColorStop(1, P.sky[2]);
    a.fillStyle = sky; a.fillRect(0, 0, aw, ah);
    for (const b of this.blooms) {
      const x = (b.x + Math.sin(t * b.f + b.ph) * 0.08) * aw, y = (b.y + Math.cos(t * b.f * 0.8 + b.ph) * 0.06) * ah, R = b.R * Math.max(aw, ah);
      const gr = a.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, rgba(b.col, P.night ? 0.55 : 0.75)); gr.addColorStop(1, rgba(b.col, 0));
      a.fillStyle = gr; a.fillRect(x - R, y - R, R * 2, R * 2);
    }
    g.imageSmoothingQuality = 'low'; g.drawImage(ac, 0, 0, w, h);
    if (this.stars.length) { g.fillStyle = '#ffffff'; for (const s of this.stars) { g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 1.5 + s.ph); g.fillRect(s.x * w, s.y * h, s.s, s.s); } g.globalAlpha = 1; }
    const [sx, sy, sr] = this.sunAt(), X = sx * w, Y = sy * h, R = sr * h;
    const glow = g.createRadialGradient(X, Y, R * 0.6, X, Y, R * 5); glow.addColorStop(0, rgba(P.glow, 0.75 * (1 - P.X.grey * 0.6))); glow.addColorStop(1, rgba(P.glow, 0));
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.globalAlpha = 1 - P.X.grey * 0.5;
    if (P.night) this.moon(g, X, Y, R); else { g.fillStyle = P.sun; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // the leaves, swaying on their stems
    for (const L of this.leaves) {
      const sway = Math.sin(t * L.f + L.ph) * 0.05, a = L.ang + sway, bx = L.bx * w, by = L.by * h, len = L.len * h;
      const tx = bx + Math.cos(a) * len, ty = by + Math.sin(a) * len;
      g.strokeStyle = L.col; g.lineWidth = h * 0.008; g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + Math.cos(a - 0.2) * len * 0.5, by + Math.sin(a - 0.2) * len * 0.5, tx, ty); g.stroke();
      g.save(); g.translate(tx, ty); g.rotate(a + Math.sin(t * L.f * 1.7 + L.ph) * 0.06);
      const S = L.size * h, gr = g.createLinearGradient(0, 0, S * 2, 0); gr.addColorStop(0, mixHex(L.col, '#000000', 0.2)); gr.addColorStop(1, mixHex(L.col, '#ffffff', 0.18));
      g.fillStyle = gr; g.beginPath();
      if (L.blade) { g.moveTo(0, 0); g.quadraticCurveTo(S * 2.5, -S * 0.5, S * 5, 0); g.quadraticCurveTo(S * 2.5, S * 0.5, 0, 0); }
      else { g.moveTo(0, 0); g.bezierCurveTo(S * 0.3, -S * 1.1, S * 1.8, -S * 0.9, S * 2.1, 0); g.bezierCurveTo(S * 1.8, S * 0.9, S * 0.3, S * 1.1, 0, 0); }
      g.fill();
      g.strokeStyle = rgba('#ffffff', 0.25); g.lineWidth = Math.max(1, S * 0.04); g.beginPath(); g.moveTo(0, 0); g.lineTo(L.blade ? S * 4.6 : S * 1.9, 0); g.stroke();
      g.restore();
    }
    if (this.flakes.length) { g.fillStyle = 'rgba(255,255,255,0.9)'; const s = this.s; g.beginPath(); for (const f of this.flakes) { g.moveTo(f.x * s + f.s * s, f.y * s); g.arc(f.x * s, f.y * s, f.s * s, 0, TAU); } g.fill(); }
    if (P.X.rain) {   // rain falling beyond the glass
      g.strokeStyle = rgba('#ffffff', 0.18); g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 90 * P.X.rain; i++) { const x = ((i * 97.3 + t * 40) % w + w) % w, y = ((i * 53.1 + t * 520) % h); g.moveTo(x, y); g.lineTo(x - 3, y + 14); }
      g.stroke();
    }
    // the frosted glass sees a blurred copy
    const sc = this.soft, soft = sc.getContext('2d'); soft.setTransform(1, 0, 0, 1, 0, 0); soft.filter = `blur(${(sc.width * 0.016 * P.X.blur).toFixed(1)}px)`; soft.drawImage(c, 0, 0, sc.width, sc.height); soft.filter = 'none';
  }

  moon(g, x, y, R) {
    const m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south;
    g.fillStyle = rgba(this.pal.sun, 0.12); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    if (m.lit < 0.03) return;
    const tx = (1 - 2 * m.lit) * R;
    g.save(); g.beginPath();
    if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
    else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
    g.clip(); g.fillStyle = this.pal.sun; g.fillRect(x - R, y - R, R * 2, R * 2); g.restore();
  }

  // a pane's soft shadow, drawn once into its own picture with a margin round it
  shadowOf(p) {
    const key = [p.PW, p.PH, p.R, this.pal.night, this.k].join();
    if (p.shadow?.key === key) return p.shadow;
    const k = this.k, H = this.H, m = H * 0.09, w = p.PW + m * 2, h = p.PH + m * 2, c = document.createElement('canvas');
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, m * k, m * k);
    g.shadowColor = `rgba(10,12,40,${this.pal.night ? 0.45 : 0.22})`; g.shadowBlur = H * 0.04 * k; g.shadowOffsetY = H * 0.016 * k; g.shadowOffsetX = H * 0.006 * k;
    this.panePath(g, p); g.fillStyle = '#000'; g.fill();
    g.shadowColor = 'transparent'; g.globalCompositeOperation = 'destination-out'; this.panePath(g, p); g.fill();   // only the shadow, not the pane
    return (p.shadow = { key, c, m, w, h });
  }

  panePath(g, p) {
    g.beginPath();
    if (p.shape === 'circle') g.arc(p.R, p.R, p.R, 0, TAU);
    else if (p.shape === 'arch') { const w = p.PW, h = p.PH; g.moveTo(0, h); g.lineTo(0, w / 2); g.arc(w / 2, w / 2, w / 2, Math.PI, 0); g.lineTo(w, h); g.closePath(); }
    else if (g.roundRect) g.roundRect(0, 0, p.PW, p.PH, p.R); else g.rect(0, 0, p.PW, p.PH);
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, s = this.s, t = this.t;
    // the world drifts slowly: redrawn every other frame, unless the look just changed
    if ((this.frame = (this.frame || 0) + 1) % 2 || this.drawnFor !== this.pal) { this.drawWorld(); this.drawnFor = this.pal; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.imageSmoothingQuality = 'low';
    g.drawImage(this.world, 0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    for (const p of this.panes) {
      const x0 = p.X + p.ox, y0 = p.Y + p.oy, cx = p.PW / 2, cy = p.PH / 2;
      g.save(); g.translate(x0 + cx, y0 + cy); g.rotate(p.wob * 0.012); g.scale(1 + p.wob * 0.006, 1 + p.wob * 0.006); g.translate(-cx, -cy);
      // its shadow on what is behind
      const sh = this.shadowOf(p); g.drawImage(sh.c, -sh.m, -sh.m, sh.w, sh.h);
      g.save(); this.panePath(g, p); g.clip();
      // what it shows: the world through its own optics (it sees the world where it would stand without the wobble)
      const wx = x0, wy = y0;
      if (p.kind === 'frosted') {
        const q = s * 0.25; g.drawImage(this.soft, wx * q, wy * q, p.PW * q, p.PH * q, 0, 0, p.PW, p.PH);
        g.fillStyle = `rgba(255,255,255,${P.night ? 0.07 : 0.16 + X.grey * 0.1})`; g.fillRect(0, 0, p.PW, p.PH);
        g.globalAlpha = 0.5; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(0, 0, p.PW, p.PH); g.globalAlpha = 1;
      } else if (p.kind === 'lens') {
        const m = 1.6, R = p.R, src = R / m;   // magnified
        g.drawImage(this.world, (wx + R - src) * s, (wy + R - src) * s, src * 2 * s, src * 2 * s, 0, 0, R * 2, R * 2);
        const ring = g.createRadialGradient(R, R, R * 0.7, R, R, R); ring.addColorStop(0, 'rgba(255,255,255,0)'); ring.addColorStop(0.85, 'rgba(255,255,255,0.08)'); ring.addColorStop(1, 'rgba(255,255,255,0.4)');
        g.fillStyle = ring; g.fillRect(0, 0, R * 2, R * 2);
      } else {   // fluted or reeded: each rib a narrow strip of a wider piece of the world, mirrored
        const rw = p.rib * H;
        for (let x = 0; x < p.PW; x += rw) {
          const c = wx + x + rw / 2, sw = rw * p.mag;
          g.save(); g.translate(x + rw, 0); g.scale(-1, 1);
          g.drawImage(this.world, (c - sw / 2) * s, wy * s, sw * s, p.PH * s, 0, 0, rw + 0.6, p.PH);
          g.restore();
        }
        const tile = this.ribTile(rw, k), pat = g.createPattern(tile, 'repeat');
        if (pat.setTransform) pat.setTransform(new DOMMatrix().scaleSelf(1 / k, 1 / k));
        g.fillStyle = pat; g.fillRect(0, 0, p.PW, p.PH);
        if (p.tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = rgba(p.tint, 0.35); g.fillRect(0, 0, p.PW, p.PH); g.globalCompositeOperation = 'source-over'; }
        g.fillStyle = `rgba(255,255,255,${P.night ? 0.03 : 0.06})`; g.fillRect(0, 0, p.PW, p.PH);
      }
      if (X.mist || X.snow || this.look.season === 'winter') {   // mist over the glass, or frost creeping in from its edges
        const e = g.createRadialGradient(cx, cy, Math.min(cx, cy) * (X.mist ? 0 : 0.55), cx, cy, Math.hypot(cx, cy));
        e.addColorStop(0, `rgba(240,246,255,${X.mist ? 0.22 : 0})`); e.addColorStop(1, `rgba(240,246,255,${X.snow ? 0.5 : 0.3})`);
        g.fillStyle = e; g.fillRect(0, 0, p.PW, p.PH);
      }
      // a glint from the light, moving against the pointer
      const gx = (0.3 - (this.pointer.x - 0.5) * 0.6) * p.PW, gy = (0.25 - (this.pointer.y - 0.5) * 0.5) * p.PH, gr = Math.max(p.PW, p.PH) * 0.6;
      const glint = g.createRadialGradient(gx, gy, 0, gx, gy, gr); glint.addColorStop(0, `rgba(255,255,255,${0.2 * P.light})`); glint.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glint; g.fillRect(0, 0, p.PW, p.PH);
      g.restore();
      // its edge: a bright line on the lit side, a darker one away from it
      const edge = g.createLinearGradient(0, 0, p.PW, p.PH); edge.addColorStop(0, `rgba(255,255,255,${0.85 * P.light})`); edge.addColorStop(0.5, 'rgba(255,255,255,0.18)'); edge.addColorStop(1, 'rgba(255,255,255,0.45)');
      g.strokeStyle = edge; g.lineWidth = 1.6; this.panePath(g, p); g.stroke();
      g.restore();
    }
    // rain on the glass, in front of everything: each bead a little lens with the world upside down in it
    if (this.beads.length || this.trails.length) {
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); for (const tr of this.trails) { g.moveTo(tr.x + tr.s, tr.y); g.arc(tr.x, tr.y, tr.s * (1 - tr.age / 2.5), 0, TAU); } g.fill();
      for (const b of this.beads) {
        g.save(); g.beginPath(); g.arc(b.x, b.y, b.s, 0, TAU); g.clip();
        const v = b.s * 4;
        g.translate(b.x, b.y); g.rotate(Math.PI); g.drawImage(this.world, (b.x - v) * s, (b.y - v) * s, v * 2 * s, v * 2 * s, -b.s, -b.s, b.s * 2, b.s * 2);
        g.restore();
        g.strokeStyle = 'rgba(0,0,30,0.18)'; g.lineWidth = Math.max(0.8, b.s * 0.22); g.beginPath(); g.arc(b.x, b.y + b.s * 0.08, b.s * 0.9, 0.2, Math.PI - 0.2); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(b.x - b.s * 0.35, b.y - b.s * 0.4, b.s * 0.22, 0, TAU); g.fill();
      }
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,240,255,${this.flashV * 0.4})`; g.fillRect(0, 0, W, H); }
    void t;
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.panes.some(p => Math.abs(p.wv) > 0.05) || Math.abs(this.pointer.tx - this.pointer.x) > 0.002 || Math.abs(this.pointer.ty - this.pointer.y) > 0.002;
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
  /** A still frame (motion off). */
  renderStill() { for (let i = 0; i < 20; i++) this.step(1 / 30); this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
