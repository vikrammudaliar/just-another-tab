// Falling sand: great dunes of coloured sand, one behind another, under a plain sky. Sand falls out of the sky in thin
// streams: every grain falls, lands and comes to rest, or sets off a slide, and that alone changes the dunes. Spindrift
// blows off the crests and someone is out walking. The time is written in sand where the page's clock would be. When a minute turns, the figure
// that changes crumbles and falls, every grain of it, down onto the dunes to lie among their sands, and the new one gathers out of
// the dust in its place, grain by grain. Click to let go of a handful of sand, or press and hold to pour; move over the figures to stir them.
// The light comes low from one side and moves with the hour; rain darkens the sand, snow settles on it, haze and fog
// take the far dunes, and storms and dust storms blow. The season picks the sands and how they lie (palettes.js).
//
// dunes.js keeps the land as a field of heights, view.js lights it with WebGL, life.js draws the walker, the trees and
// the caravan, sights.js the mirage and the tornado; this file moves everything, and draws the sky, the falling sand and the figures on a 2D canvas over them.

import { Dunes, rngOf } from './dunes.js';
import { View } from './view.js';
import { SEASONS, HOURS, WEATHER, hex, css, mix, mixHex, shadeOf } from './palettes.js';
import { Mirage, Tornado } from './sights.js';
import { Walker, Caravan, Trees, behind } from './life.js';

const TAU = Math.PI * 2;
const ease = u => 1 - (1 - u) ** 3;
const clampTo = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const GOLD = 6, INK = 7;   // two sands more: gold, for the rare golden fall, and the one the time is written in
const HANDFUL = 64;   // a grain poured by hand brings this many with it, so that one click is enough to change a dune
const GRAIN = 0.0005;   // how much one falling grain raises the place it lands, a unit away
const NIGHT_INK = '#efe4cf';

