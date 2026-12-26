// The glass garden. Everything in it is blown from molten glass: when the tab opens, stems are drawn up out of the floor
// like threads and each flower, fruit and vegetable swells at the end of one in breaths, glowing orange, and cools to its
// colour. Every so often one softens and is blown again, and a blowpipe reaches in from the side with a glowing gather on
// its tip, blows it up breath by breath, shapes it into a butterfly, lets it cool and sets it free.
//
// Butterflies visit the flowers, birds perch on two fruiting branches and fly between them, a hummingbird drinks, and a
// crab scuttles over the floor and waves when you come near. Click a fruit or a vegetable and it does what its kind does
// (produce.js): the orange peels, the pomegranate opens and scatters its seeds, the corn pops; then its parts glow, close
// and are whole again. Click a flower and it is blown anew; click a creature and it answers (they make no sound otherwise);
// click the air and something is blown there. Glass beads fall
// as rain and break into rings, snow frosts every upper edge, wind bends the stems and thunder rings them all.
//
// Drawn on a plain 2D canvas. The studio is painted once for each look (beds.js); each piece is blown once (glass.js,
// garden.js, creatures.js) and laid down each frame, with the coloured light it throws on the floor.

import { Furnace, TAU, clamp, mixHex, rgba, rngOf, rod } from './glass.js';
import { PIECES, branch } from './garden.js';
import { MAKE, draw } from './creatures.js';
import { AIR, BEDS, GROUND, HOUR, LOW, STEM, TALL, paintBack, sunAt } from './beds.js';
import { SIGHTS } from './sights.js';
import { PARTS } from './parts.js';
import { DROP, HUNG, REACT, SIZE, WHOLE, dye, isGlasswork, sheet } from './produce.js';

const { sin, cos, abs, max, min, PI } = Math;
const ease = q => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
// a piece filling in three breaths, q 0..1
const puff = q => (q <= 0 ? 0 : q >= 1 ? 1 : 0.1 + 0.9 * (1 - (1 - q) ** 2) + 0.055 * sin(q * TAU * 3) * (1 - q * 0.5));
const VOICE = { bird: 'bluebird', hummingbird: 'hummingbird', butterfly: 'flutter', crab: 'octopus' };

