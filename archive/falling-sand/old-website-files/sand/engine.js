// Falling sand: a sand picture. Coloured sand falls in thin streams through the clear liquid between two panes of glass
// and settles in layered dunes, draining slowly away below so the landscape keeps changing; now and then an air bubble
// climbs to the top. The time is written in sand where the page's clock would be. When a minute turns, the figure that
// changes crumbles into dust where it stands, a few grains dropping onto the dunes, and the new one gathers out of the
// dust in its place, grain by grain. Click to pour a handful of sand; move over
// the figures to stir them, and they settle back. Rain darkens the sand as if wet, snow mixes white into the streams,
// cloud greys the light behind the glass, haze warms and softens it, and storms and dust storms bring gusts of their
// own; the season picks the colours, India's from its mustard fields, palash, desert, monsoon green and marigolds.
//
// Drawn on a plain 2D canvas. The dunes are a grid of grains, one cell each, updated only where grains are moving and
// drawn as an image stretched up without smoothing so every grain stays a crisp square; the figures and the grains in
// the air are particles over it.

const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const TAU = Math.PI * 2;
const ease = u => 1 - (1 - u) ** 3;

// the sands, darkest first; the season picks them
const SANDS = {
  plum: ['#231c22', '#4a2238', '#8c3f5e', '#c2607e', '#7c8a5e', '#f3e6da'],
  sakura: ['#1d1a1e', '#5a2f4a', '#c97a95', '#e8a6b9', '#9fb39a', '#fbf3ef'],
  summer: ['#141726', '#1d2b4f', '#2f6fa3', '#4fb3bf', '#e9d7b0', '#f6f1e6'],
  autumn: ['#1c1714', '#6b4129', '#b5532a', '#e09a3e', '#c9b48a', '#efe2c4'],
  winter: ['#131720', '#1e2a44', '#56657f', '#8fa3bd', '#bcd3e6', '#f6f8fb'],
  cool: ['#1a1a1c', '#3d3a2a', '#7a7a4a', '#d9b43a', '#c9c6a8', '#f4efe2'],
  spring: ['#1e1a18', '#5a2a1a', '#d9542a', '#f0a03a', '#a8b86a', '#f8efe0'],
  hot: ['#1e1612', '#6a3a1e', '#c0662e', '#e6a85a', '#f0d2a0', '#fbf1e2'],
  monsoon: ['#121a1c', '#1f3a3a', '#2f6e5a', '#6fae6a', '#b8c8b8', '#f2f4ee'],
  postmonsoon: ['#151830', '#2a3a7a', '#e88a1a', '#ee9ab4', '#d8d0b8', '#fbf8f2'],
};
// the light behind the glass, top and bottom, and the colour of the sand the figures are written in
const BACK = { dawn: ['#f8e8de', '#eed3cf'], day: ['#f5f1e9', '#dfe8ef'], dusk: ['#f6d9be', '#d6b6c8'], night: ['#121834', '#252d52'] };
const INK = { dawn: '#2e2522', day: '#2b2420', dusk: '#2e2324', night: '#ece2cf' };
const TONES = 8;

