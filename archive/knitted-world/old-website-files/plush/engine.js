// Plush meadow: a picture made of felt. Three hills of felt lie one over another under a felt sky, edged in blanket
// stitch and quilted along their tops; lollipop trees and felt flowers with button middles grow on them, and the
// season dresses them (blossom, apples, autumn crowns and toadstools, snow, marigolds, puddles with a paper boat in
// the monsoon). The sun hangs on a thread, lower at dawn and dusk; at night the moon and stars hang there instead.
// Clouds hang beside it, more and greyer with the weather, and swing when the wind gets up or when you flick them.
// Rain falls as felt drops, snow as pom-poms, petals and leaves drift down in their seasons, fog is a veil of tulle.
//
// Four stuffed toys sit on the near hill, soft as cotton, with no seams: a teddy bear, a bunny, an elephant and a
// chick. They breathe, blink, turn their heads and eyes to follow the pointer (or each other, when you are away), and
// now and then one waves or the chick hops. Squeeze one (click it) and it squashes, squeaks and puffs out a heart. At
// night they sleep, heads nodding, a Z drifting up now and then; a squeeze wakes one for a moment. Thunder startles
// them. The bunny holds an umbrella in the rain; in the cold months they wear scarves.
//
// Drawn on a plain 2D canvas. The sky, hills, trees and flowers are painted once per size, season, hour and weather;
// the toys, the hanging things and their threads are painted once into small pictures and moved each frame.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const lum = h => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the hour: the sky's felt top and bottom, and a tint over everything else
const HOUR = {
  dawn: { sky: ['#f2bfa9', '#f9dfc8'], tint: ['#f0a184', 0.14] },
  day: { sky: ['#9fcbe6', '#d2eaf4'], tint: null },
  dusk: { sky: ['#e39a80', '#f1c9a2'], tint: ['#d9724c', 0.2] },
  night: { sky: ['#18213e', '#2b385e'], tint: ['#17203d', 0.55] },
};
// the season: the hills far to near, the trees' crowns, the flowers, and what else it brings
const SEASON = {
  summer: { hills: ['#b6d78c', '#8cc16a', '#6ca655'], crowns: ['#5d9c45', '#77b055'], flowers: ['#fdfbf4', '#f6cf47', '#f29ab4'], fruit: '#d8403a' },
  winter: { hills: ['#eef2f3', '#e1e8eb', '#d4dee3'], crowns: ['#5c8c5c', '#6f9a66'], flowers: ['#d8343c'], snow: true },
  plum: { hills: ['#c8dc98', '#a6cb7b', '#86b765'], crowns: ['#f3c3d1', '#f9dde5'], flowers: ['#fbe2e8', '#f3c3d1', '#f6cf47'], bloom: '#fdf6f8', petals: '#f9d4de' },
  sakura: { hills: ['#c3dc95', '#9fca75', '#7fb561'], crowns: ['#f4b8cb', '#f9d3de'], flowers: ['#f4b8cb', '#fdfbf4', '#b49ce0'], bloom: '#fdf3f6', petals: '#f7c3d2' },
  autumn: { hills: ['#d8c489', '#c3ac69', '#a7914e'], crowns: ['#df7838', '#d0522c', '#e8a43e'], flowers: ['#df7838', '#c8463a', '#e8a43e'], leaves: ['#df7838', '#d0522c', '#e8a43e', '#b8441f'], mushrooms: true },
  cool: { hills: ['#c8d6a1', '#a8c382', '#8bad67'], crowns: ['#6e9d51', '#85af63'], flowers: ['#f0a12a', '#f6c849', '#e5712a'], scarves: true },
  spring: { hills: ['#d1d88d', '#b4c86d', '#96b359'], crowns: ['#e4602d', '#ee8939'], flowers: ['#f5d23b', '#e4602d'], fruit: '#f5d23b', petals: '#ee7a34' },
  hot: { hills: ['#e3cf8d', '#d3b86b', '#bea054'], crowns: ['#f1c02d', '#f4d049'], flowers: ['#f1c02d', '#e9a23a'], bloom: '#f6d653' },
  monsoon: { hills: ['#9bce79', '#73b459', '#539944'], crowns: ['#3e8939', '#56a045'], flowers: ['#ea5b9d', '#fdfbf4', '#8fb8f0'], puddles: true },
  postmonsoon: { hills: ['#b1d585', '#8bc165', '#6baa51'], crowns: ['#4e9340', '#69a84d'], flowers: ['#fbf8f2', '#ef891e', '#f6cf47'], fruit: '#ef891e' },
};
SEASON.winter.scarves = true; SEASON.plum.scarves = true;
// the weather: the clouds' felt, how many hang, and what falls
const SKYWX = {
  clear: { cloud: '#fbf8f2', clouds: 2 }, cloudy: { cloud: '#f2f0ec', clouds: 4, dim: 0.06 }, fog: { cloud: '#eef0f0', clouds: 3, tulle: true, dim: 0.08 },
  rain: { cloud: '#c9cfd8', clouds: 4, rain: 34, dim: 0.12, wind: 0.4 }, storm: { cloud: '#8e97a6', clouds: 4, rain: 60, bolt: true, dim: 0.22, wind: 1 },
  snow: { cloud: '#f4f6f8', clouds: 3, snow: 70, dim: 0.06 }, haze: { cloud: '#f3ebdc', clouds: 2, veil: 'rgba(240,222,186,0.2)' },
  dust: { cloud: '#e6d3b4', clouds: 2, veil: 'rgba(214,174,118,0.26)', fluff: 40, wind: 0.6 },
};
// the toys: fur, the lighter felt of muzzle, paws and ears, a darker thread, the nose, and how tall each stands
const TOYS = {
  elephant: { fur: '#a2b6ca', light: '#f4e6d1', dark: '#5d7289', nose: '#5d7289', h: 0.88, at: 0.13 },
  bear: { fur: '#b37b47', light: '#ecd0a7', dark: '#62402a', nose: '#3a2416', h: 1, at: 0.3 },
  bunny: { fur: '#f2e8dc', light: '#f4b6c3', dark: '#b08c88', nose: '#e88a9c', h: 1.04, at: 0.71 },
  chick: { fur: '#f6d24a', light: '#fae58b', dark: '#c09316', nose: '#ef8a2a', h: 0.42, at: 0.86 },
};
const ORDER = ['elephant', 'bear', 'bunny', 'chick'];