export class GlassGarden {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, baseTop?: () => number|null}} opts baseTop: where the page's bottom row begins */
  constructor(canvas, { interactive = true, baseTop = null } = {}) {
    this.baseTop = baseTop; this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.back = document.createElement('canvas'); this.F = new Furnace();
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flash = 0; this.gust = 0; this.busy = 0; this.r = rngOf((Date.now() & 0xffff) + 17);
    this.pointer = { x: -999, y: -999, on: false };
    this.plants = []; this.fruit = []; this.beasts = []; this.beads = []; this.clouds = []; this.fall = []; this.rings = []; this.sparks = []; this.flies = []; this.pipe = null; this.rare = null; this.seen = [];
    this.nextPipe = 9 + this.r() * 5; this.nextBlow = 12; this.nextSpark = 3; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300;
    this.onMove = e => { const r = canvas.getBoundingClientRect(); this.stir(e.clientX - r.left, e.clientY - r.top); };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onLeave = () => { this.pointer.on = false; this.pointer.x = -999; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) { addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true }); document.documentElement.addEventListener('pointerleave', this.onLeave); }
    document.addEventListener('visibilitychange', this.onVis);
    // a sheet of fruit has come: what was waiting for it is blown now
    this.arrive = kind => {
      if (!this.pics || this.gone) return; const now = this.t + 0.1;
      this.plants.forEach((p, i) => { if ((p.fruit || p.kind)[0] !== kind) return; const w = p.fruit ? p.bears : p.pic; if (!w?.wait) return; this.fill(p); if (this.running) p.born = max(p.born, now + (i % 4) * 0.15 - (p.h ? 0.95 : 0)); });
      this.fruit.forEach((f, i) => { if (f.d[0] === kind && f.pic?.wait) { f.pic = this.piece(f.d, f.s, true); if (this.running) f.born = max(f.born, now + (i % 4) * 0.2); } });
      if (!this.raf) this.render();
    };
    this.measure();   // blown at the first setLook, which follows at once
  }

  measure() {
    const r = this.canvas.getBoundingClientRect(), w = max(1, r.width || innerWidth), h = max(1, r.height || innerHeight);
    const k = min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k), was = [this.W, this.H, this.k].join();
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k; this.u = clamp(min(h / 900, w / 1250), 0.42, 2.4);
    return was !== [w, h, k].join();
  }
  // the page asks when its fonts arrive too, though nothing has changed
  resize() { if (this.measure() && this.bed) { this.compose(false); this.paint(); } if (!this.raf) this.render(); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const was = this.look, key = l => [l.time, l.wx, l.season, l.moon?.lit?.toFixed(2)].join();
    this.look = { ...was, ...look };
    const fresh = !this.bed || was.season !== this.look.season;
    if (fresh || key(was) !== key(this.look)) { this.compose(fresh); this.paint(); }
    if (!this.raf) this.render();
  }

  /* ---------- the planting ---------- */

  compose(fresh) {
    const { W, H, u, r } = this, L = this.look, bed = this.bed = BEDS[L.season] || BEDS.summer, air = this.air = AIR[L.wx] || AIR.clear; this.h = HOUR[L.time] || HOUR.day; this.night = !!this.h.night;
    const old = fresh ? [] : this.plants, oldFruit = fresh ? [] : this.fruit, y = lane => H * (0.735 + lane * 0.125);
    const slim = clamp(W / H / 1.45, 0.3, 1), keep = (x, i) => slim > 0.75 || i % 2 === 0 || abs(x - 0.5) < 0.2;   // a narrow window holds fewer
    const grow = (q, o, i) => { const was = old.find(p => p.id === o.id), p = { sw: 0, swv: 0, sq: 0, sqv: 0, blow: 0, ph: r() * TAU, ...o, s: o.size * u, y: y(o.lane), x: o.x * W, h: (o.stem || 0) * u, born: this.t + q }; if (was) for (const f of ['sw', 'swv', 'sq', 'sqv', 'blow', 'ph', 'born', 'play', 'cool']) p[f] = was[f]; p.i = i; return p; };
    this.plants = [];
    bed.tall.forEach((d, i) => { const [x, lane, size, stem, lean] = TALL[i]; if (keep(x, i)) this.plants.push(grow(0.2 + (i % 4) * 0.45 + r() * 0.3, d.fruit ? { id: 't' + i, tall: true, fruit: [d.fruit[0], ...d.args.slice(0, 1)], x, lane, size, stem: max(stem, 172) * 1.08, lean } : { id: 't' + i, tall: true, kind: d, x, lane, size, stem: d[0] === 'bell' ? stem * 0.8 : stem, lean }, i)); });
    bed.ground.forEach((d, i) => { const [x, lane, size] = GROUND[i]; if (keep(x, i + 1) || i === 1) this.plants.push(grow(0.9 + i * 0.4, { id: 'g' + i, kind: d, x, lane, size: size * (SIZE[d[0]] || 1), lean: 0 }, i)); });
    LOW.forEach(([x, lane, size, stem, lean], i) => this.plants.push(grow(1.4 + i * 0.25, { id: 'l' + i, kind: bed.low[i % 3], x, lane, size, stem, lean }, i)));
    this.plants.sort((a, b) => a.y - b.y);
    // two branches reach in from the sides, with fruit on them
    const arm = (side, y0, pts, n) => ({ side, x: side < 0 ? -12 * u : W + 12 * u, y: H * y0, pts, ph: r() * TAU, n, a: 0, av: 0 });
    this.arms = [arm(-1, 0.185, [[0, 0], [70, 8], [135, -6], [205, 10], [268, 4], [322, 22]], 3), arm(1, 0.225, [[0, 0], [60, 10], [118, -2], [176, 12], [226, 8]], 2)];
    this.fruit = []; let n = 0;
    for (const [ai, a] of this.arms.entries()) for (let i = 0; i < a.pts.length - 1; i++) {
      if (a.side < 0 ? i % 2 : i === 2) continue; const j = i % 2 || !i, [p, q] = [a.pts[i], a.pts[i + 1]], m = j ? 0.75 : 0.25, d = bed.hang[(ai + i + j) % bed.hang.length], was = oldFruit[n];
      this.fruit.push({ d, arm: a, at: [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m], drop: d[0] === 'blossom' ? 0 : 6 + ((n * 47) % 60), s: u * (HUNG[d[0]] || (d[0] === 'blossom' ? 1.15 : 1.2)), play: was?.play, cool: was?.cool, a: was?.a || 0, av: was?.av || 0, sq: 0, sqv: 0, blow: 0, ph: r() * TAU, born: was?.born ?? this.t + 1.2 + n * 0.22 }); n++;
    }
    // what lies about still belongs to the piece it came from
    this.beads = this.beads.map(b => ({ ...b, p: b.p.arm ? this.fruit[oldFruit.indexOf(b.p)] : this.plants.find(p => p.id === b.p.id) })).filter(b => b.p);
    this.perches = this.arms.flatMap(a => a.pts.slice(2).map((p, i) => ({ arm: a, p, i })));
    const walk = max(H * 0.77, min(H * 0.842, (this.baseTop?.() ?? H) - 12 * u));   // the crab keeps clear of the page's bottom row
    if (fresh) {
      this.beads = []; const b = (kind, cols, o) => ({ kind, cols, x: 0, y: 0, vx: 0, vy: 0, face: 1, fly: 0, flap: r() * 9, t: 0, ph: r() * TAU, look: 0, call: 0, down: 0, stretch: 0, shake: 0, wave: 0, hide: 0, go: 0, step: 0, tilt: 0, sq: 0, sqv: 0, act: null, left: 0, wait: 1 + r() * 3, heat: 0, ...o });
      this.new = b; const spots = this.perches;
      this.beasts = [...bed.birds.map((c, i) => b('bird', c, { perch: spots[i ? spots.length - 1 : 2], size: 0.98, stay: 7 + r() * 8 })), ...Array.from({ length: 5 }, (_, i) => b('butterfly', bed.wings[i % bed.wings.length], { size: 0.5 + r() * 0.16, x: W * (0.1 + 0.8 * r()), y: H * (0.35 + 0.3 * r()), fly: 1 })),
        ...(bed.hummer ? [b('hummingbird', bed.hummer, { size: 0.9, x: W * 1.05, y: H * 0.4, fly: 1 })] : []), b('crab', ['#ff4a1c'], { size: 0.72, x: W * 0.4, y: walk, to: W * 0.55 })];
      for (const a of this.beasts) a.show = this.t + 2.4 + r() * 2;
      this.leave(); this.pipe = null;
    } else for (const a of this.beasts) { if (a.perch && !a.from) a.perch = this.perches[min(this.perches.length - 1, this.perches.findIndex(p => p.i === a.perch.i && p.arm.side === a.perch.arm.side))] || this.perches[0]; if (a.kind === 'crab') { a.y = walk; a.x = clamp(a.x, W * 0.3, W * 0.7); a.to = W * 0.5; } if (a.on) a.on = null; if (a.from) { a.perch = this.perches[0]; a.from = null; } }
    this.pipe = null;
    this.clouds = Array.from({ length: air.clouds }, (_, i) => { const o = this.clouds[i]; return { x: o?.x ?? W * ([0.16, 0.84, 0.5, 0.32, 0.66, 0.02, 0.96][i]), y: H * [0.13, 0.1, 0.06, 0.2, 0.15, 0.27, 0.3][i], s: u * [1, 0.8, 0.65, 0.7, 0.9, 0.8, 0.7][i], v: 4 + i * 1.3, i }; });
    this.fall = Array.from({ length: air.rain || air.snow || air.motes || 0 }, () => this.faller(air.rain ? 'rain' : air.snow ? 'snow' : 'mote', true));
    if (!air.rain && !air.snow) { if (bed.petals) for (let i = 0; i < 14; i++) this.fall.push(this.faller('petal', true)); if (bed.fallen) for (let i = 0; i < 12; i++) this.fall.push(this.faller('leaf', true)); }
    this.flies = this.night && !air.rain ? Array.from({ length: 16 }, () => ({ x: r() * W, y: H * (0.45 + r() * 0.4), ph: r() * TAU, f: 0.3 + r() * 0.5 })) : [];
  }
  faller(kind, any) { const { r, W, H, u } = this; return { kind, x: r() * W * 1.2 - W * 0.1, y: any ? r() * H * 0.9 : -20, land: H * (0.73 + r() * 0.26), s: u * (0.6 + r() * 0.7), v: { rain: 520 + r() * 200, snow: 34 + r() * 30, mote: 10, petal: 30 + r() * 18, leaf: 40 + r() * 20 }[kind] * u, ph: r() * TAU, rot: r() * TAU, i: Math.floor(r() * 3) }; }

  /* ---------- blowing the pieces ---------- */

  // a picture of its own, w×h units with its origin at (ox, oy), to be laid at s garden units to a unit
  make(w, h, ox, oy, s, d) { return this.F.make(w, h, ox, oy, this.k * s * this.u, d); }
  piece(d, s, hung) {
    if (isGlasswork(d[0])) return this.whole(d, s, hung);
    const [kind, ...args] = d, size = Math.round(s / this.u * 12) / 12, key = d.join() + size; let p = this.pics.get(key);
    if (!p) { const [w, h, ox, oy, f] = PIECES[kind]; p = this.make(w, h, ox, oy, size, G => f(G, ...args)); this.pics.set(key, p); }
    return p;
  }
  // a part of a fruit off its sheet, in the light of the hour; null until its sheet has come
  part(d, name, s) {
    const size = Math.max(0.1, Math.round(s / this.u * 12) / 12), key = d.join() + name + size; let p = this.pics.get(key); if (p) return p;
    const img = sheet(d[0], this.arrive); if (!img) return null; const [sx, sy, sw, sh, w, h, ox, oy] = PARTS[d[0]][name];
    p = this.make(w, h, ox, oy, size, () => {}); this.lit(p.c, g => { g.filter = dye(d); g.drawImage(img, sx, sy, sw, sh, 0, 0, p.c.width, p.c.height); }); this.pics.set(key, p); return p;
  }
  /** A whole one, put together from its parts if it has to be. */
  whole(d, s, hung) {
    const kind = d[0], name = hung && PARTS[kind].hung ? 'hung' : 'whole', made = WHOLE[kind]; if (!made) return this.part(d, name, s) || this.blank(PARTS[kind][name].slice(4));
    const size = Math.round(s / this.u * 12) / 12, key = d.join() + size; let p = this.pics.get(key); if (p) return p; if (!sheet(kind, this.arrive)) return this.blank(made);
    const [w, h, ox, oy, how] = made; p = this.make(w, h, ox, oy, size, () => {}); const g = p.c.getContext('2d'); g.setTransform(p.c.width / w, 0, 0, p.c.height / h, ox * p.c.width / w, oy * p.c.height / h); g.imageSmoothingQuality = 'high';
    how((n, x, y, z = 1, a = 0, qx = 1, qy = 1) => this.lay(g, this.part(d, n, s), x, y, z, a, qx, qy), g); this.pics.set(key, p); return p;
  }
  blank([w, h, ox, oy]) { const c = document.createElement('canvas'); c.width = c.height = 1; return { c, w, h, ox, oy, wait: true }; }
  // draws into c and gives it the colour of the light, and frost on its upper side when it is cold
  lit(c, d) {
    const g = c.getContext('2d'), L = this.hue, [a, b, e] = L.light || [1, 1, 1], q = (this.night ? 0.66 : this.look.time === 'dusk' ? 0.86 : 1) * (1 - (this.air.dull || 0) * 0.16), v = x => Math.round(255 * min(1, x * q)); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; d(g); g.filter = 'none';
    if (v(a) + v(b) + v(e) < 762) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${v(a)},${v(b)},${v(e)})`; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(o, 0, 0); if (this.night) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; g.drawImage(o, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(o, 0, 0); } }
    if (L.frost) { g.globalCompositeOperation = 'source-atop'; const f = g.createLinearGradient(0, 0, c.width * 0.12, c.height * 0.62); f.addColorStop(0, `rgba(246,251,255,${L.frost * 1.1})`); f.addColorStop(0.5, `rgba(240,248,255,${L.frost * 0.4})`); f.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
    g.globalCompositeOperation = 'source-over';
  }
  kit(kind, cols) { const s = { butterfly: 0.62, bird: 1, hummingbird: 0.95, crab: 0.75 }[kind], key = kind + cols; return this.made[key] || (this.made[key] = MAKE[kind]((w, h, ox, oy, d) => this.make(w, h, ox, oy, s, d), cols)); }

  paint() {
    const { W, H, k, u, h, air, bed, look } = this, dull = air.dull || 0, cold = look.wx === 'snow' ? 0.6 : look.season === 'winter' ? 0.22 : 0, D = { amb: 0.98, gather: 0.75, spec: 1, ...h.light };
    this.hue = this.F.light = { ...D, gather: D.gather * (1 - dull * 0.5), amb: D.amb * (1 - dull * 0.12), spec: D.spec * (1 - dull * 0.45), frost: cold };
    this.pics = new Map(); this.made = {}; this.casts = new Map();
    for (const p of this.plants) {
      this.fill(p); if (p.fruit) { p.leaf = this.piece(['leaf'], p.s * 0.9); }
      if (p.stem && !p.fruit) p.leaf = this.piece([p.i % 3 === 1 ? 'blade' : 'leaf', p.i % 2 ? '#2fae5c' : '#1f9e6a'], p.s * 0.95);
    }
    for (const f of this.fruit) f.pic = this.piece(f.d, f.s, true);
    this.kits = { butterfly: bed.wings.map(c => this.kit('butterfly', c)) };
    for (const a of this.beasts) a.kit = this.kit(a.kind, a.cols);
    for (const a of this.arms) a.pic = this.make(400, 170, 14, 80, 1, G => branch(G, a.pts, 12, bed.leaves, bed.bark, a.side < 0 ? 5 : 9));
    const one = (w, d) => this.make(w, w, w / 2, w / 2, 1, d), nt = this.night;
    this.sunS = look.time === 'night' ? this.make(110, 110, 55, 55, 1, G => G.ball(0, 0, 50, 50, '#fff6dc', { solid: 0.3, alpha: 0.95 })) : this.make(110, 110, 55, 55, 1, G => { G.ball(0, 0, 50, 50, h.sun, { solid: 0.4, alpha: 0.92 }); });
    this.cloudS = [[[-44, 8, 24], [42, 9, 23], [-16, -8, 32], [18, -4, 28], [0, 12, 26]], [[-30, 6, 21], [28, 5, 23], [-3, -6, 27]]].map(list => this.make(170, 100, 85, 54, 0.9, G => { for (const [x, y, R] of list) G.ball(x, y, R, R * 0.88, mixHex(nt ? '#8a9ad8' : '#f4fbff', '#6a7488', dull * 0.7), { solid: 0.1, alpha: nt ? 0.3 : 0.5, deep: 0.8 }); }));
    this.dropS = this.make(14, 34, 7, 17, 1, G => G.piece([-5, -15, 5, 15], s => { s.fillStyle = nt ? '#a8c4ff' : '#bfe0f8'; s.beginPath(); s.moveTo(0, -14); s.bezierCurveTo(1, -4, 4.4, 3, 4.4, 8); s.bezierCurveTo(4.4, 15, -4.4, 15, -4.4, 8); s.bezierCurveTo(-4.4, 3, -1, -4, 0, -14); s.fill(); }, { solid: 0.7, alpha: 0.75 }));
    this.flakeS = one(26, G => { const { g } = G; g.lineCap = 'round'; g.strokeStyle = nt ? 'rgba(210,225,255,0.9)' : 'rgba(150,190,225,0.95)'; for (const [w, c] of [[2.6, 0], [1.2, 1]]) { g.lineWidth = w; if (c) g.strokeStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = cos(a), y = sin(a); g.moveTo(0, 0); g.lineTo(x * 10, y * 10); g.moveTo(x * 6, y * 6); g.lineTo(x * 6 + cos(a + 0.9) * 3.6, y * 6 + sin(a + 0.9) * 3.6); g.moveTo(x * 6, y * 6); g.lineTo(x * 6 + cos(a - 0.9) * 3.6, y * 6 + sin(a - 0.9) * 3.6); } g.stroke(); } });
    this.leafS = (bed.fallen || (bed.petals ? [bed.petals] : [])).map(c => one(24, G => G.piece([-11, -7, 11, 7], s => { s.fillStyle = c; s.beginPath(); s.moveTo(-10, 0); s.quadraticCurveTo(0, -8, 10, 0); s.quadraticCurveTo(0, 8, -10, 0); s.fill(); }, { solid: 0.4 })));
    this.gatherS = this.make(80, 80, 40, 40, 1, G => G.ball(0, 0, 36, 36, '#ffa030', { solid: 0.5, alpha: 0.95 }));
    this.glows = {}; const c = this.back; c.width = this.canvas.width; c.height = this.canvas.height; const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    paintBack(g, W, H, k, look, h, air, bed, this.plants.filter(p => p.tall && p.pic).map(p => p.pic), u);
  }

  fill(p) { if (p.fruit) p.bears = this.piece(p.fruit, p.s * HUNG[p.fruit[0]]); else p.pic = this.piece(p.kind, p.s); }

  /** The same piece still molten: yellow in the middle, orange to the edge. */
  hot(p) {
    if (p.molten) return p.molten; const c = document.createElement('canvas'), w = c.width = max(1, p.c.width >> 1), h = c.height = max(1, p.c.height >> 1), g = c.getContext('2d');
    g.drawImage(p.c, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; const q = g.createRadialGradient(w * 0.5, h * 0.6, 0, w * 0.5, h * 0.5, max(w, h) * 0.6); q.addColorStop(0, 'rgba(255,240,160,0.94)'); q.addColorStop(0.45, 'rgba(255,164,40,0.9)'); q.addColorStop(1, 'rgba(240,62,10,0.88)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.8; g.drawImage(p.c, 0, 0, w, h); return (p.molten = c);
  }
  /** The coloured light it throws on the floor: its own picture, blurred, with bright threads where the glass gathers it. */
  cast(p) {
    if (p.thrown) return p.thrown; const q = 0.3, m = 8, c = document.createElement('canvas'), w = c.width = Math.ceil(p.c.width * q) + m * 2, h = c.height = Math.ceil(p.c.height * q) + m * 2, g = c.getContext('2d'), [sh, a] = this.h.shade;
    g.filter = `blur(${max(1, 2.2 * this.k * this.u).toFixed(1)}px) saturate(1.7)`; g.drawImage(p.c, m, m, w - m * 2, h - m * 2); g.filter = 'none';
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(sh, a * 1.3); g.fillRect(0, 0, w, h);
    if (!this.air.dull) { const r = rngOf(p.c.width), cx = w * 0.5, cy = h * 0.55; g.strokeStyle = this.night ? 'rgba(200,215,255,0.35)' : 'rgba(255,250,225,0.75)'; g.lineCap = 'round'; g.filter = 'blur(0.7px)'; for (let i = 0; i < 11; i++) { const A = r() * TAU, l = (0.12 + r() * 0.3) * h, x = cx + cos(A) * w * 0.1, y = cy + sin(A) * h * 0.1; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + cos(A) * l * 0.5 + 3, y + sin(A) * l * 0.5, x + cos(A) * l, y + sin(A) * l); g.stroke(); } g.filter = 'none'; }
    p.thrown = { c, ox: p.ox + m / q / p.c.width * p.w, oy: p.oy + m / q / p.c.height * p.h, w: w / q / p.c.width * p.w, h: h / q / p.c.height * p.h }; return p.thrown;
  }
  // a soft round light
  glow(g, x, y, R, col, a) {
    let c = this.glows[col]; if (!c) { c = this.glows[col] = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(0.35, rgba(col, 0.42)); gr.addColorStop(1, rgba(col, 0)); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); }
    const was = g.globalAlpha; g.globalAlpha = was * clamp(a, 0, 1); g.drawImage(c, x - R, y - R, R * 2, R * 2); g.globalAlpha = was;
  }

  /* ---------- living ---------- */

  // a plant's shape now: how far its stem is drawn, how full its head is, and how hot
  state(p) {
    const a = this.t - p.born, g = p.h ? ease(a / 1.5) : ease(a / 0.4), q = clamp((a - (p.h ? 0.95 : 0.1)) / 2.7, 0, 1); let s = puff(q), heat = q <= 0 ? 0 : 1 - ease((q - 0.5) / 0.5);
    if (p.blow > 0) { const b = p.blow; if (b < 0.16) { s *= 1 - 0.42 * ease(b / 0.16); heat = max(heat, ease(b / 0.14)); } else { s *= 0.58 + 0.42 * puff((b - 0.16) / 0.7); heat = max(heat, 1 - ease((b - 0.4) / 0.55)); } }
    if ((p.pic || p.bears)?.wait) s = 0; if (p.cool > 0) heat = max(heat, ease(p.cool) * 0.85);
    return { g, s: s * (1 + p.sq * 0.12), heat };
  }
  stemOf(p, g) {   // from the floor, bending with the wind, to its tip
    const l = p.h * g, x = p.x, y = p.y, b = p.lean + p.sw, tx = x + l * b * 1.15, ty = y - l * (1 - b * b * 0.3), cx = x + l * p.lean * -0.5 + l * p.sw * 0.12, cy = y - l * 0.58; return { x, y, cx, cy, tx, ty };
  }
  along(s, t) { const v = 1 - t; return { x: v * v * s.x + 2 * v * t * s.cx + t * t * s.tx, y: v * v * s.y + 2 * v * t * s.cy + t * t * s.ty, a: Math.atan2(2 * v * (s.cx - s.x) + 2 * t * (s.tx - s.cx), -(2 * v * (s.cy - s.y) + 2 * t * (s.ty - s.cy))) }; }
  /** Where a plant's head is, for whoever visits it. */
  tip(p) { const s = this.stemOf(p, 1); return p.h ? { x: s.tx, y: s.ty - 24 * p.s } : { x: p.x, y: p.y - (p.pic.oy * 0.86) * p.s }; }
  hangAt(f) { const a = f.arm, [x, y] = f.at, u = this.u, X = -a.side * x * u, c = cos(a.a), s = sin(a.a) * -a.side; return { x: a.x + X * c, y: a.y + y * u + abs(X) * s }; }
  perchAt(p) { const a = p.arm, [x, y] = p.p, u = this.u, X = -a.side * x * u; return { x: a.x + X, y: a.y + (y - 7) * u + abs(X) * sin(a.a) * -a.side }; }

  stir(x, y) {
    const P = this.pointer, dx = P.on ? clamp(x - P.x, -40, 40) : 0; Object.assign(P, { x, y, on: true }); this.busy = 1.2;
    for (const p of this.plants) if (p.h) { const T = this.tip(p); if (abs(T.x - x) < 60 * p.s + 20 && y > T.y - 50 * p.s && y < p.y) p.swv += dx * 0.012; }
    for (const f of this.fruit) { const q = this.hangAt(f); if (Math.hypot(q.x - x, q.y + f.drop * this.u + 20 - y) < 42 * this.u) f.av += dx * 0.03; }
  }

  poke(x, y) {
    const { u, W } = this, pan = x / W, r = this.r; this.busy = 3;
    // a creature first
    let hit = null, best = 1; for (const a of this.beasts) { if (this.t < a.show) continue; const R = { bird: 40, butterfly: 34, hummingbird: 34, crab: 52 }[a.kind] * u, d = Math.hypot(a.x - x, a.y - (a.kind === 'crab' ? 24 * u : 0) - y) / R; if (d < best) { best = d; hit = a; } }
    if (hit) { this.touch(hit, pan); return; }
    const [sx, sy, sr] = sunAt(this.look, W, this.H); if (Math.hypot(sx - x, sy - y) < sr * 1.2 && !this.air.rain) { this.sunSq = 1; for (let i = 0; i < 9; i++) this.spark(sx + (r() - 0.5) * sr * 4, sy + (r() - 0.5) * sr * 4, 0.7); this.cue?.('tinkle', pan); return; }
    for (const f of this.fruit) { const q = this.hangAt(f), cy = q.y + f.drop * u + f.pic.h * 0.45 * f.s; if (Math.hypot(q.x - x, cy - y) < max(f.pic.w * 0.5, 34) * f.s) { this.react(f); f.av += (q.x > x ? 1 : -1) * 2.6; f.arm.av += 0.25; return; } }
    for (const p of [...this.plants].reverse()) {
      const pic = p.pic, s = this.stemOf(p, 1), T = p.h ? { x: s.tx, y: s.ty } : p, on = pic && abs(T.x - x) < pic.w * 0.42 * p.s && y > T.y - pic.oy * p.s && y < T.y + (pic.h - pic.oy) * p.s + 6;
      const stem = p.h && !on && y < p.y && y > T.y - 20 * u && abs(this.along(s, clamp((p.y - y) / p.h, 0, 1)).x - x) < (p.fruit ? 40 : 13) * u;
      if (on || stem) { this.react(p); p.swv += (T.x > x ? 1 : -1) * 0.9; for (const o of this.plants) if (o !== p && abs(o.x - p.x) < 170 * u) o.swv += (o.x > p.x ? 0.35 : -0.35); return; }
    }
    if (!this.pipe) { this.blowpipe(x, clamp(y, 60 * u, this.H * 0.8), true); this.cue?.('mist', pan, 0.6); }
  }
  /* ---------- what fruit does ---------- */

  kindOf(p) { return p.d || p.fruit || p.kind; }
  /** Sets off what this piece does, or, when it does nothing of its own, blows it again. */
  react(p) {
    const T = p.arm ? this.hangAt(p) : this.tip(p), kind = this.kindOf(p)[0], R = REACT[kind] || SMALL[kind]; this.cue?.('tinkle', T.x / this.W); if (!R || (p.pic || p.bears)?.wait) { this.reblow(p); return; }
    if (p.play > 0) { p.sqv += 9; return; } p.play = 0.0001; p.blow = 0; p.cool = 0; p.sqv += 6; for (let i = 0; i < 4; i++) this.spark(T.x + (this.r() - 0.5) * 60 * this.u, T.y + (this.r() - 0.3) * 60 * this.u, 0.5, '#ffffff', this.r() * 0.3);
  }
  // where a piece's own origin is in the window, how large it is there and how it leans; i: which one on a vine
  frame(p, i = 0) {
    if (p.arm) { const q = this.hangAt(p), l = p.drop * this.u; return { x: q.x - sin(p.a) * l, y: q.y + cos(p.a) * l, s: p.s, a: p.a }; }
    if (p.fruit) { const s = this.stemOf(p, 1), t = 0.36 + i * 0.15, c = this.along(s, t), d = i % 2 ? 1 : -1; return { x: c.x + d * 20 * p.s, y: c.y + 8 * p.s, s: p.s * HUNG[p.fruit[0]] * (1 - i * 0.06), a: -p.sw * 0.8 + sin(this.t * 1.4 + i) * 0.05, cx: c.x, cy: c.y }; }
    return { x: p.x, y: p.y, s: p.s, a: 0 };
  }
  // the hand a reaction works with
  hand(g, p, F, i) {
    const E = this, d = this.kindOf(p), R = REACT[d[0]] || SMALL[d[0]], T = p.play, shut = ease((T - R.len + 1.15) / 0.95), o = ease(T / 0.75) * (1 - shut), heat = R.own ? 0 : ease((T - R.len + 1.3) / 0.8) * 0.85, pic = n => (n === 'whole' ? p.pic || p.bears : E.part(d, n, F.s));
    const lay = (n, x, y, s, a, sx, sy, al, h) => { const q = pic(n); if (!q || al <= 0.004 || s <= 0) return; g.globalAlpha = min(1, al); E.lay(g, q, x, y, s, a, sx, sy, h); g.globalAlpha = 1; };
    const cut = (n, box, x, y, a, qy = 1, skew = 0, bow = 0) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (skew) g.transform(1, 0, -skew, 1, 0, 0); g.beginPath(); if (bow) { const [bx, by, bw, bh] = box; g.moveTo(bx, by); g.lineTo(bx + bw, by); g.lineTo(bow, by + bh); g.ellipse(0, by + bh, bow, bow * 0.3, 0, 0, PI); g.lineTo(bx, by + bh); g.closePath(); } else g.rect(...box); g.clip(); lay(n, 0, 0, 1, 0, 1, qy, 1, heat); g.restore(); };
    return {
      E, g, p, i, T, o, len: R.len, heat, hung: !!p.arm, put: (n, x, y, s = 1, a = 0, sx = 1, sy = 1, al = 1, h = heat) => lay(n, x, y, s, a, sx, sy, al, h),
      band: (n, y0, y1, x, y, a = 0, qy = 1, skew = 0, bow = 0) => cut(n, [-300, y0, 600, y1 - y0], x, y, a, qy, skew, bow), side: (n, d2, x, y, a = 0) => cut(n, d2 < 0 ? [-300, -300, 300, 600] : [0, -300, 300, 600], x, y, a),
      glow: (x, y, r, col, a) => { g.globalCompositeOperation = E.night || E.look.time === 'dusk' ? 'lighter' : 'source-over'; E.glow(g, x, y, r, col, a); g.globalCompositeOperation = 'source-over'; }, bloom: (col, x, y, s, a) => { if (s > 0.01) E.lay(g, E.piece(['blossom', col], F.s), x, y, s, a, 1, 1, heat); },
    };
  }
  drawPlay(g, p, i = 0, F = this.frame(p, i)) { const R = REACT[this.kindOf(p)[0]] || SMALL[this.kindOf(p)[0]]; g.save(); g.translate(F.x, F.y); g.rotate(F.a); g.scale(F.s, F.s); R.draw(this.hand(g, p, F, i)); g.restore(); }
  // what happens at its moments: things tossed, sounds
  playOn(p, dt) {
    const d = this.kindOf(p), R = REACT[d[0]] || SMALL[d[0]], was = p.play, T = (p.play += dt), { u, H, W } = this;
    for (const [at, f] of R.at) if (was <= at && T > at) {
      const F0 = this.frame(p), out = (F, x, y) => ({ x: F.x + (x * cos(F.a) - y * sin(F.a)) * F.s, y: F.y + (x * sin(F.a) + y * cos(F.a)) * F.s });
      f({ E: this, hung: !!p.arm, cue: (n, l = 1) => this.cue?.(n, clamp(F0.x / W, 0, 1), l), spark: (x, y) => { const q = out(F0, x, y); this.spark(q.x, q.y, 0.5); },
        hatch: (x, y) => { const q = out(F0, x, y), cols = this.bed.wings[Math.floor(this.r() * this.bed.wings.length)]; this.beasts.push(this.new('butterfly', cols, { size: 0.62, x: q.x, y: q.y, fly: 1, vy: -170 * u, kit: this.kit('butterfly', cols), show: 0 })); },
        crab: () => { const c = this.beasts.find(a => a.kind === 'crab'), b = this.beads.filter(q => q.p === p && q.rest); if (c && b.length && c.act !== 'hide') { c.to = clamp(b[0].x, W * 0.24, W * 0.76); c.act = null; c.wait = 0; } },
        toss: o => { if (this.beads.length > 170) return; const F = o.at == null ? F0 : this.frame(p, o.at), q = out(F, o.x, o.y), k = F.s, low = p.arm || p.fruit; this.beads.push({ g: 1, s: 1, r: 4, bounce: 0.5, ...o, d, p, k, home: R.len - 1.45 + this.r() * 0.6, x: q.x, y: q.y, vx: (o.vx || 0) * u, vy: (o.vy || 0) * u, t: 0, n: 0, rot: o.upright || o.roll ? 0 : this.r() * TAU, land: low ? min(H * 0.955, H * (0.78 + this.r() * 0.13)) : min(H * 0.985, p.y + (this.r() * 0.9 - 0.25) * 62 * u), ph: this.r() * TAU }); } });
    }
    if (T >= R.len) { p.play = 0; p.cool = R.own ? 0 : 1; p.sqv += 5; }
  }
  // seeds, drops and kernels: they fall, bounce, roll and lie there, and fly home when their piece closes
  rollOn(b, dt) {
    const { u, W } = this; b.t += dt; const p = b.p, gone = !(p.play > 0); if (b.life ? b.t > b.life : gone && !b.back) return false; if (b.wait > 0) return true;
    if (b.sway) { b.vy *= 1 - dt * 0.7; b.vx *= 1 - dt * 1.4; b.x += sin(b.t * 3 + b.ph) * 26 * u * dt; b.vy -= 34 * u * dt; }
    if (b.back == null && !b.life && !b.burst && p.play > b.home) { b.back = 0; b.fx = b.x; b.fy = b.y; }
    if (b.back != null) { b.back += dt / 0.75; if (b.back >= 1) return false; const F = this.frame(p), q = ease(b.back), tx = F.x, ty = F.y + (p.arm || p.fruit ? 50 : -50) * F.s; b.x = b.fx + (tx - b.fx) * q; b.y = b.fy + (ty - b.fy) * q - sin(q * PI) * 70 * u; return true; }
    if (b.rest) { b.vx *= 1 - min(1, dt * 1.6); b.x += b.vx * dt; if (b.roll || b.r > 8) b.rot += b.vx * dt / (b.r * b.k * (b.s || 1)); return true; }
    b.vy += 1500 * b.g * u * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!b.upright) b.rot += b.vx * dt / (b.r * b.k * 2.2 + 2); if (b.x < 6 || b.x > W - 6) { b.vx *= -0.6; b.x = clamp(b.x, 6, W - 6); }
    const floor = b.land - b.r * b.k * (b.part === 'whole' ? 0.35 : 0.8); if (b.g > 0.1 && b.y > floor && b.vy > 0) {
      b.y = floor; b.vy *= -b.bounce; b.vx *= 0.72; b.n++; if (b.n === 1 && this.r() < 0.16) this.cue?.(b.col ? 'drip' : 'tinkle', clamp(b.x / W, 0, 1), 0.3);
      if (b.burst && b.n > 1) { for (let i = 0; i < 9; i++) this.beads.push({ g: 1, r: 8, s: 1, bounce: 0.35, col: b.burst, d: b.d, p, k: b.k, home: b.home, x: b.x, y: b.y - 8 * u, vx: (this.r() - 0.5) * 420 * u, vy: -(120 + this.r() * 260) * u, t: 0, n: 0, rot: 0, land: b.land + (this.r() - 0.4) * 34 * u, ph: 0 }); this.cue?.('plop', clamp(b.x / W, 0, 1)); for (let i = 0; i < 3; i++) this.spark(b.x + (this.r() - 0.5) * 50 * u, b.y - this.r() * 30 * u, 0.5); return false; }
      if (b.col && !b.roll && b.r < 4.4 && this.rings.length < 60) this.rings.push({ x: b.x, y: b.land, t: 0, s: u * 0.5 });
      if (abs(b.vy) < 60 * u) { b.rest = true; b.vy = 0; }
    }
    return true;
  }
  drawBead(g, b) {
    const a = b.life ? min(1, (b.life - b.t) / 0.6, b.t * 8) : 1, heat = b.back != null ? ease(b.back * 2) : 0; if (a <= 0) return; const fade = b.back != null ? 1 - ease((b.back - 0.75) * 4) : 1, s = b.k * b.s * (b.grow ? min(1, 0.35 + b.t * 5) : 1);
    if (b.glow) { g.globalCompositeOperation = this.night || this.look.time === 'dusk' ? 'lighter' : 'source-over'; this.glow(g, b.x, b.y, 26 * this.u * a, b.glow, a); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a; g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(b.x, b.y, b.r * this.u * a, 0, TAU); g.fill(); g.globalAlpha = 1; return; }
    const pic = b.col ? this.bead(b.col) : b.leaf ? b.leaf : this.part(b.d, b.part, b.k); if (!pic) return;
    if (b.g > 0.1 && b.back == null) { const h = clamp((b.land - b.y) / (190 * this.u), 0, 1); g.save(); g.translate(b.x, b.land); g.scale(1, 0.28); this.glow(g, 0, 0, b.r * b.k * b.s * (1.9 + h), this.h.shade[0], 0.5 * (1 - h)); g.restore(); }
    g.save(); g.globalAlpha = a * fade; g.translate(b.x, b.y); g.rotate(b.rot + (b.sway ? sin(b.t * 2.6 + b.ph) * 0.25 : 0)); if (b.oy) g.translate(0, -b.oy * s); this.lay(g, pic, 0, 0, b.col ? b.r * b.k * b.s / 9 : s, 0, 1, b.flat ? 0.4 + 0.6 * abs(cos(b.t * 3 + b.ph)) : 1, heat); g.restore(); g.globalAlpha = 1;
  }
  bead(col) { const key = 'bead' + col; let p = this.pics.get(key); if (!p) { p = this.make(22, 22, 11, 11, 0.6, G => G.ball(0, 0, 9, 9, col, { solid: 0.5, alpha: 0.95 })); this.pics.set(key, p); } return p; }

  reblow(p) { if (p.blow > 0 && p.blow < 0.5) { p.sqv += 9; return; } p.blow = 0.001; const T = p.arm ? this.hangAt(p) : this.tip(p); for (let i = 0; i < 6; i++) this.spark(T.x + (this.r() - 0.5) * 70 * this.u, T.y + (this.r() - 0.5) * 60 * this.u + (p.arm ? 40 * this.u : 0), 0.4 + this.r() * 0.5, '#ffd9a0', 0.4 + this.r() * 1.6); }
  touch(a, pan) {
    const k = a.kind; a.sqv += 9; this.cue?.(VOICE[k], pan);
    if (k === 'bird') { if (a.from) return; if (this.r() < 0.5) this.flyTo(a); else { a.act = 'call'; a.left = 1.1; } }
    else if (k === 'butterfly') { a.on = null; a.fly = 1; a.vy = -260 * this.u; a.vx = (this.r() - 0.5) * 240 * this.u; a.to = null; for (let i = 0; i < 6; i++) this.spark(a.x + (this.r() - 0.5) * 50, a.y + (this.r() - 0.5) * 50, 0.5, a.cols[1], this.r() * 0.6); }
    else if (k === 'crab') { a.act = 'wave'; a.left = 2.2; a.hop = 1; } else { a.vy -= 300 * this.u; a.to = null; }
  }
  thunder() { this.flash = 1; this.gust = 1; for (const p of [...this.plants, ...this.fruit]) p.sqv += 5; for (const f of this.fruit) f.av += (this.r() - 0.5) * 3; for (const a of this.beasts) { a.sqv += 6; if (a.kind === 'crab') { a.act = 'hide'; a.left = 3; } if (a.kind === 'bird') { a.act = 'shake'; a.left = 0.8; } } }
  spark(x, y, s = 0.6, col = '#ffffff', wait = 0) { if (this.sparks.length < 60) this.sparks.push({ x, y, s: s * this.u, col, t: -wait, life: 0.7 + this.r() * 0.5, rot: this.r() * 0.5 }); }

  /** A blowpipe comes in and blows a new butterfly (or, now and then, a bubble that floats off) at (x, y). */
  blowpipe(x, y, quick = false) {
    const { W, H, r } = this, spots = [[0.335, 0.2], [0.665, 0.4], [0.335, 0.63], [0.665, 0.62]], s = spots[Math.floor(r() * 4)]; if (x == null) { x = W * s[0]; y = H * s[1]; }
    this.pipe = { x, y, side: x < W / 2 ? -1 : 1, t: 0, pace: quick ? 1.5 : 1, a: 0.2 + r() * 0.2, cols: this.bed.wings[Math.floor(r() * this.bed.wings.length)], loud: quick }; this.pipe.kit = this.kit('butterfly', this.pipe.cols);
  }
  sight(id) {
    const c = { night: this.night, rain: !!this.air.rain }, can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)); if (!can.length) return;
    let pick = id && can.includes(id) ? id : null; if (!pick) { let left = can.filter(k => !this.seen.includes(k)); if (!left.length) { this.seen = []; left = can; } pick = left[Math.floor(this.r() * left.length)]; }
    this.seen.push(pick); this.rare = { id: pick, t: 0 }; SIGHTS[pick].make?.(this, this.rare); this.cue?.('ting', 0.5);
  }
  leave() { this.rare = null; this.nextRare = 180 + this.r() * 300; }

  step(dt) {
    const t = (this.t += dt), { r, W, H, u, air } = this; this.flash *= Math.exp(-dt * 5); this.gust *= Math.exp(-dt * 0.8); this.busy -= dt; this.sunSq = (this.sunSq || 0) * Math.exp(-dt * 2.5);
    const wind = air.wind + this.gust * 2.4, blow = x => (sin(t * 0.7 - x * 0.003) * 0.6 + sin(t * 1.9 - x * 0.006) * 0.4 + 0.35) * wind;
    for (const p of this.plants) {
      if (p.h) { p.swv += (blow(p.x) * 0.55 * (0.7 + 0.3 * sin(p.ph)) - p.sw * 11 - p.swv * 1.5) * dt; p.sw = clamp(p.sw + p.swv * dt, -0.55, 0.55); }
      p.sqv += (-p.sq * 190 - p.sqv * 7) * dt; p.sq += p.sqv * dt; if (p.blow > 0 && (p.blow += dt / 3) >= 1) p.blow = 0; if (p.play > 0) this.playOn(p, dt); if (p.cool > 0) p.cool -= dt / 1.3;
    }
    for (const a of this.arms) { a.av += (sin(t * 0.9 + a.ph) * 0.03 * (0.5 + wind) - a.a * 14 - a.av * 2) * dt; a.a += a.av * dt; }
    for (const f of this.fruit) { f.av += (-f.a * 13 - f.av * 0.7 + blow(this.arms[0] === f.arm ? 0 : W) * 1.1 * sin(t * 1.3 + f.ph)) * dt; f.a = clamp(f.a + f.av * dt, -1.1, 1.1); f.sqv += (-f.sq * 190 - f.sqv * 7) * dt; f.sq += f.sqv * dt; if (f.blow > 0 && (f.blow += dt / 3) >= 1) f.blow = 0; if (f.play > 0) this.playOn(f, dt); if (f.cool > 0) f.cool -= dt / 1.3; }
    if (this.beads.length) { const now = this.beads; this.beads = []; const kept = now.filter(b => this.rollOn(b, dt)); this.beads = [...kept, ...this.beads]; }
    for (const c of this.clouds) { c.x += c.v * (0.5 + wind) * dt * u; if (c.x > W + 110 * c.s) c.x = -110 * c.s; }
    for (const a of this.beasts) if (t >= a.show) this.live(a, dt);
    // more than eight butterflies and the first to land goes on its way
    const flock = this.beasts.filter(a => a.kind === 'butterfly' && !a.leaving); if (flock.length > 8) { flock[0].leaving = true; flock[0].on = null; flock[0].fly = 1; } this.beasts = this.beasts.filter(a => !(a.leaving && a.y < -60));
    if ((this.nextBlow -= dt) < 0) { this.nextBlow = 7 + r() * 7; const list = [...this.plants.filter(p => !p.blow), ...this.fruit]; const p = list[Math.floor(r() * list.length)]; if (p && !(p.play > 0)) p.blow = 0.001; }
    if (this.pipe) this.work(this.pipe, dt); else if ((this.nextPipe -= dt) < 0) { this.nextPipe = 16 + r() * 14; this.blowpipe(); }
    if ((this.nextSpark -= dt) < 0) { this.nextSpark = 0.35 + r() * 0.7; const p = this.plants[Math.floor(r() * this.plants.length)], T = this.tip(p); if (t - p.born > 4) this.spark(T.x + (r() - 0.6) * 60 * p.s, T.y + (r() - 0.6) * 40 * p.s, 0.35 + r() * 0.5); }
    for (const s of this.sparks) s.t += dt; this.sparks = this.sparks.filter(s => s.t < s.life);
    for (const f of this.fall) {
      if (f.kind === 'rain') { f.y += f.v * dt; f.x += wind * 90 * u * dt; if (f.y > f.land) { if (this.rings.length < 60) this.rings.push({ x: f.x, y: f.land, t: 0, s: f.s }); Object.assign(f, this.faller('rain')); } }
      else { f.y += f.v * dt; f.x += (sin(t * 0.8 + f.ph) * 16 + wind * (f.kind === 'mote' ? 190 : 34)) * u * dt; f.rot += dt * (f.kind === 'snow' ? 0.5 : 1.3); if (f.y > f.land || f.x > W * 1.12) Object.assign(f, this.faller(f.kind), f.kind === 'mote' ? { x: -20, y: r() * H } : {}); }
    }
    for (const q of this.rings) q.t += dt * 1.7; this.rings = this.rings.filter(q => q.t < 1);
    if (this.rare) { const S = SIGHTS[this.rare.id]; this.rare.t += dt; const q = this.rare.t / S.len; if (q >= 1) this.leave(); else S.step?.(this, this.rare, q, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
  }

  // the blowpipe at work: in, four breaths, shaping, cooling, letting go
  work(p, dt) {
    const was = p.t; p.t += dt * p.pace; const T = p.t;
    if (was < 6.6 && T >= 6.6) {
      const a = this.new('butterfly', p.cols, { size: 0.72, x: p.x, y: p.y, fly: 1, vy: -60 * this.u, kit: p.kit, show: 0 }); this.beasts.push(a); p.done = true;
      for (let i = 0; i < 9; i++) this.spark(p.x + (this.r() - 0.5) * 60 * this.u, p.y + (this.r() - 0.5) * 60 * this.u, 0.5, '#fff0c8', this.r() * 0.4); if (p.loud) this.cue?.('tinkle', p.x / this.W);
    }
    if (T > 8) this.pipe = null;
  }

  flyTo(a) { const spots = this.perches.filter(p => p !== a.perch && !this.beasts.some(b => b.perch === p)); if (!spots.length) return; const P = this.perchAt(a.perch), to = spots[Math.floor(this.r() * spots.length)]; Object.assign(a, { from: { x: P.x, y: P.y - 17 * a.size * this.u }, perch: to, q: 0, act: null }); }

  live(a, dt) {
    const { r, W, H, u, pointer: P } = this, t = (a.t += dt), k = a.kind, near = P.on ? Math.hypot(P.x - a.x, P.y - a.y) : 1e9;
    a.sqv += (-a.sq * 190 - a.sqv * 8) * dt; a.sq += a.sqv * dt; if (a.act && (a.left -= dt) < 0) { a.act = null; a.wait = 0.8 + r() * 2.6; }
    for (const p of ['call', 'down', 'stretch', 'shake', 'wave', 'hide']) a[p] += ((a.act === p ? 1 : 0) - a[p]) * min(1, dt * 7);
    if (k === 'bird') {
      if (a.from) {   // over to another perch, in an arc
        const b = this.perchAt(a.perch), ty = b.y - 17 * a.size * u, far = Math.hypot(b.x - a.from.x, ty - a.from.y); a.q = min(1, a.q + dt / (0.7 + far / (430 * u))); const q = ease(a.q), nx = a.from.x + (b.x - a.from.x) * q; a.face = b.x > a.from.x ? 1 : -1;
        a.x = nx; a.y = a.from.y + (ty - a.from.y) * q + sin(q * PI) * min(H * 0.16, far * 0.22) * (a.from.y > H * 0.2 ? 0.5 : 1) - abs(sin(a.flap)) * 4; a.flap += dt * 19; a.fly = min(1, a.fly + dt * 6);
        if (a.q >= 1) { a.from = null; a.stay = 6 + r() * 9; a.perch.arm.av += 0.22; a.sqv += 4; a.face = r() < 0.5 ? 1 : -1; }
        return;
      }
      const b = this.perchAt(a.perch); a.fly = max(0, a.fly - dt * 5); a.hop = max(0, (a.hop || 0) - dt * 3); a.x = b.x; a.y = b.y - 17 * a.size * u - sin(a.hop * PI) * 11 * u; a.look += ((near < 260 * u ? clamp((P.y - a.y) / 160, -1, 1) : sin(t * 0.9 + a.ph)) - a.look) * min(1, dt * 4);
      if (near < 260 * u && abs(P.x - a.x) > 20) a.face = P.x > a.x ? 1 : -1;
      if (!a.act && (a.wait -= dt) < 0) { const w = r(); a.act = this.air.rain && w < 0.5 ? 'shake' : w < 0.3 ? 'call' : w < 0.52 ? 'stretch' : w < 0.72 ? 'down' : null; a.left = 0.9 + r() * 0.8; if (!a.act) { a.hop = 1; a.wait = 1 + r() * 2; if (r() < 0.6) a.face *= -1; } }
      if ((a.stay -= dt) < 0) this.flyTo(a);
      return;
    }
    if (k === 'crab') {
      a.look += (((near < 400 * u ? clamp((P.x - a.x) / 200, -1, 1) : sin(t * 0.7)) - a.look) * min(1, dt * 5)); a.hop = max(0, (a.hop || 0) - dt * 2.4); a.lift = sin(a.hop * PI) * 22 * u;
      const walk = !a.act && a.to != null && abs(a.to - a.x) > 4; a.go += ((walk ? 1 : 0) - a.go) * min(1, dt * 8);
      if (walk) { const v = 62 * u * a.go * Math.sign(a.to - a.x); a.x += v * dt; a.step += dt * 6.5; } else if (!a.act && (a.wait -= dt) < 0) { if (r() < 0.4) { a.act = 'wave'; a.left = 1.6 + r(); } else a.to = W * (0.31 + r() * 0.38); a.wait = 1 + r() * 2.5; }
      if (near < 110 * u && !a.act) { a.act = 'wave'; a.left = 1.4; }
      return;
    }
    const F = a.leaving ? null : a.on;
    if (k === 'butterfly' && F) {   // resting on a flower, going where it sways
      const T = this.tip(F); a.fly = max(0, a.fly - dt * 3); a.x += (T.x - a.x) * min(1, dt * 7); a.y += (T.y - 6 * u - a.y) * min(1, dt * 7); a.tilt += (0.35 * a.face - a.tilt) * min(1, dt * 4); a.hide += ((this.air.rain ? 1 : 0) - a.hide) * min(1, dt * 2);
      if ((a.stay -= dt) < 0 || near < 46 * u) { a.on = null; a.to = null; a.vy = -150 * u; a.vx = (r() - 0.5) * 160 * u; } return;
    }
    a.fly = min(1, a.fly + dt * 5);
    if (!a.to || (a.wait -= dt) < 0) { const list = this.plants.filter(p => (p.tall ? p.pic : r() < 0.3) && (k !== 'butterfly' || !this.beasts.some(b => b.to === p || b.on === p))); a.to = list[Math.floor(r() * list.length)] || this.plants[0]; a.wait = k === 'butterfly' ? 7 + r() * 5 : 2.6 + r() * 2.6; }
    const T = a.leaving ? { x: a.x + 90, y: -200 } : this.tip(a.to), side = k === 'hummingbird' ? (a.face > 0 ? -1 : 1) * 50 * u : 0, dx = T.x + side - a.x, dy = T.y - (k === 'hummingbird' ? 10 * u : 0) - a.y, d = Math.hypot(dx, dy) || 1;
    if (k === 'hummingbird') { // a dart from flower to flower, under the clock and not over it
      const v = min(d * 4.5, 620 * u); a.vx += (dx / d * v - a.vx) * min(1, dt * 5); a.vy += ((abs(a.x + a.vx * 0.35 - W / 2) < W * 0.23 && a.y < H * 0.62 ? (H * 0.6 - a.y) * 5 : dy / d * v) - a.vy) * min(1, dt * 7); if (d > 90 * u) a.face = a.vx > 0 ? 1 : -1; else a.face = a.to && this.tip(a.to).x > a.x ? 1 : -1; a.flap += dt * 46; a.look += (clamp(a.vy / 300, -1, 1) - a.look) * min(1, dt * 4); a.x += a.vx * dt; a.y += (a.vy + sin(t * 3.1) * 14 * u) * dt; return; }
    const v = 105 * u; a.vx += (dx / d * v + sin(t * 2.3 + a.ph) * 80 * u - a.vx) * min(1, dt * 1.7); a.vy += (dy / d * v + sin(t * 3.7 + a.ph * 2) * 95 * u - a.vy) * min(1, dt * 1.7);
    if (near < 80 * u) { a.vx += (a.x - P.x) / near * 520 * u * dt; a.vy += (a.y - P.y) / near * 520 * u * dt; }
    if (abs(a.x - W / 2) < W * 0.2 && a.y > H * 0.12 && a.y < H * 0.58) a.vy += 420 * u * dt;   // not across the clock
    a.x += (a.vx + this.air.wind * 12) * dt; a.y += a.vy * dt; a.flap += dt * (12 + (a.vy < 0 ? 5 : 0)); a.face = a.vx > 0 ? 1 : -1; a.tilt += (clamp(a.vx / (170 * u), -0.8, 0.8) - a.tilt) * min(1, dt * 4); a.hide = 0;
    if (!a.leaving && d < 14 * u && a.to.tall) { a.on = a.to; a.to = null; a.stay = this.air.rain ? 14 + r() * 8 : 3.5 + r() * 6; a.wait = 0; }
  }

  /* ---------- drawing ---------- */

  lay(g, p, x, y, s, a = 0, sx = 1, sy = 1, heat = 0) {
    g.save(); g.translate(x, y); if (a) g.rotate(a); g.scale(s * sx, s * sy);
    if (heat < 0.98) g.drawImage(p.c, -p.ox, -p.oy, p.w, p.h);
    if (heat > 0.01) { const al = g.globalAlpha; g.globalAlpha = al * min(1, heat); g.drawImage(this.hot(p), -p.ox, -p.oy, p.w, p.h); g.globalAlpha = al; }
    g.restore();
  }
  creature(g, kind, kit, x, y, s, b, face = 1) { g.save(); g.translate(x, y); g.scale(s * face, s); draw(g, kind, kit, b); g.restore(); }
  ember(g, x, y, R, heat) { if (heat < 0.02) return; g.globalCompositeOperation = this.night || this.look.time === 'dusk' ? 'lighter' : 'source-over'; this.glow(g, x, y, R, '#ff9a3a', heat * 0.55); g.globalCompositeOperation = 'source-over'; }

  drawCast(g, p, q) {
    if (q.g < 0.05) return; const [dx, dy] = this.h.cast, a = 1 - (this.air.dull || 0) * 0.7; g.save(); g.translate(p.x, p.y); g.transform(1, 0, -dx, -dy, 0, 0);   // laid over on the floor, away from the sun
    if (p.h) { const s = this.stemOf(p, q.g); g.globalAlpha = 0.11 * a; g.strokeStyle = this.night ? '#0a1a3a' : '#3a8a6a'; g.lineWidth = 8 * p.s; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s.cx - p.x, s.cy - p.y, s.tx - p.x, s.ty - p.y); g.stroke(); if (p.pic) g.translate(s.tx - p.x, s.ty - p.y); }
    if (p.pic && q.s > 0.05) { const c = this.cast(p.pic); g.globalAlpha = (p.h ? 0.42 : 0.62) * a; g.scale(p.s * q.s, p.s * q.s); g.drawImage(c.c, -c.ox, -c.oy, c.w, c.h); }
    g.restore();
    if (!p.h) { g.save(); g.translate(p.x, p.y - 2); g.scale(1, 0.2); this.glow(g, 0, 0, p.pic.w * 0.52 * p.s * q.s, this.h.shade[0], this.night ? 0.8 : 0.5); g.restore(); }
  }

  drawPlant(g, p, q) {
    if (q.g <= 0) return;
    if (!p.h && p.play > 0) { this.drawPlay(g, p); return; }
    if (!p.h) { this.lay(g, p.pic, p.x, p.y, p.s * q.s, p.sq * 0.02, 1 + p.sq * 0.05, 1 - p.sq * 0.05, q.heat); this.ember(g, p.x, p.y - p.pic.oy * 0.4 * p.s, p.pic.w * p.s * 0.8, q.heat); return; }
    const s = this.stemOf(p, q.g), w = (p.tall ? 6.4 : 7) * p.s, path = new Path2D(); path.moveTo(s.x, s.y); path.quadraticCurveTo(s.cx, s.cy, s.tx, s.ty);
    rod(g, path, w, this.night ? NIGHTSTEM : STEM); if (q.g < 1) { g.globalAlpha = 1 - q.g; g.strokeStyle = '#ff9a2a'; g.lineWidth = w; g.stroke(path); g.globalAlpha = 1; this.ember(g, s.tx, s.ty, 30 * p.s, 1 - q.g * 0.6); }
    if (p.leaf) for (const [i, t] of (p.tall ? [0.24, 0.42, 0.6] : [0.3, 0.5]).entries()) { const e = ease((q.g - t) * 4) * min(1, 0.4 + q.s); if (e <= 0) continue; const c = this.along(s, t), d = (i + p.i) % 2 ? 1 : -1; this.lay(g, p.leaf, c.x, c.y, p.s * (0.95 - i * 0.16) * e, c.a + d * (0.85 + sin(this.t * 1.1 + p.ph + i) * 0.06 + p.sw * 0.5), d, 1, q.heat * 0.7); }
    if (p.fruit) for (let i = 0; i < 5; i++) { const F = this.frame(p, i), t = 0.36 + i * 0.15, c = this.along(s, t), e = q.s * ease((q.g - t) * 5); if (e <= 0.02) continue; const x = F.x - F.cx + c.x, y = F.y - F.cy + c.y; g.strokeStyle = STEM.mid; g.lineWidth = 2.8 * p.s; g.beginPath(); g.moveTo(c.x, c.y); g.quadraticCurveTo(x, c.y - 8 * p.s, x, y + 2); g.stroke(); if (p.play > 0) { this.drawPlay(g, p, i, { ...F, x, y }); continue; } this.lay(g, p.bears, x - sin(F.a) * (DROP[p.fruit[0]] || 0) * F.s * e, y + (DROP[p.fruit[0]] || 0) * F.s * e, F.s * e, F.a, 1, 1, q.heat); }
    if (p.pic && q.s > 0.01) { const a = this.along(s, 1).a, bell = p.kind[0] === 'bell'; this.lay(g, p.pic, s.tx, s.ty, p.s * q.s * (bell ? 1.5 : 1), bell ? p.sw : a * 0.8 + p.lean * 0.4, 1 + p.sq * 0.05, 1 - p.sq * 0.05, q.heat); this.ember(g, s.tx, s.ty - 24 * p.s, 95 * p.s * q.s, q.heat); }
  }

  drawPipe(g, p) {
    const { u } = this, T = p.t, inn = ease(T / 1.2), out = ease((T - 6.7) / 1.1), off = (1 - inn + out) * this.W * 0.42, d = p.side, L = this.W * 0.6, blowQ = clamp((T - 1.2) / 3.4, 0, 1), shape = ease((T - 4.5) / 0.9), cool = ease((T - 5.2) / 1.3), R = (11 + 27 * puff(blowQ)) * u;
    const sag = sin(T * 2.2) * 2 * u; g.save(); g.translate(p.x + d * off, p.y); g.rotate(d < 0 ? -p.a * 0.8 + PI : p.a * 0.8); const w = 10 * u, gr = g.createLinearGradient(0, -w / 2, 0, w / 2); const pc = this.night ? ['#5a6488', '#c8d2f0', '#3a4268'] : ['#8c949e', '#ffffff', '#6a727e']; if (d < 0) pc.reverse(); gr.addColorStop(0, pc[0]); gr.addColorStop(0.35, pc[1]); gr.addColorStop(1, pc[2]);
    const x0 = R * (p.done ? 0.2 : 0.55); g.fillStyle = gr; g.beginPath(); g.roundRect(x0, -w / 2, L, w, w / 2); g.fill(); const hotS = g.createLinearGradient(x0, 0, x0 + 90 * u, 0); hotS.addColorStop(0, `rgba(255,120,30,${0.95 * (1 - cool)})`); hotS.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = hotS; g.fillRect(x0, -w / 2, 90 * u, w);
    if (T > 1.2 && T < 4.6) { const b = ((T - 1.2) * 0.88) % 1; this.glow(g, x0 + (1 - b) * 260 * u, 0, 15 * u, '#fff0c0', sin(b * PI) * 0.8); } g.restore();   // each breath travels down it
    if (p.done) return;
    const x = p.x + d * off, y = p.y + sag; this.ember(g, x, y, R * 3.6, (1 - cool) * 1.5);
    if (shape < 1) { g.globalAlpha = 1 - shape; this.lay(g, this.gatherS, x, y, R / 36, T * 1.5, 1 + sin(T * 5) * 0.03, 1 - sin(T * 5) * 0.03, 0.75); g.globalAlpha = 1; }
    if (shape > 0) { const s = (0.36 + 0.36 * shape) * u, b = { t: T, ph: 0, fly: 1, flap: 0.5 + shape * 0.9 + (cool > 0.8 ? sin(T * 9) * 0.3 : 0), hide: 0, tilt: 0 }; if (cool > 0) { g.globalAlpha = cool; this.creature(g, 'butterfly', p.kit, x, y, s, b); g.globalAlpha = 1; } if (cool < 1) { g.globalAlpha = shape * (1 - cool); this.creature(g, 'butterfly', this.moltenKit(p.kit), x, y, s, b); g.globalAlpha = 1; } }
  }
  moltenKit(kit) { return kit.molten || (kit.molten = Object.fromEntries(Object.entries(kit).map(([k, p]) => [k, { ...p, c: this.hot(p) }]))); }

  drawSun(g) {
    const { W, H, look, t } = this, dull = this.air.dull || 0, [x, y, R] = sunAt(look, W, H); if (this.air.rain && !this.night) return; const s = R / 50 * (1 + this.sunSq * 0.18 * sin(t * 18)); g.globalAlpha = 1 - dull * 0.6;
    if (look.time !== 'night') { this.glow(g, x, y, R * 3.4, this.h.glow, 0.8); this.lay(g, this.sunS, x, y, s, 0); g.globalAlpha = 1; return; }
    const m = look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!look.south, tx = (1 - 2 * m.lit) * R; this.glow(g, x, y, R * 3.2, '#a9bcff', 0.35); const a = g.globalAlpha; g.globalAlpha = a * 0.16; this.lay(g, this.sunS, x, y, R / 50); g.globalAlpha = a; if (m.lit < 0.03) { g.globalAlpha = 1; return; }
    g.save(); g.beginPath(); if (right) { g.arc(x, y, R, -PI / 2, PI / 2); g.ellipse(x, y, abs(tx), R, 0, PI / 2, -PI / 2, tx > 0); } else { g.arc(x, y, R, PI / 2, -PI / 2); g.ellipse(x, y, abs(tx), R, 0, -PI / 2, PI / 2, tx > 0); } g.clip(); this.lay(g, this.sunS, x, y, s); g.restore(); g.globalAlpha = 1;
  }

  render() {
    const g = this.ctx, { k, W, H, u, t, air } = this; if (!this.bed) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.back, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'medium';
    this.drawSun(g); for (const c of this.clouds) this.lay(g, this.cloudS[c.i % 2], c.x, c.y + sin(t * 0.4 + c.i) * 4, c.s);
    const R = this.rare; if (R) SIGHTS[R.id].draw(this, g, R, R.t / SIGHTS[R.id].len);
    const st = new Map(this.plants.map(p => [p, this.state(p)])); for (const p of this.plants) this.drawCast(g, p, st.get(p));
    for (const q of this.rings) { g.strokeStyle = `rgba(${this.night ? '190,210,255' : '90,130,170'},${0.5 * (1 - q.t)})`; g.lineWidth = 1.4 * u; g.beginPath(); g.ellipse(q.x, q.y, 20 * q.s * q.t, 6 * q.s * q.t, 0, 0, TAU); g.stroke(); }
    for (const a of this.arms) {   // the branches, their fruit, then whoever sits there
      g.save(); g.translate(a.x, a.y); g.scale(-a.side, 1); g.rotate(-a.side * a.a * -a.side); this.lay(g, a.pic, 0, 0, u * ease((t - this.fruit[0].born + 1.2) / 1.6 + 0.001)); g.restore();
      for (const f of this.fruit) if (f.arm === a) { const q = this.state({ ...f, h: 0 }), p = this.hangAt(f), l = f.drop * u; if (q.s <= 0) continue; const x = p.x - sin(f.a) * l, y = p.y + cos(f.a) * l; if (l) { g.strokeStyle = this.night ? '#4a8a7a' : '#6aa850'; g.lineWidth = 2.6 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(x, y); g.stroke(); } const off = (DROP[f.d[0]] || 0) * f.s * q.s; if (f.play > 0) continue; this.lay(g, f.pic, x - sin(f.a) * off, y + cos(f.a) * off, f.s * q.s, f.a, 1 + f.sq * 0.04, 1 - f.sq * 0.04, q.heat); this.ember(g, x, y + 28 * f.s, 60 * f.s, q.heat); }
    }
    const crab = this.beasts.find(a => a.kind === 'crab'); let crabbed = !crab;
    for (const p of this.plants) { if (!crabbed && p.y > crab.y) { this.drawBeast(g, crab); crabbed = true; } this.drawPlant(g, p, st.get(p)); } if (!crabbed) this.drawBeast(g, crab);
    for (const f of this.fruit) if (f.play > 0) this.drawPlay(g, f);   // in front of the flowers while it is open
    for (const b of this.beads) this.drawBead(g, b);
    if (this.pipe) this.drawPipe(g, this.pipe);
    for (const a of this.beasts) if (a !== crab) this.drawBeast(g, a);
    for (const f of this.flies) { const x = f.x + sin(t * f.f + f.ph) * 60 * u, y = f.y + cos(t * f.f * 1.3 + f.ph) * 34 * u, a = max(0, sin(t * 1.1 + f.ph * 3)); this.glow(g, x, y, 15 * u, '#fff0a0', a * 0.8); g.fillStyle = `rgba(255,252,225,${a})`; g.beginPath(); g.arc(x, y, 1.7 * u, 0, TAU); g.fill(); }
    for (const f of this.fall) {
      if (f.kind === 'rain') this.lay(g, this.dropS, f.x, f.y, f.s * 0.62, -air.wind * 0.13); else if (f.kind === 'snow') this.lay(g, this.flakeS, f.x, f.y, f.s * 0.8, f.rot);
      else if (f.kind === 'mote') { g.fillStyle = 'rgba(196,146,86,0.5)'; g.beginPath(); g.arc(f.x, f.y, f.s * 1.8, 0, TAU); g.fill(); } else this.lay(g, this.leafS[f.i % this.leafS.length], f.x, f.y, f.s * 0.95, f.rot, 1, 0.35 + 0.65 * abs(cos(f.rot * 1.3)));
    }
    if (air.mist) for (let i = 0; i < 5; i++) { g.save(); const w = W * 0.55; g.translate(((i * 0.31 * W + t * (6 + i * 2)) % (W + w * 2)) - w, H * (0.5 + i * 0.09)); g.scale(1, 0.22); this.glow(g, 0, 0, w, this.night ? '#5a68a0' : '#f6f8fa', 0.55); g.restore(); }
    for (const s of this.sparks) if (s.t > 0) { const q = s.t / s.life, a = sin(q * PI), l = 17 * s.s * a; g.save(); g.translate(s.x, s.y); g.rotate(s.rot); this.glow(g, 0, 0, l * 1.1, s.col, 0.7 * a); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); for (let i = 0; i < 8; i++) { const A = i / 8 * TAU, m = i % 2 ? l * 0.1 : i % 4 ? l * 0.7 : l; g.lineTo(cos(A) * m, sin(A) * m); } g.fill(); g.restore(); }
    if (this.flash > 0.01) { g.fillStyle = `rgba(235,240,255,${this.flash * 0.45})`; g.fillRect(0, 0, W, H); }
  }
  drawBeast(g, a) {
    const q = clamp((this.t - a.show) / 0.8, 0, 1); if (q <= 0) return; const s = a.size * this.u; g.globalAlpha = a.kind === 'butterfly' || a.kind === 'hummingbird' ? q : 1; const pop = a.kind === 'bird' || a.kind === 'crab' ? puff(q) : 1;
    if (this.night && a.kind !== 'crab') this.glow(g, a.x, a.y, 48 * s, a.cols[0], 0.32);
    if (a.kind === 'crab') { g.save(); g.translate(a.x, a.y); g.scale(1, 0.2); this.glow(g, 8 * this.u, 0, 62 * s, this.h.shade[0], 0.7); g.restore(); }
    g.save(); g.translate(a.x, a.y - (a.lift || 0)); g.scale(s * pop * (a.kind === 'butterfly' || a.kind === 'crab' ? 1 : a.face) * (1 + a.sq * 0.05), s * pop * (1 - a.sq * 0.05)); draw(g, a.kind, a.kit, a); g.restore(); g.globalAlpha = 1;
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const brisk = !this.gentle && this.busy > 0, dt = (now - this.last) / 1000;
      if (dt < (brisk ? 1 / 61 : this.gentle ? 1 / 31 : 1 / 41)) return;
      this.last = now;
      this.slow = dt > 1 / 24 ? this.slow + 1 : max(0, this.slow - 1);
      if (this.slow > 24 && this.budget > 7e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): the garden full grown. */
  renderStill() { for (const p of [...this.plants, ...this.fruit]) p.born = this.t - 20; for (const a of this.beasts) a.show = this.t - 5; const n = this.nextPipe; this.nextPipe = this.nextBlow = 99; for (let i = 0; i < 150; i++) this.step(1 / 30); this.nextPipe = n; this.nextBlow = 9; this.sparks = this.sparks.slice(0, 4); this.render(); }

  destroy() {
    this.running = false; this.gone = true; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown); document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
const NIGHTSTEM = { deep: '#0f4a4a', mid: '#2f8f7a', pale: '#8fe0c8', shine: '#dff4ff' };
// what the drawn ones on the branches do: a bauble spins and glitters, a blossom sheds its petals
const SMALL = {
  bauble: { len: 5, draw({ put, o, T }) { put('whole', 0, 0, 1, sin(T * 5) * 0.12 * o, 1 - o * (0.5 - 0.5 * cos(T * 9)) * 0.8, 1); }, at: Array.from({ length: 12 }, (_, i) => [0.1 + i * 0.3, c => { c.spark((c.E.r() - 0.5) * 50, 28 + (c.E.r() - 0.5) * 40); if (i % 4 === 0) c.cue('tinkle', 0.6); }]) },
  blossom: { len: 5.5, draw({ put, o, T, len }) { put('whole', 0, 0, 1 - 0.62 * o, T * 0.8 * o); }, at: Array.from({ length: 6 }, (_, i) => [0.1 + i * 0.16, c => c.toss({ leaf: c.E.piece(['sprout', '#ffb0cc'], c.E.u * 0.5), x: (c.E.r() - 0.5) * 26, y: 0, vx: (c.E.r() - 0.5) * 120, vy: 30, r: 8, s: 0.55, g: 0.03, life: 5, sway: 0, flat: true })]) },
};
