// Poly forest: a forest cut into polygons, and the animals that live in it. The sky is a mesh of triangles shading
// from the zenith to the horizon, with a faceted sun (or a faceted moon in its phase, among star chips) and polygon
// clouds. A far ridge, then three bands of pines and round trees stand one behind another in thinning mist, every
// facet flat and lit by where the sun is: bright on the faces turned to it, in shade on the others, warm and raking
// at dawn and dusk, cold and dim at night. A path winds out of the trees across a clearing of faceted grass, rocks,
// ferns, a stump and the season's flowers or mushrooms, and two tall pines frame it all. By day shafts of light
// fan down from the sun.
//
// The animals are flat-shaded triangles too, lit the same way, and they go about their lives: a deer grazes and lifts
// its head to look about (a stag in autumn and winter, a doe with her spotted fawn in spring and summer), two rabbits
// nibble, sit up and hop, a fox trots through now and then to sniff and pounce, and at night an owl sits on a branch,
// blinking. Click one and it answers: the deer startles, and bounds away if you click again, coming back a little
// later; the rabbits bolt; the fox pounces; the owl hoots. Click the trees and birds burst out of them; anywhere else
// and a wave of light runs across the mesh. Leaves or petals fall by season, butterflies wander the clearing on fine
// days, fireflies glow on warm nights, and the weather comes as rain, snow, dust, fog or a jagged bolt.
//
// Drawn on a plain 2D canvas. The sky, forest and floor are triangulated and shaded once per hour, weather, season and
// size, the framing pines onto two strips of their own so the animals and the light pass behind them; the animals are
// reshaded every frame as they move.

import { LAND, PROPS, TREES, bridge, far, gem, isWater, live, waterColour } from './lands.js';
import { COATS2, Rare, drawBear, drawElephant, drawSwimmer, stepSwimmer } from './beasts.js';

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const NIGHT = hex('#1d2850');

// the hour: the sky (top, middle, horizon), the light's colour and strength, how it rakes
const HOUR = {
  dawn: { sky: ['#8290cc', '#e2a2b6', '#ffd4a6'], light: '#ffd2b0', amb: 0.52, rake: 0.85, up: 0.35, sun: '#ffe7c4' },
  day: { sky: ['#579fe2', '#86c2ee', '#cdeefc'], light: '#fff7e6', amb: 0.58, rake: 0.4, up: 0.85, sun: '#fff6d4' },
  dusk: { sky: ['#2c2964', '#c0567c', '#ffa65e'], light: '#ffb070', amb: 0.48, rake: 0.9, up: 0.3, sun: '#ffd28f' },
  night: { sky: ['#080e26', '#152150', '#2b3c70'], light: '#aebfe8', amb: 0.4, rake: 0.5, up: 0.6, sun: '#eef0f6', night: true },
};
const WX = {
  clear: { grey: 0, fog: 0, clouds: 2 }, cloudy: { grey: 0.25, fog: 0.08, clouds: 6 }, fog: { grey: 0.35, fog: 0.55, clouds: 1 },
  haze: { grey: 0.2, fog: 0.3, clouds: 1, warm: 1 }, dust: { grey: 0.3, fog: 0.4, clouds: 1, warm: 1, dust: 1 },
  rain: { grey: 0.45, fog: 0.2, clouds: 7, rain: 1 }, snow: { grey: 0.25, fog: 0.2, clouds: 5, snow: 1 }, storm: { grey: 0.6, fog: 0.15, clouds: 8, rain: 1.6 },
};
// the season: the pines, the round trees' crowns (none in winter: only pines, snowy), the grass, the path, the ferns,
// what falls, what flowers, and who is about
const SEASON = {
  winter: { pine: '#2c5a48', crown: null, grass: ['#e8eef3', '#d6e0e9'], path: '#bcc8d6', fern: null, snow: true },
  cool: { pine: '#2d5c44', crown: ['#6e8c48', '#8a9a4c', '#b08a3c'], grass: ['#7f9c5e', '#93a968'], path: '#a08660', fern: '#5f7a3c' },
  plum: { pine: '#2f6248', crown: ['#e48ab0', '#f0a8c4', '#6a9a4c'], grass: ['#86ad62', '#9cbf6a'], path: '#a8885c', fern: '#5f8e44', fall: 'petal', bloom: '#f6c6da' },
  sakura: { pine: '#2f6a4a', crown: ['#f5b2c8', '#f9cad8', '#f0a0ba'], grass: ['#8ccf6a', '#a3d97a'], path: '#ad8e60', fern: '#5e9a48', fall: 'petal', bloom: '#ffffff', flutter: true },
  spring: { pine: '#2f6a4a', crown: ['#7cc45a', '#9ad46a', '#68b450'], grass: ['#8cc85a', '#a7d468'], path: '#ad8e60', fern: '#5ea044', bloom: '#ffd84a', flutter: true },
  summer: { pine: '#285f44', crown: ['#3f9a45', '#4fae4c', '#5ab04a'], grass: ['#5fae4f', '#74bd58'], path: '#b0905e', fern: '#3f8a3a', bloom: '#ffffff', flutter: true, glow: true },
  hot: { pine: '#3a5e3e', crown: ['#8a9a3a', '#a8a444', '#b88a3a'], grass: ['#bba957', '#c9b866'], path: '#c2a676', fern: '#7a8a3a', fall: 'leaf' },
  monsoon: { pine: '#24583f', crown: ['#2f8a45', '#3f9c4c', '#48a850'], grass: ['#3f9a4e', '#52ad5a'], path: '#7a6248', fern: '#2f8a3e', fungi: '#a8703a', glow: true },
  autumn: { pine: '#2c5a44', crown: ['#e0662e', '#f0a030', '#c8452a', '#e88a2a'], grass: ['#b58a3a', '#c99a44'], path: '#9a7650', fern: '#b8642a', fall: 'leaf', fungi: '#d0402a' },
  postmonsoon: { pine: '#2a6046', crown: ['#4aa04f', '#5cb056', '#70b450'], grass: ['#6cb55a', '#80c264'], path: '#a08058', fern: '#3f9a44', bloom: '#f2a0c0', flutter: true, glow: true, fungi: '#a8703a' },
};
// the animals' colours, before the hour and weather have their say
const COATS = {
  deer: { coat: '#a8693a', back: '#8a5430', belly: '#e8cfa6', throat: '#dcb88e', nose: '#3a2c26', eye: '#17110e', earIn: '#e4b898', white: '#f6efe2', leg: '#93603a', hoof: '#2e2420', antler: '#bea47a' },
  winterDeer: { coat: '#8c7360', back: '#735e4e', leg: '#7d6553', throat: '#c9b39a' },
  rabbit: { fur: '#9c8573', belly: '#dccdbd', nose: '#c88c8c', earIn: '#d9a7a0', white: '#f6f2ee', eye: '#140f0c' },
  hare: { fur: '#edf1f5', belly: '#ffffff', nose: '#c88c8c', earIn: '#e6c6c6', white: '#ffffff', eye: '#140f0c' },
  fox: { fur: '#d9692b', dark: '#b2511f', pale: '#eab27e', white: '#f4ece0', black: '#21160f', ear: '#3a2418', sock: '#2a1c16' },
  owl: { body: '#7a5a3a', belly: '#cfae80', dark: '#54392a', face: '#e0c9a2', beak: '#3a2a1c', foot: '#d4ac3c' },
};

// a mesh of triangles over a grid of jittered points: rows of vertices, then two triangles a cell, the diagonal
// alternating so no grain shows
function mesh(rows) {
  const tris = [];
  for (let r = 0; r < rows.length - 1; r++) {
    const A = rows[r], B = rows[r + 1], n = Math.min(A.length, B.length);
    for (let i = 0; i < n - 1; i++) {
      const a = A[i], b = A[i + 1], c = B[i], d = B[i + 1];
      if ((i + r) % 2) { tris.push([a, b, d], [a, d, c]); } else { tris.push([a, b, c], [b, d, c]); }
    }
  }
  return tris;
}

/* ---------- the animals' shapes: facets of [x, y, z] points in each part's own frame, built once ---------- */

const ring = (cx, cy, rx, ry, n, a0 = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(a0 + i / n * TAU) * rx, cy + Math.sin(a0 + i / n * TAU) * ry, 0]);

// an outline fanned from one or two raised centres: each edge takes the nearer centre, and where the centre changes a
// triangle joins the two, so a body reads as two rounded masses (a shoulder and a haunch). key names each facet's
// colour, or picks it from where the facet lies.
function fan(outline, centres, key) {
  const pts = outline.map(([x, y, z = 0]) => [x, y, z]), n = pts.length, out = [];
  const pick = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let best = 0, d = Infinity; centres.forEach((c, i) => { const e = (c[0] - mx) ** 2 + (c[1] - my) ** 2; if (e < d) { d = e; best = i; } }); return best; };
  const add = p => out.push({ p, key: typeof key === 'function' ? key((p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3) : key });
  const first = pick(pts[0], pts[1 % n]);
  let prev = first;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], c = pick(a, b);
    if (c !== prev) add([centres[prev], centres[c], a]);
    add([centres[c], a, b]); prev = c;
  }
  if (prev !== first) add([centres[prev], centres[first], pts[0]]);
  return out;
}

// a limb from a to b, widths wa and wb, ridged down its middle so one side catches the light
function limb(a, b, wa, wb, key, bulge = 0.6) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const aL = [a[0] + nx * wa / 2, a[1] + ny * wa / 2, 0], aR = [a[0] - nx * wa / 2, a[1] - ny * wa / 2, 0], aM = [a[0], a[1], wa * bulge];
  const bL = [b[0] + nx * wb / 2, b[1] + ny * wb / 2, 0], bR = [b[0] - nx * wb / 2, b[1] - ny * wb / 2, 0], bM = [b[0], b[1], wb * bulge];
  return [{ p: [aL, aM, bM], key }, { p: [aL, bM, bL], key }, { p: [aM, aR, bR], key }, { p: [aM, bR, bM], key }];
}

// a leg: hip to knee to hoof, the last bit of it the hoof's (or paw's) colour
function leg(hip, a1, l1, a2, l2, w, keys) {
  const knee = [hip[0] + Math.cos(a1) * l1, hip[1] + Math.sin(a1) * l1], foot = [knee[0] + Math.cos(a2) * l2, knee[1] + Math.sin(a2) * l2];
  const hoof = [knee[0] + Math.cos(a2) * l2 * 0.84, knee[1] + Math.sin(a2) * l2 * 0.84];
  return [...limb(hip, knee, w[0], w[1], keys[0]), ...limb(knee, hoof, w[2], w[3], keys[1]), ...limb(hoof, foot, w[3], w[3] * 0.9, keys[2])];
}

