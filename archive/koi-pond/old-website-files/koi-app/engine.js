// A koi pond seen from above, cut like a Japanese woodblock print: jade water deepening to an indigo band along the top
// (the printer's bokashi), koi in flat vermilion, white, gold and sumi black with a fine dark key line, white ripple
// rings, lily pads and whatever the season floats on the water. Click and food drops in; the koi race for it. Hold the
// pointer still and they gather under it, mouthing at the surface. Rain rings the whole pond, snow lands and melts,
// thunder sends the fish diving. At night the moon lies on the water, the koi glow softly in their own colours and leave
// faint trails of light, and on summer nights fireflies come out. India's seasons float their own flowers: palash in
// spring, gulmohar and amaltas in the heat, lotuses and frogs in the monsoon, parijat and lit diyas after the rains;
// haze dulls the water and a dust storm blows grit across it. Rain falls in fine slanting strokes, each drop throwing a
// little crown of spray and two rings where it lands; beads of water gather on the pads in the rain and lie there as dew
// at dawn and in fog, and shiver when a drop strikes the pad.
//
// Drawn on a plain 2D canvas. Each koi is a spine of points that follows its head, so the body bends the way the fish
// has been swimming; its patches are drawn in the fish's own coordinates and bend with it. The still parts (the pond
// floor, the band, winter's ice) are painted once; shadows are drawn small and stretched, which blurs them for free.