/* ---------- shapes, as point lists ---------- */
const ellipsePts = (cx, cy, rx, ry, rot = 0, n = 56, wob = 0, seed = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * TAU, w = 1 + wob * (Math.sin(a * 3 + seed) * 0.6 + Math.sin(a * 5 + seed * 2.3) * 0.4), x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
  return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
});
const pathOf = (pts, closed = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (closed) p.closePath(); return p; };
const area = pts => pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0) / 2;
// the same outline moved in by d (or out, for negative d), along each corner's normal
function inset(pts, d, closed = true) {
  const n = pts.length, sgn = closed ? (area(pts) > 0 ? 1 : -1) : 1;
  return pts.map((p, i) => {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    return [p[0] - ty * d * sgn, p[1] + tx * d * sgn];
  });
}
function heartPts(cx, cy, s) { return Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TAU, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); return [cx + (x / 17) * s, cy + (y / 17) * s]; }); }
function starPts(cx, cy, r, n = 5) {
  const out = [];
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * TAU, rr = i % 2 ? r * 0.48 : r; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  return roundCorners(out, 0.32);
}
// softens a polygon's corners with a curve through each corner's neighbours, for felt cut with scissors
function roundCorners(pts, k = 0.3, steps = 5) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const s = [p[0] + (a[0] - p[0]) * k, p[1] + (a[1] - p[1]) * k], e = [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k];
    for (let j = 0; j <= steps; j++) { const u = j / steps, v = 1 - u; out.push([v * v * s[0] + 2 * v * u * p[0] + u * u * e[0], v * v * s[1] + 2 * v * u * p[1] + u * u * e[1]]); }
  }
  return out;
}
function cloudPts(cx, cy, w) {   // bumps along the top, a flat-ish bottom
  const bumps = [[-0.6, 0.06, 0.34], [-0.25, -0.18, 0.44], [0.2, -0.12, 0.42], [0.58, 0.06, 0.3]], out = [];
  for (let i = 0; i <= 60; i++) {
    const x = -0.92 + (i / 60) * 1.84; let y = 0.24;
    for (const [bx, by, br] of bumps) if (Math.abs(x - bx) < br) y = Math.min(y, by - Math.sqrt(br * br - (x - bx) ** 2));
    out.push([cx + x * w, cy + y * w]);
  }
  for (let i = 1; i < 20; i++) { const u = i / 20, x = 0.92 - u * 1.84; out.push([cx + x * w, cy + (0.24 + 0.05 * Math.sin(u * Math.PI)) * w]); }
  return out;
}
function dropPts(cx, cy, r) { return Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TAU, x = Math.sin(t) * (1 - Math.cos(t)) * 0.62, y = -Math.cos(t); return [cx + x * r, cy + y * r * 1.15]; }); }
function crescentPts(cx, cy, r) {
  const out = [];
  for (let i = 0; i <= 40; i++) { const a = -Math.PI * 0.62 + (i / 40) * Math.PI * 1.24 + Math.PI; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  for (let i = 0; i <= 40; i++) { const a = Math.PI * 0.6 - (i / 40) * Math.PI * 1.2 + Math.PI, rr = r * 0.82; out.push([cx + r * 0.46 + Math.cos(a) * rr, cy - r * 0.08 + Math.sin(a) * rr]); }
  return out;
}

/* ---------- textures ---------- */
// felt: matted fibres, light and dark, on nothing, laid over a colour so any colour becomes felt
function grainTile(k, seed) {
  const S = Math.round(140 * k), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rngOf(seed), n = Math.round((S * S) / 22);
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, a = r() * TAU, l = (2 + r() * 5) * k, light = r() < 0.5;
    g.strokeStyle = light ? `rgba(255,255,255,${(0.06 + r() * 0.1).toFixed(3)})` : `rgba(40,24,10,${(0.05 + r() * 0.08).toFixed(3)})`;
    g.lineWidth = 0.55 * k;
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      if (x + ox < -l || x + ox > S + l || y + oy < -l || y + oy > S + l) continue;
      g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a + 0.8) * l * 0.6, y + oy + Math.sin(a + 0.8) * l * 0.6, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke();
    }
  }
  return c;
}
// cotton: soft clouds of light and shade with fine curling fibres over them, laid over a colour
function cottonTile(k, seed) {
  const S = Math.round(120 * k), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rngOf(seed), wrap = [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S], [S, S], [-S, -S], [S, -S], [-S, S]];
  for (let i = 0; i < 110; i++) {
    const x = r() * S, y = r() * S, rad = (3 + r() * 9) * k, light = r() < 0.55, a = 0.05 + r() * 0.08;
    for (const [ox, oy] of wrap) {
      if (x + ox < -rad || x + ox > S + rad || y + oy < -rad || y + oy > S + rad) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, light ? `rgba(255,255,255,${a})` : `rgba(70,46,24,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  g.lineCap = 'round';
  for (let i = 0, n = Math.round((S * S) / 8); i < n; i++) {
    const x = r() * S, y = r() * S, rad = (0.8 + r() * 1.8) * k, a0 = r() * TAU, sweep = 1 + r() * 2.2, light = r() < 0.6;
    g.strokeStyle = light ? `rgba(255,255,255,${(0.12 + r() * 0.16).toFixed(3)})` : `rgba(70,46,24,${(0.06 + r() * 0.08).toFixed(3)})`; g.lineWidth = 0.5 * k;
    for (const [ox, oy] of wrap) {
      if (x + ox < -4 * k || x + ox > S + 4 * k || y + oy < -4 * k || y + oy > S + 4 * k) continue;
      g.beginPath(); g.arc(x + ox, y + oy, rad, a0, a0 + sweep); g.stroke();
    }
  }
  return c;
}
// tulle for the fog: a fine net
function tulleTile(k) {
  const S = Math.round(24 * k), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.7 * k;
  const h = S / 2;
  g.beginPath(); g.moveTo(0, h); g.lineTo(h / 2, 0); g.lineTo(h * 1.5, 0); g.lineTo(S, h); g.lineTo(h * 1.5, S); g.lineTo(h / 2, S); g.closePath(); g.moveTo(0, h); g.lineTo(-h, h); g.moveTo(S, h); g.lineTo(S + h, h); g.stroke();
  return c;
}

export class PlushMeadow {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.back = document.createElement('canvas');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.t = 0; this.flashV = 0; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0;
    this.r = rngOf((Date.now() & 0xffff) + 9);
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99 };
    this.toys = []; this.hang = []; this.fall = []; this.splashes = []; this.hearts = []; this.zs = []; this.flies = []; this.wind = 0; this.gust = 0;
    this.onMove = e => { const r = canvas.getBoundingClientRect(); Object.assign(this.pointer, { x: e.clientX - r.left, y: e.clientY - r.top, on: true, lastMove: this.t }); };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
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
    this.back.width = cw; this.back.height = ch;
    const fresh = this.W !== w || this.H !== h;
    this.W = w; this.H = h; this.M = Math.min(w, h); this.k = k;
    this.grain = grainTile(k, 3); this.fur = cottonTile(k, 5); this.tulle = tulleTile(k);
    this.compose(fresh || !this.toys.length); this.paint();
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const before = [this.look.time, this.look.wx, this.look.season].join();
    Object.assign(this.look, look);
    if ([this.look.time, this.look.wx, this.look.season].join() !== before) { this.compose(false); this.paint(); }
    if (!this.raf) this.render();
  }

  /* ---------- layout ---------- */

  // where the hills run, where the trees, flowers and toys stand, and what hangs from the top
  compose(fresh) {
    const W = this.W, H = this.H, M = this.M, { season, wx, time } = this.look, S = SEASON[season] || SEASON.summer, X = SKYWX[wx] || SKYWX.clear, r = rngOf(Math.round(W * 3 + H * 7) + 5);
    // the hills' top edges, far to near
    const ph = [r() * TAU, r() * TAU, r() * TAU, r() * TAU, r() * TAU, r() * TAU];
    this.hills = [[0.6, 0.045, 1.3, 2.7], [0.69, 0.035, 1.7, 3.4], [0.795, 0.022, 1.1, 2.9]].map(([y0, amp, f1, f2], i) => {
      const top = [];
      for (let x = -20; x <= W + 20; x += 8) top.push([x, H * (y0 + amp * (Math.sin((x / W) * f1 * TAU + ph[i]) * 0.65 + Math.sin((x / W) * f2 * TAU + ph[i + 3]) * 0.35))]);
      return top;
    });
    const near = this.hills[2];
    this.groundAt = x => { const i = clamp(Math.round((x + 20) / 8), 0, near.length - 1); return near[i][1]; };
    // the toys, on the near hill
    if (fresh) {
      const unit = clamp(M * 0.0021, 0.95, 2.2);   // px per toy unit: a bear is a hundred units tall
      this.toys = ORDER.map(kind => {
        const T = TOYS[kind], x = W * (T.at + (r() - 0.5) * 0.02);
        return { kind, x, y: 0, u: unit * (kind === 'chick' ? 1 : 1) * (W < 700 ? 0.8 : 1), ph: r() * TAU, gx: 0, gy: 0, lx: 0, ly: 0, tilt: 0, sq: 0, sqv: 0, blink: 0, nextBlink: 1 + r() * 4, wave: -1, hop: 0, hopv: 0, nextHop: 3 + r() * 5, wake: 0, wide: 0, idleAt: 0, idle: null };
      });
      this.nextWave = 8 + r() * 10;
    }
    for (const toy of this.toys) toy.y = this.groundAt(toy.x) + H * 0.035 * (toy.kind === 'chick' ? 0.55 : 1);
    // trees on the middle hill, clear of the search box
    const mid = this.hills[1], midAt = x => mid[clamp(Math.round((x + 20) / 8), 0, mid.length - 1)][1];
    this.trees = [0.04, 0.2, 0.79, 0.95].map((f, i) => { const x = W * (f + (r() - 0.5) * 0.03), hgt = M * (0.12 + r() * 0.06); return { x, y: midAt(x) + 8, h: hgt, r: hgt * (0.36 + r() * 0.08), seed: r() * 100, c: i % S.crowns.length }; });
    // flowers along the near hill and on the middle one, away from the toys and the row of controls
    this.flowers = [];
    const nf = { winter: 6, plum: 26, sakura: 30, summer: 34, autumn: 16, cool: 24, spring: 28, hot: 18, monsoon: 24, postmonsoon: 28 }[season] || 20;
    for (let i = 0, tries = 0; i < nf && tries < nf * 20; tries++) {
      const onNear = r() < 0.72, x = r() * W, top = onNear ? this.groundAt(x) : midAt(x), y = top + (onNear ? 10 + r() * H * 0.07 : 6 + r() * H * 0.04);
      if (this.toys.some(t => Math.abs(t.x - x) < 46 * t.u * TOYS[t.kind].h && y < t.y + 10)) continue;
      if (y > H * 0.86 && x > W * 0.3 && x < W * 0.7) continue;
      if (!onNear && y > this.groundAt(x) - 4) continue;
      this.flowers.push({ x, y, s: M * (0.008 + r() * 0.006) * (onNear ? 1 : 0.75), c: S.flowers[Math.floor(r() * S.flowers.length)], stem: (onNear ? 9 : 6) + r() * 6, seed: r() * 100 }); i++;
    }
    this.flowers.sort((a, b) => a.y - b.y);
    // toadstools, puddles, fallen leaves
    this.mushrooms = S.mushrooms ? [0.06, 0.45, 0.6, 0.97].map(f => { const x = W * (f + (r() - 0.5) * 0.03); return { x, y: this.groundAt(x) + 14 + r() * 20, s: M * (0.016 + r() * 0.008) }; }) : [];
    this.puddles = S.puddles || wx === 'rain' || wx === 'storm' ? [[0.2, 1.2], [0.54, 0.8], [0.93, 1]].map(([f, sz]) => { const x = W * f; return { x, y: this.groundAt(x) + H * 0.06, rx: M * 0.06 * sz, ry: M * 0.014 * sz, boat: f === 0.54 && S.puddles }; }) : [];
    this.leaves = S.leaves ? Array.from({ length: 22 }, () => { const x = r() * W; return { x, y: this.groundAt(x) + 8 + r() * H * 0.12, rot: r() * TAU, s: M * (0.008 + r() * 0.005), c: S.leaves[Math.floor(r() * S.leaves.length)] }; }) : [];
    // what hangs from the top: the sun or the moon and stars, the clouds, a bolt in a storm
    const night = time === 'night', old = this.hang;
    const hidden = !night && (wx === 'rain' || wx === 'storm');   // the sun is behind the rain clouds
    const hang = [{ kind: night ? 'moon' : hidden ? 'cloud' : 'sun', x: W * 0.84, size: M * (hidden ? 0.07 : season === 'hot' ? 0.068 : 0.058), len: 0 }];
    const clouds = [[0.12, 0.17, 0.075], [0.66, 0.08, 0.05], [0.36, 0.05, 0.042], [0.94, 0.42, 0.045]].slice(0, X.clouds);
    for (const [f, l, s] of clouds) hang.push({ kind: 'cloud', x: W * f, len: H * l, size: M * s });
    if (X.bolt) hang.push({ kind: 'bolt', x: W * 0.2, len: H * 0.3, size: M * 0.04 });
    if (night) for (const [f, l] of [[0.05, 0.3], [0.27, 0.1], [0.58, 0.05], [0.71, 0.16], [0.98, 0.12]]) hang.push({ kind: 'star', x: W * f, len: H * l, size: M * (0.016 + r() * 0.008) });
    hang.forEach((h, i) => { const o = old.find(q => q.kind === h.kind && Math.abs(q.x - h.x) < 2); Object.assign(h, { ang: o?.ang ?? (r() - 0.5) * 0.06, av: o?.av ?? 0, ph: r() * TAU, i }); });
    this.hang = hang;
    this.sunLen();
    // what falls
    const n = X.rain || X.snow || 0;
    this.fall = Array.from({ length: n }, () => this.faller(X.rain ? 'drop' : 'pom', true));
    if (S.petals && (wx === 'clear' || wx === 'cloudy' || wx === 'haze')) for (let i = 0; i < 12; i++) this.fall.push(this.faller('petal', true));
    if (S.leaves && wx !== 'snow') for (let i = 0; i < 8; i++) this.fall.push(this.faller('leaf', true));
    if (X.fluff) for (let i = 0; i < X.fluff; i++) this.fall.push(this.faller('fluff', true));
    this.flies = night && (season === 'summer' || season === 'hot' || season === 'monsoon' || season === 'postmonsoon') && (wx === 'clear' || wx === 'cloudy') ? Array.from({ length: 14 }, () => ({ x: r() * W, y: H * (0.55 + r() * 0.3), vx: 0, vy: 0, ph: r() * TAU, period: 2.5 + r() * 2.5 })) : [];
    this.tulles = X.tulle ? [0.58, 0.7, 0.82].map((f, i) => ({ y: H * f, h: H * (0.09 + i * 0.02), v: 6 + i * 3, x: r() * W })) : [];
  }
  // the sun hangs lower at dawn and dusk, and climbs its thread through the morning
  sunLen() {
    const { time, u = 0.5 } = this.look, H = this.H, h = this.hang?.[0];
    if (!h) return;
    h.len = h.kind === 'cloud' ? H * 0.12 : H * (time === 'dawn' ? 0.34 - 0.1 * u : time === 'dusk' ? 0.24 + 0.1 * u : time === 'night' ? 0.2 : 0.17 + 0.03 * Math.abs(u - 0.5));
  }
  faller(kind, anywhere) {
    const r = this.r, W = this.W, H = this.H;
    const f = { kind, x: r() * W, y: anywhere ? r() * H : -20 - r() * 60, ph: r() * TAU, rot: r() * TAU, spin: (r() - 0.5) * 2 };
    f.v = { drop: 230 + r() * 90, pom: 34 + r() * 30, petal: 26 + r() * 18, leaf: 34 + r() * 20, fluff: 10 + r() * 10 }[kind];
    f.s = this.M * { drop: 0.009 + r() * 0.004, pom: 0.005 + r() * 0.005, petal: 0.007 + r() * 0.003, leaf: 0.009 + r() * 0.004, fluff: 0.003 + r() * 0.003 }[kind];
    f.c = kind === 'leaf' ? (SEASON[this.look.season]?.leaves || ['#df7838'])[Math.floor(r() * 4) % 4] : kind === 'petal' ? SEASON[this.look.season]?.petals || '#f7c3d2' : null;
    return f;
  }

  /* ---------- painting ---------- */

  // a colour as the hour lights it
  lit(col) { const T = (HOUR[this.look.time] || HOUR.day).tint; return T ? mixHex(col, T[0], T[1]) : col; }
  pat(tile) { const p = this.g.createPattern(tile, 'repeat'); try { p.setTransform(new DOMMatrix().scaleSelf(1 / this.k)); } catch { /* old browsers: device-size tiles */ } return p; }
  // one piece of felt: its shadow on what lies under it, the felt, its edge rolling away from the light, and a
  // running stitch round it in a thread that shows against it
  piece(g, pts, col, { shadow = 1, stitch = 6, thread, dash = [4, 3.2], grain = this.grainP, blur = 7, roll = 1 } = {}) {
    const k = this.k, path = pathOf(pts);
    if (shadow) { g.save(); g.shadowColor = `rgba(40,26,12,${0.32 * shadow})`; g.shadowBlur = blur * k; g.shadowOffsetX = 1.5 * k * shadow; g.shadowOffsetY = 3 * k * shadow; g.fillStyle = col; g.fill(path); g.restore(); }
    g.fillStyle = col; g.fill(path);
    if (grain) { g.fillStyle = grain; g.fill(path); }
    if (roll) this.roll(g, path, roll);
    if (stitch) this.stitch(g, inset(pts, stitch), thread || threadFor(col), dash, true);
    return path;
  }
  // the edge of a piece, a little rounded: darker along its lower right, catching light along its upper left. Bands
  // round the edge, shifted toward the light and clipped to the piece, so the far side's band reaches further in;
  // drawn with plain strokes (no shadows inside a clip, which some GPU canvases drop)
  roll(g, path, depth = 1, blur = 6) {
    g.save(); g.clip(path); g.lineJoin = 'round';
    for (const [w, a] of [[blur * 1.6, 0.07], [blur, 0.08], [blur * 0.5, 0.09]]) {
      g.lineWidth = w;
      g.save(); g.translate(-1.6, -2.4); g.strokeStyle = `rgba(30,18,8,${(a * depth).toFixed(3)})`; g.stroke(path); g.restore();
      g.save(); g.translate(1.4, 2); g.strokeStyle = `rgba(255,252,240,${(a * 1.1 * depth).toFixed(3)})`; g.stroke(path); g.restore();
    }
    g.restore();
  }
  stitch(g, pts, col, dash = [4, 3.2], closed = false, w = 1.4) {
    const k = this.k;
    g.save(); g.setLineDash(dash); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = col;
    g.shadowColor = 'rgba(20,10,0,0.35)'; g.shadowBlur = 0.8 * k; g.shadowOffsetX = 0.4 * k; g.shadowOffsetY = 0.7 * k;
    g.stroke(pathOf(pts, closed)); g.restore();
  }
  // blanket stitch along an edge: a line just inside it, and a short stitch over the edge every few px
  blanket(g, top, col) {
    const k = this.k, inner = inset(top, 5, false);
    g.save(); g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = 1.3; g.shadowColor = 'rgba(20,10,0,0.3)'; g.shadowBlur = 0.8 * k; g.shadowOffsetY = 0.7 * k;
    g.beginPath(); inner.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let i = 0; i < top.length; i++) { const [x, y] = top[i], [ix, iy] = inner[i]; g.moveTo(ix, iy); g.lineTo(x + (x - ix) * 0.15, y + (y - iy) * 0.15); }
    g.stroke(); g.restore();
  }

  paint() {
    const W = this.W, H = this.H, M = this.M, k = this.k, { season, wx, time } = this.look, S = SEASON[season] || SEASON.summer, X = SKYWX[wx] || SKYWX.clear, hour = HOUR[time] || HOUR.day, r = rngOf(Math.round(W + H * 3) + 17);
    const g = this.g = this.back.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    this.grainP = this.pat(this.grain); this.furP = this.pat(this.fur);
    this.puffs = {};
    // the sky: felt shading from its top to the hills, dimmer under heavy cloud
    const sky = g.createLinearGradient(0, 0, 0, H * 0.7), dim = c => (X.dim ? mixHex(c, '#7d8696', X.dim) : c);
    sky.addColorStop(0, dim(hour.sky[0])); sky.addColorStop(1, dim(hour.sky[1]));
    g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = this.grainP; g.fillRect(0, 0, W, H);
    if (time === 'night') { g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H * 0.6; g.beginPath(); g.arc(x, y, 0.6 + r() * 0.8, 0, TAU); g.fill(); } }   // little French knots for distant stars
    // the hills, far to near: felt, quilted along the top, blanket stitched along the edge
    this.hills.forEach((top, i) => {
      if (i === 1) this.paintTrees(g, S, M);   // the trees stand on the middle hill, in front of the far one
      const col = this.lit(S.hills[i]), pts = [...top, [W + 20, H + 20], [-20, H + 20]];
      this.piece(g, pts, col, { stitch: 0, shadow: 1.2, blur: 12 });
      const th = threadFor(col);
      this.blanket(g, top, th);
      for (const d of i === 2 ? [22, 46] : [20]) this.stitch(g, inset(top, d, false).filter((_, j) => j % 1 === 0), mixHex(col, lum(col) > 0.6 ? '#000000' : '#ffffff', 0.22), [5, 4], false, 1.1);
    });
    // the near hill's things: puddles with a paper boat, fallen leaves, toadstools, then the flowers
    for (const p of this.puddles) {
      this.piece(g, ellipsePts(p.x, p.y, p.rx, p.ry, 0, 48, 0.05, p.x), this.lit('#8fbde0'), { stitch: 3, thread: '#f4f8fb', shadow: 0.4, roll: 0.8 });
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(p.x - p.rx * 0.3, p.y - p.ry * 0.25, p.rx * 0.32, p.ry * 0.22, 0, 0, TAU); g.fill();
      if (p.boat) {   // a paper boat, folded from a page of an old exercise book
        const b = p.rx * 0.32, bx = p.x + p.rx * 0.15, by = p.y;
        this.piece(g, [[bx - b, by - b * 0.32], [bx + b, by - b * 0.32], [bx + b * 0.62, by + b * 0.1], [bx - b * 0.62, by + b * 0.1]], this.lit('#fbfaf6'), { stitch: 0, shadow: 0.5, blur: 3, grain: null });
        this.piece(g, [[bx - b * 0.5, by - b * 0.32], [bx, by - b * 0.95], [bx + b * 0.5, by - b * 0.32]], this.lit('#f1efe8'), { stitch: 0, shadow: 0.4, blur: 2, grain: null });
        g.strokeStyle = 'rgba(120,150,200,0.45)'; g.lineWidth = 0.6; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(bx - b * 0.8, by - b * 0.32 + i * b * 0.13); g.lineTo(bx + b * 0.8, by - b * 0.32 + i * b * 0.13); g.stroke(); }
      }
    }
    for (const l of this.leaves) { g.save(); g.translate(l.x, l.y); g.rotate(l.rot); this.piece(g, leafPts(0, 0, l.s), this.lit(l.c), { stitch: 0, shadow: 0.5, blur: 3 }); g.strokeStyle = 'rgba(80,40,10,0.5)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(-l.s, 0); g.lineTo(l.s, 0); g.stroke(); g.restore(); }
    for (const m of this.mushrooms) {
      this.piece(g, roundCorners([[m.x - m.s * 0.28, m.y], [m.x - m.s * 0.22, m.y - m.s * 0.7], [m.x + m.s * 0.22, m.y - m.s * 0.7], [m.x + m.s * 0.28, m.y]], 0.3), this.lit('#f4ead6'), { stitch: 0, shadow: 0.6 });
      const cap = [...ellipsePts(m.x, m.y - m.s * 0.7, m.s * 0.75, m.s * 0.6, 0, 48).slice(24), [m.x + m.s * 0.75, m.y - m.s * 0.62], [m.x - m.s * 0.75, m.y - m.s * 0.62]];
      this.piece(g, cap, this.lit('#d8403a'), { stitch: 3 });
      for (const [dx, dy] of [[-0.35, -0.92], [0.1, -1.08], [0.42, -0.85], [-0.05, -0.8]]) { g.fillStyle = this.lit('#fbf6ec'); g.beginPath(); g.arc(m.x + dx * m.s, m.y + dy * m.s, m.s * 0.1, 0, TAU); g.fill(); }
    }
    for (const f of this.flowers) this.flower(g, f);
    // snow on the hills in winter: drifts of white felt along the hill tops
    if (S.snow) this.hills.forEach(top => { g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < top.length; i += 3) { const [x, y] = top[i]; g.beginPath(); g.arc(x, y + 3, 1 + r() * 1.5, 0, TAU); g.fill(); } });
    // the toys and the hanging things, painted once into pictures of their own
    this.sprites = {};
    for (const toy of this.toys) this.sprites[toy.kind] = this.toySprites(toy.kind, toy.u);
    this.hangSprites = {};
    for (const h of this.hang) this.hangSprites[h.kind + h.i] = this.hangSprite(h);
    this.heartS = this.mk(24, 24, 12, 12, 1, g2 => this.piece(g2, heartPts(0, 0, 9), this.lit('#ef5a7a'), { stitch: 2.2, thread: '#fde3ea', shadow: 0.6, blur: 3 }));
    this.dropS = this.mk(20, 26, 10, 14, 1, g2 => this.piece(g2, dropPts(0, 0, 8), this.lit('#7fb2e0'), { stitch: 2, thread: '#eef6fd', shadow: 0.5, blur: 3 }));
    this.pomS = this.mk(20, 20, 10, 10, 1, g2 => { const gr = g2.createRadialGradient(-2, -2, 0, 0, 0, 8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e4ecf2'); g2.fillStyle = gr; g2.beginPath(); g2.arc(0, 0, 7.5, 0, TAU); g2.fill(); g2.fillStyle = this.furP; g2.fill(); this.fibres(g2, ellipsePts(0, 0, 7.5, 7.5, 0, 40), '#ffffff', 0.7); });
    this.umbrellaS = this.toys.some(t => t.kind === 'bunny') && (wx === 'rain' || wx === 'storm') ? this.umbrella(this.toys.find(t => t.kind === 'bunny').u) : null;
  }

  // lollipop trees: a felt trunk and a round crown, dressed for the season
  paintTrees(g, S, M) {
    for (const tr of this.trees) {
      const crown = this.lit(S.crowns[tr.c]), trunk = this.lit('#8a5a36'), cx = tr.x, cy = tr.y - tr.h;
      this.piece(g, roundCorners([[cx - tr.r * 0.13, tr.y + 6], [cx - tr.r * 0.11, cy + tr.r * 0.4], [cx + tr.r * 0.11, cy + tr.r * 0.4], [cx + tr.r * 0.13, tr.y + 6]], 0.25), trunk, { stitch: 2.4, dash: [3, 2.6] });
      const pts = ellipsePts(cx, cy, tr.r, tr.r * 0.94, 0, 64, 0.035, tr.seed);
      this.piece(g, pts, crown, { stitch: 6 });
      if (S.snow) this.piece(g, [...ellipsePts(cx, cy - tr.r * 0.05, tr.r * 1.02, tr.r * 0.97, 0, 64).slice(33, 64), ...Array.from({ length: 9 }, (_, i) => [cx + tr.r * (0.95 - i * 0.24), cy - tr.r * 0.18 + Math.sin(i * 1.9) * tr.r * 0.12])].reverse(), this.lit('#f8fafb'), { stitch: 0, shadow: 0.6 });
      const dots = S.fruit || S.bloom;
      if (dots) for (let i = 0; i < 6; i++) { const a = tr.seed + i * 1.9, d = tr.r * (0.35 + ((i * 37) % 10) / 20), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.9; this.button(g, x, y, M * (S.fruit ? 0.0062 : 0.0055), this.lit(dots), S.bloom ? 'flower' : 'fruit'); }
    }
  }

  // a small picture with its own canvas: w×h px, the point (ox, oy) as its origin; s scales its drawing
  mk(w, h, ox, oy, s, draw) {
    const k = this.k, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * s * k)); c.height = Math.max(1, Math.ceil(h * s * k));
    const g = c.getContext('2d'), prev = this.g; this.g = g;
    const gp = this.grainP, fp = this.furP; this.grainP = this.pat(this.grain); this.furP = this.pat(this.fur);
    g.setTransform(k * s, 0, 0, k * s, ox * s * k, oy * s * k);
    const ms = this.ms; this.ms = s;   // blurs are in device pixels, so they need the drawing's scale
    // patterns follow the drawing's scale, so felt keeps its grain at any size
    try { this.grainP.setTransform(new DOMMatrix().scaleSelf(1 / (k * s))); this.furP.setTransform(new DOMMatrix().scaleSelf(1 / (k * s))); } catch { /* as is */ }
    draw(g);
    this.g = prev; this.grainP = gp; this.furP = fp; this.ms = ms;
    return { c, ox: ox * s, oy: oy * s, w: w * s, h: h * s };
  }
  put(g, sp, x = 0, y = 0) { g.drawImage(sp.c, x - sp.ox, y - sp.oy, sp.w, sp.h); }

  // a felt flower on a stitched stem: five round petals and a button in the middle
  flower(g, f) {
    const { x, y, s } = f, col = this.lit(f.c);
    this.stitch(g, [[x, y + f.stem], [x + Math.sin(f.seed) * 2, y + f.stem * 0.5], [x, y]], this.lit('#4f8a3c'), [3, 1.6], false, 1.3);
    const petals = [];
    for (let i = 0; i < 5; i++) { const a = f.seed + (i / 5) * TAU; petals.push(...ellipsePts(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.52, s * 0.52, 0, 14)); }
    g.save(); g.shadowColor = 'rgba(40,26,12,0.3)'; g.shadowBlur = 3 * this.k; g.shadowOffsetY = 1.5 * this.k;
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 5; i++) { const a = f.seed + (i / 5) * TAU; g.moveTo(x + Math.cos(a) * s * 0.62 + s * 0.52, y + Math.sin(a) * s * 0.62); g.arc(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.52, 0, TAU); }
    g.fill(); g.restore();
    g.fillStyle = this.grainP; g.beginPath(); for (let i = 0; i < 5; i++) { const a = f.seed + (i / 5) * TAU; g.moveTo(x + Math.cos(a) * s * 0.62 + s * 0.52, y + Math.sin(a) * s * 0.62); g.arc(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.52, 0, TAU); } g.fill();
    this.button(g, x, y, s * 0.42, this.lit(f.c === '#fdfbf4' || f.c === '#fbf8f2' ? '#f2c230' : mixHex(f.c, '#ffffff', 0.55)));
  }
  // a sewn-on button (two holes and the thread through them), or a felt fruit, or a tiny flower
  button(g, x, y, rad, col, kind = 'button') {
    if (kind === 'flower') { g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x; g.beginPath(); g.arc(x + Math.cos(a) * rad * 0.7, y + Math.sin(a) * rad * 0.7, rad * 0.55, 0, TAU); g.fill(); } g.fillStyle = '#f2c230'; g.beginPath(); g.arc(x, y, rad * 0.35, 0, TAU); g.fill(); return; }
    g.save(); g.shadowColor = 'rgba(30,18,6,0.4)'; g.shadowBlur = 2 * this.k; g.shadowOffsetY = 1 * this.k;
    const gr = g.createRadialGradient(x - rad * 0.35, y - rad * 0.4, 0, x, y, rad); gr.addColorStop(0, mixHex(col, '#ffffff', 0.35)); gr.addColorStop(1, mixHex(col, '#000000', 0.12));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); g.restore();
    if (kind === 'fruit') { g.strokeStyle = this.lit('#4f7a2c'); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - rad); g.lineTo(x + rad * 0.3, y - rad * 1.5); g.stroke(); return; }
    g.strokeStyle = mixHex(col, '#000000', 0.25); g.lineWidth = Math.max(0.5, rad * 0.12); g.beginPath(); g.arc(x, y, rad * 0.72, 0, TAU); g.stroke();
    g.fillStyle = mixHex(col, '#000000', 0.45); for (const d of [-1, 1]) { g.beginPath(); g.arc(x + d * rad * 0.28, y, rad * 0.13, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,250,240,0.85)'; g.lineWidth = Math.max(0.5, rad * 0.14); g.beginPath(); g.moveTo(x - rad * 0.28, y); g.lineTo(x + rad * 0.28, y); g.stroke();
  }
  // a cotton edge: soft tufts of the part's own colour bulging out along its outline, and a few loose fibres
  fibres(g, pts, col, amount = 1, seed = 7, part = 'both') {
    const n = pts.length, sgn = area(pts) > 0 ? 1 : -1, r = rngOf(seed + n), puff = this.puff(col);
    g.save();
    if (part !== 'strays') for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      const p = pts[i], q = pts[(i + 1) % n], u = r(), x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u;
      let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = ty * sgn, ny = -tx * sgn, rad = (1.4 + r() * 1.8) * amount, out = (r() * 0.9 - 0.2) * amount;
      g.globalAlpha = 0.7 + r() * 0.3; g.drawImage(puff, x + nx * out - rad, y + ny * out - rad, rad * 2, rad * 2);
    }
    if (part === 'tufts') { g.restore(); return; }
    g.lineCap = 'round'; g.lineWidth = 0.3; g.strokeStyle = mixHex(col, '#ffffff', 0.4); g.globalAlpha = 0.4; g.beginPath();
    for (let i = 0; i < n; i += 2) {   // a stray fibre here and there
      const p = pts[i], q = pts[(i + 1) % n];
      let tx = q[0] - p[0], ty = q[1] - p[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = ty * sgn, ny = -tx * sgn, L = (1 + r() * 1.8) * amount, c = (r() - 0.5) * 2 * amount;
      g.moveTo(p[0] - nx * 0.5, p[1] - ny * 0.5); g.quadraticCurveTo(p[0] + nx * L * 0.6 + tx * c, p[1] + ny * L * 0.6 + ty * c, p[0] + nx * L + tx * c * 1.6, p[1] + ny * L + ty * c * 1.6);
    }
    g.stroke(); g.restore();
  }
  // a soft round tuft of one colour, solid in the middle and fading out, drawn once per colour
  puff(col) {
    const cache = this.puffs || (this.puffs = {});
    if (cache[col]) return cache[col];
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16), [r0, g0, b0] = hex(col);
    gr.addColorStop(0, `rgba(${r0},${g0},${b0},1)`); gr.addColorStop(0.5, `rgba(${r0},${g0},${b0},0.75)`); gr.addColorStop(1, `rgba(${r0},${g0},${b0},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    return (cache[col] = c);
  }
  // a stuffed part, soft as cotton: a blurred halo of its own colour so no edge is cut, a cotton texture, round
  // shading from the light at the upper left, and loose fibres all round. fuzz 0 leaves the edge as it is
  plush(g, pts, col, { shadow = 0.7, fuzz = 1 } = {}) {
    const D = this.k * (this.ms || 1), path = pathOf(pts);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (shadow) { g.save(); g.shadowColor = `rgba(60,40,20,${0.3 * shadow})`; g.shadowBlur = 6 * D; g.shadowOffsetX = 0.6 * D; g.shadowOffsetY = 2.4 * D; g.fillStyle = col; g.fill(path); g.restore(); }
    // the edge is in shade, so its halo and tufts take the shaded colour and blend into the body drawn over them
    const edge = mixHex(col, '#3c2410', 0.2), seed = Math.round(x0 * 13 + y0 * 7);
    if (fuzz) { g.save(); g.shadowColor = edge; g.shadowBlur = 3 * D * fuzz; g.fillStyle = edge; g.fill(path); g.restore(); this.fibres(g, pts, edge, fuzz, seed, 'tufts'); }
    g.fillStyle = col; g.fill(path); g.fillStyle = this.furP; g.fill(path);
    const w = x1 - x0, h = y1 - y0, R = Math.max(w, h), lx = x0 + w * 0.34, ly = y0 + h * 0.28;
    const lg = g.createRadialGradient(lx, ly, 0, lx, ly, R * 0.72); lg.addColorStop(0, 'rgba(255,253,246,0.42)'); lg.addColorStop(0.45, 'rgba(255,253,246,0.12)'); lg.addColorStop(1, 'rgba(255,253,246,0)');
    g.fillStyle = lg; g.fill(path);
    const sg = g.createRadialGradient(x0 + w * 0.44, y0 + h * 0.4, R * 0.18, x0 + w * 0.5, y0 + h * 0.52, R * 0.66); sg.addColorStop(0, 'rgba(60,36,16,0)'); sg.addColorStop(1, 'rgba(60,36,16,0.3)');
    g.fillStyle = sg; g.fill(path);
    if (fuzz) this.fibres(g, pts, col, fuzz, seed, 'strays');
    return path;
  }
  // a soft line sewn so deep it reads as a shape: a mouth, a crease
  line(g, pts, col, w = 1, alpha = 0.85) {
    g.save(); g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
  }
  blush(g, x, y, rad, rgb, a) { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }

  /* ---------- the toys ---------- */

  // each toy in parts, each part a picture with its pivot at its origin: body (the base at its foot), neck (a bow or
  // scarf), arms (the shoulder), head (the neck); eyes are drawn each frame. Units: a bear is 100 tall.
  toySprites(kind, u) {
    const T = TOYS[kind], fur = this.lit(T.fur), light = this.lit(T.light), dark = this.lit(T.dark), nose = this.lit(T.nose), S = SEASON[this.look.season] || SEASON.summer;
    const out = { neckAt: [0, -52], shoulders: [[-22, -46], [22, -46]], eyes: [], eyeR: 3.4 };
    const scarf = S.scarves || this.look.wx === 'snow';
    const soft = { shadow: 0, fuzz: 0.45 };   // a lighter patch of cotton, blending into the rest
    if (kind === 'bear') {
      out.body = this.mk(80, 72, 40, 66, u, g => {
        this.plush(g, ellipsePts(0, -31, 27, 29, 0, 64, 0.025, 1), fur);
        this.plush(g, ellipsePts(0, -29, 16, 18, 0, 48, 0.02, 2), light, soft);
        for (const d of [-1, 1]) { this.plush(g, ellipsePts(d * 17, -8, 13, 10, d * 0.1, 48, 0.02, d), fur); this.plush(g, ellipsePts(d * 17, -7, 7.5, 5.5, 0, 32), light, soft); for (const t of [-1, 0, 1]) this.plush(g, ellipsePts(d * 17 + t * 4.2, -14.3, 1.9, 1.7, 0, 14), light, { shadow: 0, fuzz: 0.25 }); }
      });
      for (const [i, d] of [[0, -1], [1, 1]]) out['arm' + i] = this.mk(36, 46, 18, 9, u, g => { this.plush(g, ellipsePts(d * 3, 13, 8.5, 16, -d * 0.35, 48, 0.02, d), mixHex(fur, dark, 0.1), { shadow: 1.2 }); this.plush(g, ellipsePts(d * 5.5, 23, 5, 4.2, 0, 24), light, soft); });
      out.head = this.mk(76, 70, 38, 58, u, g => {
        for (const d of [-1, 1]) { this.plush(g, ellipsePts(d * 18, -38, 10, 9.6, 0, 40), fur); this.plush(g, ellipsePts(d * 18, -37.5, 5.6, 5.2, 0, 28), light, soft); }
        this.plush(g, ellipsePts(0, -21, 24, 22.5, 0, 72, 0.02, 3), fur);
        this.plush(g, ellipsePts(0, -12, 12.5, 9, 0, 48), light, { shadow: 0.35, fuzz: 0.5 });
        this.nose(g, 0, -15.5, 4.6, 3.2, nose);
        this.line(g, [[0, -12.6], [0, -10.4]], nose, 1);
        this.line(g, [[-4.4, -8.6], [-2.2, -7.4], [0, -10.2], [2.2, -7.4], [4.4, -8.6]], nose, 1);
        for (const d of [-1, 1]) this.blush(g, d * 15, -12, 4.4, '236,120,110', 0.3);
      });
      out.eyes = [[-9, -24], [9, -24]];
      out.neck = this.mk(60, 42, 30, 12, u, g => (scarf ? this.scarf(g, 22, '#d8403a', '#f6efe2') : this.bow(g, '#d8403a')));
    } else if (kind === 'bunny') {
      out.neckAt = [0, -50]; out.shoulders = [[-18, -43], [18, -43]]; out.eyeR = 3;
      out.body = this.mk(76, 68, 38, 62, u, g => {
        this.plush(g, ellipsePts(0, -28, 23, 27, 0, 64, 0.025, 2), fur);
        this.plush(g, ellipsePts(0, -26, 13, 16, 0, 44, 0.02, 3), mixHex(fur, '#ffffff', 0.55), soft);
        for (const d of [-1, 1]) { this.plush(g, ellipsePts(d * 14, -6, 14, 7.5, d * 0.08, 48, 0.02, d), fur); this.plush(g, ellipsePts(d * 14, -5.5, 7, 4, 0, 28), light, soft); }
      });
      for (const [i, d] of [[0, -1], [1, 1]]) out['arm' + i] = this.mk(30, 38, 15, 8, u, g => this.plush(g, ellipsePts(d * 2, 11, 6.5, 13, -d * 0.3, 40, 0.02, d), mixHex(fur, dark, 0.06), { shadow: 1.1 }));
      out.head = this.mk(80, 94, 34, 80, u, g => {
        this.plush(g, ellipsePts(-9, -46, 6.8, 22, -0.12, 48), fur); this.plush(g, ellipsePts(-9.2, -45, 3.6, 16, -0.12, 32), light, soft);
        this.plush(g, ellipsePts(23, -36, 6.6, 19, 1.12, 48), fur); this.plush(g, ellipsePts(22.4, -35.8, 3.4, 13.5, 1.12, 32), light, soft);
        this.plush(g, ellipsePts(0, -17, 21.5, 19, 0, 72, 0.02, 5), fur);
        this.plush(g, ellipsePts(0, -10, 9, 6, 0, 32), mixHex(fur, '#ffffff', 0.6), soft);
        for (const d of [-1, 1]) this.blush(g, d * 12.5, -10.5, 5, '240,130,150', 0.38);
        this.nose(g, 0, -12.6, 3.2, 2.4, nose);
        this.line(g, [[-3.2, -8.8], [-1.4, -8], [0, -10.4], [1.4, -8], [3.2, -8.8]], dark, 0.85);
      });
      out.eyes = [[-8, -17.5], [8, -17.5]];
      out.neck = scarf ? this.mk(56, 42, 28, 12, u, g => this.scarf(g, 19, '#5a8ad8', '#f6efe2')) : null;
    } else if (kind === 'elephant') {
      out.neckAt = [0, -48]; out.shoulders = [[-24, -42], [24, -42]]; out.eyeR = 3;
      out.body = this.mk(88, 66, 44, 62, u, g => {
        this.plush(g, ellipsePts(0, -29, 30, 27, 0, 64, 0.025, 4), fur);
        for (const d of [-1, 1]) { this.plush(g, ellipsePts(d * 16, -7.5, 12.5, 9, 0, 48, 0.02, d), fur); for (const t of [-1, 0, 1]) this.plush(g, ellipsePts(d * 16 + t * 4.6, -2.6, 2.2, 1.6, 0, 16), light, { shadow: 0, fuzz: 0.25 }); }
      });
      for (const [i, d] of [[0, -1], [1, 1]]) out['arm' + i] = this.mk(34, 42, 17, 9, u, g => { this.plush(g, ellipsePts(d * 3, 12, 8, 14, -d * 0.3, 44, 0.02, d), mixHex(fur, dark, 0.16), { shadow: 1.3 }); for (const t of [-1, 0, 1]) this.plush(g, ellipsePts(d * 4.5 + t * 3.4, 24.2, 1.6, 1.2, 0, 12), light, { shadow: 0, fuzz: 0.25 }); });
      out.head = this.mk(116, 84, 58, 58, u, g => {
        for (const d of [-1, 1]) {
          this.plush(g, ellipsePts(d * 27, -21, 18, 21, d * 0.3, 60, 0.03, d), fur);
          this.plush(g, ellipsePts(d * 27.5, -20.5, 12.5, 15.5, d * 0.3, 48, 0.02, d * 2), mixHex(light, '#f2a8b8', 0.45), soft);
        }
        this.plush(g, ellipsePts(0, -19, 22, 21, 0, 72, 0.02, 6), fur);
        // the trunk: a soft tube from between the eyes, down and curling up at the tip
        const C = t => { const v = 1 - t; return [0, 1].map(q => v * v * v * [0, -12][q] + 3 * v * v * t * [-4, 3][q] + 3 * v * t * t * [2, 14][q] + t * t * t * [10, 8][q]); };
        const left = [], right = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, [x, y] = C(t), [x2, y2] = C(Math.min(1, t + 0.02)), [x1, y1] = C(Math.max(0, t - 0.02)), w = 4.8 - t * 2.2;
          let tx = x2 - x1, ty = y2 - y1; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
          left.push([x - ty * w, y + tx * w]); right.push([x + ty * w, y - tx * w]);
        }
        const [ex, ey] = C(1), tip = Array.from({ length: 7 }, (_, i) => { const a = Math.atan2(left[24][1] - ey, left[24][0] - ex) - (i / 6) * Math.PI; return [ex + Math.cos(a) * 2.6, ey + Math.sin(a) * 2.6]; });
        this.plush(g, [...left, ...tip, ...right.reverse()], fur, { shadow: 0.6, fuzz: 0.6 });
        for (const t of [0.3, 0.45, 0.6, 0.75]) { const [x, y] = C(t), [x2, y2] = C(t + 0.02); let tx = x2 - x, ty = y2 - y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = 4.4 - t * 2.2; this.line(g, [[x - ty * w * 0.8, y + tx * w * 0.8], [x + tx * 0.6, y + ty * 0.6], [x + ty * w * 0.8, y - tx * w * 0.8]], dark, 0.5, 0.3); }
        for (const d of [-1, 1]) this.blush(g, d * 13, -11, 4.6, '240,130,150', 0.32);
      });
      out.eyes = [[-9.5, -22], [9.5, -22]];
      out.neck = scarf ? this.mk(60, 42, 30, 12, u, g => this.scarf(g, 21, '#3f9a6a', '#f6efe2')) : null;
    } else {   // the chick: one round ball of fluff, a beak, a tuft, little wings and feet
      out.neckAt = [0, -2]; out.shoulders = [[-17, -22], [17, -22]]; out.eyeR = 2.5;
      out.body = this.mk(40, 14, 20, 7, u, g => { for (const d of [-1, 1]) this.plush(g, roundCorners([[d * 7 - 4, 0], [d * 7 - 1.2, -3], [d * 7 + 1.2, -3], [d * 7 + 4, 0], [d * 7, 1.6]], 0.3), nose, { shadow: 0.5, fuzz: 0.2 }); });
      for (const [i, d] of [[0, -1], [1, 1]]) out['arm' + i] = this.mk(18, 24, 9, 5, u, g => this.plush(g, ellipsePts(d * 2, 7, 5, 8.5, -d * 0.4, 32), mixHex(fur, '#e0a820', 0.25), { shadow: 0.8 }));
      out.head = this.mk(56, 64, 28, 54, u, g => {
        for (const [dx, a] of [[-3, -0.4], [0, 0], [3, 0.4]]) { g.save(); g.translate(dx, -39); g.rotate(a); this.plush(g, dropPts(0, -4, 4), fur, { shadow: 0.3, fuzz: 0.6 }); g.restore(); }
        this.plush(g, ellipsePts(0, -20, 20, 19.5, 0, 64, 0.025, 7), fur, { fuzz: 1.1 });
        this.plush(g, roundCorners([[-4, -19], [0, -23.5], [4, -19], [0, -14.5]], 0.3), nose, { shadow: 0.5, fuzz: 0.15 });
        this.line(g, [[-3.4, -19], [3.4, -19]], mixHex(nose, '#000000', 0.35), 0.5, 0.5);
        for (const d of [-1, 1]) this.blush(g, d * 11, -16, 4, '240,120,90', 0.36);
      });
      out.eyes = [[-6.5, -25], [6.5, -25]];
      out.neck = null;
    }
    out.fur = fur; out.light = light; out.dark = dark;
    return out;
  }
  nose(g, x, y, w, h, col) {
    const p = roundCorners([[x - w, y - h * 0.5], [x + w, y - h * 0.5], [x, y + h]], 0.35);
    const path = pathOf(p), gr = g.createRadialGradient(x - w * 0.3, y - h * 0.3, 0, x, y, w * 1.2); gr.addColorStop(0, mixHex(col, '#ffffff', 0.35)); gr.addColorStop(1, col);
    g.fillStyle = gr; g.fill(path); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - w * 0.3, y - h * 0.15, w * 0.28, h * 0.2, -0.3, 0, TAU); g.fill();
  }
  // a satin ribbon tied in a bow
  bow(g, col) {
    const c = this.lit(col), D = this.k * (this.ms || 1);
    for (const d of [-1, 1]) {
      const path = pathOf(roundCorners([[0, 0], [d * 11, -6], [d * 12, 6]], 0.35));
      g.save(); g.shadowColor = 'rgba(60,20,10,0.3)'; g.shadowBlur = 2.5 * D; g.shadowOffsetY = 1 * D; g.fillStyle = c; g.fill(path); g.restore();
      const sh = g.createLinearGradient(0, -6, 0, 6); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)');
      g.fillStyle = sh; g.fill(path);
    }
    const knot = pathOf(ellipsePts(0, 0, 3.4, 3.8, 0, 24)), kg = g.createRadialGradient(-1, -1.2, 0, 0, 0, 4); kg.addColorStop(0, mixHex(c, '#ffffff', 0.3)); kg.addColorStop(1, mixHex(c, '#000000', 0.15));
    g.fillStyle = kg; g.fill(knot);
  }
  // a soft knitted scarf: a band round the neck and a tail, in stripes, with a fringe of loose yarn
  scarf(g, wid, col, band) {
    const c = this.lit(col), b = this.lit(band);
    const path = this.plush(g, ellipsePts(0, 0, wid, 6.5, 0, 56), c, { shadow: 0.8, fuzz: 0.4 });
    g.save(); g.clip(path); g.globalAlpha = 0.85; g.fillStyle = b; for (let x = -wid; x < wid; x += 9) g.fillRect(x, -8, 3.2, 16); g.restore();
    const tp = this.plush(g, roundCorners([[wid * 0.35, 2], [wid * 0.62, 2], [wid * 0.7, 20], [wid * 0.42, 21]], 0.25), c, { shadow: 0.8, fuzz: 0.4 });
    g.save(); g.clip(tp); g.globalAlpha = 0.85; g.fillStyle = b; for (let y = 4; y < 22; y += 7) g.fillRect(wid * 0.3, y, wid * 0.5, 2.6); g.restore();
    for (let i = 0; i < 6; i++) this.line(g, [[wid * 0.43 + i * 0.05 * wid, 20.5], [wid * 0.42 + i * 0.055 * wid + Math.sin(i * 2.1) * 0.6, 25]], i % 2 ? b : c, 1, 0.9);
    g.strokeStyle = 'rgba(0,0,0,0.1)'; g.lineWidth = 0.5; for (let x = -wid + 2; x < wid; x += 3) { g.beginPath(); g.moveTo(x, -4); g.lineTo(x + 1.2, -1); g.lineTo(x, 2); g.stroke(); }   // the knit
  }
  umbrella(u) {
    return this.mk(70, 100, 35, 90, u, g => {
      g.strokeStyle = this.lit('#6a4a30'); g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.stroke();
      g.beginPath(); g.arc(-3, 0, 3, 0, Math.PI); g.stroke();
      const top = [], R = 30;
      for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI; top.push([Math.cos(a) * R, -62 + Math.sin(a) * R * 0.62]); }
      for (let i = 1; i < 6; i++) { const x0 = R - (i - 1) * (2 * R / 5), x1 = R - i * (2 * R / 5); for (let j = 1; j <= 8; j++) { const v = j / 8, x = x0 + (x1 - x0) * v; top.push([x, -62 + Math.sin(v * Math.PI) * 4.5]); } }
      const path = this.piece(g, top, this.lit('#e2513e'), { stitch: 0, shadow: 0.9, blur: 5 });
      g.save(); g.clip(path); g.fillStyle = this.lit('#f6c94a'); for (let i = 0; i < 5; i += 2) { const x0 = -R + i * (2 * R / 5); g.beginPath(); g.moveTo(0, -62 - R * 0.62); g.lineTo(x0, -60); g.lineTo(x0 + 2 * R / 5, -60); g.closePath(); g.fill(); } g.restore();
      this.stitch(g, inset(top, 2.4), '#fdf3e6', [2.4, 1.8], true, 0.9);
      g.fillStyle = this.lit('#6a4a30'); g.beginPath(); g.arc(0, -62 - R * 0.62, 1.8, 0, TAU); g.fill();
    });
  }

  /* ---------- the hanging things ---------- */

  hangSprite(h) {
    const s = h.size, wx = this.look.wx, X = SKYWX[wx] || SKYWX.clear;
    if (h.kind === 'sun') {
      const tm = this.look.time, col = tm === 'dawn' || tm === 'dusk' ? '#f4a13c' : '#f6c645', ray = tm === 'dawn' || tm === 'dusk' ? '#ee8236' : '#f3a83a';
      return this.mk(s * 3, s * 3, s * 1.5, s * 0.15, 1, g => {
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r0 = s * 0.82, r1 = s * 1.28; this.piece(g, roundCorners([[Math.cos(a - 0.17) * r0, s * 1.3 + Math.sin(a - 0.17) * r0], [Math.cos(a) * r1, s * 1.3 + Math.sin(a) * r1], [Math.cos(a + 0.17) * r0, s * 1.3 + Math.sin(a + 0.17) * r0]], 0.3), this.lit(ray), { stitch: 0, shadow: 0.6, blur: 4 }); }
        this.piece(g, ellipsePts(0, s * 1.3, s, s, 0, 72), this.lit(col), { stitch: 6, thread: '#fff6dc' });
        this.face(g, 0, s * 1.3, s * 0.5, '#7a4a1c', true);
      });
    }
    if (h.kind === 'moon') return this.mk(s * 2.6, s * 2.6, s * 1.3, s * 0.15, 1, g => { this.piece(g, crescentPts(0, s * 1.15, s), '#f4e6a8', { stitch: 4, thread: '#fffaf0' }); this.stitch(g, [[-s * 0.62, s * 1.0], [-s * 0.5, s * 1.08], [-s * 0.38, s * 1.0]], '#8a7440', [], false, 1.4); g.fillStyle = 'rgba(240,140,140,0.35)'; g.beginPath(); g.arc(-s * 0.48, s * 1.28, s * 0.1, 0, TAU); g.fill(); });
    if (h.kind === 'star') return this.mk(s * 2.6, s * 2.6, s * 1.3, s * 0.15, 1, g => this.piece(g, starPts(0, s * 1.1, s), '#f5d55a', { stitch: s > 14 ? 3 : 2.2, thread: '#fffaf0', blur: 4 }));
    if (h.kind === 'bolt') return this.mk(s * 2, s * 3, s, s * 0.1, 1, g => this.piece(g, roundCorners([[s * 0.2, 0], [-s * 0.55, s * 1.3], [-s * 0.05, s * 1.3], [-s * 0.4, s * 2.6], [s * 0.6, s * 1.0], [s * 0.08, s * 1.0], [s * 0.45, 0]], 0.15), this.lit('#f6d23c'), { stitch: 3, thread: '#fff6d8' }));
    return this.mk(s * 2.2, s * 1.4, s * 1.1, s * 0.25, 1, g => { this.piece(g, cloudPts(0, s * 0.58, s), this.lit(X.cloud), { stitch: 5, thread: X.cloud === '#8e97a6' ? '#d9dde4' : '#9fb3c8' }); if (wx === 'rain' || wx === 'storm') { this.face(g, 0, s * 0.62, s * 0.22, '#5a6272', false); } });
  }
  // a stitched face: two closed eyes and a smile (or a little frown in the rain)
  face(g, x, y, s, col, smile) {
    for (const d of [-1, 1]) this.stitch(g, [[x + d * s * 0.55 - s * 0.2, y - s * 0.15], [x + d * s * 0.55, y - s * 0.02], [x + d * s * 0.55 + s * 0.2, y - s * 0.15]], col, [], false, 1.4);
    const mouth = smile ? [[x - s * 0.3, y + s * 0.3], [x, y + s * 0.48], [x + s * 0.3, y + s * 0.3]] : [[x - s * 0.25, y + s * 0.42], [x, y + s * 0.32], [x + s * 0.25, y + s * 0.42]];
    this.stitch(g, mouth, col, [], false, 1.4);
    if (smile) for (const d of [-1, 1]) { g.fillStyle = 'rgba(240,120,100,0.35)'; g.beginPath(); g.arc(x + d * s * 0.95, y + s * 0.2, s * 0.22, 0, TAU); g.fill(); }
  }

  /* ---------- living ---------- */

  /** a click: squeeze the toy under it, or flick the thing hanging there */
  poke(x, y) {
    for (const toy of this.toys) {
      const h = 100 * toy.u * TOYS[toy.kind].h, cx = toy.x, cy = toy.y - h * 0.5;
      if (((x - cx) / (h * 0.42)) ** 2 + ((y - cy) / (h * 0.55)) ** 2 < 1) {
        toy.sqv += 7; toy.wake = this.t + 3.5; toy.blink = 0;
        this.cue?.('squeak', toy.x / this.W);
        for (let i = 0; i < 2 + Math.floor(this.r() * 2); i++) this.hearts.push({ x: cx + (this.r() - 0.5) * h * 0.3, y: toy.y - h * 0.85, vx: (this.r() - 0.5) * 30, vy: -40 - this.r() * 30, age: -i * 0.12, s: 0.7 + this.r() * 0.5 });
        for (const o of this.toys) if (o !== toy) { o.idle = toy; o.idleAt = this.t + 2.5; }
        return;
      }
    }
    for (const h of this.hang) {
      const [bx, by] = this.bob(h), d = Math.hypot(x - bx, y - (by + h.size * (h.kind === 'cloud' ? 0.6 : 1.1)));
      if (d < h.size * 1.3) { h.av += (x < bx ? 1 : -1) * 1.4; if (h.kind === 'star' || h.kind === 'moon') this.cue?.('tinkle', bx / this.W); return; }
    }
  }
  bob(h) { return [h.x + Math.sin(h.ang) * h.len, Math.cos(h.ang) * h.len]; }
  thunder() { this.flashV = 1; for (const t of this.toys) { t.sqv -= 5; t.wide = this.t + 1.2; t.wake = Math.max(t.wake, this.t + 2); } for (const h of this.hang) h.av += (this.r() - 0.5) * 1.2; }

  step(dt) {
    const t = (this.t += dt), W = this.W, H = this.H, r = this.r, X = SKYWX[this.look.wx] || SKYWX.clear, night = this.look.time === 'night', p = this.pointer;
    this.flashV *= Math.exp(-dt * 5);
    // the wind: gusts in rain and storm, a breath otherwise
    this.gust += ((X.wind || 0.08) * (0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.13)) - this.gust) * (1 - Math.exp(-dt));
    for (const h of this.hang) {   // pendulums on threads
      const L = Math.max(30, h.len + h.size), G = 900;
      h.av += (-(G / L) * Math.sin(h.ang) - h.av * 0.35 + Math.sin(t * 0.7 + h.ph) * 0.05 + this.gust * Math.sin(t * 1.3 + h.ph) * 0.35) * dt;
      h.ang += h.av * dt;
    }
    if (this.hang[0]) { const want = this.hang[0].len; this.sunLen(); this.hang[0].len = want + (this.hang[0].len - want) * Math.min(1, dt * 0.5); }
    // falling things
    for (const f of this.fall) {
      f.ph += dt;
      if (f.kind === 'drop') { f.y += f.v * dt; f.x += this.gust * 60 * dt; }
      else if (f.kind === 'fluff') { f.x += (30 + 40 * this.gust) * dt; f.y += Math.sin(f.ph * 0.8) * 8 * dt; }
      else { f.y += f.v * dt; f.x += (Math.sin(f.ph * 1.3) * 18 + this.gust * 30) * dt; f.rot += f.spin * dt; }
      const floor = f.kind === 'drop' || f.kind === 'pom' ? this.groundAt(f.x) + 6 + ((f.ph * 97) % 1) * H * 0.12 : H + 20;
      if (f.y > floor || f.x > W + 30 || f.x < -30) {
        if (f.kind === 'drop' && f.y > floor && this.splashes.length < 50) this.splashes.push({ x: f.x, y: f.y, age: 0 });
        Object.assign(f, this.faller(f.kind, false), f.kind === 'fluff' ? { x: -20, y: r() * H } : {});
      }
    }
    for (const s of this.splashes) s.age += dt;
    this.splashes = this.splashes.filter(s => s.age < 0.4);
    for (const z of this.hearts) { z.age += dt; if (z.age > 0) { z.x += z.vx * dt; z.y += z.vy * dt; z.vx *= Math.exp(-dt); } }
    this.hearts = this.hearts.filter(z => z.age < 1.6);
    for (const z of this.zs) { z.age += dt; z.x += 10 * dt; z.y -= 16 * dt; }
    this.zs = this.zs.filter(z => z.age < 3);
    for (const fl of this.flies) { fl.vx = clamp(fl.vx + (r() - 0.5) * 40 * dt, -14, 14); fl.vy = clamp(fl.vy + (r() - 0.5) * 40 * dt, -10, 10); fl.x = (fl.x + fl.vx * dt + W) % W; fl.y = clamp(fl.y + fl.vy * dt, H * 0.45, H * 0.9); }
    for (const tl of this.tulles) tl.x = (tl.x + tl.v * dt) % W;
    // the toys
    const recent = p.on && t - p.lastMove < 6;
    if ((this.nextWave -= dt) < 0) { const awake = this.toys.filter(o => o.kind !== 'chick' && (!night || o.wake > t) && o.wave < 0); if (awake.length) awake[Math.floor(r() * awake.length)].wave = 0; this.nextWave = 14 + r() * 18; }
    for (const toy of this.toys) {
      const T = TOYS[toy.kind], hgt = 100 * toy.u * T.h, hx = toy.x, hy = toy.y - hgt * 0.74, asleep = night && toy.wake < t;
      // where it looks: at you, at a toy just squeezed, or wherever it fancies
      let gx, gy;
      if (toy.idle && toy.idleAt > t) { gx = toy.idle.x; gy = toy.idle.y - 60 * toy.idle.u; }
      else if (recent) { gx = p.x; gy = p.y; }
      else {
        if (!toy.idlePt || t > toy.idleUntil) { const o = this.toys[Math.floor(r() * this.toys.length)], sun = this.hang[0]; toy.idlePt = r() < 0.35 && o !== toy ? [o.x, o.y - 60 * o.u] : r() < 0.4 && sun ? this.bob(sun) : [hx + (r() - 0.5) * W * 0.6, hy + (r() - 0.3) * H * 0.3]; toy.idleUntil = t + 3 + r() * 5; }
        [gx, gy] = toy.idlePt;
      }
      const dx = gx - hx, dy = gy - hy, d = Math.hypot(dx, dy) || 1;
      const wantX = asleep ? 0 : clamp(dx / W, -0.5, 0.5) * 10, wantY = asleep ? 3 : clamp(dy / H, -0.5, 0.5) * 7, wantT = asleep ? (toy.ph > Math.PI ? 0.16 : -0.16) : clamp(dx / W, -0.5, 0.5) * 0.32;
      const ease = 1 - Math.exp(-dt * (asleep ? 1.2 : 5));
      toy.lx += (wantX - toy.lx) * ease; toy.ly += (wantY - toy.ly) * ease; toy.tilt += (wantT - toy.tilt) * ease;
      toy.gx += ((asleep ? 0 : dx / d) - toy.gx) * ease; toy.gy += ((asleep ? 0 : dy / d) - toy.gy) * ease;
      // a springy squash
      toy.sqv += (-toy.sq * 160 - toy.sqv * 7) * dt; toy.sq += toy.sqv * dt;
      // blinks
      if (!asleep) { if ((toy.nextBlink -= dt) < 0) { toy.blink = 1; toy.nextBlink = 2 + r() * 5; } toy.blink = Math.max(0, toy.blink - dt * 7); }
      // a wave of one arm
      if (toy.wave >= 0) { toy.wave += dt / 1.8; if (toy.wave > 1) toy.wave = -1; }
      // the chick hops
      if (toy.kind === 'chick') {
        if (!asleep && (toy.nextHop -= dt) < 0 && toy.hop === 0) { toy.hopv = 150 + r() * 60; toy.nextHop = 3 + r() * 6; }
        if (toy.hop > 0 || toy.hopv > 0) { toy.hop += toy.hopv * dt; toy.hopv -= 900 * dt; if (toy.hop <= 0) { toy.hop = 0; toy.hopv = 0; toy.sqv += 3; } }
      }
      // Zs drift up from sleepers
      if (asleep && r() < dt / (2.6 + toy.ph * 0.3)) this.zs.push({ x: hx + hgt * 0.2, y: hy - hgt * 0.2, age: 0, s: 0.7 + r() * 0.5 });
    }
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, t = this.t, X = SKYWX[this.look.wx] || SKYWX.clear, night = this.look.time === 'night';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    // the hanging things on their threads
    for (const h of this.hang) {
      const [bx, by] = this.bob(h), sp = this.hangSprites[h.kind + h.i];
      g.strokeStyle = night ? 'rgba(236,232,220,0.45)' : 'rgba(250,246,236,0.85)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(h.x, -4); g.lineTo(bx, by); g.stroke();
      if (!sp) continue;
      g.save(); g.translate(bx, by); g.rotate(-h.ang * 0.6 + Math.sin(t * 0.5 + h.ph) * 0.03); this.put(g, sp); g.restore();
    }
    if (this.flies.length) {
      g.globalCompositeOperation = 'lighter';
      for (const fl of this.flies) { const on = Math.max(0, Math.sin((t * TAU) / fl.period + fl.ph)) ** 4; if (on < 0.02) continue; const gr = g.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, 8); gr.addColorStop(0, `rgba(236,250,150,${(0.9 * on).toFixed(3)})`); gr.addColorStop(1, 'rgba(220,240,120,0)'); g.fillStyle = gr; g.fillRect(fl.x - 8, fl.y - 8, 16, 16); }
      g.globalCompositeOperation = 'source-over';
    }
    // the toys, back to front
    for (const toy of this.toys) this.drawToy(g, toy);
    // what falls, and the splashes
    for (const f of this.fall) {
      if (f.kind === 'drop') { g.save(); g.translate(f.x, f.y); g.rotate(-this.gust * 0.25); const sc = f.s / 8; g.scale(sc, sc); this.put(g, this.dropS); g.restore(); }
      else if (f.kind === 'pom') { const sc = f.s / 7.5; g.save(); g.translate(f.x, f.y); g.scale(sc, sc); this.put(g, this.pomS); g.restore(); }
      else if (f.kind === 'fluff') { g.fillStyle = 'rgba(214,180,130,0.6)'; g.beginPath(); g.arc(f.x, f.y, f.s, 0, TAU); g.fill(); }
      else { g.save(); g.translate(f.x, f.y); g.rotate(f.rot); g.fillStyle = this.lit(f.c); g.beginPath(); if (f.kind === 'leaf') { const lp = leafPts(0, 0, f.s); lp.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); } else g.ellipse(0, 0, f.s, f.s * 0.62, 0, 0, TAU); g.fill(); g.restore(); }
    }
    for (const s of this.splashes) { const u = s.age / 0.4; g.strokeStyle = `rgba(232,244,252,${(0.8 * (1 - u)).toFixed(3)})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(s.x, s.y, 2 + u * 9, (2 + u * 9) * 0.35, 0, Math.PI, TAU); g.stroke(); }
    // hearts and Zs
    for (const z of this.hearts) { if (z.age < 0) continue; const u = z.age / 1.6, sc = z.s * (0.6 + Math.min(1, z.age * 5) * 0.5); g.globalAlpha = Math.min(1, (1 - u) * 1.6); g.save(); g.translate(z.x, z.y); g.rotate(Math.sin(z.age * 5) * 0.2); g.scale(sc, sc); this.put(g, this.heartS); g.restore(); }
    g.globalAlpha = 1;
    if (this.zs.length) {
      g.font = '700 16px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
      for (const z of this.zs) { const u = z.age / 3; g.globalAlpha = Math.min(1, u * 5) * (1 - u); g.save(); g.translate(z.x, z.y); g.scale(z.s * (0.8 + u), z.s * (0.8 + u)); g.strokeStyle = '#2a3560'; g.lineWidth = 3; g.strokeText('z', 0, 0); g.fillStyle = '#dfe6ff'; g.fillText('z', 0, 0); g.restore(); }
      g.globalAlpha = 1;
    }
    // fog as tulle, haze and dust as a veil, the flash
    if (this.tulles.length) {
      const tp = g.createPattern(this.tulle, 'repeat');
      try { tp.setTransform(new DOMMatrix().scaleSelf(1 / k)); } catch { /* as is */ }
      for (const tl of this.tulles) for (const ox of [tl.x - W, tl.x]) {
        g.save(); g.translate(ox, 0);
        const path = new Path2D(); path.moveTo(0, tl.y); for (let x = 0; x <= W; x += 20) path.lineTo(x, tl.y - tl.h * (0.5 + 0.5 * Math.sin(x / W * TAU * 2 + tl.v))); path.lineTo(W, H); path.lineTo(0, H); path.closePath();
        const veil = g.createLinearGradient(0, tl.y - tl.h, 0, H); veil.addColorStop(0, 'rgba(246,248,248,0.3)'); veil.addColorStop(1, 'rgba(246,248,248,0.12)');
        g.fillStyle = veil; g.fill(path); g.fillStyle = tp; g.globalAlpha = 0.35; g.fill(path); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, tl.y); for (let x = 0; x <= W; x += 20) g.lineTo(x, tl.y - tl.h * (0.5 + 0.5 * Math.sin(x / W * TAU * 2 + tl.v)) + 3); g.stroke(); g.setLineDash([]);   // its gathered hem
        g.restore();
      }
    }
    if (X.veil) { g.fillStyle = X.veil; g.fillRect(0, 0, W, H); }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(250,250,255,${(this.flashV * 0.45).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  }

  drawToy(g, toy) {
    const S = this.sprites[toy.kind]; if (!S) return;
    const T = TOYS[toy.kind], u = toy.u, t = this.t, night = this.look.time === 'night', asleep = night && toy.wake < t;
    const breath = asleep ? 1 + 0.022 * Math.sin(t * 1.1 + toy.ph) : 1 + 0.01 * Math.sin(t * 1.9 + toy.ph);
    const sq = clamp(toy.sq, -0.3, 0.3), sx = 1 + sq * 0.26, sy = (1 - sq * 0.26) * breath, lift = toy.hop;
    // its shadow on the grass
    g.fillStyle = 'rgba(30,40,14,0.22)'; g.beginPath(); g.ellipse(toy.x + 3, toy.y + 1, 34 * u * T.h * (1 - lift / 200) * (toy.kind === 'elephant' ? 1.2 : 1), 6 * u * T.h, 0, 0, TAU); g.fill();
    g.save(); g.translate(toy.x, toy.y - lift); g.scale(sx, sy);
    this.put(g, S.body);
    const [nx, ny] = S.neckAt;
    if (S.neck) this.put(g, S.neck, nx * u, ny * u);
    // arms: hanging, one swinging up in a wave
    for (const i of [0, 1]) {
      const [ax, ay] = S.shoulders[i], d = i ? 1 : -1, sway = Math.sin(t * 1.3 + toy.ph + i) * 0.04;
      let a = sway;
      if (toy.wave >= 0 && i === 1) { const w = Math.sin(Math.PI * toy.wave); a = -d * (2.3 * w) + Math.sin(toy.wave * 26) * 0.22 * w; }
      if (toy.kind === 'bunny' && i === 1 && this.umbrellaS) a = -2.1;
      g.save(); g.translate(ax * u, ay * u); g.rotate(a); this.put(g, S['arm' + i]);
      if (toy.kind === 'bunny' && i === 1 && this.umbrellaS) { g.rotate(-a); g.translate(20 * u, -12 * u); g.rotate(-0.42); this.put(g, this.umbrellaS); }   // held up in the paw, leaning over the head
      g.restore();
    }
    // the head, turned toward what it watches, and its eyes
    g.save(); g.translate((nx + toy.lx) * u, (ny + toy.ly) * u); g.rotate(toy.tilt);
    this.put(g, S.head);
    for (const [ex, ey] of S.eyes) this.eye(g, ex * u, ey * u, S.eyeR * u * (toy.wide > t ? 1.3 : 1), toy, asleep);
    g.restore();
    g.restore();
  }
  // a button eye, glinting toward what it looks at; a line while blinking; a sewn smile of a line when asleep
  eye(g, x, y, r, toy, asleep) {
    if (asleep || toy.blink > 0.5) {
      g.strokeStyle = this.lit('#2a201a'); g.lineWidth = r * 0.42; g.lineCap = 'round';
      g.beginPath(); if (asleep) g.arc(x, y - r * 0.2, r * 0.9, 0.25, Math.PI - 0.25); else { g.moveTo(x - r, y); g.lineTo(x + r, y); }
      g.stroke(); return;
    }
    const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); gr.addColorStop(0, '#3a3230'); gr.addColorStop(1, '#0c0a09');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(x - r * 0.28 + toy.gx * r * 0.3, y - r * 0.34 + toy.gy * r * 0.25, r * 0.32, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(x + r * 0.32 + toy.gx * r * 0.2, y + r * 0.3 + toy.gy * r * 0.2, r * 0.14, 0, TAU); g.fill();
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = this.hearts.length || this.toys.some(o => Math.abs(o.sqv) > 0.4 || o.hop > 0) || this.flashV > 0.02 || this.t - this.pointer.lastMove < 2;
      const dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;   // 60 fps while something bounces or you move; 30 otherwise
      this.last = now;
      this.slow = dt > (busy ? 1 / 40 : 1 / 22) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 20 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): everything at rest, the toys looking ahead. */
  renderStill() { for (let i = 0; i < 40; i++) this.step(1 / 30); for (const t of this.toys) { t.blink = 0; t.wave = -1; t.hop = 0; t.sq = 0; } this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}

// a thread that shows on this felt: cream on the darker pieces, a darker shade of the felt on the pale ones
function threadFor(col) { return lum(col) > 0.72 ? mixHex(col, '#3a3a3a', 0.45) : mixHex(col, '#fffaf0', 0.72); }
// a felt leaf: pointed at both ends
function leafPts(cx, cy, s) { const out = []; for (let i = 0; i <= 20; i++) { const u = i / 20, x = -s + 2 * s * u; out.push([cx + x, cy - Math.sin(u * Math.PI) * s * 0.5]); } for (let i = 19; i > 0; i--) { const u = i / 20, x = -s + 2 * s * u; out.push([cx + x, cy + Math.sin(u * Math.PI) * s * 0.5]); } return out; }