export class FallingSand {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{interactive?: boolean, clockRect?: () => {left: number, top: number, width: number, height: number}|null}} opts
   *   clockRect: the box the page's own clock digits fill, from baseline to cap height (CSS pixels); the sand figures
   *   take their place. Without it they sit a third of the way down.
   */
  constructor(canvas, { interactive = true, clockRect = null } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.clockRect = clockRect;
    this.ownsClock = true; this.text = ''; this.shown = true;
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.r = rngOf((Date.now() & 0xffff) + 9);
    this.t = 0; this.wind = 0; this.gusts = []; this.flashV = 0; this.nextGust = 30;
    this.grains = []; this.air = []; this.bubbles = []; this.streaks = []; this.pours = []; this.stir = 0;
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99, vx: 0 };
    this.sandC = document.createElement('canvas'); this.back = document.createElement('canvas'); this.glass = document.createElement('canvas');
    this.raf = 0; this.last = 0; this.slow = 0;
    this.onMove = e => {
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = this.pointer;
      p.vx = p.on ? x - p.x : 0; Object.assign(p, { x, y, on: true, lastMove: this.t });
      if (this.near(x, y)) this.stir = 2;
    };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) this.pulse(1, e.clientX, e.clientY); };
    this.onLeave = () => { this.pointer.on = false; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    const resized = this.W !== w || this.H !== h;
    this.W = w; this.H = h; this.k = dpr;
    // one grain to a cell: 2px, or 3px on very large screens, so there are never much more than 200,000 cells
    this.cs = w * h > 1.8e6 ? 3 : 2;
    if (resized || !this.grid) { this.build(); this.backdrop(); }
    this.layoutDigits(true);
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const before = { ...this.look };
    Object.assign(this.look, look);
    if (before.time !== this.look.time || before.wx !== this.look.wx) this.backdrop();
    if (before.season !== this.look.season || before.time !== this.look.time || before.wx !== this.look.wx) this.colours(before.season !== this.look.season);
    if (before.time !== this.look.time) this.layoutDigits(true);
    if (!this.raf) this.render();
  }

  /* ---------- the dunes ---------- */

  // the grid, filled with a layered landscape to start: strata that swell into cones under the streams
  build() {
    const cs = this.cs, w = this.gw = Math.ceil(this.W / cs), h = this.gh = Math.ceil(this.H / cs), n = w * h, r = rngOf(Math.round(this.W * 7 + this.H));
    this.grid = new Uint8Array(n); this.tone = new Uint8Array(n); this.queued = new Uint8Array(n); this.active = [];
    this.sandC.width = w; this.sandC.height = h;
    this.img = this.sandC.getContext('2d').createImageData(w, h); this.px = new Uint32Array(this.img.data.buffer);
    // streams fall either side of the clock; the sand drains away at the corners and under the middle
    this.streams = [0.1 + r() * 0.12, 0.27 + r() * 0.08, 0.66 + r() * 0.08, 0.8 + r() * 0.12].map((u, i) => ({ u, home: u, ph: r() * TAU, on: true, timer: 8 + r() * 20, colour: 0, left: 0, rate: 1.6 + r() * 1.2, spread: 2.5 + r() * 3, i }));
    this.drains = [[0.02, 0.6], [0.5, 1], [0.98, 0.6]];
    this.seq = this.sequence(r);
    // the landscape: a cone under each stream on a low rolling floor, no steeper than sand will stand; then strata
    // draped over it, each of smoothly varying thickness, with grainy boundaries
    const top = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      top[x] = h * 0.14 * (1 + 0.2 * Math.sin(u * 5 + 1.3));
      for (const s of this.streams) top[x] += h * (0.2 + 0.06 * Math.sin(s.ph)) * Math.max(0, 1 - Math.abs(x - s.u * w) / (w * 0.13)) ** 1.25;
    }
    for (let x = 1; x < w; x++) top[x] = Math.min(top[x], top[x - 1] + 0.92);
    for (let x = w - 2; x >= 0; x--) top[x] = Math.min(top[x], top[x + 1] + 0.92);
    const layers = 13, waves = Array.from({ length: layers }, () => [r() * TAU, r() * TAU, 2 + r() * 4, 6 + r() * 8]);
    for (let x = 0; x < w; x++) {
      const u = x / w, wgt = waves.map(([a, b, f1, f2]) => 1 + 0.55 * Math.sin(u * f1 + a) + 0.25 * Math.sin(u * f2 + b)), sum = wgt.reduce((p, q) => p + q, 0);
      let at = 0, y = 0;
      for (let L = 0; L < layers; L++) {
        at += (top[x] * wgt[L]) / sum;
        const end = L === layers - 1 ? Math.round(top[x]) : Math.round(at + (r() - 0.5) * 1.4), c = this.seq[L % this.seq.length];
        for (; y < Math.min(h - 1, end); y++) { const i = (h - 1 - y) * w + x; this.grid[i] = c + 1; this.tone[i] = Math.floor(r() * TONES); }
      }
    }
    this.target = this.grid.reduce((s, v) => s + (v ? 1 : 0), 0); this.count = this.target;
    this.colours(true);
  }
  // the order the colours are laid down in: dark and light by turns, so the strata show
  sequence(r) {
    const dark = [0, 1, 2], light = [3, 4, 5], seq = [];
    for (let i = 0; i < 16; i++) { const from = i % 2 ? light : dark; seq.push(from[Math.floor(r() * from.length)]); }
    return seq;
  }
  // the colour table: every sand in eight tones; wet sand is darker and richer, night sand is moonlit blue
  colours(snap) {
    const { time, wx, season } = this.look, sands = [...(SANDS[season] || SANDS.summer), INK.day], wet = wx === 'rain' || wx === 'storm';
    const target = new Float32Array(sands.length * TONES * 3);
    sands.forEach((col, c) => {
      let base = col;
      if (wet) base = mixHex(base, '#000000', 0.18);
      if (time === 'night') base = mixHex(base, '#1a2244', 0.42);
      else if (time === 'dusk') base = mixHex(base, '#f0a070', 0.1);
      else if (time === 'dawn') base = mixHex(base, '#f4c2b0', 0.08);
      if (wx === 'fog') base = mixHex(base, '#c8ccd2', 0.25);
      else if (wx === 'cloudy') base = mixHex(base, '#9aa0a8', 0.06);
      else if (wx === 'haze') base = mixHex(base, '#e0d2b6', 0.12);
      else if (wx === 'dust') base = mixHex(base, '#c49a66', 0.2);
      const [R, G, B] = hex(base);
      for (let t = 0; t < TONES; t++) { const f = 0.84 + t * 0.045; target.set([Math.min(255, R * f), Math.min(255, G * f), Math.min(255, B * f)], (c * TONES + t) * 3); }
    });
    this.lutTo = target;
    if (snap || !this.lutNow || this.lutNow.length !== target.length) this.lutNow = target.slice();
    this.lut = new Uint32Array(sands.length * TONES);
    this.lutStep(0);
  }
  // ease the colour table toward its target, and redraw every grain if it moved
  lutStep(u) {
    let moved = false;
    for (let i = 0; i < this.lutNow.length; i++) { const d = this.lutTo[i] - this.lutNow[i]; if (Math.abs(d) > 0.5) { this.lutNow[i] += d * u; moved = true; } else this.lutNow[i] = this.lutTo[i]; }
    for (let i = 0; i < this.lut.length; i++) this.lut[i] = (255 << 24) | (Math.round(this.lutNow[i * 3 + 2]) << 16) | (Math.round(this.lutNow[i * 3 + 1]) << 8) | Math.round(this.lutNow[i * 3]);
    const g = this.grid, tn = this.tone, px = this.px, lut = this.lut;
    for (let i = 0; i < g.length; i++) px[i] = g[i] ? lut[(g[i] - 1) * TONES + tn[i]] : 0;
    this.dirty = true;
    return moved;
  }
  put(i, c, tone) {
    this.grid[i] = c + 1; this.tone[i] = tone; this.px[i] = this.lut[c * TONES + tone]; this.count++;
    this.wake(i); this.dirty = true;
  }
  wake(i) { if (i >= 0 && i < this.grid.length && this.grid[i] && !this.queued[i]) { this.queued[i] = 1; this.active.push(i); } }
  take(i) { const c = this.grid[i] - 1, tone = this.tone[i]; this.grid[i] = 0; this.px[i] = 0; this.count--; this.dirty = true; this.wakeAbove(i); return [c, tone]; }
  wakeAbove(i) { const w = this.gw, x = i % w; this.wake(i - w); if (x > 0) this.wake(i - w - 1); if (x < w - 1) this.wake(i - w + 1); }

  // one step of the sand: each moving grain falls a cell, or slides off a slope, or comes to rest; the wind pushes
  // falling grains along
  stepSand() {
    const g = this.grid, tn = this.tone, px = this.px, w = this.gw, h = this.gh, r = this.r, wind = this.wind, q = this.queued;
    const list = this.active.sort((a, b) => b - a), next = [];
    this.active = next;
    for (const i of list) {
      q[i] = 0;
      if (!g[i]) continue;
      const x = i % w, y = (i - x) / w;
      if (y >= h - 1) continue;
      const below = i + w;
      let to = -1;
      if (!g[below]) {
        if (wind > 0.05 && x < w - 1 && !g[below + 1] && r() < wind * 0.55) to = below + 1;
        else if (y < h - 2 && !g[below + w] && r() < 0.8) to = below + w;   // falling freely: two cells at a time
        else if (r() < 0.9) to = below;
        else { q[i] = 1; next.push(i); continue; }
      } else {
        const d = wind > 0.3 && r() < wind * 0.6 ? 1 : r() < 0.5 ? -1 : 1;
        if (x + d >= 0 && x + d < w && !g[below + d]) to = below + d;
        else if (x - d >= 0 && x - d < w && !g[below - d]) to = below - d;
      }
      if (to < 0) continue;   // at rest until something moves near it
      g[to] = g[i]; tn[to] = tn[i]; px[to] = px[i]; g[i] = 0; tn[i] = 0; px[i] = 0;
      q[to] = 1; next.push(to);
      this.wakeAbove(i);
    }
    if (list.length) this.dirty = true;
  }

  // the streams pour, the sand drains away below to keep the dunes about as high as they began
  feed(dt) {
    const w = this.gw, h = this.gh, r = this.r, { wx } = this.look;
    for (const s of this.streams) {
      s.timer -= dt;
      if (s.timer < 0) { s.on = !s.on; s.timer = s.on ? 10 + r() * 24 : 3 + r() * 10; if (s.on) s.home = Math.min(0.92, Math.max(0.08, s.home + (r() - 0.5) * 0.06)); }
      s.u = s.home + Math.sin(this.t * 0.05 + s.ph) * 0.02;
      if (!s.on) continue;
      if (s.left <= 0) { s.colour = this.seq[Math.floor(r() * this.seq.length)]; s.left = 600 + r() * 1800; }
      for (let n = Math.floor(s.rate + r()); n > 0; n--) {
        const x = Math.round(s.u * w + (r() - 0.5) * s.spread);
        if (x < 0 || x >= w || this.grid[x]) continue;
        const white = wx === 'snow' && r() < 0.45;
        this.put(x, white ? 5 : s.colour, Math.floor(r() * TONES)); s.left--;
      }
    }
    for (const p of this.pours) {
      p.life -= dt;
      for (let n = 0; n < 6; n++) { const x = Math.round(p.x / this.cs + (r() - 0.5) * 6), y = Math.round(p.y / this.cs + (r() - 0.5) * 3); if (x >= 0 && x < w && y >= 0 && y < h && !this.grid[y * w + x]) this.put(y * w + x, p.colour, Math.floor(r() * TONES)); }
    }
    this.pours = this.pours.filter(p => p.life > 0);
    // drains: faster the more sand there is than when the picture began
    const over = (this.count - this.target) / this.target, base = (h - 1) * w;
    for (const [u, k] of this.drains) {
      const p = Math.max(0, Math.min(1, (0.35 + over * 12) * k));
      for (let n = 0; n < 3; n++) { const i = base + Math.round(u * (w - 1) + (r() - 0.5) * 14); if (i >= base && i < base + w && this.grid[i] && r() < p) this.take(i); }
    }
  }

  /* ---------- the figures ---------- */

  near(x, y) { const b = this.box; return b && x > b.left - 40 && x < b.left + b.width + 40 && y > b.top - 40 && y < b.top + b.height + 40; }

  // where the figures go: over the page's own clock, sampled into grains from the page's font
  layoutDigits(snap) {
    const rect = this.clockRect?.(), W = this.W, H = this.H;
    const box = rect && rect.width > 4 ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { left: W * 0.32, top: H * 0.22, width: W * 0.36, height: H * 0.12 };
    this.box = box;
    if (!this.text) return;
    const chars = [...this.text].filter(c => /[0-9:]/.test(c)), cs = this.cs, fs = box.height / 0.72;
    const font = `500 ${fs}px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`;
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });   // read back once per figure
    x.font = font;
    // the page sets its digits all one width (tabular figures), each centred in its slot; so do we
    const digit = x.measureText('0').width, adv = chars.map(ch => (ch === ':' ? x.measureText(':').width : digit) - 0.03 * fs);
    const total = adv.reduce((a, b) => a + b, 0), sx = rect && rect.width > 4 ? box.width / total : 1;
    c.width = Math.ceil(box.width / cs) + 8; c.height = Math.ceil((box.height * 1.5) / cs) + 8;
    const slots = [];
    let at = box.left + (box.width - total * sx) / 2;
    chars.forEach((ch, i) => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
      // draw at grain resolution: one pixel to a grain
      x.setTransform(sx / cs, 0, 0, 1 / cs, (at - box.left) / cs + 4, 4); x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#000';
      x.fillText(ch, (adv[i] + 0.03 * fs - x.measureText(ch).width) / 2, box.height * 1.18);
      const data = x.getImageData(0, 0, c.width, c.height).data, r = rngOf(ch.charCodeAt(0) * 31 + i), homes = [];
      for (let gy = 0; gy < c.height; gy++) for (let gx = 0; gx < c.width; gx++) {
        const a = data[(gy * c.width + gx) * 4 + 3];
        if (a > 150 - r() * 90) homes.push({ hx: box.left + (gx - 4) * cs, hy: box.top + (gy - 4) * cs - box.height * 0.18, shade: Math.floor(r() * 4) });
      }
      slots.push({ ch, at, homes });
      at += adv[i] * sx;
    });
    const old = this.slots || [];
    this.slots = slots;
    if (snap) { this.grains = this.shown ? slots.flatMap(s => s.homes.map(hm => Object.assign(this.grain(hm, 'rest'), { slot: s }))) : []; this.cache = null; return; }
    // the figures that changed crumble to dust where they stand, and their replacements gather in the same place
    const keep = new Set(), t = this.t, left = box.left, span = box.width || 1;
    slots.forEach((s, i) => {
      const o = old[i], same = o && o.ch === s.ch && Math.abs(o.at - s.at) < 1 && this.shown;
      if (same) { for (const gr of this.grains) if (gr.slot === o && gr.state !== 'out') { gr.slot = s; keep.add(gr); } return; }
      if (!this.shown) return;
      for (const hm of s.homes) {
        // each grain settles from a speck of dust a little way off, later than the old figure began to go
        const gr = this.grain(hm, 'in'), r = this.r, a = r() * TAU, d = 3 + r() * 13;
        gr.slot = s; gr.t0 = t + 1.05 + r() * 0.65 + ((hm.hx - (s.at || left)) / span) * 0.5; gr.dur = 0.5 + r() * 0.45;
        gr.sx = hm.hx + Math.cos(a) * d; gr.sy = hm.hy + Math.sin(a) * d - 4; gr.x = gr.sx; gr.y = gr.sy; gr.a = 0;
        keep.add(gr);
      }
    });
    for (const gr of this.grains) if (!keep.has(gr) && gr.state !== 'out') this.crumble(gr, left, span);
    this.grains = [...keep, ...this.grains.filter(gr => gr.state === 'out')];
    this.gusts.push({ t0: this.t, s: 0.18 });   // only the faintest stir in the liquid
    if (this.running) this.cue?.('pour', (box.left + box.width / 2) / this.W);
    this.cache = null;
  }
  grain(hm, state) { return { hx: hm.hx, hy: hm.hy, x: hm.hx, y: hm.hy, ox: 0, oy: 0, vx: 0, vy: 0, shade: hm.shade, state, a: 1, slot: null }; }
  /** A grain of a figure that is going: it loosens, drifts a little on the liquid's slow currents and fades to dust; a
   *  few heavier ones sink onto the dunes. */
  crumble(gr, left, span) {
    const r = this.r;
    gr.state = 'out'; gr.t0 = this.t + r() * 0.4 + ((gr.hx - left) / span) * 0.15;
    gr.vx = (r() - 0.35) * 16; gr.vy = (r() - 0.6) * 12; gr.fade = 0.45 + r() * 0.6; gr.heavy = r() < 0.12; gr.ph = r() * TAU;
  }

  /** @param {string} text the time as the page shows it, like "07:42" or "7:42" */
  setTime(text) {
    if (text === this.text) return;
    const first = !this.text, was = this.box, now = this.clockRect?.();
    // if the clock has moved (a font arrived, the window changed), the old figures first take their new places
    if (!first && this.running && was && now && Math.abs(now.left - was.left) + Math.abs(now.top - was.top) + Math.abs(now.height - was.height) > 1 && this.slots?.length === [...text].filter(c => /[0-9:]/.test(c)).length) this.layoutDigits(true);
    this.text = text;
    this.layoutDigits(first || !this.running);
    if (!this.raf) this.render();
  }
  /** Clear view blows the figures away; showing them again blows them back in. */
  setClockVisible(on) {
    if (on === this.shown) return;
    this.shown = on;
    if (!on) { const b = this.box; for (const gr of this.grains) if (gr.state !== 'out') this.crumble(gr, b.left, b.width || 1); if (!this.running) this.grains = []; }
    else { this.slots = []; this.layoutDigits(!this.running); }
    this.cache = null;
    if (!this.raf) this.render();
  }

  gust(strength) { this.gusts.push({ t0: this.t, s: strength }); for (let i = 0; i < 9; i++) this.streaks.push({ y: this.box.top - 60 + this.r() * (this.box.height + 220), x: -200 - this.r() * 500, v: 900 + this.r() * 700, len: 120 + this.r() * 260, a: 0.12 + this.r() * 0.16, bend: (this.r() - 0.5) * 40, t0: this.t + this.r() * 0.5 }); }

  /** a click pours a handful of sand where it lands */
  pulse(strength = 1, x, y) {
    if (x == null) return;
    const rc = this.canvas.getBoundingClientRect();
    this.pours.push({ x: x - rc.left, y: y - rc.top, life: 0.7, colour: this.seq[Math.floor(this.r() * this.seq.length)] });
    this.cue?.('pour', (x - rc.left) / this.W);
  }
  thunder() { this.flashV = 1; this.gust(0.8); }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, cs = this.cs, w = this.gw, h = this.gh;
    this.flashV *= Math.exp(-dt * 5);
    // the wind: each gust rises fast and dies away
    this.wind = 0;
    for (const g of this.gusts) { const u = t - g.t0; this.wind = Math.max(this.wind, g.s * (u < 0.3 ? u / 0.3 : Math.exp(-(u - 0.3) * 1.6))); }
    this.gusts = this.gusts.filter(g => t - g.t0 < 4);
    if (this.look.wx === 'storm' && (this.nextGust -= dt) < 0) { this.nextGust = 20 + r() * 25; this.gust(0.7); }
    if (this.look.wx === 'dust' && (this.nextGust -= dt) < 0) { this.nextGust = 7 + r() * 9; this.gust(0.5 + r() * 0.25); }   // a dust storm never lets up for long
    // colours ease toward the light and weather
    if (this.lutTo && this.lutNow.some((v, i) => Math.abs(v - this.lutTo[i]) > 0.5)) this.lutStep(Math.min(1, dt * 1.2));
    this.feed(dt);
    for (let n = 0; n < 2; n++) this.stepSand();
    // the wind lifts sand off the crests
    if (this.wind > 0.15) for (let n = Math.round(this.wind * 26); n > 0; n--) {
      const x = Math.floor(r() * (w - 2)) + 1;
      let y = 0; while (y < h - 1 && !this.grid[y * w + x]) y++;
      if (y >= h - 2 || y < 2) continue;
      const [c, tone] = this.take(y * w + x);
      this.air.push({ x: x * cs, y: y * cs, vx: this.wind * (180 + r() * 260), vy: -(40 + r() * 110), c, tone, g: 380, life: 4 });
    }
    // grains in the air fly on the wind and settle back onto the sand
    for (const p of this.air) {
      p.vx += (this.wind * 320 - p.vx) * Math.min(1, dt * 1.5); p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      const gx = Math.floor(p.x / cs), gy = Math.floor(p.y / cs);
      if (gx < 0 || gx >= w || gy >= h) { p.gone = true; continue; }
      if (gy >= 0 && (gy === h - 1 || this.grid[(gy + 1) * w + gx] || this.grid[gy * w + gx])) {
        let yy = gy; while (yy > 0 && this.grid[yy * w + gx]) yy--;
        if (!this.grid[yy * w + gx]) this.put(yy * w + gx, p.c, p.tone);
        p.gone = true;
      }
    }
    this.air = this.air.filter(p => !p.gone && p.life > 0);
    // the figures: blown away, blown in, or stirred by the pointer and settling back
    const P = this.pointer, stirring = P.on && t - P.lastMove < 0.2 && this.near(P.x, P.y);
    let moving = false;
    for (const gr of this.grains) {
      if (gr.state === 'out') {
        moving = true;
        if (t < gr.t0) continue;
        gr.vx += (this.wind * 80 - gr.vx * 0.6) * dt + Math.sin(t * 2.6 + gr.ph) * 10 * dt; gr.vy += (gr.heavy ? 300 : 5) * dt;
        gr.x += gr.vx * dt; gr.y += gr.vy * dt;
        if (!gr.heavy) gr.a = Math.max(0, 1 - (t - gr.t0) / gr.fade);
        if (gr.heavy) {   // heavy grains fall onto the dunes and stay there, in the figures' own colour
          const gx = Math.floor(gr.x / cs), gy = Math.floor(gr.y / cs);
          if (gx >= 0 && gx < w && gy >= 0 && gy < h && (gy === h - 1 || this.grid[(gy + 1) * w + gx] || this.grid[gy * w + gx])) {
            let yy = gy; while (yy > 0 && this.grid[yy * w + gx]) yy--;
            if (!this.grid[yy * w + gx]) this.put(yy * w + gx, 6, Math.floor(r() * TONES));
            gr.a = 0;
          }
        }
        if (gr.x > W + 20 || gr.y > H + 20) gr.a = 0;
      } else if (gr.state === 'in') {
        moving = true;
        const u = Math.max(0, Math.min(1, (t - gr.t0) / gr.dur)), e = ease(u);
        gr.x = gr.sx + (gr.hx - gr.sx) * e; gr.y = gr.sy + (gr.hy - gr.sy) * e; gr.a = Math.min(1, u * 1.8);
        if (u >= 1) { gr.state = 'rest'; gr.x = gr.hx; gr.y = gr.hy; gr.a = 1; }
      } else if (stirring || this.stir > 0) {
        if (stirring) { const dx = gr.hx + gr.ox - P.x, dy = gr.hy + gr.oy - P.y, d2 = dx * dx + dy * dy; if (d2 < 900) { const d = Math.sqrt(d2) || 1, f = (1 - d / 30) * 900 * dt; gr.vx += (dx / d) * f + P.vx * 4 * dt; gr.vy += (dy / d) * f; } }
        gr.vx += -gr.ox * 30 * dt; gr.vy += -gr.oy * 30 * dt; gr.vx *= Math.exp(-dt * 7); gr.vy *= Math.exp(-dt * 7);
        gr.ox += gr.vx * dt; gr.oy += gr.vy * dt; gr.x = gr.hx + gr.ox; gr.y = gr.hy + gr.oy;
      }
    }
    if (this.stir > 0) { this.stir -= dt; moving = true; if (this.stir <= 0) for (const gr of this.grains) if (gr.state === 'rest') { gr.ox = gr.oy = gr.vx = gr.vy = 0; gr.x = gr.hx; gr.y = gr.hy; } }
    if (moving) { this.grains = this.grains.filter(gr => gr.state !== 'out' || gr.a > 0); this.cache = null; }
    // wind streaks, bubbles
    for (const s of this.streaks) if (t > s.t0) s.x += s.v * dt;
    this.streaks = this.streaks.filter(s => s.x - s.len < W + 40);
    if (r() < dt / 7 && this.bubbles.length < 4) {
      const x = Math.floor(r() * w); let y = 0; while (y < h - 1 && !this.grid[y * w + x]) y++;
      if (y > 10) this.bubbles.push({ x: x * cs, y: y * cs - 4, rad: 2 + r() * 3.5, ph: r() * TAU, v: 26 + r() * 30 });
    }
    for (const b of this.bubbles) { b.y -= b.v * dt; b.x += Math.sin(t * 2.2 + b.ph) * 10 * dt + this.wind * 120 * dt; }
    this.bubbles = this.bubbles.filter(b => b.y > 6);
  }

  /* ---------- drawing ---------- */

  backdrop() {
    const { time, wx } = this.look, W = this.W, H = this.H, k = this.k, [a, b] = BACK[time] || BACK.day;
    for (const c of [this.back, this.glass]) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
    const g = this.back.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const night = time === 'night', [grey, k2] = wx === 'fog' || wx === 'rain' || wx === 'storm' ? [night ? '#1c2236' : '#d5d9de', 0.4] : wx === 'cloudy' ? [night ? '#1c2236' : '#dde0e3', 0.25]
      : wx === 'haze' ? [night ? '#2a2a38' : '#ece0c8', 0.35] : wx === 'dust' ? [night ? '#2e2620' : '#d6ae76', 0.55] : [null, 0];
    const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, grey ? mixHex(a, grey, k2) : a); lg.addColorStop(1, grey ? mixHex(b, grey, k2) : b);
    g.fillStyle = lg; g.fillRect(0, 0, W, H);
    const glow = g.createRadialGradient(W * 0.5, H * 0.3, 0, W * 0.5, H * 0.3, Math.max(W, H) * 0.6);
    glow.addColorStop(0, time === 'night' ? 'rgba(120,140,210,0.16)' : 'rgba(255,255,255,0.35)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // the glass: a sheen across it and a little shade at the edges of the frame
    const x = this.glass.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    const sh = x.createLinearGradient(0, 0, W, H * 0.8); sh.addColorStop(0.18, 'rgba(255,255,255,0)'); sh.addColorStop(0.3, `rgba(255,255,255,${time === 'night' ? 0.04 : 0.09})`); sh.addColorStop(0.36, 'rgba(255,255,255,0)');
    sh.addColorStop(0.52, 'rgba(255,255,255,0)'); sh.addColorStop(0.56, `rgba(255,255,255,${time === 'night' ? 0.03 : 0.06})`); sh.addColorStop(0.6, 'rgba(255,255,255,0)');
    x.fillStyle = sh; x.fillRect(0, 0, W, H);
    const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, time === 'night' ? 'rgba(0,0,10,0.35)' : 'rgba(40,30,20,0.16)');
    x.fillStyle = vg; x.fillRect(0, 0, W, H);
  }

  // the figures, drawn grain by grain (or from a cache while they lie still), each grain over a speck of shadow
  drawFigures(g) {
    if (!this.grains.length) return;
    const ink = INK[this.look.time] || INK.day, night = this.look.time === 'night', cs = this.cs;
    const shades = [-0.12, -0.04, 0.04, 0.12].map(v => (v < 0 ? mixHex(ink, '#000000', -v) : mixHex(ink, night ? '#ffffff' : '#7a6a5a', v)));
    const still = this.grains.every(gr => gr.state === 'rest') && this.stir <= 0;
    if (still && this.cache) { g.drawImage(this.cache, 0, 0, this.W, this.H); return; }
    const draw = (x, offset) => {
      x.fillStyle = night ? 'rgba(0,0,0,0.35)' : 'rgba(60,40,20,0.22)'; x.beginPath();
      for (const gr of this.grains) if (gr.a >= 0.99) x.rect(gr.x + 1, gr.y + 1.2, cs, cs);
      x.fill();
      for (let s = 0; s < 4; s++) {
        x.fillStyle = shades[s];
        for (const band of [1, 0.66, 0.33]) {
          x.globalAlpha = band; x.beginPath(); let any = false;
          for (const gr of this.grains) if (gr.shade === s && gr.a > 0.02 && gr.a > band - 0.34 && gr.a <= band + 0.01) { x.rect(gr.x + offset, gr.y + offset, cs, cs); any = true; }
          if (any) x.fill();
        }
      }
      x.globalAlpha = 1;
    };
    if (still) {
      const c = this.cache = document.createElement('canvas'); c.width = Math.round(this.W * this.k); c.height = Math.round(this.H * this.k);
      const x = c.getContext('2d'); x.setTransform(this.k, 0, 0, this.k, 0, 0); draw(x, 0);
      g.drawImage(c, 0, 0, this.W, this.H);
    } else draw(g, 0);
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, cs = this.cs, t = this.t, night = this.look.time === 'night';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0);
    if (this.dirty) { this.sandC.getContext('2d').putImageData(this.img, 0, 0); this.dirty = false; }
    g.imageSmoothingEnabled = false; g.drawImage(this.sandC, 0, 0, this.gw * cs * k, this.gh * cs * k); g.imageSmoothingEnabled = true;
    g.setTransform(k, 0, 0, k, 0, 0);
    // a faint haze of fine sand along each pouring stream, down to where it lands
    for (const s of this.streams) {
      if (!s.on || !this.running) continue;
      const gx = Math.round(s.u * this.gw); let gy = 0;
      while (gy < this.gh - 1 && !this.grid[gy * this.gw + gx]) gy += 3;
      const v = this.lut[s.colour * TONES + 4], x = s.u * W, wd = (s.spread + 3) * cs, col = `${v & 255},${(v >> 8) & 255},${(v >> 16) & 255}`;
      const hz = g.createLinearGradient(x - wd, 0, x + wd, 0); hz.addColorStop(0, `rgba(${col},0)`); hz.addColorStop(0.5, `rgba(${col},${night ? 0.05 : 0.07})`); hz.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = hz; g.fillRect(x - wd, 0, wd * 2, gy * cs);
    }
    // grains in the air
    if (this.air.length) {
      const lut = this.lut;
      for (const p of this.air) { const v = lut[p.c * TONES + p.tone]; g.fillStyle = `rgb(${v & 255},${(v >> 8) & 255},${(v >> 16) & 255})`; g.fillRect(p.x, p.y, cs, cs); }
    }
    // bubbles
    for (const b of this.bubbles) {
      g.strokeStyle = night ? 'rgba(200,215,255,0.45)' : 'rgba(255,255,255,0.75)'; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, b.rad, 0, TAU); g.stroke();
      g.fillStyle = night ? 'rgba(200,215,255,0.12)' : 'rgba(255,255,255,0.25)'; g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(b.x - b.rad * 0.35, b.y - b.rad * 0.35, b.rad * 0.28, 0, TAU); g.fill();
    }
    // the wind, as faint streaks of moving liquid
    for (const s of this.streaks) {
      if (t < s.t0) continue;
      const gr = g.createLinearGradient(s.x - s.len, 0, s.x, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${(night ? 0.5 : 1) * s.a})`);
      g.strokeStyle = gr; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s.x - s.len, s.y); g.quadraticCurveTo(s.x - s.len / 2, s.y + s.bend, s.x, s.y); g.stroke();
    }
    this.drawFigures(g);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.glass, 0, 0);
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,242,255,${(this.flashV * 0.4).toFixed(3)})`; g.fillRect(0, 0, this.canvas.width, this.canvas.height); }
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.wind > 0.02 || this.grains.some(gr => gr.state !== 'rest') || this.stir > 0 || this.air.length;
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;   // 60 fps while the wind blows or the figures move, 30 otherwise
      this.last = now;
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the dunes as they lie, the figures in place. */
  renderStill() {
    for (const gr of this.grains) if (gr.state === 'in') { gr.state = 'rest'; gr.x = gr.hx; gr.y = gr.hy; gr.a = 1; }
    this.grains = this.grains.filter(gr => gr.state !== 'out');
    this.cache = null; this.render();
  }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
