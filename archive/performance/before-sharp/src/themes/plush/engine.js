// The knitted world: hills, trees, seas and animals all worked in yarn, stitch by stitch, under a finely knitted sky. The
// sun hangs on a strand of yarn, lower at dawn and dusk; at night a moon and stars hang there. Woollen clouds drift by.
//
// The land changes with the season (land.js): a green meadow, autumn peaks over a wood of knitted trees, a warm lagoon,
// the ice. Its animals (animals.js) are always at something: they stroll, graze, peck, hop, flap, fan their tails, spout,
// leap and wave, and watch the pointer. Click one and it squashes, puffs out a heart and answers in its own voice; they
// make no sound otherwise. At night most sleep, a Z drifting up. Rain falls as yarn drops, and they shake it off and put
// up an umbrella; thunder makes them jump and the turtle hide; cold brings out the hats and scarves.
//
// Click a tree and it bends and springs back, its neighbours stirring, and drops what it holds: tufts of wool or petals,
// leaves, snow, or a coconut that rolls into the sea; a bird on it flies up. Now and then, with a soft ting, something
// rare comes by (sights.js): a balloon, a rainbow, geese, a dragon, a golden sheep, the northern lights.
//
// Drawn on a plain 2D canvas. The land is painted once per size, season, hour and weather; the animals, clouds and waves
// are made once in parts and moved each frame.

import { Knitter, TAU, clamp, ctxOf, mixHex, rngOf } from './yarn.js';
import { KINDS, make, pose } from './animals.js';
import { HOUR, SEASON, SKYWX, SPREAD, plan, paintSky, paintLand, paintNear, paintTree, paintWave } from './land.js';
import { SIGHTS } from './sights.js';

const HOLD = { down: [3.5, 7], call: [1.2, 1.8], flap: [1.4, 2.4], fan: [6, 10], wave: [2, 3.2], shake: [0.7, 1], hop: [0.5, 0.9], leap: [1.2, 1.2], dive: [2.6, 3.4] };
const EASE = { fan: 2.4, sleep: 1.2 };
const POSES = ['down', 'call', 'flap', 'fan', 'wave', 'sleep', 'hide'];
const UMBRELLAS = new Set(['chick', 'penguin']);