let SHAPES = null;
function shapes() {
  if (SHAPES) return SHAPES;
  const mirror = tris => tris.map(T => ({ p: T.p.map(([x, y, z]) => [-x, y, z]), key: T.key }));
  const flat = pts => pts.map(([x, y, z]) => [x, Math.min(y, -0.02), z]);
  // the deer faces right, its shoulder 1 high, its hooves on y = 0; the neck and head have frames of their own
  const beam = [[-0.04, -0.09], [-0.15, -0.30], [-0.13, -0.52], [-0.03, -0.70], [0.09, -0.80]], antler = [];
  for (let i = 0; i < beam.length - 1; i++) antler.push(...limb(beam[i], beam[i + 1], 0.05 - i * 0.008, 0.042 - i * 0.008, 'antler'));
  for (const [i, tip] of [[1, [0.05, -0.40]], [2, [0.08, -0.60]], [3, [-0.12, -0.88]]]) antler.push(...limb(beam[i], tip, 0.032, 0.012, 'antler'));
  const deer = {
    body: fan([[-0.50, -0.97], [-0.22, -1.00], [0.12, -0.99], [0.38, -1.04], [0.52, -0.92], [0.53, -0.74], [0.38, -0.60], [0.05, -0.57], [-0.30, -0.60], [-0.50, -0.68], [-0.60, -0.84]], [[0.26, -0.82, 0.42], [-0.30, -0.83, 0.42]], (x, y) => (y > -0.66 ? 'belly' : y < -0.93 ? 'back' : 'coat')),
    neck: fan([[-0.02, -0.16], [0.30, -0.11], [0.66, -0.08], [0.68, 0.08], [0.30, 0.11], [-0.02, 0.19]], [[0.14, 0, 0.17], [0.48, 0, 0.11]], (x, y) => (y > 0.05 ? 'throat' : 'coat')),
    head: fan([[-0.10, -0.10], [0.06, -0.12], [0.22, -0.08], [0.33, -0.04], [0.35, 0.02], [0.30, 0.07], [0.12, 0.09], [-0.04, 0.10], [-0.12, 0.02]], [[0, -0.01, 0.13], [0.2, 0, 0.09]], (x, y) => (x > 0.27 ? 'nose' : y > 0.05 ? 'throat' : 'coat')),
    eye: [{ p: [[0.05, -0.06, 0.1], [0.11, -0.05, 0.1], [0.06, -0.02, 0.1]], key: 'eye' }],
    ear: fan([[-0.03, -0.08], [-0.15, -0.19], [-0.30, -0.22], [-0.22, -0.10], [-0.08, -0.03]], [[-0.15, -0.13, 0.05]], (x, y) => (y > -0.13 && x < -0.1 ? 'earIn' : 'coat')),
    tail: fan([[-0.56, -0.96], [-0.69, -0.90], [-0.67, -0.78], [-0.58, -0.85]], [[-0.62, -0.87, 0.06]], (x, y) => (y > -0.86 ? 'white' : 'coat')),
    spots: [[-0.36, -0.90], [-0.18, -0.93], [0.0, -0.92], [0.18, -0.94], [-0.27, -0.80], [-0.08, -0.82], [0.1, -0.83], [0.3, -0.86], [-0.44, -0.80]].map(([x, y]) => ({ p: [[x - 0.03, y, 0.45], [x + 0.025, y - 0.02, 0.45], [x + 0.01, y + 0.025, 0.45]], key: 'white' })),
    antler,
  };
  // a rabbit sitting, facing right, about 1 high to the top of its head
  const rabbit = {
    body: fan(flat(ring(-0.08, -0.40, 0.46, 0.38, 10, 0.3)), [[-0.04, -0.46, 0.34]], (x, y) => (y > -0.25 && x > -0.05 ? 'belly' : 'fur')),
    haunch: fan(flat(ring(-0.24, -0.28, 0.24, 0.22, 8, 0.2)), [[-0.23, -0.32, 0.22]], 'fur'),
    head: fan(ring(0.34, -0.66, 0.22, 0.18, 8, 0.4), [[0.37, -0.68, 0.16]], x => (x > 0.47 ? 'nose' : 'fur')),
    ear: fan([[0.22, -0.78], [0.16, -0.98], [0.12, -1.20], [0.17, -1.29], [0.25, -1.13], [0.31, -0.84]], [[0.21, -1.0, 0.05]], (x, y) => (x > 0.2 && y > -1.15 && y < -0.85 ? 'earIn' : 'fur')),
    tail: fan(ring(-0.54, -0.40, 0.11, 0.10, 6), [[-0.56, -0.42, 0.08]], 'white'),
    eye: [{ p: [[0.40, -0.72, 0.16], [0.45, -0.71, 0.16], [0.41, -0.67, 0.16]], key: 'eye' }],
  };
  // a fox, facing right, its shoulder 1 high
  const fox = {
    body: fan([[-0.52, -0.92], [-0.10, -0.97], [0.30, -0.98], [0.48, -0.90], [0.48, -0.70], [0.30, -0.57], [-0.10, -0.58], [-0.45, -0.62], [-0.58, -0.78]], [[0.18, -0.78, 0.3], [-0.28, -0.78, 0.3]], (x, y) => (y > -0.64 ? 'pale' : y < -0.92 ? 'dark' : 'fur')),
    chest: fan([[0.38, -0.92], [0.52, -0.82], [0.48, -0.64], [0.33, -0.59], [0.34, -0.78]], [[0.43, -0.76, 0.33]], 'white'),
    neck: fan([[-0.06, -0.13], [0.22, -0.10], [0.24, 0.10], [-0.06, 0.15]], [[0.08, 0, 0.14]], (x, y) => (y > 0.05 ? 'white' : 'fur')),
    head: fan([[-0.10, -0.14], [0.10, -0.16], [0.30, -0.07], [0.48, 0.01], [0.30, 0.08], [0.08, 0.14], [-0.10, 0.10]], [[0.02, -0.01, 0.15], [0.26, 0, 0.08]], (x, y) => (y > 0.035 ? 'white' : 'fur')),
    ear: fan([[-0.03, -0.12], [0.02, -0.40], [0.14, -0.13]], [[0.04, -0.2, 0.05]], 'ear'),
    eye: [{ p: [[0.13, -0.075, 0.15], [0.21, -0.055, 0.15], [0.14, -0.04, 0.15]], key: 'black' }],
    nose: [{ p: [[0.43, -0.02, 0.06], [0.50, 0.01, 0.06], [0.43, 0.04, 0.06]], key: 'black' }],
    tail: fan([[-0.50, -0.92], [-0.80, -0.95], [-1.10, -0.85], [-1.32, -0.64], [-1.20, -0.56], [-0.92, -0.62], [-0.60, -0.74]], [[-0.78, -0.82, 0.16], [-1.1, -0.72, 0.12]], (x, y) => (x < -1.16 ? 'white' : y < -0.88 ? 'dark' : 'fur')),
  };
  // an owl, facing us, 1 high to its ear tufts' roots, its feet on y = 0
  const owl = {
    body: fan(ring(0, -0.42, 0.30, 0.42, 10, -Math.PI / 2), [[0, -0.46, 0.3]], (x, y) => (Math.abs(x) < 0.14 && y > -0.62 ? 'belly' : 'body')),
    wing: fan([[-0.25, -0.68], [-0.37, -0.38], [-0.26, -0.04], [-0.15, -0.40]], [[-0.26, -0.38, 0.12]], 'dark'),
    head: fan(ring(0, -0.88, 0.31, 0.23, 10, -Math.PI / 2), [[0, -0.92, 0.24]], 'body'),
    tuft: fan([[-0.27, -0.98], [-0.31, -1.22], [-0.12, -1.07]], [[-0.24, -1.07, 0.04]], 'dark'),
    face: fan(ring(0, -0.87, 0.13, 0.12, 8), [[0, -0.87, 0.26]], 'face'),
    beak: [{ p: [[-0.035, -0.84, 0.3], [0.035, -0.84, 0.3], [0, -0.74, 0.3]], key: 'beak' }],
    foot: [-0.1, 0.1].map(x => ({ p: [[x - 0.06, -0.02, 0.2], [x + 0.06, -0.02, 0.2], [x, 0.03, 0.2]], key: 'foot' })),
  };
  owl.wingR = mirror(owl.wing); owl.tuftR = mirror(owl.tuft);
  return (SHAPES = { deer, rabbit, fox, owl });
}