export class FallingSand {
  static supported() { return View.supported(); }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{interactive?: boolean, clockRect?: () => {left: number, top: number, width: number, height: number}|null}} opts
   *   clockRect: the box the page's own clock digits fill, from baseline to cap height (CSS pixels); the sand figures
   *   take their place. Without it they sit a third of the way down.
   */
  constructor(canvas, { interactive = true, clockRect = null } = {}) {
    this.canvas = canvas; this.view = new View(); this.ctx = canvas.getContext('2d');
    // the page's clock, measured from the canvas's own corner: the scene may fill a frame somewhere on a page
    this.clockRect = () => { const q = clockRect?.(); if (!q) return null; const c = canvas.getBoundingClientRect(); return { left: q.left - c.left, top: q.top - c.top, width: q.width, height: q.height }; };
    this.ownsClock = true; this.text = ''; this.shown = true;
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.r = rngOf((Date.now() & 0xffff) + 9); this.seed = (Date.now() & 0xffff) + 1;
    this.t = 0; this.wind = 0; this.gusts = []; this.flashV = 0; this.nextGust = 12; this.nextSight = this.r() < 1 / 12 ? 8 + this.r() * 12 : 180 + this.r() * 300;
    this.grains = []; this.dust = []; this.sky = []; this.meteors = []; this.streams = []; this.fall = []; this.hand = null; this.stir = 0; this.golden = 0; this.caravan = this.mirage = this.tornado = null;
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99, vx: 0 };
    this.back = document.createElement('canvas');
    this.raf = 0; this.last = 0; this.sinceLand = 9; this.sinceShade = 9; this.stale = true;
    this.view.onRestore = () => { this.view.upload(this.dunes); this.view.shadows(this.L); this.drawLand(); if (!this.raf) this.render(); };
    const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    this.onMove = e => {
      const [x, y] = spot(e), p = this.pointer;
      p.vx = p.on ? x - p.x : 0; Object.assign(p, { x, y, on: true, lastMove: this.t });
      if (this.near(x, y)) this.stir = 2;
      if (this.hand) Object.assign(this.hand, { x, y });
    };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { this.pulse(1, e.clientX, e.clientY); const [x, y] = spot(e); this.hand = { x, y, wait: 0.22, more: 0 }; } };
    this.onUp = () => { this.hand = null; };
    this.onLeave = () => { this.pointer.on = false; this.onUp(); };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      addEventListener('pointerup', this.onUp, { passive: true }); addEventListener('pointercancel', this.onUp, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    this.budget ??= 4 * 4.2e6;   // pixels in the picture: fewer on a computer that cannot keep up
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    const resized = this.W !== w || this.H !== h;
    this.W = w; this.H = h; this.k = dpr; this.cs = w * h > 1.8e6 ? 3 : 2;
    // the land is lit at the screen's own resolution up to about four million pixels
    const s = dpr * Math.min(1, Math.sqrt(4.2e6 / (cw * ch))); this.view.size(Math.round(w * s), Math.round(h * s)); this.gs = s;
    if (!this.ready) return;   // nothing is built until the first look says which season it is
    if (resized || !this.dunes) this.build(); else this.drawLand();
    this.layoutDigits(true);
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const was = { ...this.look }; Object.assign(this.look, look);
    const l = this.look, diff = k => was[k] !== l[k];
    if (!this.ready) { this.ready = true; this.build(); }
    else if (diff('season')) this.build(); else if (diff('time') || diff('wx')) this.colours(!this.running);
    if (diff('u') || diff('time')) { this.aimLight(!this.running || diff('season')); if (!this.running) { this.view.shadows(this.L); this.drawLand(); } }
    if (diff('time') || diff('season')) this.layoutDigits(true);
    if (!this.raf) this.render();
  }

  /* ---------- the land ---------- */

  build() {
    const { season } = this.look, s = this.season = SEASONS[season] || SEASONS.summer, r = rngOf(this.seed + 5);
    const was = this.dunes; this.dunes = new Dunes(this.W, this.H, this.seed, s.fold);
    const same = was && this.built === season; if (same) this.dunes.adopt(was); this.built = season;   // another size of window: the same dunes, the same sand
    this.colours(true); this.aimLight(true);
    this.dust = []; this.fall = []; this.hand = null; this.caravan = this.mirage = this.tornado = null;
    this.trees = s.trees ? new Trees(this.dunes, s.trees, s.bloom, r) : null;
    this.walker = new Walker(this.dunes, 1 + Math.floor(r() * 3), r);
    // four streams, two of them falling at first, clear of the page's words
    this.streams = [];
    for (let i = 0; i < 4; i++) this.streams.push(this.site({ i, on: i < 2, timer: 24 + r() * 30, more: 0, ph: r() * TAU }, r));
    const d = this.dunes;
    if (!same) {   // sand has been falling for a while already
      for (let n = 0; n < 60; n++) { for (const q of this.streams) for (let g = 0; g < (q.on ? 60 : 24); g++) { const [c, j] = this.scatter(q.at, 1, r); d.drop(c, j, GRAIN * 15 * q.at.Z); } d.settle(); d.settle(); }
      for (let n = 0; n < 60; n++) d.settle();
    }
    this.full = Math.max(1, d.amount() * 1.5); this.given = 0; this.count = 2;
    for (const q of this.streams) if (q.on) for (let a = 0; a < 1.6; a += 1 / 60) this.pour(q, 1 / 60, a);
    this.fall = this.fall.filter(p => { const j = Math.round(p.j), i = j * d.C + Math.max(0, Math.min(d.C - 1, Math.round(p.c))); return p.y < d.yOf(d.base[i] + d.sand[i], p.z); });   // the ones already down
    d.lay(); d.outline(); this.view.upload(d); this.view.shadows(this.L); this.drawLand();
  }
  /** Finds a stream somewhere to fall: just this side of a crest, where the sand can run both ways. */
  site(q, r = this.r) {
    const d = this.dunes; let best = -1; q.at = null;
    // it comes down from the very top, so it keeps to the gaps between the page's name, the clock and search, and the
    // controls; on a narrow window, and for the lesser two, to the edges
    const W = this.W, inner = q.i < 2 && W > 950, off = inner ? W * (0.283 + 0.03 * r()) : W * 0.006 + 10 + r() * 8; q.x = q.i % 2 ? W - off : off;
    for (let i = 0; i < 12; i++) {
      const k = 1 + Math.floor(r() * 3), c = Math.round(d.colOf(q.x)), room = Math.min(d.front[k][c] - d.crest[k][c], this.H * 0.14) * (0.6 + r());
      if (room > best && d.crest[k][c] < 1e4) { const j = d.crestRow[k][c] - 5; if (j > 3) { best = room; q.at = { c: d.colOf(q.x), j, k, Z: d.Z[j] }; } }
    }
    q.at ||= { c: d.colOf(q.x), j: 60, k: 0, Z: d.Z[60] };
    return q;
  }
  // a place near another, on the grid: most grains keep to the middle
  scatter(at, wide, r = this.r) { const a = r() * TAU, m = Math.sqrt(-2 * Math.log(1 - r() * 0.98)) * wide; return [at.c + Math.cos(a) * m * 1.6, at.j + Math.sin(a) * m * 1.1]; }

  /** Grains leave a stream for dt seconds; old: how long ago, for a scene that opens mid-fall. */
  pour(q, dt, old = 0) {
    const r = this.r, H = this.H, t = this.t;
    // it never runs quite evenly, and it wanders a little
    q.more += dt * 950 * (0.72 + 0.28 * Math.sin(t * 2.3 + q.ph) + 0.35 * Math.sin(t * 7.1 + q.ph * 2) * Math.sin(t * 0.9)) * Math.min(1, q.open ?? 1);
    const sway = (Math.sin(t * 0.21 + q.ph) * 0.6 + Math.sin(t * 0.083 + q.ph * 3) * 0.8) * H * 0.012, col = this.dunes.colOf(q.x + sway) ;
    for (; q.more > 1; q.more--) {
      const [c, j] = this.scatter({ c: col, j: q.at.j }, r() < 0.8 ? 0.5 : 1.3);
      const p = { x: this.dunes.pxOf(c), y: -4 - r() * H * 0.03, vx: (r() - 0.5) * 5, vy: H * (0.3 + r() * 0.05), c, j, k: q.at.k, z: q.at.Z, colour: this.golden > 0 ? GOLD : -1, s: r(), v: 1 };
      // a grain of a scene that opens mid-fall is already on its way
      const a = old + r() * dt; p.y += p.vy * a + 0.5 * this.G * a * a; p.vy += this.G * a; this.fall.push(p);
    }
  }
  /** The dunes that show in a column of the screen somewhere below y, and where on them a grain would land. */
  below(x, y) {
    const d = this.dunes, H = this.H, c = Math.max(2, Math.min(d.C - 3, Math.round(d.colOf(x)))), found = [];
    for (let k = 5; k >= 0; k--) {
      const top = d.crest[k][c], end = Math.min(H, d.front[k][c]); if (top > 1e4 || end - top < H * 0.012 || end < y + H * 0.02) continue;
      const foot = d.pick(x, Math.max(top + Math.min(H * 0.012, (end - top) * 0.4), Math.min(y + H * 0.045, top + (end - top) * 0.7))); if (foot?.k === k) found.push(foot);
    }
    return found;
  }
  // a grain of the figures lets go, over one of the middle dunes
  shed(gr) {
    const r = this.r, d = this.dunes, x = Math.max(4, Math.min(this.W - 4, gr.x)), slot = gr.slot || gr;
    if (!slot.feet || slot.feet.n !== d) { slot.feet = { n: d, at: new Map() }; }
    const key = Math.round(x / 12); let foot = slot.feet.at.get(key);
    if (foot === undefined) { const all = this.below(x, gr.y); foot = all.find(f => f.k === 2) || all.find(f => f.k === 3 || f.k === 1) || all[0] || null; slot.feet.at.set(key, foot); }
    if (!foot) return;
    const j = Math.max(3, foot.j - r() * 24);   // spread down the face of the dune, as thin as they fell
    this.fall.push({ x, y: gr.y, vx: (r() + r() - 1) * 30, vy: r() * 12, c: 0, j, k: foot.k, z: foot.Z, colour: INK, s: r(), v: 0.7, big: this.cs });
  }
  get G() { return this.H * 0.75; }
  /** The next colour for poured sand: each of the landscape's in turn, in no fixed order, never the same twice running. */
  nextColour() {
    if (!this.bag?.length) { this.bag = [0, 1, 2, 3, 4, 5].sort(() => this.r() - 0.5); if (this.bag.at(-1) === this.lastColour) this.bag.reverse(); }
    return (this.lastColour = this.bag.pop());
  }
  /** On a dune, its own sand, so that it grows right there; from the sky, the next colour among the dunes below. */
  colourAt(x, y) {
    const was = this.lastColour, all = this.below(x, y).map(f => f.k), at = this.dunes.pick(x, y); if (at && all.includes(at.k)) return (this.lastColour = at.k);
    let k = this.nextColour(); for (let n = 0; n < 12 && all.length && (!all.includes(k) || (k === was && all.length > 1)); n++) k = this.nextColour(); return k;
  }
  /** Some grains of one colour let go at a point of the screen. They fall onto the dune of that colour, or if it
   *  no longer shows below, onto the one that does, as its own sand. */
  spill(x, y, n, spread, colour) {
    const d = this.dunes, r = this.r, H = this.H, all = this.below(x, y), under = d.pick(x, Math.min(H - 2, y));
    const foot = all.find(f => f.k === colour) || all.find(f => f.k === (under ? under.k : 2)) || all[0] || under; if (!foot) return;
    const k = foot.k; y = Math.min(y, d.yOf(foot.y, foot.Z) - H * 0.06);   // never from inside the dune
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, m = Math.sqrt(r()) * spread, [c, j] = this.scatter({ c: d.colOf(x + Math.cos(a) * m), j: foot.j }, 2.2);
      this.fall.push({ x: d.pxOf(c), y: y + Math.sin(a) * m * 0.8 - r() * 3, vx: Math.cos(a) * 16 * r(), vy: r() * H * 0.05 - H * 0.015, c, j, k, z: foot.Z, colour: -1, s: r(), v: HANDFUL, wait: r() * 0.3 });
    }
  }

  // the colours for this hour, weather and season; they ease from the old ones while the scene is running
  colours(snap) {
    const { time, wx } = this.look, s = this.season, night = time === 'night', hour = HOURS[time] || HOURS.day, [dayGrey, nightGrey, much, haze, flat] = WEATHER[wx] || WEATHER.clear;
    const sands = [...s.sands, '#e8b23a', night ? NIGHT_INK : s.ink].map(hex), grey = night ? nightGrey : dayGrey;
    // the sky keeps a breath of the season's farthest sand
    const sky = hour.sky.map((c, i) => { let q = mix(hex(c), sands[4], night ? 0.05 : i ? 0.05 : 0.09); return grey ? mix(q, hex(grey), much * (time === 'day' || night ? 1 : 0.7)) : q; });
    const to = {
      base: sands.flat(), dark: sands.flatMap(c => mix(c, shadeOf(c), hour.shade ** 0.5)), sun: hour.light.map(v => v * (wx === 'storm' ? 0.72 : wx === 'rain' ? 0.88 : 1)), skyTop: sky[0], sky: sky[1],
      ripple: s.ripple, rim: s.rim * (night ? 0.7 : 1), grain: s.grain, haze, flat_: flat, wet: wx === 'rain' || wx === 'storm' ? 1 : 0, snow: wx === 'snow' ? 1 : 0, night: night ? 1 : 0, dim: 0.5,
    };
    this.goal = to; this.ink = night ? NIGHT_INK : s.ink;
    if (snap || !this.now) { this.now = structuredClone(to); this.backdrop(); }
    this.easing = !snap; this.weatherSky(); this.cache = null;
  }
  easeColours(dt) {
    const e = Math.min(1, dt * 1.6); let far = 0;
    for (const [k, v] of Object.entries(this.goal)) if (typeof v === 'number') { far = Math.max(far, Math.abs(v - this.now[k])); this.now[k] += (v - this.now[k]) * e; } else v.forEach((x, i) => { far = Math.max(far, Math.abs(x - this.now[k][i])); this.now[k][i] += (x - this.now[k][i]) * e; });
    if (far < 0.004) { this.now = structuredClone(this.goal); this.easing = false; }
    this.backdrop();
  }
  /** The light comes low from the left until the afternoon is over, and from the right at dusk and by the moon. */
  aimLight(snap) {
    const { time, u = 0.5 } = this.look, p = Math.sin(Math.PI * u);
    this.Lto = unit(time === 'dawn' ? [-0.95, 0.3 + 0.1 * u, -0.12] : time === 'dusk' ? [0.95, 0.4 - 0.12 * u, -0.1] : time === 'night' ? [0.8, 0.42 + 0.12 * p, 0.05] : [-0.95 + 0.25 * u, 0.4 + 0.22 * p, -0.1]);
    if (snap || !this.L) this.L = this.Lto.slice();
  }
  drawLand() {
    const n = this.now, { skyTop, ...v } = n;
    this.stale = false; this.sinceLand = 0;
    this.view.land(this.L, { ...v, t: this.t, flash: this.flashV, px: [this.view.canvas.height, Math.max(1, this.gs)] });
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
        if (a > 150 - r() * 90) homes.push({ hx: Math.round(box.left) + (gx - 4) * cs, hy: Math.round(box.top - box.height * 0.18) + (gy - 4) * cs, shade: Math.floor(r() * 4) });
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
  /** A grain of a figure that is going: it works loose, the lowest first, and falls onto the dunes. */
  crumble(gr, left, span) {
    const r = this.r;
    const b = this.box, up = 1 - (gr.hy - b.top) / (b.height || 1);
    gr.state = 'out'; gr.t0 = this.t + Math.max(0, up) * 0.55 + r() * r() * 0.7 + ((gr.hx - left) / span) * 0.15;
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

  /* ---------- what happens ---------- */

  gust(strength) { this.gusts.push({ t0: this.t, s: strength }); }

  /** a click lets go of a handful of sand; every click its own, and it falls at once */
  pulse(strength = 1, x, y) {
    if (x == null) return;
    const rc = this.canvas.getBoundingClientRect();
    if (this.fall.length < 5000) this.spill(x - rc.left, y - rc.top, Math.round(620 * strength), 9, this.colourAt(x - rc.left, y - rc.top));
    this.cue?.('pour', (x - rc.left) / this.W);
  }
  /** A tornado's foot takes up what loose sand there is, and the wind drops it again a little way off. */
  lift(x, y, dt) {
    const d = this.dunes, r = this.r, at = d.pick(x, y); if (!at || this.fall.length > 5000) return;
    for (let n = dt * 420 + r(); n > 1; n--) {
      const [c, j] = this.scatter({ c: at.c, j: at.j }, 4), i = clampTo(j, 2, d.R - 3) * d.C + clampTo(c, 2, d.C - 3); let v = 0.25;
      if (d.sand[i] > GRAIN * at.Z) { d.sand[i] -= GRAIN * at.Z; d.wake(i % d.C, Math.floor(i / d.C)); v = 1; }
      const a = r() * TAU, b = this.H * (0.03 + r() * 0.07);
      this.fall.push({ x: x + Math.cos(a) * b, y: y - this.H * (0.03 + r() * 0.2), vx: -Math.sin(a) * 90, vy: -r() * 60, c, j: at.j + Math.sin(a) * 9, k: at.k, z: at.Z, colour: -1, s: r(), v });
    }
  }
  /** Figures still forming, or a rare sighting on its way past: gentle motion waits for them before coming to rest. */
  get astir() { return !!(this.caravan || this.mirage || this.tornado || this.meteors.length) || this.grains.some(gr => gr.state !== 'rest'); }
  thunder() { this.flashV = 1; this.gust(0.8); }

  /** Something seldom seen: a caravan, a mirage, a tornado, a fall of golden sand, or stars falling. */
  sight(name) {
    const r = this.r, night = this.look.time === 'night', dry = !['rain', 'storm', 'snow'].includes(this.look.wx), all = night ? ['caravan', 'gold', 'meteors'] : ['caravan', ...(dry ? ['mirage'] : []), 'tornado', 'gold']; name ||= all[Math.floor(r() * all.length)];
    if (name === 'caravan') {   // along the crest that shows most of itself
      const d = this.dunes, show = k => { let n = 0; for (let c = 0; c < d.C; c += 6) if (d.front[k][c] - d.crest[k][c] > d.H * 0.02) n++; return n; };
      const k = [1, 2, 3, 4].map(q => [q, show(q) * (q === this.walker.k ? 0.6 : 1)]).sort((a, b) => b[1] - a[1])[0][0]; this.caravan = new Caravan(d, k, r);
    } else if (name === 'mirage') this.mirage = new Mirage(this.dunes, r);
    else if (name === 'tornado') { this.tornado = new Tornado(this.dunes, r); this.cue?.('gust', this.tornado.dir > 0 ? 0.1 : 0.9); }
    else if (name === 'gold') { this.golden = 24; for (const q of this.streams) { q.on = false; q.timer = 0.2 + r() * 1.5; } }
    else for (let i = 0; i < 7; i++) this.meteors.push({ t0: this.t + i * 1.1 + r(), x: this.W * (0.15 + r() * 0.8), y: this.H * r() * 0.22, v: this.H * (0.7 + r() * 0.5), len: this.H * (0.1 + r() * 0.1) });
    this.cue?.('ting', 0.5);
  }

  /** Dust of a sand's own colour, thrown up or blown along. */
  puff(x, y, colour, k, vx, vy, life, size) { if (this.dust.length < 700) this.dust.push({ x, y, colour, k, vx, vy, life, age: 0, size, ph: this.r() * TAU }); }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, d = this.dunes, wx = this.look.wx;
    this.flashV *= Math.exp(-dt * 5);
    // the wind: a breath always, and gusts that rise fast and die away
    this.wind = 0.1 + 0.05 * Math.sin(t * 0.31) + (wx === 'dust' ? 0.35 : wx === 'storm' ? 0.25 : 0);
    for (const g of this.gusts) { const u = t - g.t0; this.wind = Math.max(this.wind, g.s * (u < 0.6 ? u / 0.6 : Math.exp(-(u - 0.6) * 0.8))); }
    this.gusts = this.gusts.filter(g => t - g.t0 < 7);
    if ((this.nextGust -= dt) < 0) { this.nextGust = wx === 'dust' ? 5 + r() * 6 : wx === 'storm' ? 9 + r() * 12 : 16 + r() * 20; this.gust(wx === 'dust' || wx === 'storm' ? 0.75 + r() * 0.25 : 0.4 + r() * 0.2); }
    if ((this.nextSight -= dt) < 0) { this.nextSight = 180 + r() * 300; this.sight(); }
    if (this.golden > 0 && (this.golden -= dt) <= 0) for (const q of this.streams) q.timer = Math.min(q.timer, r() * 2);
    if (this.easing) this.easeColours(dt);
    const L = this.L, to = this.Lto, off = Math.abs(L[0] - to[0]) + Math.abs(L[1] - to[1]) + Math.abs(L[2] - to[2]);
    if (off > 0.001) { const e = Math.min(1, dt * 0.8); this.L = unit(L.map((v, i) => v + (to[i] - v) * e)); }

    // the streams run, and dry up, and start somewhere else
    for (const q of this.streams) {
      q.timer -= dt; q.open = Math.max(0, Math.min(1, (q.open ?? 1) + (q.on ? dt : -dt) * 0.9));
      if (q.on ? q.timer < 0 : q.timer < 0 && q.open <= 0) { q.on = !q.on; if (q.on) { this.site(q); q.timer = 24 + r() * 34; } else q.timer = 4 + r() * 10; }
      if (q.open > 0) this.pour(q, dt);
    }
    const hand = this.hand;
    if (hand && (hand.wait -= dt) < 0) { hand.more += dt * 500; const n = Math.floor(hand.more); hand.more -= n; if (this.fall.length < 5000) this.spill(hand.x, hand.y, n, 4, this.lastColour); }
    // every grain falls, and where it lands it stays, or sets off a slide
    for (const p of this.fall) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.vy += this.G * dt; p.vx += ((this.wind - 0.1) * 34 + Math.sin(t * 2.1 + p.y * 0.012) * 5 - p.vx) * dt * 1.2; p.x += p.vx * dt; p.y += p.vy * dt;
      const c = d.colOf(p.x), i = Math.max(0, Math.min(d.C - 1, Math.round(c))), j = Math.max(2, Math.min(d.R - 3, Math.round(p.j)));
      const y = d.yOf(d.base[j * d.C + i] + d.sand[j * d.C + i], d.Z[j]);
      if (p.y < y) continue;
      p.gone = true;
      if (p.v < 2) d.drop(c, j, GRAIN * p.v * d.Z[j], p.colour); else { this.given = Math.min(this.full * 3, this.given + GRAIN * p.v);   // sand poured by hand is there to stay a good while
        for (let n = p.v / 4; n > 0; n--) { const [a, b] = this.scatter({ c, j }, 3); d.drop(a, b, GRAIN * 4 * d.Z[j], p.colour); }
      }
      if (p.s < 0.12 && y < d.front[p.k][i]) { this.puff(p.x, y - 1, p.colour, p.k, (r() - 0.5) * 60, -(8 + r() * 46) , 0.18 + r() * 0.35, 1 + r() * 0.5); const q = this.dust.at(-1); q.heavy = true; }
      else if (p.s > 0.985) this.puff(p.x, y - 2, p.colour, p.k, (r() - 0.4) * 24, -r() * 12, 0.8 + r(), 1);
    }
    this.fall = this.fall.filter(p => !p.gone && p.y < H + 30);
    const slide = (c, j, dir, much) => { if (r() > 0.05 || this.dust.length > 650) return; const i = j * d.C + c, z = d.Z[j], y = d.yOf(d.base[i] + d.sand[i], z), k = Math.round(d.ids[i]); if (y > d.front[k][c] - 1) return; this.puff(d.pxOf(c), y, d.cover[i] > 0.5 ? d.tint[i] : -1, k, dir * (14 + r() * 26), 10 + r() * 26, 0.25 + r() * 0.35, 1 + r() * 0.5); this.dust.at(-1).tone = dir * this.L[0] < 0 ? 0 : 2; };
    for (let n = 0; n < 4; n++) d.settle(n ? null : slide);
    // once there is much more loose sand than there was, all of it sinks as fast as more falls, too slowly to see
    if ((this.count -= dt) < 0) { this.count = 2; this.given *= 0.997; const over = d.amount() / (this.full + this.given) - 1; this.sink = Math.max(0, Math.min(0.02, over * 0.02)); }
    this.ebb = ((this.ebb || 0) + 1) % 24;
    // sand of another colour is worked in little by little; the clock's and the golden stay longest
    { const a = Math.floor((d.R / 24) * this.ebb), b = Math.floor((d.R / 24) * (this.ebb + 1)), m = 1 - (this.sink || 0) * dt * 24; let any = false; for (let i = a * d.C; i < b * d.C; i++) { if (m < 1 && d.sand[i]) { d.sand[i] *= m; any = true; } if (d.cover[i] > 0) { d.cover[i] = Math.max(0, d.cover[i] - dt * 24 * (d.tint[i] >= GOLD ? 0.005 : 0.02)); any = true; } } if (any) d.changed.fill(1, (a >> 4) * d.TC, ((b >> 4) + 1) * d.TC); }

    // spindrift off the crests, in the dune's own colour
    const blow = Math.max(0, this.wind - 0.06) * (wx === 'rain' || wx === 'snow' ? 0.25 : 1) * (W / 1440);
    for (let q = blow * 330 * dt + r(); q > 1; q--) {
      const k = Math.floor(r() * 6), c = Math.floor(r() * d.C), y = d.crest[k][c]; if (y > d.front[k][c] - 4) continue;
      const lift = 1 / d.rows[k].z ** 0.5; this.puff(d.pxOf(c), y - 1, -1, k, (50 + r() * 130) * lift * (0.5 + this.wind * 2.4), -(5 + r() * 24) * lift, 0.9 + r() * 1.7, (0.8 + r() * 1.1) * (0.6 + lift * 0.6));
    }
    for (const p of this.dust) {
      p.age += dt; p.vx += (this.wind * 170 / d.rows[p.k].z ** 0.5 - p.vx) * dt * 0.7; p.vy += (p.heavy ? 260 : 9) * dt; p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(t * 3 + p.ph) * 0.12;
    }
    this.dust = this.dust.filter(p => p.age < p.life && p.x < W + 20);

    this.walker.update(dt, d, wx === 'storm' || wx === 'dust' || wx === 'rain' ? 1.7 : 1);
    if (this.caravan && !this.caravan.update(dt, d)) this.caravan = null;
    if (this.mirage && !this.mirage.update(dt, this.pointer.on && this.mirage.covers(this.pointer.x, this.pointer.y))) this.mirage = null;
    if (this.tornado && !this.tornado.update(dt, d, r, (x, y, s) => this.lift(x, y, s))) this.tornado = null;
    this.meteors = this.meteors.filter(m => t < m.t0 + 1.1);
    for (const p of this.sky) { p.y += p.v * dt; p.x += (this.wind * (p.snow ? 90 : 210) + (p.snow ? Math.sin(t * 1.3 + p.ph) * 14 : 0)) * dt; if (p.y > H + 20) { p.y = -20; p.x = r() * W * 1.2 - W * 0.2; } if (p.x > W + 20) p.x -= W + 40; }

    // the figures: blown away, blown in, or stirred by the pointer and settling back
    const P = this.pointer, stirring = P.on && t - P.lastMove < 0.2 && this.near(P.x, P.y);
    let moving = false;
    for (const gr of this.grains) {
      if (gr.state === 'out') {
        moving = true;
        if (t < gr.t0) continue;
        gr.a = 0; this.shed(gr);   // from here on it is a falling grain like any other
      } else if (gr.state === 'in') {
        moving = true;
        const u = Math.max(0, Math.min(1, (t - gr.t0) / gr.dur)), e = ease(u);
        gr.x = gr.sx + (gr.hx - gr.sx) * e; gr.y = gr.sy + (gr.hy - gr.sy) * e; gr.a = Math.min(1, u * 1.8);
        if (u >= 1) { gr.state = 'rest'; gr.x = gr.hx; gr.y = gr.hy; gr.a = 1; }
      } else if (stirring || this.stir > 0) {
        if (stirring) { const dx = gr.hx + gr.ox - P.x, dy = gr.hy + gr.oy - P.y, d2 = dx * dx + dy * dy; if (d2 < 900) { const l = Math.sqrt(d2) || 1, f = (1 - l / 30) * 900 * dt; gr.vx += (dx / l) * f + P.vx * 4 * dt; gr.vy += (dy / l) * f; } }
        gr.vx += -gr.ox * 30 * dt; gr.vy += -gr.oy * 30 * dt; gr.vx *= Math.exp(-dt * 7); gr.vy *= Math.exp(-dt * 7);
        gr.ox += gr.vx * dt; gr.oy += gr.vy * dt; gr.x = gr.hx + gr.ox; gr.y = gr.hy + gr.oy;
      }
    }
    if (this.stir > 0) { this.stir -= dt; moving = true; if (this.stir <= 0) for (const gr of this.grains) if (gr.state === 'rest') { gr.ox = gr.oy = gr.vx = gr.vy = 0; gr.x = gr.hx; gr.y = gr.hy; } }
    if (moving) { this.grains = this.grains.filter(gr => gr.state !== 'out' || gr.a > 0); this.cache = null; }

    // the land is drawn again only when sand has moved on it or the light has changed
    this.sinceShade += dt; this.sinceLand += dt;
    const lit = off > 0.001 || this.easing || this.flashV > 0.01 || this.flashed; this.flashed = this.flashV > 0.01;
    if (this.sinceLand > 0.06) {
      const rows = d.lay(); if (rows) { this.view.upload(d, ...rows); this.stale = this.dim = true; }
      if (this.sinceShade > (off > 0.001 ? 0.1 : 0.25) && (this.dim || off > 0.001)) { this.sinceShade = 0; this.dim = false; d.outline(); this.view.shadows(this.L); this.stale = true; }
      if (this.stale || lit) this.drawLand();
    }
  }
  /* ---------- drawing ---------- */

  backdrop() {
    const n = this.now, W = this.W, H = this.H, b = this.back, s = 0.5; if (!n) return;
    b.width = Math.round(W * s); b.height = Math.round(H * s);
    const g = b.getContext('2d'); g.scale(s, s);
    const lg = g.createLinearGradient(0, 0, 0, H * 0.62); lg.addColorStop(0, css(n.skyTop)); lg.addColorStop(0.55, css(mix(n.skyTop, n.sky, 0.5))); lg.addColorStop(1, css(n.sky)); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    // a glow low over the far dunes, and at night the dark drawing in at the corners
    const x = W * (this.look.time === 'dusk' ? 0.78 : this.look.time === 'dawn' ? 0.22 : 0.5), rg = g.createRadialGradient(x, H * 0.56, 0, x, H * 0.56, Math.max(W, H) * 0.55), q = n.night;
    rg.addColorStop(0, `rgba(${q > 0.5 ? '64,130,214' : '255,255,250'},${q > 0.5 ? 0.42 * q : 0.5})`); rg.addColorStop(1, 'rgba(255,255,255,0)'); if (q > 0.5) rg.addColorStop(0.999, 'rgba(64,130,214,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }
  weatherSky() {
    const wx = this.look.wx, r = this.r, snow = wx === 'snow', n = snow ? 170 : wx === 'rain' ? 210 : wx === 'storm' ? 330 : 0;
    this.sky = Array.from({ length: Math.round((n * this.W * this.H) / 1.3e6) }, () => { const z = r(); return { snow, x: r() * this.W, y: r() * this.H, v: snow ? 28 + z * 60 : this.H * (1 + z * 0.8), s: snow ? 1 + z * 2.2 : 0.6 + z * 0.7, len: 12 + z * 20, a: 0.25 + z * 0.5, ph: r() * TAU }; });
    this.stars ||= Array.from({ length: 110 }, () => [r(), r() * 0.5, 0.4 + r() * 0.9, r() * TAU]);
  }

  // the figures, drawn grain by grain (or from a cache while they lie still), each grain over a speck of shadow
  drawFigures(g) {
    if (!this.grains.length) return;
    const ink = this.ink, night = this.look.time === 'night', cs = this.cs;
    const shades = [-0.12, -0.04, 0.04, 0.12].map(v => (v < 0 ? mixHex(ink, '#000000', -v) : mixHex(ink, '#ffffff', v)));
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

  /** A sand's colour as it looks in this light, in three tones. */
  tones(c, k = 0, air = false) {
    if (c < 0) c = k;
    const n = this.now, sig = this.easing ? this.t : 0; if (this.toneSig !== sig || this.toneOf !== this.goal) { this.toneCache = []; this.toneSig = sig; this.toneOf = this.goal; }
    // pale sand falling past a pale sky shows by its shaded side
    const at = air ? c + 9 : c, lit = n.base.slice(c * 3, c * 3 + 3), pale = air && n.night < 0.5 && lit[0] * 0.3 + lit[1] * 0.59 + lit[2] * 0.11 > 0.7;
    return this.toneCache[at] ||= (pale ? [1, 0.7, 0.4] : [0.55, 0.15, 0]).map(u => css(mix(lit, n.dark.slice(c * 3, c * 3 + 3), u).map((v, i) => v * n.sun[i])));
  }
  /** The falling grains: each a short streak, longer the faster it goes, in one of three tones of its sand. */
  drawFall(g) {
    const d = this.dunes, H = this.H, lots = new Map(), thin = this.cs === 3 ? 1.2 : 0.95;
    for (const p of this.fall) {
      const c = Math.max(0, Math.min(d.C - 1, Math.round(d.colOf(p.x)))); if (p.y > d.front[p.k][c]) continue;   // behind a nearer dune
      const key = (p.colour < 0 ? p.k : p.colour) * 3 + Math.floor(p.s * 3); (lots.get(key) || lots.set(key, []).get(key)).push(p);
    }
    for (const [key, ps] of lots) {
      const n = key; g.globalAlpha = 0.95; g.fillStyle = this.tones(Math.floor(n / 3), 0, true)[n % 3]; g.beginPath();
      for (const p of ps) { const w = p.big && p.vy < 160 ? p.big : thin * (0.75 + ((p.s * 37) % 1) * 0.7), l = w + Math.min(H * 0.008, Math.max(0, p.vy) * 0.006); g.rect(p.x - w / 2, p.y - l, w, l); }
      g.fill();
    }
    g.globalAlpha = 1;
  }

  render() {
    if (!this.dunes) return;
    const g = this.ctx, k = this.k, W = this.W, H = this.H, t = this.t, d = this.dunes, n = this.now, night = n.night > 0.5;
    g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0, W, H);
    if (night && ['clear', 'haze'].includes(this.look.wx)) for (const [x, y, s, ph] of this.stars) { g.fillStyle = `rgba(214,228,255,${(0.35 + 0.25 * Math.sin(t * 1.3 + ph)) * (1 - y * 1.5)})`; g.fillRect(x * W, y * H, s * 1.4, s * 1.4); }
    for (const m of this.meteors) { const u = t - m.t0; if (u < 0) continue; const x = m.x - u * m.v * 0.8, y = m.y + u * m.v * 0.42, a = Math.sin(Math.min(1, u / 1.1) * Math.PI), q = g.createLinearGradient(x, y, x + m.len * 0.88, y - m.len * 0.46); q.addColorStop(0, `rgba(255,250,235,${a})`); q.addColorStop(1, 'rgba(180,205,255,0)'); g.strokeStyle = q; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + m.len * 0.88, y - m.len * 0.46); g.stroke(); }
    g.drawImage(this.view.canvas, 0, 0, W, H);
    const inkDark = night ? '#0a1020' : css(mix(hex(this.season.ink), [0.06, 0.04, 0.05], 0.5));
    this.trees?.draw(g, d, this.L, t, this.wind, night);
    if (this.mirage) this.mirage.draw(g, d, t, this.view.canvas, k, { sky: css(mix(n.sky, hex('#8fc6e6'), 0.45)), glow: css(mix(n.sky, [1, 1, 1], 0.6)), ghost: css(mix(hex(this.season.ink), n.sky, 0.25)) });
    this.caravan?.draw(g, d, this.L, inkDark, night, this.wind, [2, 3, 1].map(i => css(mix(n.base.slice(i * 3, i * 3 + 3), [0, 0, 0], night ? 0.5 : 0.25))));
    this.walker.draw(g, d, this.L, inkDark, night, this.wind);
    this.tornado?.draw(g, d, t, q => this.tones(q), this.L);
    this.drawFall(g);
    // dust and spindrift, a batch to each colour and strength
    const lots = new Map();
    for (const p of this.dust) { const a = Math.ceil(Math.min(1, (1 - p.age / p.life) * 1.6) * 3), key = ((p.colour < 0 ? p.k : p.colour) * 3 + (p.tone ?? 2)) * 4 + a; if (a > 0) (lots.get(key) || lots.set(key, []).get(key)).push(p); }
    for (const [key, ps] of lots) { g.globalAlpha = (key % 4) / 3 * 0.85; g.fillStyle = this.tones(Math.floor(key / 12))[Math.floor(key / 4) % 3]; g.beginPath(); for (const p of ps) g.rect(p.x, p.y, p.size * 1.25, p.size); g.fill(); }
    g.globalAlpha = 1;
    if (this.look.wx === 'dust') { for (let i = 0; i < 3; i++) { const x = ((t * (90 + i * 50) + i * W * 0.5) % (W * 1.8)) - W * 0.4, q = g.createRadialGradient(0, 0, 0, 0, 0, 1); const c = night ? '90,66,48' : '222,176,116'; q.addColorStop(0, `rgba(${c},0.34)`); q.addColorStop(1, `rgba(${c},0)`); g.save(); g.translate(x, H * (0.62 + i * 0.1)); g.scale(W * 0.42, H * 0.17); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } }
    if (this.sky.length) {
      if (this.sky[0].snow) { g.fillStyle = night ? '#dfe8f8' : '#ffffff'; for (const p of this.sky) { g.globalAlpha = 0.4 + p.a * 0.6; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); } }
      else { g.strokeStyle = night ? '#a9bbd8' : '#eef4f8'; const tilt = this.wind * 0.35; for (const b of [0.35, 0.6]) { g.globalAlpha = b * 0.8; g.lineWidth = b * 2; g.beginPath(); for (const p of this.sky) if ((p.a > 0.5) === (b > 0.5)) { g.moveTo(p.x, p.y); g.lineTo(p.x - p.len * tilt, p.y - p.len); } g.stroke(); } }
      g.globalAlpha = 1;
    }
    this.drawFigures(g);
    if (this.flashV > 0.01) { g.fillStyle = `rgba(235,242,255,${(this.flashV * 0.22).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = !this.gentle && (this.fall.length || this.stir > 0 || this.wind > 0.35 || this.grains.some(gr => gr.state !== 'rest')), dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)) return;   // up to 60 frames a second while something quick happens, 30 to 40 otherwise
      this.last = now; this.slow = dt > 1 / 22 ? (this.slow || 0) + 1 : Math.max(0, (this.slow || 0) - 1);
      if (this.slow > 24 && this.budget > 6e5) { this.budget = Math.max(5e5, this.canvas.width * this.canvas.height * 0.7); this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the dunes as they lie, sand hanging in the air, the figures in place. */
  renderStill() {
    if (!this.dunes) return;
    for (const gr of this.grains) if (gr.state === 'in') { gr.state = 'rest'; gr.x = gr.hx; gr.y = gr.hy; gr.a = 1; }
    this.grains = this.grains.filter(gr => gr.state !== 'out');
    this.cache = null; this.drawLand(); this.render();
  }

  destroy() {
    this.running = false; this.stop(); this.view.destroy();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); removeEventListener('pointerup', this.onUp); removeEventListener('pointercancel', this.onUp);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