export class KnittedWorld {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.back = document.createElement('canvas'); this.K = new Knitter();
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5 };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.8e6; this.slow = 0; this.gust = 0;
    this.r = rngOf((Date.now() & 0xffff) + 9);
    this.pointer = { x: -1, y: -1, on: false, lastMove: -99 };
    this.animals = []; this.hang = []; this.clouds = []; this.fall = []; this.splashes = []; this.hearts = []; this.zs = []; this.flies = []; this.bits = []; this.rare = null; this.seen = [];
    this.nextRare = this.r() < 1 / 12 ? 6 + this.r() * 10 : 180 + this.r() * 300;
    this.onMove = e => { const r = canvas.getBoundingClientRect(); Object.assign(this.pointer, { x: e.clientX - r.left, y: e.clientY - r.top, on: true, lastMove: this.t }); };
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onLeave = () => { this.pointer.on = false; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) {
      addEventListener('pointermove', this.onMove, { passive: true }); addEventListener('pointerdown', this.onDown, { passive: true });
      document.documentElement.addEventListener('pointerleave', this.onLeave);
    }
    document.addEventListener('visibilitychange', this.onVis);
    this.measure();   // painted at the first setLook, which follows at once
  }

  measure() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const k = Math.min(2, devicePixelRatio || 1, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.back.width = cw; this.back.height = ch;
    this.W = w; this.H = h; this.k = k; this.u = clamp(Math.min(w * 1.25, h) * 0.00205, 0.8, 3);
  }
  resize() { const { W, H } = this; this.measure(); this.compose(W !== this.W || H !== this.H); this.paint(); if (!this.raf) this.render(); }

  /** @param {{time?: string, wx?: string, season?: string, u?: number}} look */
  setLook(look) {
    const was = this.look, before = [was.time, was.wx, was.season].join(), land = this.land && was.season;
    this.look = { ...was, ...look };
    if (!this.land || [this.look.time, this.look.wx, this.look.season].join() !== before) { this.compose(land !== this.look.season); this.paint(); }
    if (!this.raf) this.render();
  }

  /* ---------- where everything is ---------- */

  compose(fresh) {
    const W = this.W, H = this.H, { season, wx, time } = this.look, X = this.X = SKYWX[wx] || SKYWX.clear, r = this.r, night = time === 'night';
    this.land = plan(W, H, SEASON[season] ? season : 'summer', wx); const S = this.land.S, z = this.land.z;
    this.cold = !!S.cold || wx === 'snow'; this.bits = [];
    // the sky above the land, and above whatever stands in front of the trees on each hill
    const above = top => { const p = new Path2D(); p.moveTo(-60, -60); for (let x = -60; x <= W + 60; x += 6) p.lineTo(x, top(x)); p.lineTo(W + 60, -60); p.closePath(); return p; };
    this.open = above(this.land.skyline); this.woods = [0, 1, 2, 3].map(i => ({ hill: i, trees: this.land.trees.filter(t => t.hill === i), clip: i < 3 ? above(this.land.edge(i)) : null })).filter(w => w.trees.length);
    if (this.rare && (fresh || !this.rare.guest)) { this.leave(); this.nextRare = 180 + r() * 300; }   // it was knitted for the last look
    if (fresh) {
      this.animals = []; let room = W * 0.86;
      for (const [kind, where, q, size = 1, opts = {}] of S.cast) {
        const T = KINDS[kind], u = this.u * size; if (where === 'near' && (room -= T.w * u) < 0) continue;   // a narrow window holds fewer
        if (where === 'tree' && !this.land.perches[opts.at ?? q]) continue;
        const a = this.animal(kind, where, q, size, opts);
        if (where === 'tree') [a.x, a.y] = this.land.perches[q];
        this.animals.push(a);
      }
      this.stood();
    }
    for (const a of this.animals) this.place(a);
    // the sun, or the moon and stars, on strands of yarn; the sun is behind the clouds in rain
    const old = this.hang, wet = wx === 'rain' || wx === 'storm', hang = [];
    if (night || !wet) hang.push({ kind: night ? 'moon' : 'sun', x: W * 0.735, size: H * (night ? 0.052 : season === 'hot' ? 0.06 : 0.052), len: 0 });
    if (X.bolt) hang.push({ kind: 'bolt', x: W * 0.3, len: H * 0.25, size: H * 0.04 });
    if (night) for (const [q, l] of [[0.285, 0.17], [0.345, 0.33], [0.655, 0.12], [0.68, 0.33]]) hang.push({ kind: 'star', x: W * q, len: H * l, size: H * (0.015 + r() * 0.008) });
    hang.forEach((h, i) => { const o = old.find(q => q.kind === h.kind && Math.abs(q.x - h.x) < 2); Object.assign(h, { ang: o?.ang ?? (r() - 0.5) * 0.06, av: o?.av ?? 0, ph: r() * TAU, i }); });
    this.hang = hang; this.sunLen();
    this.clouds = Array.from({ length: X.clouds }, (_, i) => { const [q, y, s] = [[0.12, 0.2, 1.1], [0.86, 0.15, 0.8], [0.62, 0.09, 0.56], [0.34, 0.12, 0.72], [0.98, 0.3, 0.95], [0.22, 0.31, 0.7], [0.5, 0.06, 0.9]][i], o = !fresh && this.clouds[i]; return { x: o ? o.x : W * q, y: H * y, s: s * z, v: (5 + i * 1.4) * z, i, sq: 0, sqv: 0, ph: i * 1.7 }; });
    this.fall = Array.from({ length: X.rain || X.snow || 0 }, () => this.faller(X.rain ? 'drop' : 'pom', true));
    const calm = !X.rain && !X.snow;
    if (S.petals && calm) for (let i = 0; i < 16; i++) this.fall.push(this.faller('petal', true));
    if (S.leaves && !X.snow) for (let i = 0; i < 14; i++) this.fall.push(this.faller('leaf', true));
    if (X.fluff) for (let i = 0; i < X.fluff; i++) this.fall.push(this.faller('fluff', true));
    this.flies = night && calm && !this.cold && S.land !== 'peaks' ? Array.from({ length: 16 }, () => ({ x: r() * W, y: H * (0.55 + r() * 0.3), vx: 0, vy: 0, ph: r() * TAU, period: 2.5 + r() * 2.5 })) : [];
    this.mists = X.mist ? [0.5, 0.62, 0.75].map((q, i) => ({ y: H * q, h: H * 0.13, v: 7 + i * 4, x: r() * W })) : [];
  }
  // one of them, not yet dressed
  animal(kind, where, q, size = 1, opts = {}) {
    const r = this.r, a = { kind, where, size, opts, u: this.u * size, dir: q > 0.5 ? -1 : 1, x: this.W * q, lane: where === 'near' ? 0.018 + r() * 0.035 : 0, ph: r() * TAU, t: 0, step: r() * TAU, go: 0, look: 0, gx: 0, gy: 0, blink: 0, nextBlink: 1 + r() * 4, sq: 0, sqv: 0, lift: 0, liftv: 0, act: null, left: 0, wait: 0.6 + r() * 3.5, to: null, shake: 0, leap: 0, dive: 0, awake: 0, hearts: 0, owl: r() < 0.3 };
    for (const p of POSES) a[p] = 0; a.face = a.dir; a.swim = where === 'sea';
    return a;
  }
  // start those on the ground clear of one another
  stood() { const list = this.animals.filter(a => a.where === 'near').sort((a, b) => a.x - b.x); for (let i = 1; i < list.length; i++) { const a = list[i - 1], b = list[i], gap = this.gap(a, b); if (b.x - a.x < gap) b.x = a.x + gap; } for (const a of list) a.x = clamp(a.x, KINDS[a.kind].w * a.u * 0.5, this.W - KINDS[a.kind].w * a.u * 0.5); }
  gap(a, b) { return (KINDS[a.kind].w * a.u + KINDS[b.kind].w * b.u) * 0.52; }
  // its feet on whatever it stands on
  place(a) {
    const H = this.H, L = this.land;
    if (a.where === 'near' || a.where === 'post') a.y = L.ground(a.x) + H * (a.where === 'post' ? 0.03 : a.lane);
    else if (a.where === 'hill') a.y = L.mid(a.x) + H * 0.035;
    else if (a.where === 'sea' && L.waves) { const w = L.waves[a.opts.row]; a.y = w.y + H * 0.035 - KINDS[a.kind].h * a.u * { whale: 0.46, narwhal: 0.46, octopus: 0.34, duck: 0.16, fish: 0.42 }[a.kind]; }
    else if (a.where === 'tree') a.y = this.perch(a)[1];
  }
  sunLen() { const { time, u = 0.5 } = this.look, H = this.H, h = this.hang[0]; if (h && (h.kind === 'sun' || h.kind === 'moon')) h.len = H * (time === 'dawn' ? 0.33 - 0.1 * u : time === 'dusk' ? 0.23 + 0.1 * u : time === 'night' ? 0.17 : 0.16 + 0.04 * Math.abs(u - 0.5)); }
  faller(kind, anywhere) {
    const r = this.r, W = this.W, H = this.H, S = this.land.S, z = this.land.z, f = { kind, x: r() * W * 1.1 - W * 0.05, y: anywhere ? r() * H : -20 - r() * 60, ph: r() * TAU, rot: r() * TAU, spin: (r() - 0.5) * 2 };
    f.v = { drop: 250 + r() * 110, pom: 34 + r() * 34, petal: 28 + r() * 20, leaf: 36 + r() * 24, fluff: 8 }[kind] * z;
    f.s = { drop: 0.75 + r() * 0.5, pom: 0.45 + r() * 0.75, petal: 0.8 + r() * 0.5, leaf: 0.8 + r() * 0.6, fluff: 0.5 + r() * 0.7 }[kind] * z;
    f.c = kind === 'leaf' ? Math.floor(r() * S.leaves.length) : 0;
    return f;
  }

  /* ---------- making the pictures ---------- */

  lit(col) { const h = HOUR[this.look.time] || HOUR.day; return h.tint ? mixHex(col, h.tint[0], h.tint[1]) : col; }
  own(col) { const h = HOUR[this.look.time] || HOUR.day; return h.tint ? mixHex(col, h.tint[0], h.own) : col; }
  // a picture of its own, w×h units at s px to a unit, its origin at (ox, oy)
  mk(w, h, ox, oy, s, draw) {
    const D = this.k * s, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * D)); c.height = Math.max(1, Math.ceil(h * D));
    draw(this.K.begin(ctxOf(c), D, ox * D, oy * D)); return { c, ox, oy, w, h };
  }
  put(g, s) { g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); }

  paint() {
    const { W, H, k, K, X, land: L } = this, { season, time } = this.look, lit = c => this.lit(c), own = c => this.own(c), z = L.z;
    K.kept.clear();   // the last look's stitches
    paintSky(K.begin(ctxOf(this.back), k), W, H, time, X);
    if (time === 'night') { const g = K.home(), h = this.hang[0], gr = g.createRadialGradient(h.x, h.len + h.size, 0, h.x, h.len + h.size, H * 0.4); gr.addColorStop(0, 'rgba(255,238,190,0.2)'); gr.addColorStop(1, 'rgba(255,238,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    paintLand(K, L, W, H, lit, season);
    this.waves = []; this.shore = null;
    if (L.sea) {   // the sea in three rocking waves, and the shore in front of it
      L.waves.forEach((w, i) => { const m = w.amp * 2 + 20; this.waves.push(this.mk(W + m * 2, w.h, m, 0, 1, () => paintWave(K, w, L, W, H, i, lit))); });
      const y0 = H * 0.55; this.shore = this.mk(W, H - y0, 0, -y0, 1, () => paintNear(K, L, W, H, lit, season));
    } else paintNear(K.begin(ctxOf(this.back), k), L, W, H, lit, season);
    // the animals, dressed for the cold; two of a kind, colour and size share their parts
    this.made = {}; for (const a of this.animals) this.dress(a);
    // the trees, each by itself, and what they drop
    for (const t of L.trees) { const [l, rt, up] = SPREAD[t.kind]; t.pic = this.mk((l + rt) * t.h, (up + 0.1) * t.h, l * t.h, up * t.h, 1, () => paintTree(K, t, lit, season === 'winter', t.hill < 3 ? t.y - L.edge(t.hill)(t.x) : -t.h)); }
    this.bitS = {};
    // what hangs, drifts and falls
    for (const h of this.hang) h.pic = this.hanging(h);
    const wool = lit(X.cloud), puffs = [[[-40, 6, 21], [38, 7, 20], [-14, -8, 28], [17, -5, 25], [0, 9, 24]], [[-30, 5, 18], [27, 4, 21], [-4, -5, 24]], [[-46, 6, 17], [44, 8, 16], [-24, -4, 23], [22, -7, 26], [0, 6, 24]]];
    const shapes = puffs.map((list, i) => this.mk(150, 90, 75, 46, 1.35 * z, () => { for (const [x, y, r] of list) K.ball(x, y, r, r * 0.9, time !== 'night' && !X.rain && i === 1 && (season === 'autumn' || time === 'dusk') ? lit('#ea8a3c') : wool, { st: 5, fuzz: 1.1, shadow: 0.3, lift: 0.04, seed: i + 1 }); }));
    this.clouds.forEach((c, i) => { c.pic = shapes[i % 3]; });
    const small = (w, h, draw) => this.mk(w, h, w / 2, h / 2, z, draw);
    if (X.rain) this.dropS = small(12, 26, () => K.tube([[0, -10, 0.6], [0, 0, 2.6], [0, 6, 4]], lit('#5f9fd2'), { st: 2.4, fuzz: 0 }));
    if (X.snow) this.pomS = small(20, 20, () => K.ball(0, 0, 6.6, 6.6, lit('#f6f4ee'), { kind: 'loop', st: 3.4, fuzz: 0.9, lift: 0.05 }));
    if (L.S.petals) this.petalS = small(14, 12, () => K.ball(0, 0, 5, 3.4, lit(L.S.petals), { st: 2.4, fuzz: 0.3 }));
    if (L.S.leaves) this.leafS = L.S.leaves.map(c => small(22, 14, () => { K.tube([[-8, 0, 0.5], [0, 0, 4], [7, 0, 0.8]], lit(c), { st: 2.4, bend: 0, fuzz: 0.3 }); }));
    this.heartS = small(26, 24, () => { const c = own('#e2506c'); K.ball(-3.6, -2, 5.4, 5, c, { st: 2.4, rot: -0.6 }); K.ball(3.6, -2, 5.4, 5, c, { st: 2.4, rot: 0.6, shadow: 0 }); K.tube([[0, 1, 6.4], [0, 8, 0.6]], c, { st: 2.4, shadow: 0 }); });
    this.umbrellaS = X.rain ? this.mk(76, 86, 38, 80, this.u * 0.8, () => { K.cord([[0, -50], [0, -4], [-4, 0], [-7, -4]], 1.3, own('#7a5237')); K.tube([[0, -70, 6], [0, -62, 22], [0, -51, 32]], (u, v) => own(['#c8353d', '#f3e9d6'][Math.floor((Math.asin(clamp(v, -1, 1)) / Math.PI + 0.5) * 7) % 2]), { st: 3.4, caps: [0.6, 0], bend: 0.16 }); }) : null;
    if (this.mists.length) this.mistS = this.mk(400, 100, 200, 50, 1, () => { const g = K.home(), r = rngOf(8); for (let i = 0; i < 60; i++) { const x = -160 + r() * 320, y = (r() - 0.5) * 36, R = 26 + r() * 22, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(244,242,236,0.12)'); gr.addColorStop(1, 'rgba(244,242,236,0)'); g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2); } g.lineWidth = 0.6; for (let i = 0; i < 160; i++) { const x = -180 + r() * 340, y = (r() - 0.5) * 54; g.strokeStyle = `rgba(255,253,246,${(0.1 + r() * 0.2).toFixed(2)})`; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 12, y - 8 + r() * 16, x + 24, y - 8 + r() * 16, x + 30 + r() * 20, y + (r() - 0.5) * 14); g.stroke(); } });
  }
  dress(a) { const id = JSON.stringify([a.kind, a.size, a.opts]); a.parts = this.made[id] || (this.made[id] = make(a.kind, (w, h, ox, oy, draw) => this.mk(w, h, ox, oy, a.u, draw), c => this.own(c), { ...a.opts, cold: this.cold })); }
  // what a tree drops, knitted the first time it is wanted
  bitPic(kind, col) {
    const K = this.K, c = this.lit(col);
    return this.bitS[kind + col] || (this.bitS[kind + col] = this.mk(24, 24, 12, 12, this.land.z, () => {
      if (kind === 'leaf') K.tube([[-8, 0, 0.5], [0, 0, 4], [7, 0, 0.8]], c, { st: 2.4, bend: 0, fuzz: 0.3 });
      else if (kind === 'nut') K.ball(0, 0, 8, 8, c, { st: 2.8 });
      else if (kind === 'cone') { K.tube([[0, -6, 3], [0, 0, 5], [0, 6, 2]], c, { st: 2.4, kind: 'sc' }); } else K.ball(0, 0, 6.4, 6, c, { kind: 'loop', st: 3.2, fuzz: 0.9, lift: 0.05 });
    }));
  }
  hanging(h) {
    const K = this.K, s = h.size, lit = c => (h.kind === 'moon' || h.kind === 'star' ? c : this.lit(c)), low = this.look.time === 'dawn' || this.look.time === 'dusk';
    return this.mk(3.4, 3.6, 1.7, 0.3, s, () => {
      const g = K.g, face = (y, w, c) => { g.save(); g.strokeStyle = c; g.lineWidth = 0.055; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * w, y - 0.1, 0.12, 0.25, Math.PI - 0.25); g.stroke(); } g.beginPath(); g.arc(0, y + 0.08, 0.17, 0.35, Math.PI - 0.35); g.stroke(); g.fillStyle = 'rgba(226,88,70,0.3)'; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * w * 1.75, y + 0.14, 0.13, 0, TAU); g.fill(); } g.restore(); };
      if (h.kind === 'sun') {
        const ray = lit(low ? '#e2702c' : '#ee9a2e'), y = 1.45; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, q = i % 2 ? 1.36 : 1.24; K.tube([[Math.cos(a) * 0.86, y + Math.sin(a) * 0.86, 0.15], [Math.cos(a) * q, y + Math.sin(a) * q, 0.06]], ray, { st: 0.13, fuzz: 0.3 }); }
        K.disc(0, y, 1, lit(low ? '#f0993a' : '#f5c33f'), { st: 0.15 }); K.home(); face(y, 0.34, '#7a451c');
      } else if (h.kind === 'moon') K.tube(Array.from({ length: 9 }, (_, i) => { const a = -1.9 + (i / 8) * 3.8 + Math.PI; return [0.35 + Math.cos(a) * 0.86, 1.2 + Math.sin(a) * 0.95, 0.05 + 0.36 * Math.sin((i / 8) * Math.PI)]; }), '#f3e2a4', { st: 0.11, row: 0.1, fuzz: 0.5, lift: 0.06 });
      else if (h.kind === 'star') { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; K.tube([[0, 1, 0.42], [Math.cos(a) * 0.5, 1 + Math.sin(a) * 0.5, 0.3], [Math.cos(a) * 0.98, 1 + Math.sin(a) * 0.98, 0.09]], '#f3cc58', { st: 0.22, shadow: 0.15, fuzz: 0.3 }); } } else K.tube([[0.3, 0.1, 0.2], [-0.35, 1.2, 0.26], [0.3, 1.25, 0.24], [-0.2, 2.7, 0.05]], lit('#f5cf3f'), { st: 0.2 });
    });
  }

  /* ---------- living ---------- */

  size(a) { const T = KINDS[a.kind], s = this.scaleOf(a); return [T.w * s, T.h * s]; }
  scaleOf(a) { return a.u; }

  /** a click: greet the animal under it, bend a tree, or set a cloud or something hanging swinging */
  poke(x, y) {
    const r = this.r;
    for (const a of [...this.order(), ...(this.rare?.bird ? [this.rare.bird] : [])].reverse()) {
      const [w, h] = this.size(a), cy = a.y - a.lift - h * 0.5; if (((x - a.x) / (w * 0.56)) ** 2 + ((y - cy) / (h * 0.62)) ** 2 > 1) continue;
      const T = KINDS[a.kind], show = { sheep: 'hop', chick: 'hop', peacock: 'fan', eagle: 'flap', parrot: 'flap', bluebird: 'flap', duck: 'flap', penguin: 'flap', bear: 'wave', octopus: 'wave', turtle: 'wave', fish: 'leap' }[a.kind] || 'call';
      a.sqv += 7; a.awake = this.t + 6; a.to = null; a.sleep = Math.min(a.sleep, 0.3); this.act(a, show); if (show !== 'call' && T.acts.includes('call')) a.also = this.t + 1.4;
      this.cue?.(T.voice, clamp(a.x / this.W, 0, 1));
      for (let i = 0; i < 3; i++) this.hearts.push({ x: a.x + (r() - 0.5) * w * 0.4, y: a.y - a.lift - h * 0.9, vx: (r() - 0.5) * 34, vy: -42 - r() * 30, age: -i * 0.14, s: 0.8 + r() * 0.5 });
      for (const o of this.animals) if (o !== a) { o.watch = a; o.watchTill = this.t + 2.6; }
      return a;
    }
    const R = this.rare, z = this.land.z; if (R && !R.guest && R.x != null && !SIGHTS[R.kind].calm && R.kind !== 'lights' && Math.hypot(x - R.x, y - R.y) < 75 * z) {
      this.cue?.('tinkle', clamp(R.x / this.W, 0, 1)); for (let i = 0; i < 4; i++) this.hearts.push({ x: R.x + (r() - 0.5) * 60 * z, y: R.y - 20 * z, vx: (r() - 0.5) * 40, vy: -42 - r() * 30, age: -i * 0.12, s: 0.8 + r() * 0.5 }); return null;
    }
    const tree = this.treeAt(x, y); if (tree) { this.bump(tree, x); return null; }
    for (const h of this.hang) { const [bx, by] = this.bob(h); if (Math.hypot(x - bx, y - by - h.size * 1.3) < h.size * 1.5) { h.av += (x < bx ? 1 : -1) * 1.4; if (h.kind === 'star' || h.kind === 'moon') this.cue?.('tinkle', bx / this.W); return null; } }
    for (const c of this.clouds) if (((x - c.x) / (80 * c.s)) ** 2 + ((y - c.y) / (46 * c.s)) ** 2 < 1) { c.sqv += 7; c.x += x < c.x ? 6 : -6; return null; }
    return null;
  }
  // the nearest tree under a point that no hill hides there
  treeAt(x, y) {
    let best = null; for (const w of this.woods) { if (w.clip && y > this.land.edge(w.hill)(x)) continue; for (const t of w.trees) { const up = (t.y - y) / t.h, over = (x - t.x) / t.h - (t.kind === 'palm' ? 0.2 * up : 0), wide = t.kind === 'fir' ? 0.3 - 0.22 * up : t.kind === 'palm' ? (up > 0.6 ? 0.5 : 0.12) : up > 0.5 ? 0.38 : 0.12; if (up > -0.04 && up < 1.1 && Math.abs(over) < wide && !(best && best.hill === t.hill && Math.abs(best.x - x) < Math.abs(t.x - x))) best = t; } }
    return best;
  }
  // a tree pushed over: it springs back and drops something, its neighbours stir, and a bird on it flies up
  bump(t, x) {
    const r = this.r, z = this.land.z, S = this.land.S, d = x < t.x ? 1 : -1, snowy = this.look.season === 'winter' || this.X.snow; t.bv += d * 2.5; t.sqv += 5; t.pokes++;
    for (const o of this.land.trees) if (o !== t && o.hill === t.hill) { const far = Math.abs(o.x - t.x) / (t.h * 1.6); if (far < 1) o.bv += Math.sign(o.x - t.x) * 0.9 * (1 - far); }
    const drop = (kind, col, n) => { for (let i = 0; i < n && this.bits.length < 90; i++) { const q = r() - 0.5; this.bits.push({ kind, pic: this.bitPic(kind, col[Math.floor(r() * col.length)]), hill: t.hill, x: t.x + q * t.h * 0.56, y: t.y - t.h * (0.5 + r() * 0.45), vx: q * 90 * z + d * 26 * z, vy: -(30 + r() * 70) * z, rot: r() * TAU, spin: (r() - 0.5) * 6, ph: r() * TAU, s: (0.75 + r() * 0.6) * clamp(t.h / (150 * z), 0.55, 1), floor: t.y + (r() * 10 - 1) * z, age: -r() * 0.25, last: 2.6 + r() * 1.4 }); } };
    if (t.kind === 'palm') {
      drop('leaf', [t.c], 4); this.bits.push({ kind: 'nut', pic: this.bitPic('nut', '#8a5a36'), hill: t.hill, x: t.x + t.h * 0.2, y: t.y - t.h * 0.85, vx: (t.x < this.W / 2 ? 1 : -1) * 34 * z, vy: -20 * z, rot: 0, spin: t.x < this.W / 2 ? 4 : -4, s: 0.8, floor: t.y, age: 0, last: 9, bounces: 0 });
    } else if (snowy) drop('tuft', ['#f6f4ee'], 12);
    else if (t.kind === 'fir') { drop('leaf', S.leaves || [t.c], 9); drop('cone', ['#8a5a36'], 2); } else drop('tuft', [t.c, S.petals || t.c], 11);
    for (const a of this.animals) if (a.where === 'tree' && this.perch(a)[2] === t) { a.awake = this.t + 6; a.liftv = 260; this.act(a, 'flap'); }
    this.cue?.('mist', clamp(t.x / this.W, 0, 1));
  }
  // a tree's lean now: what it was pushed to, and the wind
  lean(t) { return t.bend + (0.006 + this.gust * 0.03) * Math.sin(this.t * 1.1 + t.ph + t.x * 0.004) + this.gust * 0.02; }
  perch(a) { const P = this.land.perches; return P.reduce((m, q) => (Math.abs(q[0] - a.x) < Math.abs(m[0] - a.x) ? q : m), P[0] || [a.x, a.y]); }
  bob(h) { return [h.x + Math.sin(h.ang) * h.len, Math.cos(h.ang) * h.len]; }
  thunder() {
    for (const a of this.animals) { a.sqv -= 6; a.wideTill = this.t + 1.4; a.awake = Math.max(a.awake, this.t + 5); a.to = null; if (a.kind === 'turtle') a.hideTill = this.t + 3.5; else if (KINDS[a.kind].speed && !a.swim) { a.liftv = 170 * a.size; } else if (a.kind === 'eagle' || a.kind === 'parrot' || a.kind === 'bluebird') this.act(a, 'flap'); }
    for (const h of this.hang) h.av += (this.r() - 0.5) * 1.4;
  }

  /** set an animal to something: an act of its own, or a shake of its wool */
  act(a, name) {
    const [lo, hi] = HOLD[name]; a.act = name; a.left = lo + this.r() * (hi - lo);
    if (name === 'hop') a.liftv = Math.max(a.liftv, 190 * Math.sqrt(a.size)); else if (name === 'shake') a.shake = 1; else if (name === 'leap') a.leap = 1e-3; else if (name === 'dive') a.dive = 1e-3;
  }
  // what to do next: something of its own, or a stroll to a clear spot
  choose(a) {
    const r = this.r, T = KINDS[a.kind], W = this.W, wet = this.X.rain, stroll = T.speed && !(a.where === 'hill' && r() < 0.4);
    if (wet && !a.swim && r() < 0.3) { this.act(a, 'shake'); return; }
    if (stroll && r() < (a.swim ? 0.75 : 0.5)) {
      const half = T.w * a.u * 0.55, home = a.where === 'hill' ? [W * 0.47, W * 0.74] : [half, W - half];
      for (let i = 0; i < 8; i++) {
        const far = (a.swim ? 0.16 : 0.07) + r() * 0.2, x = clamp(a.x + (r() < 0.5 ? -1 : 1) * far * W, home[0], home[1]); if (Math.abs(x - a.x) < 40 * this.land.z) continue;
        if (this.animals.some(o => o !== a && o.where === a.where && (a.where !== 'sea' || Math.abs(o.opts.row - a.opts.row) < 2) && Math.abs((o.to ?? o.x) - x) < this.gap(a, o))) continue;
        a.to = x; a.act = null; return;
      }
    }
    let list = T.acts; if (wet) list = list.filter(q => q !== 'down' && q !== 'fan'); this.act(a, (list.length ? list : T.acts)[Math.floor(r() * (list.length || T.acts.length))]);
  }

  live(a, dt) {
    const t = this.t, r = this.r, T = KINDS[a.kind], W = this.W, H = this.H, p = this.pointer, [w, h] = this.size(a), z = this.land.z;
    a.t = t; const night = this.look.time === 'night', asleep = night && !a.swim && !a.owl && a.awake < t, held = a.hideTill > t;
    // what it is doing
    if (asleep) { a.to = null; a.act = null; if (r() < dt / 90) a.awake = t + 9 + r() * 8; }
    else if (a.to != null) {
      const d = a.to - a.x, v = T.speed * a.u * (a.pace || 1) * (this.X.rain ? 1.35 : 1);
      if (Math.abs(d) < 3) { a.to = null; a.wait = 0.3 + r() * 1.2; }
      else { a.dir = Math.sign(d); if (T.front || Math.abs(a.face - a.dir) < 0.6) { a.x += a.dir * v * dt * a.go; a.step += (v * dt * a.go) / (a.u * 6.4); } }
    } else if (a.act) { if ((a.left -= dt) < 0) { a.act = null; a.wait = 0.3 + r() * (T.speed ? 1.6 : 2.6); } }
    else if (!held && (a.wait -= dt) < 0) this.choose(a);
    if (a.also && a.also < t) { a.also = 0; this.act(a, 'call'); }
    a.go += ((a.to != null ? 1 : 0) - a.go) * (1 - Math.exp(-dt * 6)); a.face += clamp(a.dir - a.face, -dt * 5.5, dt * 5.5);
    for (const q of POSES) { const want = q === 'sleep' ? asleep : q === 'hide' ? held : a.act === q; a[q] += ((want ? 1 : 0) - a[q]) * (1 - Math.exp(-dt * (EASE[q] || 6))); }
    // where it looks: at the pointer, at whoever was just greeted, or wherever it fancies
    let to; if (a.watchTill > t) to = [a.watch.x ?? a.x, (a.watch.y ?? a.y) - 60]; else if (p.on && t - p.lastMove < 5) to = [p.x, p.y];
    else { if (!a.idle || t > a.idleTill) { a.idle = [a.x + (r() - 0.5) * W * 0.5, a.y - h * (0.4 + r() * 1.4)]; a.idleTill = t + 1.6 + r() * 3.4; } to = a.idle; }
    const dx = to[0] - a.x, dy = to[1] - (a.y - h * 0.8), d = Math.hypot(dx, dy) || 1, e = 1 - Math.exp(-dt * 5), side = T.front ? 1 : Math.sign(a.face) || 1;
    a.gx += ((asleep ? 0 : (dx / d) * side) - a.gx) * e; a.gy += ((asleep ? 0 : dy / d) - a.gy) * e;
    a.look += ((asleep ? 0 : T.front ? clamp(dx / (W * 0.3), -1, 1) : clamp(dy / (H * 0.45), -0.8, 0.7)) - a.look) * e;
    if ((a.nextBlink -= dt) < 0) { a.blink = 1; a.nextBlink = 2 + r() * 4.5; } a.blink = Math.max(0, a.blink - dt * 7); a.wide = a.wideTill > t;
    // springs: a squash, a hop, a leap out of the water, a dive, a shake
    a.sqv += (-a.sq * 170 - a.sqv * 8) * dt; a.sq += a.sqv * dt; a.shake = Math.max(0, a.shake - dt * 1.2);
    if (a.lift > 0 || a.liftv > 0) { a.lift += a.liftv * dt * z; a.liftv -= 900 * dt; if (a.lift <= 0) { a.lift = 0; a.liftv = a.act === 'hop' && a.left > 0.1 ? 170 * Math.sqrt(a.size) : 0; a.sqv += 2.4; } }
    if (a.leap) { a.leap += dt / 1.15; if (a.leap >= 1) { a.leap = 0; this.splash(a.x, a.y); } else if (a.leap < 0.06 && !a.wet) { a.wet = true; this.splash(a.x, a.y); } } else a.wet = false;
    if (a.dive) { a.dive += dt / 3.2; if (a.dive >= 1) a.dive = 0; }
    this.place(a);
    if (a.sleep > 0.8 && r() < dt / 3.4) this.zs.push({ x: a.x + w * 0.25 * side, y: a.y - h, age: 0, s: (0.8 + r() * 0.5) * clamp(a.size, 0.6, 1) });
  }
  splash(x, y) { for (let i = 0; i < 4; i++) this.splashes.push({ x: x + (i - 1.5) * 14, y: y + 2, age: -i * 0.05, big: 1.8 }); }

  step(dt) {
    const t = (this.t += dt), W = this.W, H = this.H, r = this.r, X = this.X;
    this.gust += ((X.wind || 0.08) * (0.6 + 0.4 * Math.sin(t * 0.37) * Math.sin(t * 0.13)) - this.gust) * (1 - Math.exp(-dt));
    for (const h of this.hang) { const L = Math.max(30, h.len + h.size); h.av += (-(900 / L) * Math.sin(h.ang) - h.av * 0.35 + Math.sin(t * 0.7 + h.ph) * 0.06 + this.gust * Math.sin(t * 1.3 + h.ph) * 0.4) * dt; h.ang += h.av * dt; }
    if (this.hang[0]) { const was = this.hang[0].len; this.sunLen(); this.hang[0].len = was + (this.hang[0].len - was) * Math.min(1, dt * 0.5); }
    for (const c of this.clouds) { c.x += c.v * (0.7 + this.gust * 3) * dt; if (c.x > W + 120 * c.s) c.x = -120 * c.s; c.sqv += (-c.sq * 90 - c.sqv * 5) * dt; c.sq += c.sqv * dt; }
    for (const f of this.fall) {
      f.ph += dt;
      if (f.kind === 'drop') { f.y += f.v * dt; f.x += this.gust * 90 * dt; } else if (f.kind === 'fluff') { f.x += (30 + 90 * this.gust) * dt; f.y += Math.sin(f.ph * 0.8) * 8 * dt; } else { f.y += f.v * dt; f.x += (Math.sin(f.ph * 1.3) * 20 + this.gust * 60) * dt; f.rot += f.spin * dt; }
      const floor = f.kind === 'drop' || f.kind === 'pom' ? this.land.ground(f.x) + 6 + ((f.v * 13.7) % 1) * H * 0.13 : H + 20;
      if (f.y > floor || f.x > W * 1.06) { if (f.kind === 'drop' && f.y > floor && this.splashes.length < 60) this.splashes.push({ x: f.x, y: f.y, age: 0, big: 1 }); Object.assign(f, this.faller(f.kind, false), f.kind === 'fluff' ? { x: -20, y: r() * H } : {}); }
    }
    for (const s of this.splashes) s.age += dt; this.splashes = this.splashes.filter(s => s.age < 0.45);
    for (const h of this.hearts) if ((h.age += dt) > 0) { h.x += h.vx * dt; h.y += h.vy * dt; h.vx *= Math.exp(-dt); } this.hearts = this.hearts.filter(h => h.age < 1.7);
    for (const s of this.zs) { s.age += dt; s.x += 10 * dt; s.y -= 16 * dt; } this.zs = this.zs.filter(s => s.age < 3);
    for (const f of this.flies) { f.vx = clamp(f.vx + (r() - 0.5) * 40 * dt, -14, 14); f.vy = clamp(f.vy + (r() - 0.5) * 40 * dt, -10, 10); f.x = (f.x + f.vx * dt + W) % W; f.y = clamp(f.y + f.vy * dt, H * 0.45, H * 0.9); }
    for (const m of this.mists) m.x = (m.x + m.v * dt) % W;
    for (const q of this.land.trees) { q.bv += (-q.bend * 62 - q.bv * 2.6) * dt; q.bend = clamp(q.bend + q.bv * dt, -0.5, 0.5); q.sqv += (-q.sq * 120 - q.sqv * 6) * dt; q.sq += q.sqv * dt; }
    for (const b of this.bits) this.fallen(b, dt); this.bits = this.bits.filter(b => b.age < b.last);
    for (const a of this.animals) this.live(a, dt);
    if (this.rare) this.passing(dt); else if ((this.nextRare -= dt) < 0) this.sight();
  }

  // what a tree dropped: light things float down, a cone or a coconut bounces, and a coconut rolls off into the sea
  fallen(b, dt) {
    if ((b.age += dt) < 0) return; const z = this.land.z, heavy = b.kind === 'nut' || b.kind === 'cone';
    b.vy += (heavy ? 620 : 150) * z * dt; if (!heavy) { b.vy = Math.min(b.vy, 58 * z); b.vx += (Math.sin(b.age * 3 + b.ph) * 60 * z - b.vx * 1.6 + this.gust * 60) * dt; }
    if (b.sea) { if (b.y > this.land.waves[0].y + 12 * z) { this.splash(b.x, this.land.waves[0].y + 16 * z); this.cue?.('plop', clamp(b.x / this.W, 0, 1)); b.age = b.last; return; } }
    else if (b.y >= b.floor && b.vy > 0) {
      if (!heavy) { b.vx = b.vy = b.spin = 0; b.y = b.floor; } else if (b.vy > 60 * z && (b.bounces = (b.bounces || 0) + 1) < 3) { b.vy *= -0.45; b.y = b.floor; } else if (b.kind === 'nut' && this.land.sea) b.sea = true; else { b.vy = 0; b.y = b.floor; b.vx *= Math.exp(-dt * 3); b.spin = b.vx / (6 * z); }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt;
  }

  /** a rare sighting, by its name in SIGHTS, or whichever suits the hour, the weather and the land and was not just seen */
  sight(name) {
    const { X, r } = this, c = { night: this.look.time === 'night', rain: !!X.rain, windy: X.wind > 0.3, cold: this.cold, land: this.land.S.land };
    let can = Object.keys(SIGHTS).filter(k => SIGHTS[k].when(c)), kind = name; if (!kind) { const fresh = can.filter(k => !this.seen.includes(k)); if (fresh.length) can = fresh; else this.seen = this.seen.slice(-1); can = can.filter(k => can.length < 2 || k !== this.seen[this.seen.length - 1]); kind = can[Math.floor(r() * can.length)]; }
    this.leave(); this.seen.push(kind); const T = SIGHTS[kind], R = this.rare = { kind, t: 0, len: T.len }; T.make(this, R); T.step?.(this, R, 0, 0); this.cue?.('ting', T.pan);
    if (!T.calm) for (const a of this.animals) if (a !== R.guest) { a.watch = R; a.watchTill = this.t + 5; }
  }
  passing(dt) {
    const R = this.rare; R.t += dt; SIGHTS[R.kind].step?.(this, R, Math.min(1, R.t / R.len), dt);
    if (R.t >= R.len) { this.leave(); this.nextRare = 180 + this.r() * 300; }
  }
  leave() { if (this.rare?.guest) this.animals = this.animals.filter(a => !a.guest); this.rare = null; }

  /* ---------- drawing ---------- */

  order() { const at = { tree: 0, hill: 1, sea: 2, post: 3, near: 3 }; return [...this.animals].sort((a, b) => at[a.where] - at[b.where] || (a.opts.row ?? 0) - (b.opts.row ?? 0) || a.y - b.y); }

  render() {
    if (!this.land || !this.waves) return;
    const g = this.ctx, k = this.k, W = this.W, H = this.H, t = this.t, X = this.X, night = this.look.time === 'night', L = this.land, R = this.rare;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.back, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
    const seen = at => { const f = R && SIGHTS[R.kind][at]; if (!f) return; g.save(); if (at === 'behind') g.clip(this.open); f.call(SIGHTS[R.kind], this, g, R); g.restore(); };
    seen('behind');
    for (const h of this.hang) {
      const [bx, by] = this.bob(h); g.strokeStyle = night ? 'rgba(236,228,206,0.5)' : 'rgba(255,248,232,0.85)'; g.lineWidth = 1.6; g.setLineDash([3, 1.2]); g.beginPath(); g.moveTo(h.x, -4); g.lineTo(bx, by + h.size * 0.2); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(bx, by); g.rotate(-h.ang * 0.6 + Math.sin(t * 0.5 + h.ph) * 0.03); g.scale(h.size, h.size); this.put(g, h.pic); g.restore();
    }
    for (const c of this.clouds) { g.save(); g.translate(c.x, c.y + Math.sin(t * 0.5 + c.ph) * 5); const s = (c.s / L.z) * 1.35 * L.z; g.scale(s * (1 + c.sq * 0.3), s * (1 - c.sq * 0.3)); this.put(g, c.pic); g.restore(); }
    seen('sky');
    for (const w of this.woods) if (w.hill < 3) this.wood(g, w);
    const all = this.order(); for (const a of all) if (a.where === 'tree' || a.where === 'hill') this.draw(g, a);
    if (this.shore) {
      this.waves.forEach((s, i) => { const w = L.waves[i]; for (const a of all) if (a.where === 'sea' && a.opts.row === i) this.draw(g, a); g.save(); g.translate(Math.sin(t * w.v + w.ph) * w.amp, w.y + Math.sin(t * w.v * 1.7 + w.ph) * 3 * L.z); this.put(g, s); g.restore(); });
      this.put(g, this.shore);
    }
    for (const w of this.woods) if (w.hill === 3) this.wood(g, w);
    for (const m of this.mists) for (const o of [-W, 0]) { g.save(); g.translate(m.x + o + W / 2, m.y); g.scale(W / 330, m.h / 70); this.put(g, this.mistS); g.restore(); }
    if (this.flies.length) { g.globalCompositeOperation = 'lighter'; for (const f of this.flies) { const on = Math.max(0, Math.sin((t * TAU) / f.period + f.ph)) ** 4; if (on < 0.02) continue; const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, 8); gr.addColorStop(0, `rgba(250,236,150,${(0.9 * on).toFixed(3)})`); gr.addColorStop(1, 'rgba(240,220,120,0)'); g.fillStyle = gr; g.fillRect(f.x - 8, f.y - 8, 16, 16); } g.globalCompositeOperation = 'source-over'; }
    for (const a of all) if (a.where === 'near' || a.where === 'post') this.draw(g, a);
    seen('front');
    for (const f of this.fall) {
      if (f.kind === 'fluff') { g.fillStyle = 'rgba(226,190,136,0.6)'; g.beginPath(); g.arc(f.x, f.y, f.s * 3, 0, TAU); g.fill(); continue; }
      g.save(); g.translate(f.x, f.y); g.rotate(f.kind === 'drop' ? -this.gust * 0.3 : f.rot); g.scale(f.s, f.s * (f.kind === 'petal' || f.kind === 'leaf' ? 0.55 + 0.45 * Math.abs(Math.cos(f.ph * 1.6)) : 1)); this.put(g, { drop: this.dropS, pom: this.pomS, petal: this.petalS, leaf: this.leafS?.[f.c] }[f.kind]); g.restore();
    }
    for (const s of this.splashes) if (s.age > 0) { const u = s.age / 0.45, w = (2 + u * 10) * s.big; g.strokeStyle = `rgba(232,244,252,${(0.8 * (1 - u)).toFixed(3)})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(s.x, s.y, w, w * 0.35, 0, Math.PI, TAU); g.stroke(); }
    for (const h of this.hearts) if (h.age > 0) { const s = h.s * L.z * Math.min(1, h.age * 6); g.save(); g.globalAlpha = clamp((1.7 - h.age) * 2, 0, 1); g.translate(h.x, h.y); g.rotate(Math.sin(h.age * 5) * 0.2); g.scale(s, s); this.put(g, this.heartS); g.restore(); }
    g.font = '600 18px "Clock Fredoka", ui-rounded, system-ui, sans-serif'; for (const s of this.zs) { g.fillStyle = `rgba(250,240,216,${(0.85 * Math.sin((s.age / 3) * Math.PI)).toFixed(3)})`; g.save(); g.translate(s.x, s.y); g.scale(s.s, s.s); g.fillText('z', 0, 0); g.restore(); }
    if (X.veil) { g.fillStyle = X.veil; g.fillRect(0, 0, W, H); }
  }

  // the trees of one hill, behind the hills in front of it, and what has fallen from them
  wood(g, w) {
    g.save(); if (w.clip) g.clip(w.clip);
    for (const t of w.trees) {
      const b = this.lean(t), s = t.pic, sq = clamp(t.sq, -0.3, 0.3) * 0.35; g.save(); g.translate(t.x, t.y); g.scale(1 + sq, 1 - sq);
      if (Math.abs(b) < 0.02) { g.transform(1, 0, -b, 1, 0, 0); this.put(g, s); } else {   // bent in a curve, the foot still and the tip going furthest
        const n = 12, up = s.oy, D = s.c.height / s.h, cut = i => Math.round((s.c.height * i) / n);
        for (let i = 0; i < n; i++) { const y0 = cut(i), y1 = Math.min(s.c.height, cut(i + 1) + 1), h = up - y0 / D, m = up - cut(i + 1) / D, f = v => (v > 0 ? b * v * v / t.h : 0), lean = (f(h) - f(m)) / (h - m); g.save(); g.transform(1, 0, -lean, 1, f(h) - lean * h, 0); g.drawImage(s.c, 0, y0, s.c.width, y1 - y0, -s.ox, -h, s.w, (y1 - y0) / D); g.restore(); }
      }
      g.restore();
    }
    g.restore();
    for (const b of this.bits) if (b.hill === w.hill && b.age > 0) { const z = this.land.z * b.s; g.save(); g.globalAlpha = clamp((b.last - b.age) * 2, 0, 1); g.translate(b.x, b.y); g.rotate(b.rot); g.scale(z, z); this.put(g, b.pic); g.restore(); }
  }

  draw(g, a) {
    const T = KINDS[a.kind], u = a.u, sq = clamp(a.sq, -0.35, 0.35), own = c => this.own(c), t = this.t; let y = a.y, turn = this.gust * 0.03 * Math.sin(t * 2 + a.ph), x = a.x;
    if (a.where && a.where !== 'sea' && a.where !== 'tree' && a.where !== 'post') { g.fillStyle = 'rgba(20,14,26,0.27)'; g.beginPath(); g.ellipse(x + 2, y + 1, T.w * u * 0.36 * (1 - Math.min(0.5, a.lift / 160)), T.w * u * 0.085, 0, 0, TAU); g.fill(); }
    if (a.where === 'tree') { const p = this.perch(a)[2]; if (p) x += this.lean(p) * p.h * 1.2 * Math.max(0, 1 - a.lift / 60); }   // it rides its tree
    if (a.shake) { x += Math.sin(t * 60) * 3 * u * a.shake; turn += Math.sin(t * 60 + 1) * 0.07 * a.shake; }
    if (this.X.snow && !a.swim && !T.flies) x += Math.sin(t * 40 + a.ph) * 0.35 * u * Math.max(0, Math.sin(t * 0.9 + a.ph) - 0.5);   // a shiver
    if (a.leap) { const q = a.leap; y += (0.3 - Math.sin(q * Math.PI)) * 105 * u; x += (q - 0.5) * 60 * u * a.dir; turn += (q - 0.5) * 2 * a.dir; }
    else if (a.kind === 'fish') y += 3 * u;   // low in the water until it leaps
    if (a.dive) { const q = Math.sin(a.dive * Math.PI); y += q * T.h * u * 1.15; turn += Math.cos(a.dive * Math.PI) * 0.35 * q * a.dir; }
    const face = T.front ? 1 : Math.sign(a.face || 1) * Math.max(0.12, Math.abs(a.face));
    if (a.kind === 'eagle') y -= 30 * u;   // on its stump
    if (a.where === 'post') { this.post(g, x, y, u); y -= 58 * u; }
    g.save(); g.translate(x, y - a.lift); g.rotate(turn); g.scale(u * face * (1 + sq * 0.3), u * (1 - sq * 0.3)); pose(g, a.kind, a.parts, a, own); g.restore();
    if (this.umbrellaS && UMBRELLAS.has(a.kind) && !a.sleep) { const s = u * 0.8; g.save(); g.translate(x + 15 * u, y - a.lift - 9 * u); g.rotate(0.06 + Math.sin(t * 1.4 + a.ph) * 0.05 + a.go * Math.sin(a.step) * 0.06); g.scale(s * Math.max(0.8, T.h / 48), s * Math.max(0.8, T.h / 48)); this.put(g, this.umbrellaS); g.restore(); }
  }
  // a knitted post with a crossbar, for the parrot
  post(g, x, y, u) {
    const id = u + this.look.time; if (this.postS?.id !== id) { this.postS = this.mk(76, 76, 38, 66, u, () => { this.K.tube([[0, -58, 4.6], [0, 0, 5.4]], (q, v) => this.own(Math.round((v + 1) * 3) % 2 ? '#8a6546' : '#765338'), { st: 3, caps: [0.4, 0.2] }); this.K.tube([[-28, -55, 4], [0, -56, 4.6], [28, -54, 4]], this.own('#96694a'), { st: 3, bend: 0 }); }); this.postS.id = id; }
    g.fillStyle = 'rgba(20,14,26,0.27)'; g.beginPath(); g.ellipse(x + 2, y, 14 * u, 3.6 * u, 0, 0, TAU); g.fill(); g.save(); g.translate(x, y); g.scale(u, u); this.put(g, this.postS); g.restore();
  }

  start() {
    this.running = true; if (this.raf || document.hidden) return; this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = !this.gentle && (this.hearts.length || this.bits.length || this.rare || this.t - this.pointer.lastMove < 2 || this.animals.some(a => a.to != null || a.lift > 0 || a.leap || a.flap > 0.1 || Math.abs(a.sqv) > 0.4)), dt = (now - this.last) / 1000;
      if (dt < (busy ? 1 / 61 : 1 / 31)) return;   // 60 fps while anyone is about; 30 otherwise
      this.last = now; this.slow = dt > (busy ? 1 / 35 : 1 / 22) ? this.slow + 1 : Math.max(0, this.slow - 1);
      if (this.slow > 30 && this.budget > 6e5) { this.budget *= 0.7; this.slow = 0; this.resize(); }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off): everyone at rest, awake by day. */
  renderStill() { if (!this.land) return; const rare = this.nextRare; this.nextRare = 1e9; for (let i = 0; i < 40; i++) this.step(1 / 30); this.nextRare = rare; for (const a of this.animals) Object.assign(a, { blink: 0, lift: 0, liftv: 0, sq: 0, sqv: 0, shake: 0, leap: 0, dive: 0, flap: 0 }); this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointermove', this.onMove); removeEventListener('pointerdown', this.onDown);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