const PEEPAL = 'M0,8.5 L0,6 C-5.5,1.5 -6.8,-5.6 -1.2,-6.4 C-0.6,-6.5 0,-6 0,-5.4 C0,-6 0.6,-6.5 1.2,-6.4 C6.8,-5.6 5.5,1.5 0,6 Z';
const PALASH = 'M-1.5,-5 C3.5,-6.5 7,-2 5.5,4.5 C4,1.5 1.5,-0.5 -2.2,-1 C-3.2,-2.4 -2.8,-4.4 -1.5,-5 Z';
const MAPLE = 'M0,-8 L1.6,-3.2 L5.4,-6 L4.4,-1.6 L8.4,-1 L4.2,1.6 L5.4,4.6 L1.2,3.2 L0.4,8 L-0.4,8 L-1.2,3.2 L-5.4,4.6 L-4.2,1.6 L-8.4,-1 L-4.4,-1.6 L-5.4,-6 L-1.6,-3.2 Z';
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a.toFixed(3)})`; };
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const WATER = {
  dawn:  { deep: '#24485a', shallow: '#5d8c92', band: '#22304a', tint: '#f4b7a2', tintA: 0.14, caustic: 0.08, line: '#f7efe6' },
  day:   { deep: '#1b5361', shallow: '#4e9995', band: '#163a50', tint: '#fff2d2', tintA: 0.05, caustic: 0.14, line: '#f4fbf8' },
  dusk:  { deep: '#1c3e4c', shallow: '#4a7f81', band: '#1c2135', tint: '#f3a05c', tintA: 0.11, caustic: 0.05, line: '#fbe8d4' },
  night: { deep: '#11222f', shallow: '#21404f', band: '#070c16', tint: '#8ea6d6', tintA: 0.05, caustic: 0, line: '#cfdbef' },
};
// how the weather dims the light: a multiply over everything, the caustics' strength, how dark the shadows are
const SKY = {
  clear: { shade: null, caustic: 1, shadow: 1 }, cloudy: { shade: '#d6dde1', caustic: 0.35, shadow: 0.55 },
  rain: { shade: '#b8c3ca', caustic: 0.15, shadow: 0.35 }, storm: { shade: '#99a6af', caustic: 0, shadow: 0.25 },
  snow: { shade: '#e4eaee', caustic: 0.25, shadow: 0.45 }, fog: { shade: '#dfe5e8', caustic: 0.2, shadow: 0.35 },
  haze: { shade: '#e9e1cf', caustic: 0.45, shadow: 0.5, veil: 'rgba(236,226,204,0.2)' }, dust: { shade: '#dcc39a', caustic: 0.15, shadow: 0.3, veil: 'rgba(196,152,96,0.24)' },
};
// the colour each koi glows at night
const GLOW = { kohaku: '#ff8456', sanke: '#ff8456', showa: '#ff6a3a', tancho: '#ffd6bd', ogon: '#ffc443', asagi: '#68c6ff', platinum: '#cdeeff' };
// a season's pond: how many pads and their greens, what flowers on them, and what floats
const PONDS = {
  winter: { pads: 0 }, plum: { pads: 5, drift: ['plum', 10, ['#fbf3f0', '#f1b5c2']] }, sakura: { pads: 6, drift: ['sakura', 18, ['#f7c6d1', '#fadbe2', '#f3b3c3']] },
  summer: { pads: 10, tones: ['#5c9055', '#6a9b59', '#4f8450'], flowers: [0.4, '#f2b4c3', '#f8eee8'] },
  autumn: { pads: 8, tones: ['#a59a4c', '#b98a3e', '#8f8f4a'], drift: ['maple', 12, ['#d8572f', '#e88a2d', '#c43c2a', '#e6b03a']] },
  cool: { pads: 5, tones: ['#7d9a64', '#8a9a5e'], drift: ['peepal', 9, ['#c9a64a', '#b88a3a', '#9a8a4a']] },
  spring: { pads: 6, drift: ['palash', 14, ['#e8552a', '#f07a2e', '#e2622c']] },
  hot: { pads: 7, tones: ['#8f9a52', '#7f9450'], flowers: [0.25, '#f8eee8', '#f8eee8'], drift: ['petal', 16, ['#e2402c', '#d93a26', '#f06a3a', '#f2c12e', '#f2c12e']] },
  monsoon: { pads: 12, tones: ['#4f8a4c', '#5e9a52', '#46804a'], flowers: [0.28, '#ee9ab4', '#f6c2d0'], drift: ['leaf', 6, ['#5d8f45', '#6f9e4c']], frogs: 2 },
  postmonsoon: { pads: 10, tones: ['#5c9055', '#6a9b59'], flowers: [0.5, '#ee9ab4', '#fbf4ee'], drift: ['parijat', 16, ['#fbf8f2']], diyas: 6 },
};
const RED = '#dc4a29', SUMI = '#1c1d21', SNOW = '#f5f0e6';
// the fish in the pond: varieties a keeper would know
const STOCK = [
  { kind: 'kohaku', base: SNOW, fin: '#f8f1e6' }, { kind: 'sanke', base: SNOW, fin: '#f8f1e6' },
  { kind: 'showa', base: SUMI, fin: '#3a3634' }, { kind: 'tancho', base: '#f7f3eb', fin: '#f8f2e9' },
  { kind: 'ogon', base: '#e6b14a', fin: '#f0c467' }, { kind: 'asagi', base: '#7c93a2', fin: '#e27a46' },
  { kind: 'kohaku', base: SNOW, fin: '#f8efe4', butterfly: true }, { kind: 'platinum', base: '#e2e6e3', fin: '#eef1ee', butterfly: true },
];
const N = 12;   // spine points
const prof = u => (u < 0.26 ? 0.62 + 0.38 * Math.sin((u / 0.26) * Math.PI / 2) : 0.2 + 0.8 * Math.pow(1 - (u - 0.26) / 0.74, 1.25));

// patches in the fish's own coordinates: u from head (0) to tail (1), v across the body (-1..1), radii in the same units
function patternFor(kind, r) {
  const b = (u, v, ru, rv) => [u, v, ru, rv, r() * 6.28];
  const red = [], black = [], white = [], sheen = [];
  if (kind === 'kohaku' || kind === 'sanke') {
    if (r() < 0.7) red.push(b(0.1 + r() * 0.05, (r() - 0.5) * 0.3, 0.06 + r() * 0.03, 0.75 + r() * 0.3));
    for (let u = 0.3 + r() * 0.08; u < 0.82; u += 0.2 + r() * 0.12) red.push(b(u, (r() - 0.5) * 0.5, 0.07 + r() * 0.05, 0.8 + r() * 0.5));
    if (kind === 'sanke') for (let i = 0; i < 4 + r() * 3; i++) black.push(b(0.28 + r() * 0.55, (r() - 0.5) * 1.3, 0.025 + r() * 0.025, 0.2 + r() * 0.18));
  } else if (kind === 'showa') {
    for (let u = 0.12 + r() * 0.1; u < 0.8; u += 0.22 + r() * 0.12) red.push(b(u, (r() - 0.5) * 0.6, 0.08 + r() * 0.05, 0.7 + r() * 0.5));
    for (let i = 0; i < 3; i++) white.push(b(0.25 + r() * 0.5, (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), 0.06 + r() * 0.05, 0.45 + r() * 0.3));
  } else if (kind === 'tancho') red.push(b(0.1, 0, 0.055, 0.52));
  else if (kind === 'asagi') {
    for (let u = 0.12; u < 0.86; u += 0.065) for (const v of [-0.38, 0, 0.38]) black.push(b(u + (v ? 0.032 : 0), v, 0.024, 0.16));
    for (const s of [-1, 1]) red.push(b(0.5, s * 1.05, 0.32, 0.38));
  }
  if (kind === 'ogon' || kind === 'platinum') sheen.push(1);
  return [[RED, red], [kind === 'asagi' ? '#566f7f' : SUMI, black], [SNOW, white]].filter(p => p[1].length).concat(sheen.length ? [['sheen']] : []);
}

// light caught by the ripples on the pond floor: a tile of cells, bright where two are equally near
function makeCaustics() {
  const S = 160, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S), r = rngOf(7), pts = [];
  for (let i = 0; i < 12; i++) pts.push([r() * S, r() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let f1 = 1e9, f2 = 1e9;
    for (const [px, py] of pts) for (let oy = -S; oy <= S; oy += S) for (let ox = -S; ox <= S; ox += S) {
      const d = Math.hypot(x - px - ox, y - py - oy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    const v = Math.max(0, 1 - (f2 - f1) / (S * 0.035)), k = (y * S + x) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(255 * v * v * v);
  }
  g.putImageData(img, 0, 0);
  return c;
}

export class KoiPond {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.sh = document.createElement('canvas'); this.shx = this.sh.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'autumn', u: 0.5, moon: 1 };
    this.t = 0; this.flashV = 0; this.ripples = []; this.pellets = []; this.drifters = []; this.flakes = []; this.sparkles = []; this.flies = []; this.fish = [];
    this.diyas = []; this.frogs = []; this.motes = []; this.gustAcc = 0;
    this.gl = document.createElement('canvas'); this.glx = this.gl.getContext('2d'); this.gl2 = document.createElement('canvas'); this.gl2x = this.gl2.getContext('2d');
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99, lastRipple: 0 };
    this.r = rngOf((Date.now() & 0xffff) + 1);
    this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.rainAcc = 0; this.splashes = []; this.streaks = [];
    this.caustic = makeCaustics();
    this.onMove = e => this.move(e.clientX, e.clientY);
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
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h)));
    const cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.sh.width = this.gl.width = Math.ceil(w / 4); this.sh.height = this.gl.height = Math.ceil(h / 4);
    this.gl2.width = Math.ceil(w / 14); this.gl2.height = Math.ceil(h / 14);
    this.W = w; this.H = h; this.M = Math.min(w, h); this.k = k;
    if (!this.fish.length) this.stock(); else for (const f of this.fish) this.place(f, Math.min(w - 10, Math.max(10, f.pts[0])), Math.min(h - 10, Math.max(10, f.pts[1])), f.h);
    this.dress();
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: number}} look moon: how much of it is lit, 0 to 1 */
  setLook(look) {
    const before = [this.look.time, this.look.wx, this.look.season].join();
    Object.assign(this.look, look);
    if ([this.look.time, this.look.wx, this.look.season].join() !== before) this.dress();
    if (!this.raf) this.render();
  }

  stock() {
    const r = rngOf(31), placed = [];
    this.fish = STOCK.map(s => {
      const L = this.M * 0.17 * (0.85 + r() * 0.3) * (s.butterfly ? 1.05 : 1);
      const f = { ...s, L, trail: [], trailT: 0, glow: GLOW[s.kind], pts: new Float32Array(N * 2), q: new Float32Array(N * 2), tx: new Float32Array(N), ty: new Float32Array(N), w: new Float32Array(N), h: r() * 6.28, v: 0, vt: 0, phase: r() * 6.28, z: 0.3 + r() * 0.5, zt: 0.5, wander: 0, startle: 0, gulp: 0, nibble: r() * 2, pattern: patternFor(s.kind, r) };
      // scattered across the pond, a body's length apart at least, each heading its own way
      let x = 0, y = 0;
      for (let k = 0; k < 40; k++) {
        x = this.W * (0.14 + r() * 0.72); y = this.H * (0.16 + r() * 0.68);
        if (!placed.some(([px, py]) => Math.hypot(px - x, py - y) < L * 1.1)) break;
      }
      placed.push([x, y]);
      this.place(f, x, y, r() * 6.28);
      return f;
    });
  }
  place(f, x, y, h) {
    f.h = h; const seg = (f.L * 0.74) / (N - 1);
    for (let i = 0; i < N; i++) { f.pts[i * 2] = x - Math.cos(h) * seg * i; f.pts[i * 2 + 1] = y - Math.sin(h) * seg * i; }
  }

  // everything that changes only with the light, the weather, the season or the size: the pond floor, pads, drifters
  dress() {
    const { time, wx, season } = this.look, P = WATER[time] || WATER.day, W = this.W, H = this.H, M = this.M, k = this.k, r = rngOf(Math.round(W * 7 + H * 13) + season.length);
    const base = this.base || (this.base = document.createElement('canvas'));
    base.width = this.canvas.width; base.height = this.canvas.height;
    const g = base.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const cx = W / 2, cy = H * 0.55, grad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.75);
    grad.addColorStop(0, P.deep); grad.addColorStop(0.55, mixHex(P.deep, P.shallow, 0.45)); grad.addColorStop(1, P.shallow);
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    // the pond floor: pebbles, thicker toward the shallow edges, and a few big stones
    const n = Math.round(W * H / 1800);
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, edge = Math.min(x, W - x, y, H - y) / (M * 0.5);
      if (r() < edge * 1.2) continue;
      g.fillStyle = rgba(mixHex(P.deep, r() < 0.5 ? '#c9c0a8' : '#0a1014', 0.25 + r() * 0.3), 0.12 + r() * 0.2);
      g.beginPath(); g.ellipse(x, y, 1.5 + r() * 5, 1.2 + r() * 4, r() * 3.14, 0, 6.29); g.fill();
    }
    for (let i = 0; i < 7; i++) {
      const side = i % 4, t = r(), x = side === 0 ? t * W : side === 1 ? W - r() * M * 0.08 : side === 2 ? t * W : r() * M * 0.08, y = side === 0 ? r() * M * 0.06 : side === 2 ? H - r() * M * 0.08 : t * H;
      const rad = M * (0.04 + r() * 0.06);
      g.fillStyle = rgba(mixHex(P.deep, '#0b1114', 0.4), 0.35); g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.3), r() * 3, 0, 6.29); g.fill();
      g.fillStyle = rgba(P.shallow, 0.18); g.beginPath(); g.ellipse(x - rad * 0.2, y - rad * 0.2, rad * 0.6, rad * 0.35, r() * 3, 0, 6.29); g.fill();
    }
    // a woodblock printer's current lines, long and faint
    g.strokeStyle = rgba(P.line, 0.05); g.lineWidth = 1.2;
    for (let i = 0; i < 9; i++) {
      const y0 = r() * H; g.beginPath(); g.moveTo(-20, y0);
      for (let x = 0; x <= W + 40; x += 40) g.lineTo(x, y0 + Math.sin(x / (120 + i * 17) + i) * 14 + (x / W) * 30);
      g.stroke();
    }
    // the bokashi: an indigo band printed along the top, as on a woodblock sky
    const band = g.createLinearGradient(0, 0, 0, H * 0.26);
    band.addColorStop(0, rgba(P.band, 0.78)); band.addColorStop(1, rgba(P.band, 0));
    g.fillStyle = band; g.fillRect(0, 0, W, H * 0.26);
    // winter: thin ice along the edges
    if (season === 'winter') {
      const d = M * 0.08;
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, d, 0, 0, W, d], [0, H, 0, H - d, 0, H - d, W, d], [0, 0, d, 0, 0, 0, d, H], [W, 0, W - d, 0, W - d, 0, d, H]]) {
        const ice = g.createLinearGradient(x0, y0, x1, y1); ice.addColorStop(0, 'rgba(232,242,248,0.55)'); ice.addColorStop(1, 'rgba(232,242,248,0)');
        g.fillStyle = ice; g.fillRect(rx, ry, rw, rh);
      }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.8;
      for (let i = 0; i < 14; i++) {
        let x = r() < 0.5 ? r() * W : (r() < 0.5 ? 0 : W), y = x === 0 || x === W ? r() * H : (r() < 0.5 ? 0 : H);
        g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 4; j++) { x += (W / 2 - x) * 0.04 + (r() - 0.5) * 30; y += (H / 2 - y) * 0.04 + (r() - 0.5) * 30; g.lineTo(x, y); }
        g.stroke();
      }
    }
    // a soft vignette
    const vg = g.createRadialGradient(cx, H / 2, M * 0.4, cx, H / 2, Math.hypot(W, H) * 0.6);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,10,16,0.32)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    // lily pads, kept off the middle where the clock and search box are
    this.pads = [];
    const pond = PONDS[season] || PONDS.sakura, count = pond.pads;
    for (let tries = 0; this.pads.length < count && tries < 400; tries++) {
      const x = r() * W, y = r() * H, rad = M * (season === 'plum' || season === 'sakura' ? 0.032 : 0.042) * (0.7 + r() * 0.7);
      if (x > W * 0.27 && x < W * 0.73 && y > H * 0.1 && y < H * 0.7) continue;
      if (this.pads.some(p => Math.hypot(p.x - x, p.y - y) < p.r + rad + 4)) continue;
      const tone = pond.tones ? pond.tones[Math.floor(r() * pond.tones.length)] : '#7eab69', fl = pond.flowers;
      this.pads.push({ x, y, r: rad, rot: r() * 6.28, notch: 0.22 + r() * 0.12, spin: (r() - 0.5) * 0.04, tone, flower: fl && r() < fl[0] ? (r() < 0.5 ? fl[1] : fl[2]) : null });
    }
    // beads of water on the pads: many in the rain, a few as dew at dawn, in fog and just after rain, none in frost
    const wet = wx === 'rain' || wx === 'storm' ? [4, 8] : (time === 'dawn' || wx === 'fog') && wx !== 'snow' && season !== 'winter' ? [2, 5] : wx === 'cloudy' ? [0, 2] : [0, 0];
    for (const p of this.pads) p.beads = Array.from({ length: wet[0] + Math.floor(r() * (wet[1] - wet[0] + 1)) }, () => this.bead(r, p));
    this.streaks = wx === 'rain' || wx === 'storm' ? Array.from({ length: wx === 'storm' ? 150 : 80 }, () => this.streak(true)) : [];
    // what floats on the water this season
    const [kind, nd, colours] = pond.drift || [null, 0, []];
    this.drifters = Array.from({ length: nd }, () => ({ x: r() * W, y: r() * H, rot: r() * 6.28, spin: (r() - 0.5) * 0.6, s: ({ maple: 1.3, peepal: 1.5, palash: 1.7, parijat: 1.3, petal: 1.15, leaf: 1.3 }[kind] || 0.9) * (0.8 + r() * 0.5), c: colours[Math.floor(r() * colours.length)], kind }));
    // a monsoon frog or two sitting on the pads; lit clay lamps set afloat on autumn nights
    const bare = this.pads.filter(p => !p.flower);
    this.frogs = Array.from({ length: Math.min(pond.frogs || 0, bare.length) }, (_, i) => ({ pad: bare[i], away: 0, rot: r() * 6.28 }));
    this.diyas = pond.diyas && time === 'night' ? Array.from({ length: pond.diyas }, () => ({ x: W * (0.08 + r() * 0.84), y: H * (0.12 + r() * 0.8), rot: 0, spin: 0, ph: r() * 6.28, lamp: true })) : [];
    this.motes = wx === 'dust' ? Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, s: 0.6 + r() * 1.4, v: 0.6 + r() * 0.8 })) : [];
    // sun glints, fireflies, snow
    this.sparkles = Array.from({ length: 30 }, () => ({ x: r() * W, y: r() * H, ph: r() * 6.28, s: 2 + r() * 3 }));
    this.flies = (season === 'summer' || season === 'hot' || season === 'monsoon') && time === 'night' && (wx === 'clear' || wx === 'cloudy') ? Array.from({ length: 14 }, () => ({ x: r() * W, y: r() * H, vx: 0, vy: 0, ph: r() * 6.28, period: 2.4 + r() * 2.4 })) : [];
    this.flakes = wx === 'snow' ? Array.from({ length: 50 }, () => this.flake(true)) : [];
  }
  flake(anywhere) { const r = this.r; return { x: r() * this.W, y: r() * this.H, age: anywhere ? r() * 3 : 0, life: 2.5 + r() * 2.5, s: 1.2 + r() * 1.8 }; }
  // a bead of water on a pad, placed in the pad's own turning frame, kept off the notch and the flower
  bead(r, p) { let a = 0; do a = r() * 6.28; while (Math.abs(wrap(a - p.rot)) < p.notch * 1.4 && r() < 0.95); return { a: a - p.rot, d: 0.15 + r() ** 0.7 * 0.62, s: 0.6 + r() ** 2 * 1.4, shiver: 0 }; }
  // a falling stroke of rain, slanting with the wind
  streak(anywhere) { const r = this.r; return { x: r() * (this.W + 200) - 100, y: anywhere ? r() * this.H : -60 - r() * 200, len: 26 + r() * 46, v: 900 + r() * 600, a: 0.12 + r() * 0.2 }; }
  /** A raindrop landing: on a pad it splashes and shakes the beads there; on the water a crown of spray and two rings. */
  drop(x, y) {
    const r = this.r, M = this.M, pad = this.pads.find(p => Math.hypot(p.x - x, p.y - y) < p.r);
    if (this.splashes.length < 90) this.splashes.push({ x, y, age: 0, life: 0.32 + r() * 0.12, n: pad ? 4 : 5 + Math.floor(r() * 3), sp: M * (pad ? 0.012 : 0.016) * (0.7 + r() * 0.6), rot: r() * 6.28 });
    if (pad) { for (const b of pad.beads) b.shiver = 1; if (pad.beads.length < 9 && r() < 0.3) pad.beads.push(this.bead(r, pad)); return; }
    this.ripple(x, y, 1, M * (0.018 + r() * 0.022), 1 + r() * 0.5);
    this.ripple(x, y, 0.55, M * (0.009 + r() * 0.01), 0.8);
  }

  move(x, y) {
    const r = this.canvas.getBoundingClientRect(), p = this.pointer, px = x - r.left, py = y - r.top;
    const fast = p.on ? Math.hypot(px - p.x, py - p.y) : 0;
    Object.assign(p, { x: px, y: py, on: true, lastMove: this.t });
    // brushing the surface leaves the faintest rings
    if (fast > 2 && this.t - p.lastRipple > 0.22) { p.lastRipple = this.t; this.ripple(px, py, 0.35, this.M * 0.03); }
  }
  ripple(x, y, s = 1, maxR = this.M * 0.06, life = 1.6) { if (this.ripples.length < 140) this.ripples.push({ x, y, age: 0, life, maxR, s }); }
  /** a click drops food where it lands; a stronger jolt (thunder) sends the fish diving */
  pulse(strength = 1, x, y) {
    if (x != null) {
      const r = this.canvas.getBoundingClientRect(), px = x - r.left, py = y - r.top;
      for (let i = 0; i < 4; i++) if (this.pellets.length < 16) this.pellets.push({ x: px + (this.r() - 0.5) * 18, y: py + (this.r() - 0.5) * 18, age: 0 });
      this.ripple(px, py, 1, this.M * 0.07, 2); this.cue?.('plop', px / this.W);
    } else if (strength > 1) for (const f of this.fish) { f.startle = 1; f.zt = 1; f.h += (this.r() - 0.5) * 2; }
  }
  thunder() { this.pulse(1.3); this.flashV = 1; }

  step(dt) {
    const L = this.look, t = (this.t += dt), W = this.W, H = this.H, M = this.M, p = this.pointer, r = this.r;
    this.flashV *= Math.exp(-dt * 5);
    const still = p.on && t - p.lastMove > 0.6;
    for (const f of this.fish) {
      const hx = f.pts[0], hy = f.pts[1];
      f.wander = Math.max(-1, Math.min(1, f.wander * Math.exp(-dt * 0.4) + (r() - 0.5) * dt * 2.2));
      let dx = Math.cos(f.h), dy = Math.sin(f.h), want = 0.05 * M * (0.8 + 0.4 * Math.sin(t * 0.13 + f.phase)), turn = 1.2;
      // stay in the pond
      const m = M * 0.1;
      if (hx < m) dx += (m - hx) / m * 2; if (hx > W - m) dx -= (hx - W + m) / m * 2;
      if (hy < m) dy += (m - hy) / m * 2; if (hy > H - m) dy -= (hy - H + m) / m * 2;
      // give each other room
      for (const o of this.fish) {
        if (o === f) continue;
        const ox = hx - o.pts[0], oy = hy - o.pts[1], d = Math.hypot(ox, oy);
        if (d < f.L * 0.6 && d > 0) { dx += ox / d * 0.8 * (1 - d / (f.L * 0.6)); dy += oy / d * 0.8 * (1 - d / (f.L * 0.6)); }
      }
      // food first, then a pointer held still
      let target = null, near = Infinity;
      for (const q of this.pellets) { const d = Math.hypot(q.x - hx, q.y - hy); if (d < near && d < M * 0.7) { near = d; target = q; } }
      if (target) {
        dx += (target.x - hx) / near * 2.2; dy += (target.y - hy) / near * 2.2; want = 0.16 * M; turn = 2.6; f.zt = 0.02;
        if (near < f.L * 0.12) { this.pellets.splice(this.pellets.indexOf(target), 1); this.ripple(hx, hy, 0.8, M * 0.035, 1.2); f.gulp = 0.5; }
      } else if (still && Math.hypot(p.x - hx, p.y - hy) < M * 0.42) {
        const d = Math.hypot(p.x - hx, p.y - hy) || 1;
        dx += (p.x - hx) / d * 1.1; dy += (p.y - hy) / d * 1.1; f.zt = 0.05; turn = 1.6;
        want = d < M * 0.08 ? 0.03 * M : 0.07 * M;
        if (d < M * 0.09 && (f.nibble -= dt) < 0) { f.nibble = 0.8 + r() * 1.6; this.ripple(hx + Math.cos(f.h) * f.L * 0.04, hy + Math.sin(f.h) * f.L * 0.04, 0.6, M * 0.025, 1); }
      } else if (r() < dt * 0.08) f.zt = 0.2 + r() * 0.7;
      if (f.startle > 0) { f.startle -= dt * 0.5; want = Math.max(want, 0.3 * M * f.startle); turn = 2.4; }
      if (f.gulp > 0) { f.gulp -= dt; want *= 0.4; }
      const goal = Math.atan2(dy, dx) + f.wander * 0.45, dh = wrap(goal - f.h);
      f.h += Math.max(-turn * dt, Math.min(turn * dt, dh));
      f.v += (want - f.v) * (1 - Math.exp(-dt * 1.4));
      f.z += (f.zt - f.z) * (1 - Math.exp(-dt * 0.7));
      f.pts[0] += Math.cos(f.h) * f.v * dt; f.pts[1] += Math.sin(f.h) * f.v * dt;
      const seg = (f.L * 0.74) / (N - 1);
      for (let i = 1; i < N; i++) {   // the body follows the head
        const ax = f.pts[i * 2 - 2], ay = f.pts[i * 2 - 1], bx = f.pts[i * 2] - ax, by = f.pts[i * 2 + 1] - ay, l = Math.hypot(bx, by) || 1;
        f.pts[i * 2] = ax + bx / l * seg; f.pts[i * 2 + 1] = ay + by / l * seg;
      }
      f.phase += dt * (2.4 + (f.v / (0.05 * M)) * 2);
      if (f.z < 0.15 && f.v > 0.04 * M && r() < dt * 1.5) this.ripple(hx, hy, 0.4, M * 0.03, 1.2);   // a wake near the surface
      if ((f.trailT -= dt) < 0) { f.trailT = 0.06; f.trail.push(f.pts[0], f.pts[1]); if (f.trail.length > 90) f.trail.splice(0, 2); }   // where it has been, for its light at night
    }
    for (const fr of this.frogs) {
      if (fr.away > 0) {
        if ((fr.away -= dt) <= 0) { fr.pad = this.pads.filter(p => !p.flower && !this.frogs.some(o => o !== fr && o.pad === p))[Math.floor(r() * 3)] || fr.pad; fr.rot = r() * 6.28; this.ripple(fr.pad.x, fr.pad.y, 0.5, fr.pad.r * 1.6, 1.4); }
      } else if (r() < dt / 28) {   // plop
        const a = fr.rot, x = fr.pad.x + Math.cos(a) * fr.pad.r * 1.9, y = fr.pad.y + Math.sin(a) * fr.pad.r * 1.9;
        this.ripple(x, y, 1, M * 0.05, 1.8); fr.away = 8 + r() * 16; this.cue?.('plop', x / W);
      }
    }
    // a dust storm: grit sliding across the surface and cat's-paws where the gusts touch down
    for (const m of this.motes) { m.x += (46 + 30 * Math.sin(t * 0.7 + m.y * 0.01)) * m.v * dt; m.y += 9 * m.v * dt; if (m.x > W + 4) { m.x = -4; m.y = r() * H; } if (m.y > H + 4) m.y = -4; }
    if (L.wx === 'dust' || L.wx === 'storm') {
      this.gustAcc += dt * 0.45;
      while (this.gustAcc >= 1) { this.gustAcc -= 1; const gx = r() * W, gy = r() * H; for (let i = 0; i < 7; i++) this.ripple(gx + (r() - 0.5) * M * 0.14, gy + (r() - 0.5) * M * 0.06, 0.35, M * (0.008 + r() * 0.01), 0.9); }
    }
    // the weather on the water
    const rate = { rain: 16, storm: 38 }[L.wx] || 0;
    this.rainAcc += rate * dt;
    while (this.rainAcc >= 1) { this.rainAcc -= 1; this.drop(r() * W, r() * H); }
    for (const sp of this.splashes) sp.age += dt;
    this.splashes = this.splashes.filter(sp => sp.age < sp.life);
    const slant = L.wx === 'storm' ? 0.28 : 0.18;
    for (const st of this.streaks) { st.y += st.v * dt; st.x += st.v * slant * dt; if (st.y > H + 40) Object.assign(st, this.streak(false)); }
    for (const p of this.pads) for (const b of p.beads) b.shiver = Math.max(0, b.shiver - dt * 2.5);
    for (const fl of this.flakes) if ((fl.age += dt) > fl.life) { this.ripple(fl.x, fl.y, 0.35, M * 0.012, 0.8); Object.assign(fl, this.flake(false)); }
    for (const q of this.ripples) q.age += dt;
    this.ripples = this.ripples.filter(q => q.age < q.life);
    for (const q of this.pellets) q.age += dt;
    this.pellets = this.pellets.filter(q => q.age < 30);
    // floating things drift on a slow current, and bob aside when a fish passes under
    const wind = L.wx === 'storm' ? 14 : L.wx === 'dust' ? 11 : 3;
    for (const d of [...this.drifters, ...this.pads, ...this.diyas]) {
      let vx = -(d.y - H / 2) * 0.004 + wind, vy = (d.x - W / 2) * 0.004 + wind * 0.3;
      if (d.notch) { vx *= 0.25; vy *= 0.25; } else if (d.lamp) { vx *= 0.5; vy *= 0.5; }
      d.rot += d.spin * dt;
      for (const f of this.fish) { const ox = d.x - f.pts[0], oy = d.y - f.pts[1], l = Math.hypot(ox, oy); if (l < M * 0.05 && l > 0 && f.z < 0.3) { vx += ox / l * 25; vy += oy / l * 25; } }
      d.x += vx * dt; d.y += vy * dt;
      if (!d.notch) { if (d.x > W + 20) d.x = -20; if (d.x < -20) d.x = W + 20; if (d.y > H + 20) d.y = -20; if (d.y < -20) d.y = H + 20; }
    }
    for (const fl of this.flies) {
      fl.vx = Math.max(-14, Math.min(14, fl.vx + (r() - 0.5) * 40 * dt)); fl.vy = Math.max(-14, Math.min(14, fl.vy + (r() - 0.5) * 40 * dt));
      fl.x = (fl.x + fl.vx * dt + W) % W; fl.y = (fl.y + fl.vy * dt + H) % H;
    }
  }

  // the fish's spine, bent by its swimming, with the tangent, normal and half-width at each point
  bend(f) {
    const L = f.L, A = 0.05 * L * (0.55 + Math.min(1.6, f.v / (0.05 * this.M)) * 0.45);
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      let tx = f.pts[a * 2] - f.pts[b * 2], ty = f.pts[a * 2 + 1] - f.pts[b * 2 + 1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const u = i / (N - 1), off = A * Math.sin(f.phase - i * 0.55) * Math.pow(u, 1.5);
      f.q[i * 2] = f.pts[i * 2] - ty * off; f.q[i * 2 + 1] = f.pts[i * 2 + 1] + tx * off;
      f.w[i] = 0.11 * L * prof(u);
    }
    for (let i = 0; i < N; i++) {
      const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      const tx = f.q[a * 2] - f.q[b * 2], ty = f.q[a * 2 + 1] - f.q[b * 2 + 1], l = Math.hypot(tx, ty) || 1;
      f.tx[i] = tx / l; f.ty[i] = ty / l;
    }
  }
  // a point on the fish: u along it (0 head, 1 tail), v across (-1..1)
  at(f, u, v) {
    const kf = Math.max(0, Math.min(N - 1.001, u * (N - 1))), i = Math.floor(kf), s = kf - i;
    const x = f.q[i * 2] + (f.q[i * 2 + 2] - f.q[i * 2]) * s, y = f.q[i * 2 + 1] + (f.q[i * 2 + 3] - f.q[i * 2 + 1]) * s;
    const tx = f.tx[i] + (f.tx[i + 1] - f.tx[i]) * s, ty = f.ty[i] + (f.ty[i + 1] - f.ty[i]) * s, w = f.w[i] + (f.w[i + 1] - f.w[i]) * s;
    return [x - ty * v * w, y + tx * v * w];
  }
  outline(g, f, s = 1, ox = 0, oy = 0) {
    const X = (x) => (x + ox) * s, Y = (y) => (y + oy) * s;
    const side = sign => { const pts = []; for (let i = 0; i < N; i++) pts.push([f.q[i * 2] - f.ty[i] * sign * f.w[i], f.q[i * 2 + 1] + f.tx[i] * sign * f.w[i]]); return pts; };
    const left = side(1), right = side(-1).reverse();
    const hx = f.q[0] + f.tx[0] * f.w[0] * 0.95, hy = f.q[1] + f.ty[0] * f.w[0] * 0.95;
    const ring = [[hx, hy], ...left, ...right, [hx, hy]];
    g.beginPath(); g.moveTo(X(ring[0][0]), Y(ring[0][1]));
    for (let i = 1; i < ring.length - 1; i++) {
      const mx = (ring[i][0] + ring[i + 1][0]) / 2, my = (ring[i][1] + ring[i + 1][1]) / 2;
      g.quadraticCurveTo(X(ring[i][0]), Y(ring[i][1]), X(mx), Y(my));
    }
    g.closePath();
  }
  tail(g, f) {
    const e = N - 1, ex = f.q[e * 2], ey = f.q[e * 2 + 1], sway = 0.32 * Math.sin(f.phase - N * 0.55 - 0.6);
    const bx0 = -f.tx[e], by0 = -f.ty[e], c = Math.cos(sway), s = Math.sin(sway), bx = bx0 * c - by0 * s, by = bx0 * s + by0 * c;
    const Lt = f.L * (f.butterfly ? 0.42 : 0.25), sp = f.butterfly ? 0.62 : 0.5, nx = -by, ny = bx, w = f.w[e] * 1.1;
    const rot = a => [bx * Math.cos(a) - by * Math.sin(a), bx * Math.sin(a) + by * Math.cos(a)];
    const [ax, ay] = rot(sp), [cx, cy] = rot(-sp), wav = f.butterfly ? Math.sin(f.phase * 1.3) * Lt * 0.08 : 0;
    g.beginPath(); g.moveTo(ex + nx * w, ey + ny * w);
    g.quadraticCurveTo(ex + ax * Lt * 0.55 + nx * w + nx * wav, ey + ay * Lt * 0.55 + ny * w + ny * wav, ex + ax * Lt, ey + ay * Lt);
    g.quadraticCurveTo(ex + bx * Lt * 0.62, ey + by * Lt * 0.62, ex + bx * Lt * 0.5, ey + by * Lt * 0.5);
    g.quadraticCurveTo(ex + bx * Lt * 0.62, ey + by * Lt * 0.62, ex + cx * Lt, ey + cy * Lt);
    g.quadraticCurveTo(ex + cx * Lt * 0.55 - nx * w - nx * wav, ey + cy * Lt * 0.55 - ny * w - ny * wav, ex - nx * w, ey - ny * w);
    g.closePath();
  }
  fin(g, f, u, side, len, spread) {
    const [x, y] = this.at(f, u, side * 0.95), i = Math.round(u * (N - 1));
    const flap = Math.sin(f.phase * 0.55 + side) * 0.25, a = Math.atan2(-f.ty[i], -f.tx[i]) - side * (spread + flap);
    g.beginPath(); g.ellipse(x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55, len * 0.55, len * (f.butterfly ? 0.32 : 0.3), a, 0, 6.29);
  }

  drawFish(g, f, alpha = 1) {
    const L = f.L, key = 'rgba(22,34,42,0.6)';
    g.globalAlpha = (1 - f.z * 0.45) * alpha;
    g.lineJoin = 'round';
    // fins and tail, under the body: translucent, with a few rays
    g.fillStyle = rgba(f.fin, f.butterfly ? 0.78 : 0.92); g.strokeStyle = key; g.lineWidth = Math.max(0.8, L * 0.008);
    for (const side of [-1, 1]) { this.fin(g, f, 0.2, side, L * (f.butterfly ? 0.3 : 0.2), 1.1); g.fill(); g.stroke(); this.fin(g, f, 0.55, side, L * 0.1, 0.9); g.fill(); g.stroke(); }
    this.tail(g, f); g.fill(); g.stroke();
    // the body, its patches (bent with it), a gloss along the back, the eyes and the key line
    this.outline(g, f); g.fillStyle = f.base; g.fill();
    g.save(); this.outline(g, f); g.clip();
    for (const [colour, blobs] of f.pattern) {
      if (colour === 'sheen') {   // metallic koi: a broad bright stripe down the back
        g.strokeStyle = 'rgba(255,250,235,0.45)'; g.lineWidth = L * 0.07; g.lineCap = 'round'; g.beginPath();
        for (let u = 0.04; u <= 0.8; u += 0.08) { const [x, y] = this.at(f, u, -0.15); u === 0.04 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke(); continue;
      }
      g.fillStyle = colour;
      for (const [u, v, ru, rv, seed] of blobs) {
        g.beginPath();
        for (let j = 0; j <= 16; j++) {
          const a = (j / 16) * 6.283, wob = 1 + 0.13 * Math.sin(a * 3 + seed);
          const [x, y] = this.at(f, u + ru * wob * Math.cos(a), v + rv * wob * Math.sin(a));
          j ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = L * 0.045; g.lineCap = 'round'; g.beginPath();
    for (let u = 0.06; u <= 0.56; u += 0.1) { const [x, y] = this.at(f, u, -0.32); u < 0.1 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
    g.restore();
    g.fillStyle = 'rgba(14,18,22,0.75)';
    for (const side of [-1, 1]) { const [x, y] = this.at(f, 0.055, side * 0.62); g.beginPath(); g.arc(x, y, L * 0.013, 0, 6.29); g.fill(); }
    this.outline(g, f); g.strokeStyle = key; g.lineWidth = Math.max(1, L * 0.011); g.stroke();
    g.globalAlpha = 1;
  }

  render() {
    const g = this.ctx, L = this.look, P = WATER[L.time] || WATER.day, S = SKY[L.wx] || SKY.clear, W = this.W, H = this.H, M = this.M, t = this.t, night = L.time === 'night';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.base, 0, 0);
    g.setTransform(this.k, 0, 0, this.k, 0, 0);
    // light on the pond floor
    const ca = P.caustic * S.caustic;
    if (ca > 0.005) {
      const pat = g.createPattern(this.caustic, 'repeat'), sc = M / 150;
      g.globalCompositeOperation = 'lighter';
      for (const [vx, vy, rot, a] of [[9, 5, 0, 1], [-6, 8, 0.6, 0.7]]) {
        pat.setTransform(new DOMMatrix().translateSelf(t * vx, t * vy).rotateSelf(rot * 57.3).scaleSelf(sc * (rot ? 1.3 : 1)));
        g.fillStyle = pat; g.globalAlpha = ca * a * 0.2; g.fillRect(0, 0, W, H);
      }
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    for (const f of this.fish) this.bend(f);
    // shadows on the pond floor, drawn small and stretched so they come out soft
    const sx = this.shx, q = 0.25; sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, this.sh.width, this.sh.height); sx.fillStyle = '#04121a';
    for (const f of this.fish) { const o = (1.15 - f.z) * M * 0.024; this.outline(sx, f, q, o * 0.7, o); sx.fill(); }
    for (const p of this.pads) { sx.beginPath(); sx.arc((p.x + M * 0.02) * q, (p.y + M * 0.026) * q, p.r * q, 0, 6.29); sx.fill(); }
    g.globalAlpha = 0.32 * S.shadow * (night ? 0.4 : 1); g.imageSmoothingQuality = 'high'; g.drawImage(this.sh, 0, 0, W, H); g.globalAlpha = 1;
    // the koi, deepest first
    for (const f of [...this.fish].sort((a, b) => b.z - a.z)) this.drawFish(g, f);
    // rings on the surface
    g.lineWidth = 1.2;
    for (const r of this.ripples) {
      const u = r.age / r.life, R = r.maxR * (0.12 + 0.88 * (1 - (1 - u) * (1 - u))), a = Math.pow(1 - u, 1.6) * r.s;
      g.strokeStyle = rgba(P.line, a * 0.7); g.beginPath(); g.arc(r.x, r.y, R, 0, 6.29); g.stroke();
      g.strokeStyle = rgba(P.deep, a * 0.4); g.beginPath(); g.arc(r.x, r.y, R * 0.84, 0, 6.29); g.stroke();
    }
    // lily pads and flowers
    for (const p of this.pads) {
      g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, p.r, p.rot + p.notch, p.rot + 6.283 - p.notch); g.closePath();
      g.fillStyle = p.tone; g.fill();
      g.strokeStyle = 'rgba(255,255,240,0.18)'; g.lineWidth = 1;
      for (let i = 1; i < 8; i++) { const a = p.rot + p.notch + (i / 8) * (6.283 - 2 * p.notch); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * p.r * 0.85, p.y + Math.sin(a) * p.r * 0.85); g.stroke(); }
      g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, p.r, p.rot + p.notch, p.rot + 6.283 - p.notch); g.closePath();
      g.strokeStyle = 'rgba(22,40,30,0.55)'; g.lineWidth = 1.1; g.stroke();
      if (p.flower) {
        const fr = p.r * 0.55, cx = p.x + Math.cos(p.rot + 3.14) * p.r * 0.2, cy = p.y + Math.sin(p.rot + 3.14) * p.r * 0.2;
        for (const [ring, k, col] of [[0, 1, p.flower], [0.4, 0.62, mixHex(p.flower, '#ffffff', 0.5)]]) {
          g.fillStyle = col; g.strokeStyle = 'rgba(120,60,70,0.35)'; g.lineWidth = 0.8;
          for (let i = 0; i < 8; i++) { const a = p.rot + ring + (i / 8) * 6.283; g.beginPath(); g.ellipse(cx + Math.cos(a) * fr * 0.45 * k, cy + Math.sin(a) * fr * 0.45 * k, fr * 0.5 * k, fr * 0.2 * k, a, 0, 6.29); g.fill(); g.stroke(); }
        }
        g.fillStyle = '#f0c94a'; g.beginPath(); g.arc(cx, cy, fr * 0.14, 0, 6.29); g.fill();
      }
    }
    // beads of water on the pads: a darker rim where the bead bends the light, a pale lens, a bright spark of sky
    const lit = night ? 0.45 : 1;
    for (const p of this.pads) for (const b of p.beads) {
      const a = b.a + p.rot, j = b.shiver * Math.sin(t * 40 + b.a * 9) * 0.6, x = p.x + Math.cos(a) * b.d * p.r + j, y = p.y + Math.sin(a) * b.d * p.r, rb = M * 0.0034 * b.s;
      g.fillStyle = 'rgba(10,30,20,0.28)'; g.beginPath(); g.ellipse(x + rb * 0.5, y + rb * 0.7, rb * 1.05, rb * 0.85, 0, 0, 6.29); g.fill();
      g.fillStyle = rgba(mixHex(p.tone, '#ffffff', 0.38), 0.75); g.beginPath(); g.arc(x, y, rb, 0, 6.29); g.fill();
      g.strokeStyle = rgba(mixHex(p.tone, '#0c2418', 0.55), 0.6); g.lineWidth = Math.max(0.6, rb * 0.28); g.stroke();
      g.fillStyle = `rgba(255,255,255,${(0.9 * lit).toFixed(2)})`; g.beginPath(); g.arc(x - rb * 0.35, y - rb * 0.38, rb * 0.32, 0, 6.29); g.fill();
    }
    // a frog on its pad, legs tucked under
    for (const fr of this.frogs) {
      if (fr.away > 0) continue;
      const s = M * 0.002, p = fr.pad;
      g.save(); g.translate(p.x + Math.cos(p.rot + 3.14) * p.r * 0.25, p.y + Math.sin(p.rot + 3.14) * p.r * 0.25); g.rotate(fr.rot + Math.PI / 2); g.scale(s, s);
      g.fillStyle = '#4f7a32'; g.strokeStyle = 'rgba(20,34,16,0.6)'; g.lineWidth = 0.8;
      for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 5.5, 3.5, 2.6, 5, k * 0.5, 0, 6.29); g.fill(); g.stroke(); g.beginPath(); g.ellipse(k * 4.6, -3.4, 1.4, 3, -k * 0.6, 0, 6.29); g.fill(); g.stroke(); }
      g.fillStyle = '#6b9a3e'; g.beginPath(); g.ellipse(0, 0.5, 4.6, 6.6, 0, 0, 6.29); g.fill(); g.stroke();
      g.fillStyle = '#c4c86a'; g.beginPath(); g.ellipse(0, 1.2, 1.1, 4.4, 0, 0, 6.29); g.fill();   // the stripe down its back
      g.fillStyle = '#e8e2a0'; for (const k of [-1, 1]) { g.beginPath(); g.arc(k * 2.4, -4.6, 1.4, 0, 6.29); g.fill(); g.stroke(); }
      g.restore();
    }
    // petals, leaves and lamps, and the food
    const maple = this.maple || (this.maple = new Path2D(MAPLE)), peepal = this.peepal || (this.peepal = new Path2D(PEEPAL)), palash = this.palash || (this.palash = new Path2D(PALASH));
    for (const d of this.drifters) {
      g.save(); g.translate(d.x, d.y); g.rotate(d.rot); g.scale(d.s, d.s); g.fillStyle = d.c; g.strokeStyle = 'rgba(60,30,30,0.35)'; g.lineWidth = 0.6;
      if (d.kind === 'maple') { g.fill(maple); g.stroke(maple); }
      else if (d.kind === 'peepal') { g.fill(peepal); g.stroke(peepal); g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -5); g.stroke(); }
      else if (d.kind === 'palash') { g.fill(palash); g.stroke(palash); g.fillStyle = '#3b2a1c'; g.beginPath(); g.ellipse(-2.4, -3.2, 1.6, 2, 0.5, 0, 6.29); g.fill(); }
      else if (d.kind === 'leaf') { g.beginPath(); g.ellipse(0, 0, 2.6, 6, 0, 0, 6.29); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 6); g.stroke(); }
      else if (d.kind === 'parijat') {
        g.strokeStyle = 'rgba(120,90,60,0.3)';
        for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.4, 1.3, a, 0, 6.29); g.fill(); g.stroke(); }
        g.fillStyle = '#ee7d1a'; g.beginPath(); g.arc(0, 0, 1.3, 0, 6.29); g.fill();
      }
      else { g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(5, -3, 3.4, 3.6); g.lineTo(0, 2.2); g.lineTo(-3.4, 3.6); g.quadraticCurveTo(-5, -3, 0, -5); g.fill(); g.stroke(); }
      g.restore();
    }
    for (const d of this.diyas) {   // the clay lamp; its flame is lit after the dark comes down
      const rr = M * 0.011;
      g.fillStyle = '#8c4a22'; g.beginPath(); g.ellipse(d.x, d.y, rr * 1.3, rr, 0.3, 0, 6.29); g.fill();
      g.strokeStyle = '#5a2a12'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(d.x, d.y, rr * 0.8, rr * 0.55, 0.3, 0, 6.29); g.fill();
    }
    for (const q of this.pellets) { g.fillStyle = '#9a6a3a'; g.beginPath(); g.arc(q.x, q.y, 2.6, 0, 6.29); g.fill(); g.fillStyle = 'rgba(255,230,190,0.6)'; g.beginPath(); g.arc(q.x - 0.8, q.y - 0.8, 0.9, 0, 6.29); g.fill(); }
    // the light of the hour, the weather, and snow falling onto the water
    if (P.tintA) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = rgba(P.tint, P.tintA * 2.2); g.fillRect(0, 0, W, H); }
    if (S.shade) { g.globalCompositeOperation = 'multiply'; g.fillStyle = S.shade; g.fillRect(0, 0, W, H); }
    if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8392ab'; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'source-over';
    const glow = (night ? 1 : L.time === 'dusk' ? 0.22 : 0) * (L.wx === 'fog' ? 0.75 : 1);
    if (glow) this.glowFish(g, glow);
    if (this.diyas.length) {
      g.globalCompositeOperation = 'lighter';
      for (const d of this.diyas) {
        const fl = 0.8 + 0.2 * Math.sin(t * 9 + d.ph) * Math.sin(t * 5.3 + d.ph * 2), R = M * 0.07 * fl;
        const gr = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, R);
        gr.addColorStop(0, `rgba(255,190,100,${(0.5 * fl).toFixed(3)})`); gr.addColorStop(0.35, 'rgba(255,140,60,0.14)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
        g.fillStyle = gr; g.fillRect(d.x - R, d.y - R, 2 * R, 2 * R);
        g.fillStyle = `rgba(255,236,170,${fl.toFixed(3)})`; g.beginPath(); g.ellipse(d.x + M * 0.004, d.y - M * 0.002, M * 0.0035, M * 0.0062, 0.6 + Math.sin(t * 3 + d.ph) * 0.15, 0, 6.29); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (L.wx === 'fog') { g.fillStyle = 'rgba(222,229,233,0.36)'; g.fillRect(0, 0, W, H); }
    if (S.veil) { g.fillStyle = S.veil; g.fillRect(0, 0, W, H); }
    if ((L.season === 'cool' || L.season === 'winter') && L.time === 'dawn' && L.wx !== 'fog') { g.fillStyle = 'rgba(232,234,236,0.16)'; g.fillRect(0, 0, W, H); }   // a cold morning's mist
    if (this.motes.length) {
      g.fillStyle = night ? 'rgba(120,100,80,0.35)' : 'rgba(176,132,76,0.5)';
      for (const m of this.motes) { g.beginPath(); g.ellipse(m.x, m.y, m.s * 2.2, m.s * 0.7, 0.2, 0, 6.29); g.fill(); }
    }
    for (const fl of this.flakes) {
      const u = fl.age / fl.life; g.fillStyle = `rgba(250,252,255,${(Math.min(1, u * 3) * (1 - u * u) * 0.85).toFixed(3)})`;
      g.beginPath(); g.arc(fl.x, fl.y, fl.s * (1.6 - u * 0.6), 0, 6.29); g.fill();
    }
    // sun glints, the moon on the water, fireflies
    g.globalCompositeOperation = 'lighter';
    if (!night && (L.wx === 'clear' || L.wx === 'cloudy' || L.wx === 'haze')) {
      g.strokeStyle = 'rgba(255,250,235,0.9)'; g.lineWidth = 1;
      for (const s of this.sparkles) {
        const a = Math.max(0, Math.sin(t * 1.7 + s.ph)) ** 6 * (L.wx === 'clear' ? 1 : L.wx === 'haze' ? 0.55 : 0.4);
        if (a < 0.03) continue;
        g.globalAlpha = a; g.beginPath(); g.moveTo(s.x - s.s, s.y); g.lineTo(s.x + s.s, s.y); g.moveTo(s.x, s.y - s.s); g.lineTo(s.x, s.y + s.s); g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (night && (L.wx === 'clear' || L.wx === 'cloudy' || L.wx === 'haze') && (L.moon ?? 1) > 0.04) {
      const mx = W * 0.8, my = H * 0.22, mr = M * 0.032, lit = (L.moon ?? 1) * (L.wx === 'clear' ? 1 : L.wx === 'haze' ? 0.6 : 0.5);
      const glow = g.createRadialGradient(mx, my, 0, mx, my, mr * 4);
      glow.addColorStop(0, `rgba(220,230,250,${(0.35 * lit).toFixed(3)})`); glow.addColorStop(1, 'rgba(220,230,250,0)');
      g.fillStyle = glow; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
      g.fillStyle = `rgba(236,241,250,${(0.7 * lit).toFixed(3)})`;
      g.beginPath(); g.ellipse(mx + Math.sin(t * 0.9) * 1.5, my, mr, mr * 0.96, 0, 0, 6.29); g.fill();
      g.strokeStyle = `rgba(245,248,255,${(0.5 * lit).toFixed(3)})`; g.lineWidth = 1.4;   // the surface breaks it into a few bright lines
      for (let i = -2; i <= 2; i++) { const y = my + mr * 1.4 + i * 5, w = mr * (1.1 - Math.abs(i) * 0.25), o = Math.sin(t * 1.4 + i) * 4; g.beginPath(); g.moveTo(mx - w + o, y); g.lineTo(mx + w + o, y); g.stroke(); }
    }
    for (const fl of this.flies) {
      const on = Math.max(0, Math.sin((t * 6.283) / fl.period + fl.ph)) ** 4;
      if (on < 0.02) continue;
      const gr = g.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, 9);
      gr.addColorStop(0, `rgba(226,247,140,${(0.9 * on).toFixed(3)})`); gr.addColorStop(1, 'rgba(200,236,110,0)');
      g.fillStyle = gr; g.fillRect(fl.x - 9, fl.y - 9, 18, 18);
    }
    g.globalCompositeOperation = 'source-over';
    // the rain: each landing a bright point and a crown of spray thrown out and falling back; the falling strokes over all
    if (this.splashes.length) {
      const col = night ? '200,214,236' : '240,246,250';
      for (const sp of this.splashes) {
        const u = sp.age / sp.life, a = (1 - u) * (night ? 0.55 : 0.85);
        g.fillStyle = `rgba(${col},${(a * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(sp.x, sp.y, 1.6 + u * 1.5, 0, 6.29); g.fill();
        g.fillStyle = `rgba(${col},${a.toFixed(3)})`;
        for (let i = 0; i < sp.n; i++) { const an = sp.rot + (i / sp.n) * 6.283, d = sp.sp * Math.sin(u * Math.PI * 0.9) + sp.sp * u * 0.4, h = sp.sp * 0.6 * Math.sin(u * Math.PI); g.beginPath(); g.arc(sp.x + Math.cos(an) * d, sp.y + Math.sin(an) * d * 0.8 - h, 1.1, 0, 6.29); g.fill(); }
      }
    }
    if (this.streaks.length) {
      const slant = L.wx === 'storm' ? 0.28 : 0.18; g.lineCap = 'round'; g.lineWidth = 1;
      g.strokeStyle = night ? 'rgb(190,204,230)' : 'rgb(236,242,246)';
      for (const st of this.streaks) { g.globalAlpha = st.a * (night ? 0.7 : 1); g.beginPath(); g.moveTo(st.x, st.y); g.lineTo(st.x - st.len * slant, st.y - st.len); g.stroke(); }
      g.globalAlpha = 1;
    }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,242,255,${(this.flashV * 0.45).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  }

  // the koi lit from within at night: each body and the way it came, drawn small and stretched twice for a soft halo,
  // then the fish themselves brought back up out of the dark
  glowFish(g, k) {
    const x = this.glx, q = this.gl.width / this.W, W = this.W, H = this.H;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.gl.width, this.gl.height); x.setTransform(q, 0, 0, q, 0, 0); x.lineCap = 'round';
    for (const f of this.fish) {
      const deep = 1 - f.z * 0.6, tr = f.trail, n = tr.length / 2;
      x.strokeStyle = f.glow;
      for (let i = 1; i < n; i++) {
        const u = i / n; x.globalAlpha = u ** 1.5 * 0.8 * deep; x.lineWidth = f.L * 0.09 * (0.25 + 0.75 * u);
        x.beginPath(); x.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); x.lineTo(tr[i * 2], tr[i * 2 + 1]); x.stroke();
      }
      x.globalAlpha = 0.95 * deep; x.fillStyle = f.glow; this.outline(x, f); x.fill(); this.tail(x, f); x.fill();
    }
    x.globalAlpha = 1;
    const y = this.gl2x; y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, this.gl2.width, this.gl2.height); y.imageSmoothingQuality = 'high'; y.drawImage(this.gl, 0, 0, this.gl2.width, this.gl2.height);
    for (const f of [...this.fish].sort((a, b) => b.z - a.z)) this.drawFish(g, f, 0.6 * k);   // the bodies, lit
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high';
    const pulse = 0.9 + 0.1 * Math.sin(this.t * 0.8);
    g.globalAlpha = 0.95 * k * pulse; g.drawImage(this.gl2, 0, 0, W, H);
    g.globalAlpha = 0.5 * k * pulse; g.drawImage(this.gl, 0, 0, W, H);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.pellets.length || this.t - this.pointer.lastMove < 4 || this.flashV > 0.02;
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;   // 60 fps while you feed them or play, 30 while they just swim
      this.last = now;
      this.slow = dt > (busy ? 1 / 40 : 1 / 22) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the koi mid-swim, a few rings if it is raining. */
  renderStill() {
    for (let i = 0; i < 90; i++) this.step(1 / 30);
    this.ripples = this.ripples.filter(q => q.age < q.life * 0.7);
    this.render();
  }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