export class LowPoly {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flashV = 0; this.bolt = null;
    this.seed = (Date.now() & 0xffff) + 83; this.r = rngOf(this.seed);
    this.waves = []; this.birds = []; this.rings = []; this.fish = []; this.nextBirds = 6; this.motes = []; this.leaves = []; this.flies = []; this.glows = []; this.bits = [];
    this.pointer = { x: -999, y: -999, at: -99 };
    this.makeCast(); this.fresh = true; this.rngOf = rngOf; this.rare = new Rare(this);
    this.onMove = e => { const r = canvas.getBoundingClientRect(); Object.assign(this.pointer, { x: e.clientX - r.left, y: e.clientY - r.top, at: this.t }); };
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
    this.W = w; this.H = h; this.k = k;
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), Math.round((this.look.u ?? 0.5) * 20)].join();
    const before = key();
    Object.assign(this.look, look);
    // the fox is about at dawn, dusk and night: it is already in the clearing when the tab opens then
    if (this.fresh && look.time) { this.fresh = false; if (look.time !== 'day') Object.assign(this.fox, { st: 'pause', tm: 4 + this.r() * 3, x: 0.43, fy: 0.8, dir: 1, stopped: true, neck: -0.6, head: 0 }); }
    if (key() !== before) this.build();
    if (!this.raf) this.render();
  }

  /* ---------- the still part ---------- */

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H;
    if (time === 'dawn') return [W * (0.76 + 0.05 * u), H * (0.4 - 0.16 * u), H * 0.065];
    if (time === 'dusk') return [W * (0.72 + 0.05 * u), H * (0.24 + 0.14 * u), H * 0.07];
    return [W * (0.66 + 0.2 * u), H * (0.2 - 0.06 * Math.sin(Math.PI * u)), H * (time === 'night' ? 0.055 : 0.06)];
  }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, S = SEASON[this.look.season] || SEASON.summer, night = !!H0.night;
    const greyTo = night ? hex('#1c2238') : hex(X.warm ? '#d8c09a' : '#a3a9b4');
    const grade = c => mix(hex(c), greyTo, X.grey * 0.7);
    const [sx] = this.sunAt();
    // the light comes from the sun's side, raking low at dawn and dusk
    const side = clamp((sx - this.W / 2) / (this.W / 2), -1, 1) * H0.rake, up = H0.up, len = Math.hypot(side, up, 0.6);
    this.pal = { ...H0, X, S, night, greyTo, sky: H0.sky.map(grade), light: hex(H0.light).map(v => v / 255), lightRGB: hex(H0.light), L: [side / len, -up / len, 0.6 / len], dim: 1 - X.grey * 0.45 };
    this.land = LAND[this.look.season] || LAND.summer;
    this.paint(); this.makeClouds(); this.makeRays(); this.dress();
    this.motes = []; this.leaves = []; this.flies = []; this.glows = []; this.spread = true;   // a new season's leaves already falling
    if (!this.raf) this.render();
  }

  // a colour as the hour and the weather see it: greyed by cloud, cooled by night (the facets' shading does the rest)
  base(c) {
    const P = this.pal; let v = mix(typeof c === 'string' ? hex(c) : c, P.greyTo, P.X.grey * 0.55);
    if (P.night) v = mix(v, NIGHT, 0.45);
    return v;
  }

  // a flat facet's shade: its colour lit by how much it faces the light (its corners carry a height off the picture)
  shade(tri, col, amb, gain = 1) {
    const [a, b, c] = tri, P = this.pal, L = P.L;
    const e1 = [b.x - a.x, b.y - a.y, (b.z - a.z)], e2 = [c.x - a.x, c.y - a.y, (c.z - a.z)];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[2] < 0) n = n.map(v => -v);
    const nl = Math.hypot(...n) || 1, d = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl);
    return col.map((v, i) => clamp(v * (amb + (1 - amb) * 1.25 * d * gain) * (0.75 + 0.25 * P.light[i] / Math.max(...P.light)) * P.dim, 0, 255));
  }

  fillTri(g, p, c, a = 1) {
    g.fillStyle = css(c, a); g.strokeStyle = g.fillStyle;
    g.beginPath(); g.moveTo(p[0].x, p[0].y); g.lineTo(p[1].x, p[1].y); g.lineTo(p[2].x, p[2].y); g.closePath(); g.fill(); g.stroke();
  }

  // shade and fill a list of facets
  facetsOf(g, tris, col, amb, gain = 1, fade = null) {
    for (const tri of tris) { let c = this.shade(tri, col, amb, gain); if (fade) c = fade(c); this.fillTri(g, tri, c); }
  }

  paint() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X, r = rngOf(this.seed + 3);
    const c = this.back || (this.back = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineWidth = 0.8; g.lineJoin = 'round';
    this.facets = [];
    const keep = (tri, col) => { this.facets.push({ p: tri, x: (tri[0].x + tri[1].x + tri[2].x) / 3, y: (tri[0].y + tri[1].y + tri[2].y) / 3 }); this.fillTri(g, tri, col); };
    // the sky: a mesh down to the forest, shaded top to horizon, warmer round the sun
    const [sx, sy, R] = this.sunAt(), cell = H * 0.075, sky = P.sky, low = H * 0.62, rows = [];
    for (let y = -cell, j = 0; y < low + cell; y += cell * 0.86, j++) {
      const row = [];
      for (let x = -cell + (j % 2) * cell * 0.5; x < W + cell * 1.5; x += cell) row.push({ x: x + (r() - 0.5) * cell * 0.6, y: y + (r() - 0.5) * cell * 0.5, z: (r() - 0.5) * cell * 0.7 });
      rows.push(row);
    }
    for (const tri of mesh(rows)) {
      const cy = (tri[0].y + tri[1].y + tri[2].y) / 3, cx = (tri[0].x + tri[1].x + tri[2].x) / 3, v = clamp(cy / low, 0, 1);
      let col = v < 0.5 ? mix(sky[0], sky[1], v / 0.5) : mix(sky[1], sky[2], (v - 0.5) / 0.5);
      if (!P.night) col = mix(col, hex(P.sun), 0.35 * Math.exp(-(((cx - sx) ** 2 + (cy - sy) ** 2) / (H * H * 0.08))));
      keep(tri, this.shade(tri, col, 0.86, 0.6));
    }
    if (P.night && X.clouds < 6) for (let i = 0; i < 90; i++) { const x = r() * W, y = r() ** 1.5 * low * 0.7, s = (0.8 + r() * 1.6) * H / 1000; g.fillStyle = `rgba(240,244,255,${0.5 + r() * 0.5})`; g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s, y); g.lineTo(x, y + s * 2); g.lineTo(x - s, y); g.closePath(); g.fill(); }
    this.drawOrb(g, sx, sy, R);
    this.wet = []; this.fall = null; this.smokes = []; this.fires = []; this.windows = []; this.spots = []; this.tent = null; this.lit = false; this.tentLit = this.flare = this.puffed = 0;
    far(this, keep, r, mesh);
    this.floor(keep, r);
    for (let i = 0; i < 3; i++) { this.treeline(g, keep, r, i); if (i < 2) this.mist(g, i); }
    this.things(g, r);
    if (X.fog) { const f = g.createLinearGradient(0, H * 0.3, 0, H); f.addColorStop(0, css(sky[2], 0)); f.addColorStop(0.45, css(sky[2], X.fog * 0.55)); f.addColorStop(1, css(sky[2], X.fog * 0.25)); g.fillStyle = f; g.fillRect(0, H * 0.3, W, H * 0.7); }
    if (!P.S.snow || this.look.time === 'dusk') { const f = g.createLinearGradient(0, H * 0.79, 0, H), c = P.S.snow ? [52, 40, 84] : mix(this.base(P.S.pine), [8, 22, 24], P.night ? 0.8 : 0.62); f.addColorStop(0, css(c, 0)); f.addColorStop(0.4, css(c, 0.5)); f.addColorStop(0.75, css(c, 0.74)); f.addColorStop(1, css(c, 0.82)); g.fillStyle = f; g.fillRect(0, H * 0.79, W, H * 0.21); }   // the near ground in the trees' shade, so the page's light lettering reads on it
    this.frame(r);
  }

  // the sun or moon as a faceted disc: a fan of triangles, each turned a little differently to the light
  drawOrb(g, x, y, R) {
    const P = this.pal, show = P.night ? 1 : Math.max(0, 1 - P.X.grey * 1.6);
    if (show < 0.05) return;
    const col = hex(P.sun), n = 14;
    for (let ring = 3; ring >= 1; ring--) { g.fillStyle = css(col, 0.07 * show); g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.lineTo(x + Math.cos(a) * R * (1 + ring * 0.45), y + Math.sin(a) * R * (1 + ring * 0.45)); } g.closePath(); g.fill(); }
    const moon = P.night ? this.look.moon || { lit: 1, waxing: true } : null, right = moon && moon.waxing !== !!this.look.south;
    const lit = (px, py) => { if (!moon) return true; const X1 = (px - x) / R, Y1 = (py - y) / R, s = Math.sqrt(Math.max(0, 1 - Y1 * Y1)), xt = (1 - 2 * moon.lit) * s; return right ? X1 > xt : X1 < -xt; };
    const pts = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + 0.2; return { x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, z: 0 }; });
    const mid = { x: x - R * 0.12, y: y - R * 0.12, z: R * 0.9 };
    for (let i = 0; i < n; i++) {
      const tri = [mid, pts[i], pts[(i + 1) % n]], cx = (mid.x + pts[i].x + pts[(i + 1) % n].x) / 3, cy = (mid.y + pts[i].y + pts[(i + 1) % n].y) / 3;
      const on = lit(cx, cy), c = on ? col : mix(col, P.sky[1], 0.82);
      const a = Math.atan2(cy - y, cx - x), tone = 0.9 + 0.1 * Math.cos(a + 2.4);
      g.globalAlpha = show; this.fillTri(g, tri, c.map(v => clamp(v * tone, 0, 255))); g.globalAlpha = 1;
    }
  }

  // where the path runs at a height down the picture, and how wide it is there
  pathAt(y) {
    const W = this.W, H = this.H, u = clamp((y - H * 0.655) / (H * 0.345), 0, 1);
    return { x: W * (0.5 + 0.05 * Math.sin(u * 3.4 + 0.5) - 0.07 * u), w: W * 0.004 + u ** 1.4 * Math.min(W, H * 1.6) * 0.075 };
  }

  // the forest floor: a mesh from the far trees down, its rows deepening toward us, with the path across it
  floor(keep, r) {
    const W = this.W, H = this.H, P = this.pal, S = P.S, y0 = H * 0.585, rows = [];
    // every row the same number of points, so the mesh pairs them up; nearer rows are deeper and jitter more
    const n = Math.ceil(W / (H * 0.075)) + 2, cell = (W + H * 0.15) / n;
    let y = y0, h = H * 0.012, j = 0;
    while (y < H + h * 2) {
      const depth = (y - y0) / (H - y0), row = [];
      for (let i = 0; i <= n; i++) { const x = -H * 0.075 + (i + (j % 2) * 0.5) * cell; row.push({ x: x + (j ? (r() - 0.5) * cell * (0.3 + 0.4 * depth) : 0), y: y + (j ? (r() - 0.5) * h * 0.5 : 0), z: (r() - 0.5) * h * 1.6 + Math.sin(x * 0.01 + j) * h * 0.8 }); }
      rows.push(row); y += h; h *= 1.17; j++;
    }
    const grass = S.grass.map(c => this.base(c)), path = this.base(S.path), haze = P.sky[2];
    for (const tri of mesh(rows)) {
      const cx = (tri[0].x + tri[1].x + tri[2].x) / 3, cy = (tri[0].y + tri[1].y + tri[2].y) / 3, depth = clamp((cy - y0) / (H - y0), 0, 1);
      if (isWater(this, cx, cy)) { keep(tri, mix(this.shade(tri, waterColour(this, cy, r), P.amb + 0.4, 0.5), haze, P.X.fog * 0.3)); this.wet.push({ p: tri, v: 0.5 + r() * 1.3, ph: r() * TAU }); continue; }
      let col = grass[r() < 0.4 ? 1 : 0];
      const pa = this.pathAt(cy);
      if (this.land.water !== 'river' && cy > H * 0.755 && Math.abs(cx - pa.x) < pa.w) col = mix(path, grass[0], r() * 0.15);
      col = this.shade(tri, col, P.amb + (S.snow ? 0.3 : 0.14), S.snow ? 0.55 : 0.9);
      keep(tri, mix(col, haze, (1 - depth) ** 2 * 0.45 + P.X.fog * (1 - depth) * 0.5));
    }
  }

  // a band of trees: far ones small, packed and misty; the nearest band only at the sides, leaving the clearing
  treeline(g, keep, r, layer) {
    const W = this.W, H = this.H, S = this.pal.S;
    const spec = [
      { base: 0.6, jit: 0.008, h: [0.06, 0.1], gap: [0.28, 0.48], haze: 0.5, round: 0.25 },
      { base: 0.648, jit: 0.012, h: [0.1, 0.16], gap: [0.4, 0.7], haze: 0.26, round: 0.4 },
      { base: 0.705, jit: 0.025, h: [0.17, 0.27], gap: [0.5, 0.85], haze: 0.08, round: 0.45, sides: true },
    ][layer];
    const trees = [], pathX = this.pathAt(H * spec.base).x;
    for (let x = -H * 0.05; x < W + H * 0.05;) {
      const h = H * lerp(spec.h[0], spec.h[1], r()) * (spec.sides ? 1 + Math.abs(x / W - 0.5) * 0.5 : 1), y = H * (spec.base + (r() - 0.5) * spec.jit * 2);
      const skip = spec.sides && x > W * 0.33 && x < W * 0.67 || this.fall && Math.abs(x - this.fall.x) < H * 0.025 + h * 0.36 || layer === 1 && (Math.abs(x - pathX) < H * 0.03 || isWater(this, x, y + H * 0.02));
      if (!skip) trees.push({ x, y, h, kind: this.pick(this.land.trees[layer === 2 ? 1 : 0], r), haze: spec.haze });
      x += h * lerp(spec.gap[0], spec.gap[1], r()) / (spec.sides ? 1 + Math.abs(x / W - 0.5) * 0.5 : 1);
    }
    trees.sort((a, b) => a.y - b.y);
    for (const t of trees) { if (t.kind === 'pine') this.pine(keep, t, r); else if (t.kind === 'round') this.roundTree(keep, t, r); else TREES[t.kind](this, keep, t, r); }
  }
  pick(from, r) { let q = r() * Object.values(from).reduce((a, b) => a + b, 0); for (const [k, w] of Object.entries(from)) if ((q -= w) <= 0) return k; return 'pine'; }
  limbOf(a, b, wa, wb) { return limb(a, b, wa, wb, 0).map(T => T.p.map(([x, y, z]) => ({ x, y, z }))); }

  // a band of mist where a band of trees meets the floor
  mist(g, i) {
    const H = this.H, P = this.pal, base = H * [0.6, 0.648][i], a = [0.32, 0.2][i] + P.X.fog * 0.35;
    const f = g.createLinearGradient(0, base - H * 0.06, 0, base + H * 0.03);
    f.addColorStop(0, css(P.sky[2], 0)); f.addColorStop(0.66, css(P.sky[2], a)); f.addColorStop(1, css(P.sky[2], 0));
    g.fillStyle = f; g.fillRect(0, base - H * 0.06, this.W, H * 0.09);
  }

  // a tier of a pine: a cone from its apex to a skirt of n facets, the middle of the skirt standing out toward us so
  // the facets turn from the light on one side to shade on the other
  tier(x, top, bot, w, n = 4) {
    const apex = { x, y: top, z: 0 }, skirt = [];
    for (let j = 0; j <= n; j++) { const u = j / n * 2 - 1, b = 1 - u * u; skirt.push({ x: x + u * w, y: bot + (bot - top) * 0.1 * b, z: w * 0.85 * Math.sqrt(b) }); }
    return skirt.slice(0, -1).map((p, j) => [apex, p, skirt[j + 1]]);
  }

  // snow lying on a tier: the band of its cone between t0 and t1 of the way from apex to skirt, below where the tier
  // above hides it
  snowBand(x, top, bot, w, n, t0, t1) {
    const out = [], at = (p, t) => ({ x: x + (p.x - x) * t, y: top + (p.y - top) * t, z: p.z * t });
    const skirt = this.tier(x, top, bot, w, n).map(T => T[1]).concat([this.tier(x, top, bot, w, n)[n - 1][2]]);
    for (let j = 0; j < n; j++) {
      const a0 = at(skirt[j], t0), b0 = at(skirt[j + 1], t0), a1 = at(skirt[j], t1), b1 = at(skirt[j + 1], t1);
      if (t0 < 0.01) out.push([a0, a1, b1]); else out.push([a0, a1, b1], [a0, b1, b0]);
    }
    return out;
  }

  trunk(x, y0, y1, w0, w1) {
    const a = { x: x - w0, y: y0, z: 0 }, b = { x: x - w1, y: y1, z: 0 }, c = { x, y: y1, z: w1 * 0.9 }, d = { x, y: y0, z: w0 * 0.9 }, e = { x: x + w1, y: y1, z: 0 }, f = { x: x + w0, y: y0, z: 0 };
    return [[a, b, c], [a, c, d], [d, c, e], [d, e, f]];
  }

  pine(keep, { x, y, h, haze }, r) {
    const P = this.pal, S = P.S, n = h > this.H * 0.12 ? 4 : 3, fog = c => mix(c, P.sky[2], haze + P.X.fog * haze);
    const green = mix(this.base(S.pine), this.base('#1c4436'), r() * 0.3), snow = this.base('#f2f6fa');
    for (const tri of this.trunk(x, y + 1, y - h * 0.3, h * 0.035, h * 0.025)) keep(tri, fog(this.shade(tri, this.base('#5a3c2a'), P.amb)));
    const tierAt = i => ({ top: y - h + i * h * (n === 4 ? 0.19 : 0.24), bot: y - h * 0.14 - (n - 1 - i) * h * (n === 4 ? 0.2 : 0.22), w: h * (n === 4 ? 0.13 + 0.07 * i : 0.15 + 0.09 * i) });
    for (let i = n - 1; i >= 0; i--) {
      const { top, bot, w } = tierAt(i);
      for (const tri of this.tier(x, top, bot, w)) keep(tri, fog(this.shade(tri, green, P.amb, 1.1)));
      if (S.snow) { const t0 = i ? clamp((tierAt(i - 1).bot - top) / (bot - top), 0, 0.9) : 0; for (const tri of this.snowBand(x, top, bot, w, 4, t0, t0 + (1 - t0) * 0.5)) keep(tri, fog(this.shade(tri, snow, P.amb + 0.2, 0.7))); }
    }
  }

  // a round tree: a trunk and a gem of a crown, an outer ring, an inner ring standing out, and a raised centre
  roundTree(keep, { x, y, h, haze }, r, bark = '#5e402c', crown = null) {
    const P = this.pal, S = P.S, fog = c => mix(c, P.sky[2], haze + P.X.fog * haze), L = P.L;
    for (const tri of this.trunk(x, y + 1, y - h * 0.5, h * 0.045, h * 0.03)) keep(tri, fog(this.shade(tri, this.base(bark), P.amb)));
    const cols = crown || S.crown, col = this.base(cols[r() * cols.length | 0]), cx = x, cy = y - h * 0.64, R = h * 0.36, n = 8, a0 = r() * TAU;
    const out = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU, q = 0.86 + r() * 0.24; return { x: cx + Math.cos(a) * R * q, y: cy + Math.sin(a) * R * q * 0.92, z: 0 }; });
    const inn = Array.from({ length: n }, (_, i) => { const a = a0 + (i + 0.5) / n * TAU; return { x: cx + Math.cos(a) * R * 0.55, y: cy + Math.sin(a) * R * 0.5, z: R * 0.72 }; });
    const mid = { x: cx + L[0] * R * 0.12, y: cy - R * 0.1, z: R };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const tri of [[out[i], out[j], inn[i]], [inn[i], out[j], inn[j]], [mid, inn[i], inn[j]]]) keep(tri, fog(this.shade(tri, col, P.amb, 1.1)));
    }
  }

  // the things on the floor of the clearing, far to near
  things(g, r) {
    const W = this.W, H = this.H, S = this.pal.S, items = [], d = y => clamp((y - H * 0.6) / (H * 0.26), 0.3, 1.4);
    const at = (fx, fy, fn) => items.push({ y: fy * H, f: () => fn(fx * W, fy * H, d(fy * H)) });
    at(0.23, 0.955, (x, y, s) => this.rock(g, x, y, H * 0.055 * s, r));
    at(0.7, 0.97, (x, y, s) => this.rock(g, x, y, H * 0.045 * s, r));
    at(0.6, 0.775, (x, y, s) => this.rock(g, x, y, H * 0.028 * s, r));
    const wet = (fx, fy) => isWater(this, fx * W, fy * H);
    if (this.land.water !== 'river' && !this.land.props.some(q => q[0] === 'fire' || q[0] === 'snowman')) at(0.36, 0.83, (x, y, s) => this.stump(g, x, y, H * 0.04 * s));
    for (const [k, fx, fy, s] of this.land.props) at(fx, fy, (x, y) => PROPS[k](this, g, x, y, s));
    if (this.land.bridge) at(0.45, 0.835, () => bridge(this, g, this.land.bridge));
    if (this.land.lotus) for (let i = 0; i < 22; i++) { const fx = 0.32 + r() * 0.34, fy = 0.68 + r() * 0.06; if (wet(fx, fy)) at(fx, fy, (x, y) => this.lotus(g, x, y, H * 0.011, r)); }
    if (S.fern) for (let i = 0; i < 18; i++) { const fx = r(), fy = 0.71 + r() ** 1.5 * 0.22; if (fx > 0.36 && fx < 0.66 && fy > 0.84 || wet(fx, fy)) continue; at(fx, fy, (x, y, s) => this.fern(g, x, y, H * 0.035 * s, r)); }
    if (S.bloom) for (let i = 0; i < 70; i++) { const fx = r(), fy = 0.7 + r() * 0.3; if (!wet(fx, fy)) at(fx, fy, (x, y, s) => this.flower(g, x, y, H * 0.007 * s, r)); }
    if (S.fungi) for (const [fx, fy] of [[0.335, 0.812], [0.39, 0.806], [0.63, 0.785], [0.27, 0.93], [0.665, 0.955]]) if (!wet(fx, fy)) at(fx, fy, (x, y, s) => this.mushrooms(g, x, y, H * 0.014 * s, r));
    if (!S.snow) for (let i = 0; i < 40; i++) { const fx = r(), fy = 0.68 + r() * 0.32; if (!wet(fx, fy)) at(fx, fy, (x, y, s) => this.tuft(g, x, y, H * 0.014 * s, r)); }
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  }

  lotus(g, x, y, s, r) {
    const P = this.pal, leaf = this.base('#4f9a5a'), pink = this.base('#f59ac0');
    for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.8, b = a + 0.8; this.fillTri(g, [{ x, y }, { x: x + Math.cos(a) * s * 1.7, y: y + Math.sin(a) * s * 0.55 }, { x: x + Math.cos(b) * s * 1.7, y: y + Math.sin(b) * s * 0.55 }], leaf.map(v => clamp(v * (P.amb + 0.35 + (i % 2) * 0.14), 0, 255))); }
    if (r() < 0.55) for (const [d, k, m] of [[-0.8, 0.8, 0.3], [0.8, 0.8, 0.55], [-0.4, 1.1, 0.45], [0.4, 1.1, 0.62], [0, 1.3, 0.7]]) this.fillTri(g, [{ x: x - s * 0.3, y }, { x: x + d * s, y: y - k * s }, { x: x + s * 0.3, y }], pink.map(v => clamp(v * (P.amb + m), 0, 255)));
  }

  rock(g, x, y, s, r) {
    const P = this.pal, S = P.S, n = 7;
    const pts = Array.from({ length: n }, (_, i) => { const a = Math.PI + i / (n - 1) * Math.PI; return { x: x + Math.cos(a) * s * (0.9 + r() * 0.25), y: y + Math.min(0, Math.sin(a)) * s * (0.55 + r() * 0.3) + s * 0.06, z: 0 }; });
    const mid = { x: x - s * 0.1, y: y - s * 0.3, z: s * 0.7 }, stone = this.base(S.snow ? '#9aa4b0' : '#8d9096'), cap = this.base(S.snow ? '#f2f6fa' : '#6f8f4a');
    for (let i = 0; i < n - 1; i++) { const tri = [mid, pts[i], pts[i + 1]]; this.fillTri(g, tri, this.shade(tri, i === 2 || i === 3 ? cap : stone, P.amb + 0.1, 1.1)); }
    this.fillTri(g, [mid, pts[n - 1], pts[0]], stone.map(v => v * (P.amb + 0.15)));
  }

  stump(g, x, y, s) {
    const P = this.pal, wood = this.base('#7a5236'), cut = this.base('#d9b57e');
    for (const tri of this.trunk(x, y, y - s * 0.9, s, s * 0.88)) this.fillTri(g, tri, this.shade(tri, wood, P.amb + 0.05));
    const top = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return { x: x + Math.cos(a) * s * 0.88, y: y - s * 0.9 + Math.sin(a) * s * 0.28, z: 0 }; }), mid = { x, y: y - s * 0.9, z: s * 0.1 };
    for (let i = 0; i < 8; i++) { const tri = [mid, top[i], top[(i + 1) % 8]]; this.fillTri(g, tri, this.shade(tri, i % 2 ? cut : cut.map(v => v * 0.92), P.amb + 0.25, 0.7)); }
  }

  fern(g, x, y, s, r) {
    const P = this.pal, col = this.base(P.S.fern), n = 5 + (r() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1) - 0.5, a = -Math.PI / 2 + u * 2.3 + (r() - 0.5) * 0.2, len = s * (0.7 + r() * 0.5) * (1 - Math.abs(u) * 0.5);
      const tip = { x: x + Math.cos(a) * len, y: y + Math.sin(a) * len * 0.85 }, w = len * 0.17, nx = -Math.sin(a) * w, ny = Math.cos(a) * w * 0.85;
      const mx = (x + tip.x) / 2, my = (y + tip.y) / 2, root = { x, y };
      this.fillTri(g, [root, { x: mx + nx, y: my + ny }, tip], col.map(v => clamp(v * (P.amb + 0.55), 0, 255)));
      this.fillTri(g, [root, tip, { x: mx - nx, y: my - ny }], col.map(v => clamp(v * (P.amb + 0.25), 0, 255)));
    }
  }

  flower(g, x, y, s, r) {
    const P = this.pal, col = this.base(P.S.bloom), n = 5;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r(); this.fillTri(g, [{ x, y }, { x: x + Math.cos(a - 0.4) * s, y: y + Math.sin(a - 0.4) * s * 0.6 }, { x: x + Math.cos(a + 0.4) * s, y: y + Math.sin(a + 0.4) * s * 0.6 }], col.map(v => clamp(v * (P.amb + 0.45 + (i % 2) * 0.15), 0, 255))); }
    g.fillStyle = css(this.base('#f2c230')); g.fillRect(x - s * 0.2, y - s * 0.15, s * 0.4, s * 0.3);
  }

  mushrooms(g, x, y, s, r) {
    const P = this.pal, cap = this.base(P.S.fungi), stem = this.base('#efe4cf'), spots = P.S.fungi === '#d0402a';
    for (const [dx, k] of [[-0.9, 0.7], [0, 1], [0.8, 0.55]]) {
      const cx = x + dx * s, h = s * 1.4 * k, w = s * 0.75 * k, top = y - h;
      g.fillStyle = css(stem.map(v => v * (P.amb + 0.4))); g.fillRect(cx - w * 0.2, top, w * 0.4, h);
      const pts = Array.from({ length: 5 }, (_, i) => { const a = Math.PI + i / 4 * Math.PI; return { x: cx + Math.cos(a) * w, y: top + Math.sin(a) * w * 0.8, z: 0 }; }), mid = { x: cx - w * 0.1, y: top - w * 0.35, z: w * 0.6 };
      for (let i = 0; i < 4; i++) { const tri = [mid, pts[i], pts[i + 1]]; this.fillTri(g, tri, this.shade(tri, cap, P.amb + 0.1, 1.1)); }
      this.fillTri(g, [mid, pts[4], pts[0]], cap.map(v => v * P.amb));
      if (spots) for (const [sx, sy] of [[-0.45, -0.35], [0.3, -0.5]]) { const px = cx + sx * w, py = top + sy * w; this.fillTri(g, [{ x: px - w * 0.1, y: py }, { x: px + w * 0.1, y: py - w * 0.06 }, { x: px, y: py + w * 0.1 }], hex('#fff6ea').map(v => v * (P.night ? 0.55 : 1))); }
    }
  }

  tuft(g, x, y, s, r) {
    const P = this.pal, col = mix(this.base(P.S.grass[0]), this.base('#2f5a2a'), 0.35);
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.45 + (r() - 0.5) * 0.2, tx = x + Math.cos(a) * s * 1.6, ty = y + Math.sin(a) * s * 1.6; this.fillTri(g, [{ x: x - s * 0.18 + i * s * 0.12, y }, { x: tx, y: ty }, { x: x + i * s * 0.12, y }], col.map(v => clamp(v * (P.amb + 0.3 + i * 0.12), 0, 255))); }
  }

  // two trees framing the clearing, near and dark, on strips of their own; their tops stay below the page's top row.
  // The left one's lower branches are gone but for a stub, where the owl sits at night
  frame(r) {
    const W = this.W, H = this.H, k = this.k, reach = Math.min(H * 0.22, W * 0.13), broad = this.land.frame === 'broad';
    const strip = (x0, x1, draw) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((x1 - x0) * k)); c.height = Math.ceil(H * k); const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, -x0 * k, 0); g.lineWidth = 0.8; g.lineJoin = 'round'; draw(g); return { c, x: x0 }; };
    const lx = W * 0.02, rx = W * 0.985, tree = broad ? this.bigBroad : this.bigPine;
    this.strips = [
      strip(0, lx + reach + 4, g => tree.call(this, g, lx, reach, H * 0.52, r, true)),
      strip(rx - reach * 0.8 - 4, W, g => tree.call(this, g, rx, reach * 0.8, H * 0.66, r, false)),
    ];
  }

  stub(g, x, y, len, tw, bark, amb) {
    this.facetsOf(g, this.limbOf([x, y], [x + len, y - this.H * 0.02], tw * 0.6, tw * 0.2), bark, amb);
    this.perch = { x: x + len * 0.7, y: y - this.H * 0.014 - tw * 0.1 };
  }

  bigPine(g, x, reach, lowest, r, stub) {
    const H = this.H, P = this.pal, S = P.S, n = 5, amb = P.amb * 0.85, top = H * 0.15;
    const green = mix(this.base(S.pine), this.base('#163628'), 0.3), bark = this.base('#4a3326'), snow = this.base('#f2f6fa'), tw = reach * 0.13;
    this.facetsOf(g, this.trunk(x, H + 4, top + H * 0.08, tw, tw * 0.3), bark, amb);
    if (stub) this.stub(g, x, lowest + H * 0.07, reach * 0.8, tw, bark, amb);
    // ferns at its foot
    if (S.fern) for (let i = 0; i < 3; i++) this.fern(g, x + (i - 1) * reach * 0.35 + reach * 0.2, H * (1.0 + r() * 0.02), H * 0.08 * (0.8 + r() * 0.4), r);
    const tierAt = i => { const bot = lerp(top + H * 0.13, lowest, i / (n - 1)); return { bot, top: i ? bot - H * 0.15 : top, w: reach * (0.42 + 0.58 * i / (n - 1)) }; };
    for (let i = n - 1; i >= 0; i--) {
      const { bot, top: t0, w } = tierAt(i);
      this.facetsOf(g, this.tier(x, t0, bot, w, 6), green, amb, 1.1);
      if (S.snow) { const s0 = i ? clamp((tierAt(i - 1).bot - t0) / (bot - t0) + 0.02, 0, 0.9) : 0; this.facetsOf(g, this.snowBand(x, t0, bot, w, 6, s0, s0 + (1 - s0) * 0.42), snow, amb + 0.2, 0.7); }
    }
  }

  // a broad-leaved one: masses of leaf over a forked trunk
  bigBroad(g, x, reach, lowest, r, stub) {
    const H = this.H, P = this.pal, S = P.S, amb = P.amb * 0.85, bark = this.base('#5a4030'), tw = reach * 0.16, keep = (tri, c) => this.fillTri(g, tri, c), as = c => c;
    this.facetsOf(g, this.trunk(x, H + 4, H * 0.34, tw, tw * 0.6), bark, amb);
    if (stub) this.stub(g, x, lowest + H * 0.07, reach * 0.8, tw, bark, amb);
    if (S.fern) for (let i = 0; i < 3; i++) this.fern(g, x + (i - 1) * reach * 0.35 + reach * 0.2, H * (1.0 + r() * 0.02), H * 0.08 * (0.8 + r() * 0.4), r);
    const d = stub ? 1 : -1, y0 = H * 0.27, span = lowest - y0, col = i => mix(this.base(S.crown[i % S.crown.length]), this.base('#26402c'), 0.22);
    for (const [dx, v, k, i] of [[-0.3, 0.9, 0.5, 0], [0.38, 0.78, 0.55, 1], [0.05, 0.45, 0.62, 2], [0.5, 0.4, 0.42, 0], [0.12, 0.08, 0.5, 1]]) { const R = reach * k; gem(this, keep, x + d * dx * reach, Math.max(H * 0.14 + R * 0.95, y0 + v * span - R * 0.4), R, R * 0.92, col(i), as, r, 9); }
  }

  makeClouds() {
    const P = this.pal, r = rngOf(this.seed + 13), W = this.W, H = this.H, k = this.k;
    const base = P.night ? hex('#4a5682') : mix(hex('#ffffff'), P.sky[2], 0.25 + P.X.grey * 0.5);
    this.clouds = Array.from({ length: P.X.clouds }, () => {
      const w = H * (0.14 + r() * 0.12), h = w * 0.42, c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineWidth = 0.6;
      // an outline of a few bumps along the top and a flat bottom, cut into a fan of facets from inside
      const n = 11, pts = Array.from({ length: n }, (_, i) => { const a = Math.PI + i / (n - 1) * Math.PI, bump = 0.75 + r() * 0.35; return { x: w / 2 + Math.cos(a) * w * 0.48, y: h * 0.92 + Math.sin(a) * h * 0.85 * bump, z: 0 }; });
      const mid = { x: w * 0.45, y: h * 0.62, z: h * 0.8 };
      for (let i = 0; i < n - 1; i++) { const tri = [mid, pts[i], pts[i + 1]]; this.fillTri(g, tri, this.shade(tri, base, 0.72, 0.8)); }
      this.fillTri(g, [mid, pts[n - 1], pts[0]], base.map(v => v * 0.86));
      return { c, w, h, x: r() * (W + w) - w, y: H * (0.11 + r() * 0.12), v: -(5 + r() * 9) * H / 1000 };   // below the top bar, above the trees
    });
  }

  // shafts of light fanning down from the sun, on a small canvas drawn additively and breathing slowly
  makeRays() {
    const P = this.pal; this.rays = null;
    if (P.night || P.X.grey > 0.3 || P.X.rain || P.X.snow) return;
    const W = this.W, H = this.H, q = Math.min(0.5, 700 / W), [sx, sy, R] = this.sunAt(), r = rngOf(this.seed + 29), col = P.lightRGB;
    const c = document.createElement('canvas'); c.width = Math.ceil(W * q); c.height = Math.ceil(H * q);
    const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0);
    const aim = Math.atan2(H * 0.9 - sy, W * 0.45 - sx), len = Math.hypot(W, H), dim = this.look.time === 'day' ? 0.75 : 0.55;
    for (let i = 0; i < 8; i++) {
      const a = aim + (i / 7 - 0.5) * 1.1 + (r() - 0.5) * 0.12, spread = 0.01 + r() * 0.028, s = (0.08 + r() * 0.12) * dim;
      const p0 = [sx + Math.cos(a) * R * 1.3, sy + Math.sin(a) * R * 1.3], end = [sx + Math.cos(a) * len * 0.8, sy + Math.sin(a) * len * 0.8];
      const f = g.createLinearGradient(p0[0], p0[1], end[0], end[1]);
      f.addColorStop(0, css(col, s * 1.3)); f.addColorStop(0.4, css(col, s * 0.55)); f.addColorStop(0.8, css(col, 0));
      g.fillStyle = f; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(sx + Math.cos(a - spread) * len, sy + Math.sin(a - spread) * len); g.lineTo(sx + Math.cos(a + spread) * len, sy + Math.sin(a + spread) * len); g.closePath(); g.fill();
    }
    this.rays = c;
  }

  /* ---------- the animals ---------- */

  makeCast() {
    const r = this.r;
    const deer = o => ({ kind: 'deer', dir: -1, st: 'look', tm: 4 + r() * 3, neck: -1.2, head: 0.35, ear: 0, earV: 0, tail: 0, gait: 0, walk: 0, bound: 0, lift: 0, pitch: 0, pivot: [0, -0.8], on: true, chew: r() * TAU, ...o });
    this.doe = deer({ home: 0.75, x: 0.75, fy: 0.862, size: 0.125 });
    this.fawn = deer({ young: true, home: 0.865, x: 0.865, fy: 0.885, size: 0.074, st: 'graze', tm: 2 + r() * 3, neck: 1.05, head: 1.5, mom: this.doe });
    const bunny = o => ({ kind: 'rabbit', st: 'nibble', tm: r() * 3, hp: 0, rear: 0, ear: 0, earV: 0, nod: 0, lift: 0, pitch: 0, stretch: 0, pivot: [-0.3, -0.05], on: true, size: 0.062, ...o });
    this.rabbits = [bunny({ home: 0.19, x: 0.19, fy: 0.872, dir: 1 }), bunny({ home: 0.268, x: 0.268, fy: 0.85, dir: -1 })];
    this.fox = { kind: 'fox', st: 'off', tm: 25 + r() * 20, x: -0.2, fy: 0.8, dir: 1, size: 0.07, gait: 0, trot: 0, leap: 0, neck: -0.2, head: 0.15, tail: 0, lift: 0, pitch: 0, pivot: [0, -0.75], on: true };
    this.owl = { kind: 'owl', st: 'perch', turn: 0, turnTo: 0, tm: 3, blink: 0, nextBlink: 2, puff: 0, dir: 1, lift: 0, pitch: 0, pivot: [0, -0.5], size: 0.075, on: false };
    const swim = (x, i) => ({ kind: 'swan', st: 'swim', x, fy: 0.7 + i * 0.013, range: [0.35, 0.63], to: x, tm: 1 + r() * 3, dir: i % 2 ? -1 : 1, dip: 0, flap: 0, v: 0, ph: r() * TAU, lift: 0, pitch: 0, pivot: [0, 0], on: false, size: 0.07 });
    this.swimmers = [swim(0.42, 0), swim(0.54, 1), swim(0.6, 2)];
    this.cast = [this.doe, this.fawn, ...this.rabbits, this.fox, this.owl, ...this.swimmers];
  }

  // the cast for the land and the hour: a stag, a doe and her fawn, spotted deer, a bear and her cub or elephants in the
  // clearing; a white hare in winter; swans or ducks on the water; the owl by night; their colours as the light sees them
  dress() {
    const { season } = this.look, P = this.pal, L = this.land, herd = L.herd, A = this.doe, B = this.fawn;
    const paint = raw => Object.fromEntries(Object.entries(raw).map(([key, v]) => [key, this.base(v)]));
    const kind = herd === 'elephant' || herd === 'bear' ? herd : 'deer';
    A.kind = B.kind = kind; A.stag = herd === 'stag'; A.spotted = herd === 'chital'; B.on = herd !== 'stag';
    [A.size, B.size] = { elephant: [0.2, 0.105], bear: [0.12, 0.064] }[kind] || [0.125, 0.074];
    A.pal = B.pal = paint(COATS2[kind] || (season === 'winter' ? { ...COATS.deer, ...COATS.winterDeer } : herd === 'chital' ? { ...COATS.deer, coat: '#c07a3e', back: '#a05f2e' } : COATS.deer));
    for (const b of this.rabbits) b.pal = paint(season === 'winter' ? COATS.hare : COATS.rabbit);
    this.fox.pal = paint(COATS.fox);
    this.swimmers.forEach((q, i) => { q.on = !!L.swim && (L.swim === 'duck' || i < 2); q.kind = L.swim || 'swan'; q.size = L.swim === 'duck' ? 0.05 : 0.078; if (L.water === 'pool') { q.range = [0.47, 0.62]; q.fy = 0.715 + i * 0.01; } else { q.range = [0.34, 0.64]; q.fy = 0.69 + i * 0.014; } q.x = clamp(q.x, ...q.range); q.pal = paint(COATS2[q.kind]); if (q.kind === 'swan') q.pal.neck = q.pal.chest = q.pal.body; });
    this.owl.on = P.night && !!this.perch; this.owl.pal = { ...paint(COATS.owl), eye: hex('#ffc83a'), pupil: hex('#120d0a') };
  }

  go(A, st, tm) { A.st = st; A.tm = tm; }

  hop(A, to) { A.st = 'hop'; A.hp = 0; A.hx0 = A.x; A.hx1 = to; if (to !== A.x) A.dir = to > A.x ? 1 : -1; }

  pounce(A) { A.st = 'pounce'; A.pp = 0; }

  stepDeer(A, dt) {
    const r = this.r, t = this.t, W = this.W, p = this.pointer, mom = A.mom;
    A.tm -= dt;
    if (A.st === 'graze' && A.tm < 0) this.go(A, 'look', 3 + r() * 4);
    else if (A.st === 'look' && A.tm < 0) this.go(A, 'graze', 5 + r() * 8);
    else if (A.st === 'alert' && A.tm < 0) this.go(A, 'look', 2 + r() * 2);
    else if (A.st === 'bound' && (A.x > 1.25 || A.x < -0.25)) this.go(A, 'away', 9 + r() * 6);
    else if (A.st === 'away' && (mom ? mom.st === 'enter' && mom.x < 1.08 || mom.st === 'look' || mom.st === 'graze' : A.tm < 0)) { A.dir = -1; A.x = 1.2 + (A.young ? 0.04 : 0); this.go(A, 'enter', 0); }
    else if (A.st === 'enter' && A.x <= A.home) { A.x = A.home; A.dir = -1; this.go(A, 'look', 2 + r() * 2); }
    // it looks up when the pointer comes near
    if (A.st === 'graze' && t - p.at < 0.6 && A.box && Math.hypot(p.x - (A.box[0] + A.box[2]) / 2, p.y - (A.box[1] + A.box[3]) / 2) < A.s * 2.2) this.go(A, 'look', 3 + r() * 2);
    const T = { graze: [1.05, 1.5, 0], look: [-1.2, 0.35, 0], alert: [-1.35, 0.22, -1.1], bound: [-0.8, 0.6, -1.1], enter: [-0.95, 0.45, 0], away: [-0.9, 0.5, 0] }[A.st];
    A.neck = ease(A.neck, T[0] + (A.st === 'look' ? Math.sin(t * 0.7 + A.chew) * 0.06 : 0), 3, dt);
    A.head = ease(A.head, T[1] + (A.st === 'graze' ? Math.sin(t * 9 + A.chew) * 0.05 : 0), 4, dt);
    // ears twitch and the tail flicks now and then
    if ((A.earT = (A.earT ?? 2) - dt) < 0) { A.earT = 1.5 + r() * 4; A.earV = (r() - 0.5) * 1.4; }
    A.ear = ease(A.ear, A.earV, 14, dt); A.earV *= Math.exp(-dt * 4);
    if ((A.flickT = (A.flickT ?? 3) - dt) < 0) { A.flickT = 2 + r() * 5; A.flick = 0.4; }
    A.flick = Math.max(0, (A.flick || 0) - dt);
    A.tail = ease(A.tail, T[2] - (A.flick > 0 ? 0.6 * Math.abs(Math.sin(A.flick * 24)) : 0), 10, dt);
    // grazing, a slow step forward now and then
    if (A.st === 'graze' && (A.stepT = (A.stepT ?? 4) - dt) < 0) { A.stepT = 4 + r() * 5; if (Math.abs(A.x - A.home) * W < A.s * 0.6) A.shuffle = 1.1; }
    A.shuffle = Math.max(0, (A.shuffle || 0) - dt);
    const bounding = A.st === 'bound', walking = A.st === 'enter' || A.shuffle > 0 && A.st === 'graze';
    A.walk = ease(A.walk, walking ? 1 : 0, 6, dt); A.bound = ease(A.bound, bounding ? 1 : 0, 8, dt);
    const heavy = A.kind === 'elephant' ? 0.42 : A.kind === 'bear' ? 0.75 : 1;
    A.x += A.dir * heavy * (bounding ? 3.4 : A.st === 'enter' ? 0.6 : walking ? 0.3 : 0) * A.s / W * dt;   // shoulder heights a second
    A.gait += dt * heavy * (bounding ? 10 : 6.5) * Math.max(A.walk, A.bound);
    A.lift = -0.42 * Math.max(0, Math.sin(A.gait)) * A.bound * (A.kind === 'elephant' ? 0.12 : 1);
    A.pitch = -0.16 * Math.cos(A.gait) * A.bound;
    return bounding || walking;
  }

  stepRabbit(A, dt) {
    const r = this.r, t = this.t, W = this.W, fox = this.fox, step = 1.9 * A.s / W;
    A.tm -= dt;
    // a fox nearby: sit up and watch
    if ((A.st === 'nibble') && fox.st !== 'off' && Math.abs(fox.x - A.x) < 0.12) this.go(A, 'sit', 2 + r() * 2);
    if (A.st === 'nibble' && A.tm < 0) {
      const roll = r();
      if (roll < 0.45) this.hop(A, clamp(A.home + (r() - 0.5) * 0.06, 0.05, 0.95));
      else if (roll < 0.75) this.go(A, 'sit', 1.5 + r() * 2.5);
      else A.tm = 1.5 + r() * 3;
    } else if (A.st === 'sit' && A.tm < 0) this.go(A, 'nibble', 2 + r() * 3);
    else if (A.st === 'hop') {
      A.hp += dt / (A.flee ? 0.36 : 0.42); const u = Math.min(1, A.hp);
      A.x = lerp(A.hx0, A.hx1, u);
      A.lift = -Math.sin(Math.PI * u) * (A.flee ? 0.75 : 0.45);
      A.pitch = (u - 0.5) * 0.7; A.stretch = Math.sin(Math.PI * u);
      if (u >= 1) {
        A.lift = 0; A.pitch = 0; A.stretch = 0;
        if (A.flee === 'out') { if (A.x < -0.06 || A.x > 1.06) this.go(A, 'away', 7 + r() * 6); else this.hop(A, A.x + A.dir * step); }
        else if (A.flee === 'in') { const gap = A.home - A.x; if (Math.abs(gap) < step * 0.3) { A.flee = null; this.go(A, 'nibble', 1 + r() * 2); } else this.hop(A, A.x + Math.sign(gap) * Math.min(step, Math.abs(gap))); }
        else this.go(A, 'nibble', 1.5 + r() * 3);
      }
    } else if (A.st === 'away' && A.tm < 0) { A.x = A.dir > 0 ? 1.08 : -0.08; A.flee = 'in'; this.hop(A, A.x - A.dir * step); }
    A.rear = ease(A.rear, A.st === 'sit' ? 1 : 0, 6, dt);
    if (A.st !== 'hop') A.pitch = -0.5 * A.rear;
    A.nod = A.st === 'nibble' ? Math.max(0, Math.sin(t * 11 + A.home * 50)) * 0.12 : 0;
    if ((A.earT = (A.earT ?? 2) - dt) < 0) { A.earT = 1 + r() * 3; A.earV = (r() - 0.5) * 0.5; }
    A.earV *= Math.exp(-dt * 3);
    A.ear = ease(A.ear, A.flee ? 0.7 : A.earV, 12, dt);
    return A.st === 'hop';
  }

  stepFox(A, dt) {
    const r = this.r, W = this.W, H = this.H, t = this.t;
    A.tm -= dt;
    if (A.st === 'off' && A.tm < 0) { A.dir = r() < 0.5 ? 1 : -1; A.x = A.dir > 0 ? -0.12 : 1.12; A.fy = 0.785 + r() * 0.04; A.stopAt = 0.3 + r() * 0.28; A.stopped = false; this.go(A, 'trot', 0); }
    else if (A.st === 'trot') {
      if (!A.stopped && (A.x - A.stopAt) * A.dir > 0) { A.stopped = true; this.go(A, r() < 0.55 ? 'sniff' : 'pause', 2.5 + r() * 2.5); }
      if (A.x < -0.15 || A.x > 1.15) this.go(A, 'off', (this.pal.night || this.look.time !== 'day' ? 18 : 45) + r() * 30);
    } else if ((A.st === 'sniff' || A.st === 'pause') && A.tm < 0) { if (A.st === 'sniff' && r() < 0.45) this.pounce(A); else this.go(A, 'trot', 0); }
    else if (A.st === 'pounce') {
      A.pp += dt / 0.95; const u = Math.min(1, A.pp);
      A.lift = -Math.sin(Math.PI * u) * 1.2; A.pitch = lerp(-0.5, 1.15, u); A.leap = Math.sin(Math.PI * u);
      A.x += A.dir * 1.7 * A.s / W * dt / 0.95;
      if (u >= 1) {
        A.lift = 0; A.leap = 0; this.go(A, 'dig', 0.9);
        const P = this.pal, col = P.S.snow ? this.base('#f4f8fb') : this.base(P.S.fall === 'leaf' ? P.S.crown[0] : P.S.grass[1]);
        for (let i = 0; i < 14; i++) this.bits.push({ x: A.x * W + A.dir * A.s * 0.7, y: A.fy * H, vx: (r() - 0.5) * H * 0.25, vy: -H * (0.12 + r() * 0.2), life: 0.8 + r() * 0.4, s: H * (0.004 + r() * 0.004), col, a: r() * TAU });
        this.cue?.('drip', A.x);
      }
    } else if (A.st === 'dig' && A.tm < 0) this.go(A, 'trot', 0);
    const trotting = A.st === 'trot';
    A.trot = ease(A.trot, trotting ? 1 : 0, 6, dt);
    if (trotting) A.x += A.dir * 1.7 * A.s / W * dt;
    A.gait += dt * 11 * A.trot;
    const T = { trot: [-0.25, 0.25], sniff: [1.3, 1.15], pause: [-0.6, 0], pounce: [0.4, 0.8], dig: [1.2, 1.3], off: [-0.2, 0.2] }[A.st];
    A.neck = ease(A.neck, T[0], 5, dt); A.head = ease(A.head, T[1] + (A.st === 'sniff' ? Math.sin(t * 13) * 0.05 : 0), 6, dt);
    A.tail = ease(A.tail, (A.st === 'pause' ? -0.18 : 0) + Math.sin(t * 2.2) * 0.08 + Math.sin(A.gait) * 0.08 * A.trot, 6, dt);
    if (A.st !== 'pounce') { A.lift = -0.05 * Math.abs(Math.sin(A.gait)) * A.trot; A.pitch = ease(A.pitch, A.st === 'dig' ? 0.75 + Math.sin(t * 28) * 0.05 : A.st === 'sniff' ? 0.1 : 0, 7, dt); }
    return A.st === 'trot' || A.st === 'pounce';
  }

  stepOwl(A, dt) {
    const r = this.r;
    if ((A.tm -= dt) < 0) { A.tm = 2.5 + r() * 4.5; A.turnTo = [-1, 0, 0, 1][r() * 4 | 0]; }
    A.turn = ease(A.turn, A.turnTo, 5, dt);
    if ((A.nextBlink -= dt) < 0) { A.nextBlink = 2 + r() * 4; A.blink = 0.18; }
    A.blink = Math.max(0, A.blink - dt); A.puff = Math.max(0, A.puff - dt * 0.8);
    A.lift = -0.04 * Math.sin(A.puff * Math.PI);
  }

  // one animal's facets in the picture: each part turned and moved through its frames, then the whole body pitched and
  // lifted, scaled, mirrored to face its way, shaded by the sun and filled; its bounds kept for clicks
  figure(g, A, parts) {
    const P = this.pal, s = A.s, d = A.dir, pc = Math.cos(A.pitch), ps = Math.sin(A.pitch), [qx, qy] = A.pivot, lift = A.lift, amb = Math.min(0.85, P.amb + 0.12);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const part of parts) {
      const tf = (part.tf || []).map(([a, px, py, tx, ty]) => [Math.cos(a), Math.sin(a), px, py, tx, ty]);
      for (const T of part.tris) {
        const p = T.p.map(([x, y, z]) => {
          for (const [c, sn, px, py, tx, ty] of tf) { const dx = x - px, dy = y - py; x = px + dx * c - dy * sn + tx; y = py + dx * sn + dy * c + ty; }
          const bx = x - qx, by = y - qy, ax = qx + bx * pc - by * ps, ay = qy + bx * ps + by * pc + lift;
          const X = A.px + d * ax * s, Y = A.py + ay * s;
          if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
          return { x: X, y: Y, z: z * s };
        });
        let col = A.pal[T.key] || A.pal.coat || A.pal.fur || A.pal.body;
        if (!part.flat) col = this.shade(p, col, amb, 1.15);
        if (part.tint) col = col.map(v => v * part.tint);
        this.fillTri(g, p, col);
      }
    }
    A.box = [x0, y0, x1, y1];
  }

  drawDeer(g, A) {
    const S = shapes().deer, NP = [0.40, -0.95], NL = 0.64, f = A.young ? 1.12 : 1;
    const hx = NP[0] + Math.cos(A.neck) * NL, hy = NP[1] + Math.sin(A.neck) * NL, head = [A.head, 0, 0, hx, hy], rake = [-0.45, -0.04, -0.09, 0, 0];   // antlers swept back
    const far = [], near = [];
    for (const [px, py, r1, r2, off, front, list] of [[0.24, -0.80, 1.60, 1.52, 0.75, 1, far], [-0.30, -0.82, 1.80, 1.44, 0.5, 0, far], [0.36, -0.80, 1.60, 1.52, 0.25, 1, near], [-0.42, -0.82, 1.80, 1.44, 0, 0, near]]) {
      const ph = A.gait + off * TAU, sw = Math.sin(ph), up = Math.max(0, Math.cos(ph)), bs = Math.sin(A.gait + (front ? 0.4 : 0));
      const a1 = r1 - 0.32 * sw * A.walk + (front ? -1 : 1) * (bs > 0 ? 0.85 * bs : 0.5 * bs) * A.bound;
      const a2 = a1 + (r2 - r1) + 0.9 * up * A.walk + (bs < 0 ? -1.2 * bs : 0.15) * A.bound;
      list.push(...leg([px, py], a1, (front ? 0.46 : 0.44) * f, a2, (front ? 0.36 : 0.42) * f, front ? [0.16, 0.075, 0.06, 0.045] : [0.26, 0.09, 0.06, 0.045], ['coat', 'leg', 'hoof']));
    }
    const lowered = f > 1 ? [0, 0, 0, 0, -(f - 1) * 0.8] : null;   // a fawn: the body sits higher on its longer legs
    const body = lowered ? [lowered] : [];
    this.figure(g, A, [
      { tris: far, tint: 0.72, tf: body },
      ...(A.stag ? [{ tris: S.antler, tf: [rake, [0, 0, 0, 0.06, 0], head, ...body], tint: 0.8 }] : []),
      { tris: S.ear, tf: [[A.ear * 0.7, -0.04, -0.08, 0.05, 0.01], head, ...body], tint: 0.75 },
      { tris: S.tail, tf: [[A.tail, -0.57, -0.92, 0, 0], ...body] },
      { tris: S.body, tf: body },
      ...(A.young || A.spotted ? [{ tris: S.spots, tf: body }] : []),
      { tris: S.neck, tf: [[A.neck, 0, 0, NP[0], NP[1]], ...body] },
      { tris: S.head, tf: [head, ...body] },
      { tris: S.eye, tf: [head, ...body], flat: true },
      { tris: S.ear, tf: [[A.ear, -0.04, -0.08, 0, 0], head, ...body] },
      ...(A.stag ? [{ tris: S.antler, tf: [rake, head, ...body] }] : []),
      { tris: near, tf: body },
    ]);
  }

  drawRabbit(g, A) {
    const S = shapes().rabbit, head = [A.nod, 0.2, -0.58, 0, 0], st = A.stretch;
    const foot = limb([-0.34 + 0.04 * st, -0.07 - 0.1 * st], [lerp(0.04, -0.68, st), lerp(-0.03, -0.02, st)], 0.11, 0.07, 'fur');
    const paw = limb([0.22, -0.32], [lerp(0.27, 0.52, st), lerp(-0.02, -0.2, st)], 0.08, 0.06, 'fur');
    this.figure(g, A, [
      { tris: S.ear, tf: [[A.ear * 0.8, 0.26, -0.8, -0.06, 0.01], head], tint: 0.78 },
      { tris: S.tail },
      { tris: foot, tint: 0.85 },
      { tris: S.body },
      { tris: S.haunch },
      { tris: paw },
      { tris: S.head, tf: [head] },
      { tris: S.eye, tf: [head], flat: true },
      { tris: S.ear, tf: [[A.ear, 0.26, -0.8, 0, 0], head] },
    ]);
  }

  drawFox(g, A) {
    const S = shapes().fox, NP = [0.42, -0.86], ho = [NP[0] + Math.cos(A.neck) * 0.2, NP[1] + Math.sin(A.neck) * 0.2], head = [A.head, 0, 0, ho[0], ho[1]];
    const far = [], near = [];
    for (const [px, py, r1, r2, off, front, list] of [[0.24, -0.72, 1.62, 1.55, 0.5, 1, far], [-0.32, -0.74, 1.85, 1.38, 0, 0, far], [0.34, -0.72, 1.62, 1.55, 0, 1, near], [-0.42, -0.74, 1.85, 1.38, 0.5, 0, near]]) {
      const ph = A.gait + off * TAU, sw = Math.sin(ph), up = Math.max(0, Math.cos(ph));
      const a1 = r1 - 0.45 * sw * A.trot + (front ? -0.8 : 0.9) * A.leap, a2 = a1 + (r2 - r1) + 1.0 * up * A.trot + (front ? 0.2 : -0.3) * A.leap;
      list.push(...leg([px, py], a1, 0.36, a2, front ? 0.38 : 0.42, front ? [0.13, 0.06, 0.05, 0.04] : [0.2, 0.07, 0.05, 0.04], ['fur', 'sock', 'sock']));
    }
    this.figure(g, A, [
      { tris: far, tint: 0.7 },
      { tris: S.ear, tf: [[0, 0, 0, -0.07, 0.01], head], tint: 0.8 },
      { tris: S.tail, tf: [[A.tail, -0.55, -0.86, 0, 0]] },
      { tris: S.body },
      { tris: S.neck, tf: [[A.neck, 0, 0, NP[0] - 0.04, NP[1]]] },
      { tris: S.chest },
      { tris: S.head, tf: [head] },
      { tris: S.eye, tf: [head], flat: true },
      { tris: S.nose, tf: [head], flat: true },
      { tris: S.ear, tf: [head] },
      { tris: near },
    ]);
  }

  drawOwl(g, A) {
    const S = shapes().owl, tx = A.turn * 0.06, open = A.blink > 0 ? 0.12 : 1 + A.puff * 0.3, wing = A.puff * 0.35;
    const eyes = [], pupils = [];
    for (const sd of [-1, 1]) {
      const ex = sd * 0.12 + A.turn * 0.09;
      eyes.push(...fan(ring(ex, -0.87, 0.075, 0.075 * open, 8), [[ex, -0.87, 0.3]], 'eye'));
      if (open > 0.3) pupils.push(...fan(ring(ex + A.turn * 0.02, -0.87, 0.036, 0.036 * open, 6), [[ex, -0.87, 0.31]], 'pupil'));
    }
    this.figure(g, A, [
      { tris: S.wing, tf: [[-wing, -0.22, -0.66, 0, 0]] },
      { tris: S.wingR, tf: [[wing, 0.22, -0.66, 0, 0]] },
      { tris: S.body },
      { tris: S.foot },
      { tris: S.tuft, tf: [[0, 0, 0, tx, 0]] },
      { tris: S.tuftR, tf: [[0, 0, 0, tx, 0]] },
      { tris: S.head, tf: [[0, 0, 0, tx, 0]] },
      { tris: S.face, tf: [[0, 0, 0, -0.12 + A.turn * 0.09, 0]] },
      { tris: S.face, tf: [[0, 0, 0, 0.12 + A.turn * 0.09, 0]] },
      { tris: S.beak, tf: [[0, 0, 0, A.turn * 0.1, 0]] },
      { tris: eyes, flat: true },
      { tris: pupils, flat: true },
    ]);
  }

  /* ---------- living ---------- */

  poke(x, y) {
    const pad = 8, hit = this.cast.filter(A => A.on && A.box && x > A.box[0] - pad && x < A.box[2] + pad && y > A.box[1] - pad && y < A.box[3] + pad)
      .sort((a, b) => (b.kind === 'owl') - (a.kind === 'owl') || b.py - a.py)[0];
    if (hit) return this.startle(hit);
    const q = this.rare.now?.A;
    if (q?.box && x > q.box[0] && x < q.box[2] && y > q.box[1] && y < q.box[3]) { this.cue?.('stag', x / this.W); this.rare.now.done = true; this.rare.now.pause = 0; return; }
    const spot = this.spots.find(p => Math.hypot(x - p.x, y - p.y) < p.r);
    if (spot) {
      if (spot.kind === 'fire') { this.flare = 1; this.cue?.('mist', x / this.W); } else if (spot.kind === 'tent') { this.tentLit = this.tentLit > 0 ? 0 : 1e9; this.cue?.('pop', x / this.W); }
      else { this.lit = !this.lit; this.puffed = 1; this.cue?.('chime', x / this.W); }
      return;
    }
    if (this.wet.length && isWater(this, x, y)) {   // a click on the water: rings, and a fish jumps
      this.rings.push({ x, y, age: 0 }, { x, y, age: -0.35 }); if (this.land.water !== 'ice') this.fish.push({ x, y, dir: x > this.W / 2 ? -1 : 1, age: 0 });
      this.cue?.(this.land.water === 'ice' ? 'tinkle' : 'plop', x / this.W); return;
    }
    this.waves.push({ x, y, age: 0 });
    // a click in the trees sends birds up out of them
    const W = this.W, H = this.H, trees = y > H * 0.36 && y < H * 0.71 || (x < W * 0.17 || x > W * 0.86) && y < H * 0.62;
    if (trees && !this.pal.night && !this.pal.X.rain) { this.flush(x, y); this.cue?.('flutter', x / W); }
    else this.cue?.('tinkle', x / W);
  }

  startle(A) {
    const r = this.r, pan = A.px / this.W;
    if (A.kind === 'swan' || A.kind === 'duck') { A.flap = 1; A.dip = 0; A.to = A.x > (A.range[0] + A.range[1]) / 2 ? A.range[0] : A.range[1]; A.tm = 5; this.cue?.(A.kind === 'swan' ? 'geese' : 'duck', pan); return; }
    if (['deer', 'elephant', 'bear'].includes(A.kind)) {
      const voice = A.kind !== 'deer' ? A.kind : A.young ? 'fawn' : A.stag ? 'stag' : 'doe', herd = [this.doe, this.fawn].filter(d => d.on);
      if (A.st === 'alert') { for (const d of herd) if (d.st !== 'away' && d.st !== 'bound') { d.dir = d.x > 0.5 ? 1 : -1; this.go(d, 'bound', 0); } this.cue?.('hooves', pan); }
      else if (A.st === 'graze' || A.st === 'look') { for (const d of herd) if (d.st === 'graze' || d.st === 'look') { this.go(d, 'alert', 4 + r() * 2); d.earV = 0.7; } this.cue?.(voice, pan); }
    } else if (A.kind === 'rabbit') {
      for (const b of this.rabbits) if (b === A || b.st !== 'hop' && b.st !== 'away' && Math.abs(b.x - A.x) < 0.15) { b.flee = 'out'; const dir = b.x < 0.5 ? -1 : 1; this.hop(b, b.x + dir * 1.9 * b.s / this.W); }
      this.cue?.('drip', pan);
    } else if (A.kind === 'fox') { if (A.st !== 'pounce' && A.st !== 'dig') { this.pounce(A); this.cue?.('yip', pan); } }
    else if (A.kind === 'owl') { A.puff = 1; A.turnTo = 0; A.tm = 3; this.cue?.('hoot', pan); }
  }

  flush(x, y) {
    const r = this.r, H = this.H, n = 4 + (r() * 4 | 0);
    for (let i = 0; i < n; i++) this.birds.push({ x: x + (r() - 0.5) * H * 0.06, y: y + (r() - 0.5) * H * 0.03, v: (r() < 0.5 ? -1 : 1) * H * (0.07 + r() * 0.06), vy: -H * (0.1 + r() * 0.1), ph: r() * TAU, s: H * (0.008 + r() * 0.003), fast: 1 });
  }

  thunder() {
    this.flashV = 1; const W = this.W, H = this.H, r = this.r, pts = [[W * (0.12 + r() * 0.5), 0]];
    for (let i = 1; i < 7; i++) pts.push([pts[i - 1][0] + (r() - 0.5) * W * 0.06, i * H * 0.07]);
    this.bolt = { pts, until: this.t + 0.28 };
    for (const d of [this.doe, this.fawn]) if (d.on && (d.st === 'graze' || d.st === 'look')) this.go(d, 'alert', 3 + r() * 2);
  }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X, S = P.S;
    this.flashV *= Math.exp(-dt * 5);
    if (this.bolt && t > this.bolt.until) this.bolt = null;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x + c.w < 0) c.x = W; }
    for (const w of this.waves) w.age += dt;
    this.waves = this.waves.filter(w => w.age < 2.2);
    // the animals
    let moving = false;
    for (const A of this.cast) {
      if (!A.on) continue;
      A.s = A.kind === 'owl' ? H * A.size : H * A.size * clamp((A.fy - 0.6) / 0.26, 0.3, 1.4);
      if (A.kind === 'owl') { A.px = this.perch.x; A.py = this.perch.y; this.stepOwl(A, dt); continue; }
      if (A.range) { stepSwimmer(this, A, dt); A.px = A.x * W; A.py = A.fy * H; continue; }
      moving = (['deer', 'elephant', 'bear'].includes(A.kind) ? this.stepDeer(A, dt) : A.kind === 'rabbit' ? this.stepRabbit(A, dt) : this.stepFox(A, dt)) || moving;
      A.px = A.x * W; A.py = A.fy * H;
    }
    this.moving = moving;
    this.rare.step(dt); this.tentLit = Math.max(0, this.tentLit - dt); this.flare = Math.max(0, this.flare - dt * 0.4); this.puffed = Math.max(0, this.puffed - dt * 0.25);
    for (const q of [...this.rings, ...this.fish]) q.age += dt;
    for (const f of this.fish) if (f.age > 0.8 && !f.in) { f.in = true; this.rings.push({ x: f.x + f.dir * H * 0.07, y: f.y, age: 0 }); }
    this.rings = this.rings.filter(q => q.age < 1.8); this.fish = this.fish.filter(q => q.age < 0.85);
    // birds now and then by day, and any flushed from the trees
    if (!P.night && X.clouds < 7 && (this.nextBirds -= dt) <= 0) {
      this.nextBirds = 16 + r() * 22; const dir = r() < 0.5 ? 1 : -1, y = H * (0.12 + r() * 0.18);
      for (let i = 0; i < 4 + (r() * 4 | 0); i++) this.birds.push({ x: dir > 0 ? -40 - i * H * 0.03 : W + 40 + i * H * 0.03, y: y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * H * 0.018, v: dir * H * 0.07, vy: 0, ph: r() * TAU, s: H * (0.008 + r() * 0.003) });
    }
    for (const b of this.birds) { b.x += b.v * dt; b.y += b.vy * dt; b.vy *= Math.exp(-dt * 0.7); b.ph += dt * (b.fast ? 16 : 8); }
    this.birds = this.birds.filter(b => b.x > -200 && b.x < W + 200 && b.y > -100);
    // falling leaves or petals, butterflies on fine days, fireflies on warm nights
    const fine = !X.rain && !X.snow && X.grey < 0.3;
    const wantLeaves = S.fall && !X.rain ? (S.fall === 'petal' ? 26 : 20) : 0;
    while (this.leaves.length < wantLeaves) this.leaves.push({ x: r() * W, y: this.spread ? r() * H : -10, vy: H * (0.025 + r() * 0.03), vx: -H * (0.005 + r() * 0.015), a: r() * TAU, spin: (r() - 0.5) * 4, s: H * (S.fall === 'petal' ? 0.005 : 0.007) * (0.7 + r() * 0.6), col: this.base(S.fall === 'petal' ? (r() < 0.5 ? S.bloom : S.crown[0]) : S.crown[r() * S.crown.length | 0]), sw: r() * TAU });
    if (this.leaves.length > wantLeaves) this.leaves.length = wantLeaves;
    this.spread = false;
    for (const l of this.leaves) { l.y += l.vy * dt; l.x += (l.vx + Math.sin(t * 1.2 + l.sw) * H * 0.02) * dt; l.a += l.spin * dt; if (l.y > H + 10) { l.y = -10; l.x = r() * W * 1.1; } }
    const wantFlies = !P.night && S.flutter && fine ? 3 : 0;
    while (this.flies.length < wantFlies) this.flies.push({ x: W * (0.2 + r() * 0.6), y: H * (0.7 + r() * 0.15), tx: 0, ty: 0, ph: r() * TAU, s: H * 0.009, col: hex(['#ffd84a', '#ffffff', '#f2994a', '#9ad0ff'][r() * 4 | 0]), next: 0 });
    if (this.flies.length > wantFlies) this.flies.length = wantFlies;
    for (const f of this.flies) {
      if ((f.next -= dt) < 0) { f.next = 2 + r() * 3; f.tx = W * (0.12 + r() * 0.76); f.ty = H * (0.64 + r() * 0.24); }
      const dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1, v = H * 0.06;
      f.x += dx / d * Math.min(d, v * dt) + Math.sin(t * 5 + f.ph) * H * 0.01 * dt; f.y += dy / d * Math.min(d, v * dt) + Math.sin(t * 7 + f.ph) * H * 0.03 * dt; f.ph += dt * 24;
    }
    const wantGlows = P.night && S.glow && !X.rain && !X.snow ? 28 : 0;
    while (this.glows.length < wantGlows) this.glows.push({ x: r() * W, y: H * (0.56 + r() * 0.36), vx: 0, vy: 0, ph: r() * TAU, rate: 0.8 + r() * 1.4 });
    if (this.glows.length > wantGlows) this.glows.length = wantGlows;
    for (const f of this.glows) { f.vx = clamp(f.vx + (r() - 0.5) * H * 0.08 * dt, -H * 0.02, H * 0.02); f.vy = clamp(f.vy + (r() - 0.5) * H * 0.08 * dt, -H * 0.015, H * 0.015); f.x = (f.x + f.vx * dt + W) % W; f.y = clamp(f.y + f.vy * dt, H * 0.55, H * 0.93); }
    for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += H * 0.6 * dt; b.life -= dt; b.a += dt * 8; }
    this.bits = this.bits.filter(b => b.life > 0);
    // the weather
    const want = X.rain ? Math.round(150 * X.rain * W / 1440) : X.snow ? 140 : X.dust ? 90 : 0;
    while (this.motes.length < want) this.motes.push({ x: r() * W, y: r() * H, v: (X.rain ? 600 + r() * 200 : X.dust ? 30 : 40 + r() * 30) * H / 1000, a: r() * TAU, s: (1.5 + r() * 2.5) * H / 1000 });
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) { m.y += m.v * dt * (X.dust ? 0.2 : 1); m.x += (X.dust ? -160 : X.rain ? -40 : Math.sin(t + m.a) * 15) * dt * H / 1000; m.a += dt * 2; if (m.y > H + 10 || m.x < -20) { m.y = X.dust ? r() * H : -10; m.x = X.dust ? W + 10 : r() * (W + 40); } }
  }

  /* ---------- drawing ---------- */

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0); g.lineWidth = 0.8; g.lineJoin = 'round';
    // light under the pointer, and the waves of light a click sends across the mesh
    const p = this.pointer, near = t - p.at < 2.5 ? 1 - (t - p.at) / 2.5 : 0;
    if (near > 0 || this.waves.length) {
      // the lit facets gathered by how brightly, so each brightness is one fill
      const lit = Array.from({ length: 11 }, () => []);
      for (const f of this.facets) {
        let a = 0;
        if (near > 0) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < H * 0.1) a += (1 - d / (H * 0.1)) * 0.12 * near; }
        for (const w of this.waves) { const d = Math.hypot(f.x - w.x, f.y - w.y), front = w.age * H * 0.9, q = Math.abs(d - front); if (q < H * 0.06) a += (1 - q / (H * 0.06)) * 0.3 * (1 - w.age / 2.2); }
        if (a > 0.01) lit[Math.min(10, Math.round(a / 0.05))].push(f.p);
      }
      g.globalCompositeOperation = 'lighter';
      lit.forEach((tris, i) => {
        if (!i || !tris.length) return;
        g.fillStyle = `rgba(255,250,240,${i * 0.05})`; g.beginPath();
        for (const q of tris) { g.moveTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.lineTo(q[2].x, q[2].y); g.closePath(); }
        g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    }
    this.rare.sky(g);
    for (const c of this.clouds) g.drawImage(c.c, c.x, c.y, c.w, c.h);
    if (this.rays) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.23); g.drawImage(this.rays, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    live(this, g); this.ripples(g);
    // birds: two triangles each, flapping
    if (this.birds.length) {
      g.fillStyle = P.night ? '#1a2240' : '#2b3550';
      for (const b of this.birds) { const f = Math.sin(b.ph) * b.s, d = Math.sign(b.v); g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - d * b.s * 0.6, b.y - b.s * 0.9 - f); g.lineTo(b.x + d * b.s * 0.5, b.y); g.moveTo(b.x, b.y); g.lineTo(b.x + d * b.s * 0.4, b.y - b.s * 0.8 - f * 0.8); g.lineTo(b.x + d * b.s * 1.2, b.y + b.s * 0.1); g.closePath(); g.fill(); }
    }
    // the animals, far to near
    const seen = this.cast.filter(A => A.on && A.kind !== 'owl' && A.s && A.x > -0.15 && A.x < 1.15 && A.st !== 'away' && A.st !== 'off');
    for (const A of this.cast) if (!seen.includes(A)) A.box = null;
    if (this.rare.now?.A?.s) seen.push(this.rare.now.A);
    const tools = { fan, limb, leg }, draw = { deer: A => this.drawDeer(g, A), rabbit: A => this.drawRabbit(g, A), fox: A => this.drawFox(g, A), elephant: A => drawElephant(this, g, A, tools), bear: A => drawBear(this, g, A, tools), swan: A => drawSwimmer(this, g, A, tools), duck: A => drawSwimmer(this, g, A, tools) };
    for (const A of seen.sort((a, b) => a.py - b.py)) draw[A.kind](A);
    this.rare.sparkle(g);
    for (const b of this.bits) { g.fillStyle = css(b.col, Math.min(1, b.life * 2)); g.beginPath(); for (let i = 0; i < 3; i++) { const a = b.a + i / 3 * TAU; g.lineTo(b.x + Math.cos(a) * b.s, b.y + Math.sin(a) * b.s); } g.closePath(); g.fill(); }
    // butterflies
    for (const f of this.flies) {
      const o = 0.25 + 0.75 * Math.abs(Math.sin(f.ph)), s = f.s, c = f.col.map(v => v * (P.amb + 0.45));
      for (const sd of [-1, 1]) {
        this.fillTri(g, [{ x: f.x, y: f.y }, { x: f.x + sd * s * o, y: f.y - s * 0.9 }, { x: f.x + sd * s * 0.2 * o, y: f.y - s * 1.1 }], c);
        this.fillTri(g, [{ x: f.x, y: f.y }, { x: f.x + sd * s * 0.7 * o, y: f.y + s * 0.5 }, { x: f.x + sd * s * 0.9 * o, y: f.y - s * 0.2 }], c.map(v => v * 0.8));
      }
    }
    // falling leaves and petals, tumbling: their width turns with them
    for (const l of this.leaves) {
      const c = Math.cos(l.a), s = Math.sin(l.a), w = l.s * 0.45 * Math.abs(Math.cos(l.a * 0.7)) + l.s * 0.08, x = l.x, y = l.y;
      const tip = { x: x + c * l.s, y: y + s * l.s }, tail = { x: x - c * l.s, y: y - s * l.s }, sideA = { x: x - s * w, y: y + c * w }, sideB = { x: x + s * w, y: y - c * w };
      this.fillTri(g, [tip, sideA, tail], l.col.map(v => v * (P.amb + 0.5))); this.fillTri(g, [tip, tail, sideB], l.col.map(v => v * (P.amb + 0.3)));
    }
    // fireflies
    if (this.glows.length) {
      const spr = this.glowSprite();
      g.globalCompositeOperation = 'lighter';
      for (const f of this.glows) { const a = Math.max(0, Math.sin(t * f.rate + f.ph)) ** 2; if (a > 0.02) { g.globalAlpha = a; g.drawImage(spr, f.x - H * 0.012, f.y - H * 0.012, H * 0.024, H * 0.024); } }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    // the framing pines in front of it all, and the owl on its branch
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const s of this.strips) g.drawImage(s.c, Math.round(s.x * k), 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    if (this.owl.on && this.owl.s) this.drawOwl(g, this.owl); else this.owl.box = null;
    // weather: rain lines, snow and dust chips
    if (this.motes.length) {
      if (P.X.rain) { g.strokeStyle = P.night ? 'rgba(170,190,230,0.45)' : 'rgba(235,242,255,0.5)'; g.lineWidth = 1; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x - 4 * H / 1000, m.y - 16 * H / 1000); } g.stroke(); }
      else { g.fillStyle = P.X.snow ? 'rgba(255,255,255,0.9)' : 'rgba(170,130,80,0.55)'; for (const m of this.motes) { g.beginPath(); for (let i = 0; i < 3; i++) { const a = m.a + i / 3 * TAU; g.lineTo(m.x + Math.cos(a) * m.s, m.y + Math.sin(a) * m.s); } g.closePath(); g.fill(); } }
    }
    if (this.bolt) { g.fillStyle = 'rgba(255,250,225,0.95)'; g.beginPath(); const pts = this.bolt.pts; pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x - H * 0.004, y)); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + H * 0.004 * (1 - i / pts.length), pts[i][1]); g.closePath(); g.fill(); }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(245,248,255,${this.flashV * 0.35})`; g.fillRect(0, 0, W, H); }
  }

  glowSprite() {
    if (this.spr) return this.spr;
    const c = this.spr = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), f = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    f.addColorStop(0, 'rgba(255,255,200,1)'); f.addColorStop(0.18, 'rgba(230,255,140,0.85)'); f.addColorStop(0.5, 'rgba(180,240,90,0.18)'); f.addColorStop(1, 'rgba(160,230,80,0)');
    g.fillStyle = f; g.fillRect(0, 0, 32, 32);
    return c;
  }

  // rings on the water, seven-sided, and a fish leaping out of it
  ripples(g) {
    const H = this.H, P = this.pal;
    for (const q of this.rings) { if (q.age < 0) continue; const u = q.age / 1.8, R = H * (0.008 + u * 0.05); g.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - u)).toFixed(3)})`; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; g.lineTo(q.x + Math.cos(a) * R, q.y + Math.sin(a) * R * 0.32); } g.stroke(); }
    g.lineWidth = 0.8;
    for (const f of this.fish) { const u = f.age / 0.85, x = f.x + f.dir * H * 0.08 * u, y = f.y - Math.sin(Math.PI * u) * H * 0.075, a = lerp(-1.1, 1.1, u) * f.dir + (f.dir < 0 ? Math.PI : 0), s = H * 0.022, c = Math.cos(a) * s, n = Math.sin(a) * s, at = (p, q) => ({ x: x + c * p - n * q, y: y + n * p + c * q }), col = this.base('#f0843c'); this.fillTri(g, [at(1, 0), at(0, -0.4), at(-0.7, 0)], col.map(v => clamp(v * (P.amb + 0.5), 0, 255))); this.fillTri(g, [at(1, 0), at(0, 0.4), at(-0.7, 0)], col.map(v => v * (P.amb + 0.2))); this.fillTri(g, [at(-0.55, 0), at(-1.15, -0.4), at(-1.15, 0.4)], col.map(v => v * (P.amb + 0.35))); }
  }

  /** a rare sighting: 'stag', 'balloon' or 'meteors', or whichever suits the hour and weather */
  sight(name, now) { this.rare.sight(name, now); }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = !this.gentle && (this.waves.length || this.moving || this.bits.length || this.t - this.pointer.at < 2.5 || this.flashV > 0.02 || this.birds.some(b => b.fast));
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
