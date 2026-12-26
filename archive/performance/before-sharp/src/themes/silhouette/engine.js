// Silhouettes: animals cut from ink against a land printed in layered tones of one colour, and a different land for each
// season. Summer is a savanna of acacias and mesas, the monsoon a jungle of karst hills and palms, autumn a forest by a
// lake, winter snowy peaks with spruces and a ledge of rock where a wolf howls, and spring a valley in blossom. Each
// season has a palette of its own for each hour (palettes.js), the land is painted by land.js, and the animals are
// true outlines posed at their joints (animals.js).
//
// One group keeps to the crest at the right under a big sun or moon: every minute or two it goes and another comes. A herd
// files along the bank behind, smaller and in its tone, stopping to graze; a companion keeps to the tree at the left. Each
// is always at something (graze, look about, call, stroll, rest, pounce: choose() picks, act() starts it, live() poses it),
// and minds the weather: they huddle and shake themselves in the rain, bolt at thunder, shake the snow off and
// breathe steam, turn their tails to the dust, and a peacock dances in the monsoon. Great birds circle, flocks cross, bats come out at dusk, an owl sits in the tree at night, leaves and petals fall
// in their season, and the weather comes through as rain, snow, dust, fog or lightning. Click an animal and it answers;
// click anywhere else and birds start up.
//
// Drawn on a plain 2D canvas: the land once per hour, weather, season and size, the near ground on a layer of its own so
// that the herds pass behind it, and each frame the animals, the grass, the light on the water and all that flies or falls.

import { trace, flier, still, reach, TALL } from './animals.js';
import { LAND_OF, paletteOf } from './palettes.js';
import { TAU, rngOf, mixHex, rgba, clamp, lerp, ellipse, paintLand, paintNear } from './land.js';

const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));

// the weather: a grey to mix in, how much, how much the far hills fade, how much of the sun shows
const WX = {
  clear: { grey: null, k: 0, fog: 0, sun: 1, clouds: 3 },
  cloudy: { grey: '#a9a3a6', k: 0.18, fog: 0.08, sun: 0.75, clouds: 7 },
  fog: { grey: '#d9d6d2', k: 0.3, fog: 0.6, sun: 0.4, clouds: 1 },
  haze: { grey: '#e4c79d', k: 0.22, fog: 0.3, sun: 0.75, clouds: 1 },
  dust: { grey: '#c99a64', k: 0.35, fog: 0.42, sun: 0.55, clouds: 1, dust: 1 },
  rain: { grey: '#7f8691', k: 0.36, fog: 0.22, sun: 0.2, clouds: 7, rain: 1 },
  snow: { grey: '#e3e6ec', k: 0.32, fog: 0.25, sun: 0.4, clouds: 5, snow: 1 },
  storm: { grey: '#4b4b5a', k: 0.64, fog: 0.15, sun: 0, clouds: 8, rain: 1.6 },
};
// what drifts down from the tree, by season
const FALLING = { sakura: ['#ffd3e0', '#f79dbd'], plum: ['#f3a6c6', '#d9649a'], spring: ['#f6d25a', '#d6e86a'], autumn: ['#f08a3c', '#d9482b', '#f5bd4f'], postmonsoon: ['#e0a93a'], hot: ['#e9a43a'] };

// how tall each stands on the crest, as a share of the window's height: nearer their true sizes than exactly them, so
// that a fox still reads beside an elephant
const SIZE = { giraffe: 0.41, elephant: 0.25, asianElephant: 0.24, lion: 0.17, leopard: 0.12, tiger: 0.15, rhino: 0.17, zebra: 0.165, oryx: 0.205, kudu: 0.24, ostrich: 0.24, stag: 0.275, elk: 0.265, moose: 0.285, roe: 0.185, doe: 0.19, fawn: 0.125, fox: 0.115, bear: 0.165, boar: 0.125, rabbit: 0.062, wolf: 0.17, ibex: 0.2, chamois: 0.17, lynx: 0.14, crane: 0.17, craneFeed: 0.118, peacock: 0.15 };
const LIGHT = ['dawn', 'day', 'dusk'], ANY = ['dawn', 'day', 'dusk', 'night'], DARK = ['dusk', 'night'];
// who may rest on the crest of each land: when, and each animal's place, [kind, how far to the right (in window
// heights), what sets it apart]
const GROUPS = {
  savanna: {
    lions: [ANY, ['lion', -0.03], ['leopard', 0.24, { size: 1.12 }]],
    elephants: [ANY, ['elephant', -0.02], ['elephant', 0.25, { size: 0.52 }]],
    rhinos: [ANY, ['rhino', -0.02], ['rhino', 0.27, { size: 0.5 }]],
    zebras: [LIGHT, ['zebra', -0.05, { low: 0 }], ['zebra', 0.2, { size: 0.94, base: 0.95 }]],
    oryx: [LIGHT, ['oryx', -0.03], ['oryx', 0.24, { size: 0.86, flip: 1 }]],
    kudu: [ANY, ['kudu', 0], ['kudu', 0.2, { size: 0.82, flip: 1 }]],
    ostriches: [['dawn', 'day'], ['ostrich', -0.02], ['ostrich', 0.18, { size: 0.86, flip: 1 }]],
  },
  forest: {
    elk: [ANY, ['elk', 0]],
    stag: [ANY, ['stag', -0.02], ['doe', 0.22, { size: 0.95, flip: 1 }]],
    moose: [ANY, ['moose', 0]],
    foxes: [ANY, ['fox', -0.02, { size: 1.2 }]],
    bears: [LIGHT, ['bear', -0.03], ['bear', 0.22, { size: 0.5 }]],
    boars: [DARK.concat('dawn'), ['boar', -0.06, { size: 1.1 }], ['boar', 0.11, { size: 0.55 }], ['boar', 0.2, { size: 0.5 }]],
  },
  alpine: {
    wolf: [ANY, ['wolf', -0.06, { size: 1.12 }]],
    wolves: [['dawn', 'dusk', 'night'], ['wolf', -0.08], ['wolf', 0.2, { size: 0.86 }]],
    ibex: [LIGHT, ['ibex', -0.08, { size: 1.15 }]],
    chamois: [LIGHT, ['chamois', -0.09], ['chamois', 0.1, { size: 0.8, flip: 1 }]],
    lynx: [ANY, ['lynx', -0.06, { size: 1.12 }]],
    stag: [ANY, ['stag', -0.04]],
  },
  blossom: {
    stag: [ANY, ['stag', -0.02], ['doe', 0.22, { size: 0.95 }]],
    roes: [LIGHT, ['roe', -0.04, { size: 1.15 }], ['fawn', 0.16, { flip: 1 }]],
    does: [ANY, ['doe', -0.04, { size: 1.1 }], ['fawn', 0.12]],
    foxes: [ANY, ['fox', -0.02, { size: 1.2 }]],
    rabbits: [ANY, ['rabbit', -0.05, { size: 1.5 }], ['rabbit', 0.06, { size: 1.2, flip: 1 }], ['rabbit', 0.15, { size: 1 }]],
  },
  jungle: {
    elephants: [ANY, ['asianElephant', -0.02], ['asianElephant', 0.25, { size: 0.5 }]],
    tiger: [ANY, ['tiger', 0, { size: 1.15 }]],
    leopard: [ANY, ['leopard', 0, { size: 1.25 }]],
    peacocks: [LIGHT, ['peacock', -0.02, { size: 1.15 }]],
    sambar: [ANY, ['stag', 0]],
  },
};
// who files along the bank, and how many
const HERDS = {
  savanna: { elephant: 4, zebra: 5, giraffe: 3, oryx: 5, kudu: 4, ostrich: 3, lion: 2 },
  forest: { doe: 4, stag: 2, boar: 5, elk: 3, fox: 1, moose: 2 },
  alpine: { wolf: 5, chamois: 5, ibex: 4, stag: 3 },
  blossom: { doe: 4, roe: 3, stag: 2, fox: 1 },
  jungle: { asianElephant: 4, doe: 5, boar: 5, tiger: 1 },
};
const NOCTURNAL = new Set(['elephant', 'asianElephant', 'lion', 'wolf', 'fox', 'boar', 'tiger', 'stag', 'elk', 'doe', 'moose']);
// who keeps to the tree at the left: [kind, how far from the trunk (in window heights), what sets it apart]
const COMPANY = {
  savanna: [['giraffe', 0.22]],
  forest: [['doe', 0.24, { flip: 1, size: 0.9 }], ['fawn', 0.38, { size: 0.9 }]],
  alpine: [['rabbit', 0.33, { flip: 1, size: 1.1 }]],
  blossom: [['crane', 0.27, { flip: 1 }], ['craneFeed', 0.42]],
  jungle: [['peacock', 0.36, { flip: 1 }]],
};
const PACE = { giraffe: 0.5, elephant: 0.42, asianElephant: 0.42, rhino: 0.45, bear: 0.5 };   // body heights a second; the rest are quicker
// how far each neck bends in radians, down and up, before the outline would fold
const BEND = { giraffe: [-1.1, 0.35], elephant: [-0.3, 0.3], asianElephant: [-0.3, 0.3], rhino: [-0.26, 0.1], zebra: [-0.12, 0.66], oryx: [-0.55, 0.4], kudu: [-1.1, 0.35], ostrich: [-1.65, 0.4], stag: [-1.2, 0.2], elk: [-0.7, 0.35], moose: [-0.75, 0.3], roe: [-1.5, 0.35], doe: [-1.0, 0.3], fawn: [-1.1, 0.25], fox: [-0.8, 0.35], bear: [-0.4, 0.1], boar: [-0.45, 0.25], rabbit: [-0.5, 0.15], wolf: [-0.75, 0.34], ibex: [-0.65, 0.12], chamois: [-1.15, 0.35], lynx: [-0.75, 0.35], lion: [-0.42, 0.28], leopard: [-0.7, 0.35], tiger: [-0.5, 0.25], crane: [-1.1, 0.35], craneFeed: [-0.12, 0.2], peacock: [-1.1, 0.35] };
// how far a tail swings, and how low each settles to rest
const SWISH = { lion: 0.3, leopard: 0.32, tiger: 0.16, fox: 0.34, wolf: 0.3, elephant: 0.14, asianElephant: 0.14, giraffe: 0.1, zebra: 0.07, oryx: 0.1, kudu: 0.06, boar: 0.12 };
const REST = { lion: 225, leopard: 235, tiger: 210, lynx: 210, fox: 200, wolf: 200, bear: 190, rabbit: 130, boar: 130 };
const CATS = new Set(['lion', 'leopard', 'tiger', 'lynx']), HUNTERS = new Set(['lion', 'leopard', 'tiger', 'lynx', 'fox', 'wolf']), TRUNKS = new Set(['elephant', 'asianElephant']), BIRDS = new Set(['ostrich', 'crane', 'craneFeed', 'peacock']);
const NOSES = new Set(['bear', 'boar', 'fox', 'wolf']);   // who follow their noses along the ground
const KNEEL = new Set(['stag', 'elk', 'moose', 'kudu', 'roe', 'doe', 'fawn', 'ibex', 'chamois', 'oryx']);   // who dip at the shoulder to reach the grass
const HIGH = new Set(['stag', 'elk', 'moose', 'ibex']);   // whose heads do not reach the ground: they browse less
const VOICE = { craneFeed: 'crane', asianElephant: 'elephant' };   // each calls by its own name (sound.js), these by another's
const LEAPERS = new Set(['oryx', 'kudu', 'stag', 'elk', 'roe', 'doe', 'fawn', 'ibex', 'chamois', 'rabbit', 'zebra', 'fox']);

// rare sightings: about one tab in twelve has one soon after it opens, and one left open sees another every few minutes.
// In each land a pale animal that comes along the bank, stops to look at you and goes: [kind, how tall]; and in the sky a
// shower of shooting stars, the northern lights, a balloon or a rainbow. A ting (sound.js) tells of each.
const PALE = { savanna: [['lion', 0.135]], forest: [['stag', 0.2]], alpine: [['leopard', 0.115]], blossom: [['fox', 0.105]], jungle: [['tiger', 0.13], ['peacock', 0.125]] };
const SIGHTINGS = {
  beast: () => true,
  meteors: (e, night, X) => night && X.clouds < 7 && !X.fog,
  aurora: (e, night, X) => night && X.clouds < 7 && !X.fog && (e.land === 'alpine' || e.land === 'forest'),
  balloon: (e, night, X) => !night && X.clouds < 8 && !X.rain && !X.snow && !X.dust && X.fog < 0.5,
  rainbow: (e, night, X) => !night && e.look.time !== 'dusk' && !X.snow && !X.dust && X.fog < 0.3 && e.look.wx !== 'storm',
};

export class Silhouettes {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean, group?: string, seed?: number}} opts group: who is on the crest first */
  constructor(canvas, { interactive = true, group, seed } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.6e6; this.slow = 0; this.flashV = 0; this.bolt = null;
    this.seed = seed ?? (Date.now() & 0xffff) + 101; this.r = rngOf(this.seed); this.first = group;
    this.resters = null; this.leaving = null; this.company = []; this.herds = []; this.flocks = []; this.bats = []; this.soarers = []; this.motes = []; this.fall = [];
    this.puffs = []; this.rare = null; this.nextRare = Math.random() < 1 / 12 ? 4 + Math.random() * 6 : 200 + Math.random() * 260; this.hush = 2; this.nextFlock = 3; this.nextHerd = 12 + this.r() * 10; this.restFor = 80 + this.r() * 60;
    this.onDown = e => { if (!e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details')) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    if (interactive) addEventListener('pointerdown', this.onDown, { passive: true });
    document.addEventListener('visibilitychange', this.onVis);
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight);
    const dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k), old = this.W;
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h; this.k = k;
    this.heroX = w * 0.775;   // the crest: right of the search box, under the sun
    if (old && old !== w && this.known) { this.herds = []; this.leaving = null; this.resters = null; this.company = []; }   // everyone finds their place again
    if (this.known) this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, this.look.south].join();
    const before = key(), u0 = this.look.u, known = this.known, wx0 = this.look.wx;
    Object.assign(this.look, look); this.known = true;
    if (!known || key() !== before) this.build();
    else if (Math.abs((this.look.u ?? 0.5) - (u0 ?? 0.5)) > 0.002) this.paint();
    if (known && wx0 !== this.look.wx) this.turn(WX[wx0]);
    if (!this.raf) this.render();
  }

  // the weather turns: they look up at the first of it, or shake themselves dry when it stops
  turn(before = {}) {
    const X = this.pal.X, was = before.rain || before.snow;
    for (const c of this.everyone()) if (c.st === 'stand' && !(c.wait > 0)) this.act(c, was && !X.rain && !X.snow ? 'shake' : 'look', was ? 1 : 1.6 + this.r());
  }

  /* ---------- the picture ---------- */

  build() {
    const { time, season, wx } = this.look, C = paletteOf(season, time), X = WX[wx] || WX.clear, night = time === 'night', r = rngOf(this.seed + 3), W = this.W, H = this.H, land = LAND_OF[season] || 'savanna';
    const grade = c => (X.grey ? mixHex(c, night ? mixHex(X.grey, '#0b1420', 0.72) : time === 'dusk' ? mixHex(X.grey, C.ink, 0.35) : X.grey, X.k) : c);
    const sky = C.sky.map(grade), ink = X.grey ? mixHex(C.ink, X.grey, X.k * (night ? 0.1 : 0.25)) : C.ink;
    this.pal = { X, night, sky, hills: C.hills.map(grade), ink, sun: C.sun, leaf: grade(C.leaf), cloud: mixHex(sky[1], night ? sky[2] : mixHex(sky[2], '#ffffff', 0.35), night ? 0.35 : 0.6) };
    this.pal.herd = mixHex(this.pal.hills[2], ink, 0.62);
    if (land !== this.land) { this.land = land; this.resters = null; this.leaving = null; this.herds = []; this.company = []; }
    this.snowy = season === 'winter' || wx === 'snow';
    this.waves = [0, 1, 2].map(j => [(1 + r()) * (j + 1) * TAU / W, r() * TAU, 0.5 / (j + 1)]);
    const x = W * (W / H > 1.2 ? 0.075 : 0.06);
    this.tree = { x, base: this.groundY(x) + H * 0.012, height: H * 0.37 };
    if (!this.resters || !this.groupFits(this.resters.name)) this.settle(this.first && GROUPS[land][this.first] ? this.first : this.pick(), true);
    this.first = null;
    if (!this.company.length) this.company = COMPANY[land].map(([kind, dx, more]) => { const c = this.critter(kind, 'near', x + dx * H, more); c.companion = true; c.home = c.x; return c; }).filter(c => c.x + H * c.h * 0.5 < W * 0.36);
    if (!this.herds.length && r() < 0.85) this.herd(true);
    this.makeClouds(); this.paint();
    this.owl = night ? this.owl || { t: 0, turn: 0, flap: 0, next: 3 } : null;
    this.stars = night && X.clouds < 7 ? Array.from({ length: Math.round(110 * W / H) }, () => ({ x: r() * W, y: r() ** 1.4 * H * 0.52, s: H * (0.0005 + r() ** 3 * 0.0012), ph: r() * TAU, f: 0.5 + r() * 2 })) : [];
    this.bats = time === 'dusk' || (night && X.clouds < 7) ? Array.from({ length: 3 + Math.floor(r() * 3) }, () => ({ x: W * (0.05 + r() * 0.27), y: H * (0.26 + r() * 0.18), ph: r() * TAU, f: 0.3 + r() * 0.4, s: 0.011 + r() * 0.008 })) : [];
    this.soarers = !night && X.clouds < 7 ? [[0.2, 0.25, 0.062], [0.27, 0.17, 0.036]].map(([fx, fy, s]) => ({ cx: W * fx, cy: H * fy, rad: H * (0.03 + r() * 0.02), a: r() * TAU, w: (r() < 0.5 ? -1 : 1) * (0.14 + r() * 0.08), s: H * s })) : [];
    this.glints = Array.from({ length: 34 }, () => ({ u: r(), v: r() * 2 - 1, f: 0.6 + r() * 1.6, ph: r() * TAU }));
    this.motes = []; this.fall = []; this.flies = null; this.rare = null;
    if (!this.raf) this.render();
  }

  // the ground the animals stand on: low on the left, a crest at the right, or among the peaks a shelf of rock
  groundY(x) {
    const H = this.H; let y = H * 0.832;
    if (this.land === 'alpine') { const u = clamp((x / this.W - 0.61) / 0.02, 0, 1); y -= u * u * (3 - 2 * u) * H * 0.078; } else { const c = (x - this.heroX) / (this.W * 0.21); y -= Math.exp(-c * c) * H * 0.072; }
    for (const [f, ph, a] of this.waves) y -= Math.sin(x * f + ph) * a * H * 0.008;
    return y;
  }
  bankY(x) { const H = this.H; let y = H * 0.782; for (const [f, ph, a] of this.waves) y -= Math.sin(x * f * 1.4 + ph + 2) * a * H * 0.011; return y; }
  laneY(lane, x) { return lane === 'near' ? this.groundY(x) + 1 : this.bankY(x) + 1; }

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H, x0 = this.heroX;
    if (time === 'dawn') return [x0 + W * 0.02, H * (0.56 - 0.13 * u), H * 0.145];
    if (time === 'day') return [x0 - W * 0.03 + W * 0.1 * u, H * (0.33 - 0.07 * Math.sin(Math.PI * u)), H * 0.115];
    if (time === 'dusk') return [x0 + W * 0.01, H * (0.42 + 0.14 * u), H * 0.165];
    return [x0 - W * 0.04 + W * 0.11 * u, H * (0.28 - 0.05 * Math.sin(Math.PI * u)), H * 0.095];
  }

  // the still parts: sky, sun or moon, the land; and on a layer of its own the near ground and the tree, in the ink
  paint() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, X = P.X, c = this.back || (this.back = document.createElement('canvas'));
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H * 0.68);
    sky.addColorStop(0, P.sky[0]); sky.addColorStop(0.5, P.sky[1]); sky.addColorStop(1, P.sky[2]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const [sx, sy, R] = this.sunAt(), strength = P.night ? Math.max(0.35, X.sun) : X.sun;
    if (strength > 0.03) {
      const glow = g.createRadialGradient(sx, sy, R * 0.8, sx, sy, R * 4);
      glow.addColorStop(0, rgba(P.sun, (P.night ? 0.2 : 0.42) * strength)); glow.addColorStop(1, rgba(P.sun, 0));
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      for (const [m, a] of [[2.3, 0.05], [1.62, 0.08]]) { g.fillStyle = rgba(P.sun, a * strength); g.beginPath(); g.arc(sx, sy, R * m, 0, TAU); g.fill(); }   // rings of light round it
      g.globalAlpha = strength;
      if (P.night) this.moon(g, sx, sy, R);
      else { const d = g.createLinearGradient(0, sy - R, 0, sy + R); d.addColorStop(0, P.sun); d.addColorStop(1, mixHex(P.sun, P.sky[1], 0.42)); g.fillStyle = d; g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    const scene = { W, H, P, land: this.land, season: this.look.season, seed: this.seed, sun: [sx, sy, R], fog: X.fog, snowy: this.snowy, bank: x => this.bankY(x), ground: x => this.groundY(x), tree: this.tree, ledge: this.land === 'alpine' ? 0.622 : 0 };
    paintLand(g, scene);
    const n = this.grainTile(), grain = P.night ? 0.028 : 0.036;
    g.globalAlpha = grain; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    const top = Math.max(0, Math.floor(H * 0.3)), f = this.front || (this.front = document.createElement('canvas'));
    f.width = Math.round(W * k); f.height = Math.max(1, Math.round((H - top) * k)); this.frontTop = top;
    const h = f.getContext('2d'); h.setTransform(k, 0, 0, k, 0, -top * k);
    this.tree.perch = paintNear(h, scene).perch;
    h.globalCompositeOperation = 'source-atop'; h.globalAlpha = grain; h.fillStyle = h.createPattern(n, 'repeat'); h.fillRect(0, top, W, H - top);
  }

  grainTile() {
    if (this._grain) return this._grain;
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'), img = g.createImageData(160, 160), r = rngOf(17);
    for (let i = 0; i < img.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = r() * 255; }
    g.putImageData(img, 0, 0);
    return (this._grain = c);
  }

  // a large pale moon in its phase, with darker craters on its lit part
  moon(g, x, y, R) {
    const m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south, P = this.pal;
    g.fillStyle = mixHex(P.sun, P.sky[1], 0.82); g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();   // the dark of the moon, faint
    if (m.lit < 0.03) return;
    g.save(); g.beginPath();
    const tx = (1 - 2 * m.lit) * R;   // the terminator: an ellipse across the disc
    if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
    else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
    g.clip();
    g.fillStyle = P.sun; g.fillRect(x - R, y - R, R * 2, R * 2);
    g.fillStyle = mixHex(P.sun, P.sky[1], 0.16);
    const r = rngOf(9);
    for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.78, cr = R * (0.04 + r() ** 2 * 0.14); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, cr, 0, TAU); g.fill(); }
    g.restore();
  }

  makeClouds() {
    const r = rngOf(this.seed + 21), P = this.pal, W = this.W, H = this.H, k = this.k;
    this.clouds = Array.from({ length: Math.round(P.X.clouds * clamp(W / H / 1.6, 0.6, 2)) }, () => {
      const w = H * (0.2 + r() * 0.26), h = H * (0.045 + r() * 0.03), c = document.createElement('canvas');
      c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
      const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
      const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, rgba(P.cloud, P.night ? 0.7 : 0.85)); fade.addColorStop(1, rgba(P.cloud, P.night ? 0.25 : 0.4)); g.fillStyle = fade;
      g.beginPath();   // long rounded bars, stepped over one another like cut paper
      const bar = h / 3.4, n = 3;
      for (let i = 0; i < n; i++) { const len = w * [0.42, 0.72, 0.95][i] * (0.8 + r() * 0.2), x = (w - len) * (0.2 + r() * 0.6); g.roundRect(x, i * bar * 1.06, len, bar * 1.12, bar * 0.56); }
      g.fill();
      return { c, w, h, x: r() * (W + w) - w, y: H * (0.09 + r() * 0.24), v: -(3 + r() * 6) * H / 1000 };
    });
    // drifts of mist that lie over the water
    const m = this.mistSprite || (this.mistSprite = document.createElement('canvas')); m.width = 256; m.height = 32;
    const g = m.getContext('2d'); g.setTransform(1, 0, 0, 0.125, 0, 0); const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128); fade.addColorStop(0, rgba(P.sky[2], 0.5)); fade.addColorStop(1, rgba(P.sky[2], 0)); g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
    this.mists = Array.from({ length: 4 + Math.round(P.X.fog * 8) }, () => ({ x: r() * W, y: H * (0.67 + r() * 0.09), w: H * (0.5 + r() * 0.6), h: H * (0.03 + r() * 0.03), v: (r() < 0.5 ? -1 : 1) * (4 + r() * 6) * H / 1000 }));
  }

  /* ---------- the animals ---------- */

  // one animal: its kind, the lane it walks (the near ground, or the bank behind it) and where
  critter(kind, lane, x, { size = 1, flip = 0, ...more } = {}) {
    const r = this.r;
    return { kind, lane, x, dir: flip ? 1 : -1, flip, h: (lane === 'near' ? SIZE[kind] : 0.1 * (TALL[kind] / 310) ** 0.7) * size, ph: r() * TAU, walk: 0, st: 'stand', face: flip ? 1 : -1, neck: 0, head: 0, trunk: 0, tail: 0, ear: 0, flap: 0, front: 0, rear: 0, fan: 0, shake: 0, snow: 0, run: 0, hop: 0, hv: 0, hx: 0, breath: r() * 3, flick: r() * 4, now: null, next: 0.3 + r() * 2.5, ...more };
  }

  groupFits(name) { return !!GROUPS[this.land][name]?.[0].includes(this.look.time); }
  pick() { const ok = Object.keys(GROUPS[this.land]).filter(k => this.groupFits(k) && k !== this.resters?.name); return ok[Math.floor(this.r() * ok.length)]; }

  // a group takes the crest: already there (when the tab opens), or walking in from the right
  settle(name, already) {
    const [, ...list] = GROUPS[this.land][name], members = list.map(([kind, dx, more]) => this.critter(kind, 'near', this.heroX + dx * this.H, more));
    for (const m of members) {
      if (this.W > this.H) m.x = Math.min(m.x, this.W - this.half(m) * 1.06);   // whole, inside the window
      m.home = m.x;
      if (!already) { m.x += this.W - this.heroX + this.H * 0.35; m.st = 'arrive'; m.dir = -1; }
      else if (m.kind === 'wolf' && this.look.time === 'night') this.act(m, 'call', 5);
    }
    this.resters = { name, members }; this.restFor = 80 + this.r() * 70;
  }

  // a herd filing along the bank behind; `midway` when it is already part way over
  herd(midway) {
    const r = this.r, W = this.W, H = this.H, ok = Object.keys(HERDS[this.land]).filter(k => this.look.time !== 'night' || NOCTURNAL.has(k)), kind = ok[Math.floor(r() * ok.length)];
    if (!kind) return;
    const dir = r() < 0.5 ? -1 : 1, n = Math.max(1, HERDS[this.land][kind] - (r() * 2 | 0));
    let x = midway ? W * (dir < 0 ? 0.36 : 0.58) : dir < 0 ? W + H * 0.1 : -H * 0.1;
    this.herds.push({ dir, members: Array.from({ length: n }, (_, i) => {
      const who = kind === 'stag' && i ? 'doe' : kind === 'lion' && i ? 'leopard' : kind, m = this.critter(who, 'bank', x, { size: n > 2 && i === n - 1 ? 0.62 : 0.88 + r() * 0.2, st: 'walk' });
      m.dir = dir; m.walk = 1;
      const [a, b] = reach(who); x -= dir * H * m.h * (b - a) * (1.05 + r() * 0.35);
      return m;
    }) });
  }

  everyone() { return [...this.company, ...(this.leaving?.members || []), ...(this.resters?.members || []), ...this.herds.flatMap(h => h.members), ...(this.rare?.c ? [this.rare.c] : [])]; }

  poke(x, y) {
    const inside = c => c.box && x > c.box[0] && x < c.box[2] && y > c.box[1] && y < c.box[3] + 6, all = this.everyone();
    const hit = all.filter(c => c.lane === 'near' && inside(c)).pop() || all.filter(c => c.lane === 'bank' && inside(c)).pop();
    if (hit) { this.answer(hit); return; }
    if (this.owl && this.tree.perch) { const [px, py] = this.tree.perch; if (Math.hypot(x - px, y - py + this.H * 0.03) < this.H * 0.05) { this.owl.flap = 1; this.owl.turn = 1; this.cue?.('hoot', px / this.W); return; } }
    if (y > this.H * 0.45) this.flock(x, this.groundY(x), true);
  }

  // an animal answers a click with its own voice and gesture; its kind take fright and bound off, the others look round
  answer(c) {
    this.act(c, c.kind === 'peacock' ? 'display' : 'call', c.kind === 'wolf' ? 4 : 2.4, true);
    for (const o of this.everyone()) {
      const d = Math.abs(o.x - c.x); if (o.lane !== c.lane || d > this.H * 0.5) continue;
      if (LEAPERS.has(o.kind) && o.kind !== 'fox') this.fright(o, o === c ? 1 : 0.8, o === c); else if (o !== c && o.st === 'stand') { o.dir = Math.sign(c.x - o.x) || o.dir; this.act(o, 'look', 3); }
    }
  }

  // a fright: a leap and a short run; one on the crest or by the tree comes back afterwards
  fright(c, k = 1, clicked = false) {
    const r = this.r, H = this.H;
    if (c.wait > 0) return;
    if (!c.hop) c.hv = -H * (c.lane === 'near' ? 0.42 : 0.24) * Math.sqrt(c.h / 0.2) * k;
    if (c.st === 'stand' && c.home != null) { c.to = this.within(c, c.home + (r() < 0.5 ? -1 : 1) * H * (0.07 + r() * 0.06)); c.st = 'stroll'; c.dir = Math.sign(c.to - c.x) || c.dir; }
    c.now = null; c.run = 1.6 + r();
    if (clicked && c.lane === 'near' && c.kind !== 'rabbit') this.cue?.('hooves', c.x / this.W, 0.6);
  }

  // how far an animal reaches from its middle
  half(c) { const [a, b] = reach(c.kind); return Math.max(-a, b) * this.H * c.h; }

  // keep a stroll clear of its neighbours, on the window, clear of the middle, and among the peaks on the shelf of rock
  within(c, x) {
    const size = k => this.half(k);
    for (const o of [...this.company, ...(this.resters?.members || [])]) if (o !== c && !(o.wait > 0) && !!o.companion === !!c.companion) {
      const gap = Math.min((size(c) + size(o)) * 0.92, Math.abs(c.home - o.home)), at = o.st === 'stroll' ? o.to : o.st === 'arrive' ? o.home : o.x;
      x = c.home < o.home ? Math.min(x, at - gap) : Math.max(x, at + gap);
    }
    const W = this.W, pad = this.H * c.h * 0.45;
    return c.companion ? clamp(x, Math.min(pad, W * 0.1), Math.max(W * 0.12, W * 0.36 - pad)) : clamp(x, W * (this.land === 'alpine' ? 0.63 : 0.6) + pad * 0.7, Math.max(W * 0.7, W - size(c) * 1.06));
  }

  /** set an animal doing something: graze, look, sniff, call, shake, rest, stretch, pounce, trunk, display, dance, huddle or brace */
  act(c, k, d, loud) {
    if (c.st === 'stroll') { c.st = 'stand'; c.run = 0; }
    c.now = c.st === 'stand' ? { k, t: 0, d, v: this.r() } : null; c.next = 0;
    if (k === 'call' || k === 'display') { this.hush = 5 + this.r() * 7; if (loud && !(this.t - c.spoke < 1.2)) { c.spoke = this.t; this.cue?.(VOICE[c.kind] || c.kind, c.x / this.W, c.lane === 'near' ? 1 : 0.6); } }   // heard only when clicked
  }

  // what it does next, by its kind, the weather and the hour: [what, how long, how likely]
  choose(c) {
    const r = this.r, { wx, season, time } = this.look, X = this.pal.X, night = time === 'night', k = c.kind, near = c.lane === 'near';
    const cat = CATS.has(k), hunter = HUNTERS.has(k), eats = !hunter && k !== 'bear', wet = !!X.rain, hot = !night && !wet && !X.snow && (wx === 'haze' || season === 'hot' || (season === 'summer' && time === 'day'));
    const list = [['look', 2 + r() * 2.5, 3], ['graze', 4 + r() * 5, eats ? (HIGH.has(k) ? 2.5 : 6) : 0], ['sniff', 2.5 + r() * 2, NOSES.has(k) ? 4 : 1], ['step', 0, near ? 3.5 : 0], ['shake', 0.9, 0.5],
      ['call', k === 'wolf' ? 4.2 : 2.2, this.hush > 0 ? 0 : near ? 2.5 : 1], ['rest', 7 + r() * 7, REST[k] ? (night ? 3 : 1.6) : 0], ['stretch', 2.6, hunter ? 1.2 : 0],
      ['pounce', 3, (k === 'fox' ? 3 : k === 'lynx' || k === 'leopard' ? 1 : 0) * (near ? 1 : 0)], ['trunk', 3.4, TRUNKS.has(k) ? 4 : 0], ['display', 9, k === 'peacock' ? 1.2 : 0], ['dance', 4, k === 'crane' ? 1.5 : 0], ['frolic', 0, near && (k === 'fawn' || (k === 'rabbit') || c.h < SIZE[k] * 0.7) ? 3 : 0]];
    const more = {
      rain: { shake: 7, huddle: 5, graze: 0.4, rest: 0.5, step: 0.5, frolic: 0.3, stretch: 0, display: 9, trunk: 1.8, dance: 2 }, storm: { huddle: 9, look: 1.6, shake: 6, graze: 0.1, rest: 0.3, step: 0.4, frolic: 0, stretch: 0, display: 2, trunk: 0.6 },
      snow: { shake: 7, huddle: 2, graze: 0.8, pounce: 3, frolic: 1.5, sniff: 1.6, step: 0.8 }, dust: { brace: 9, look: 0.6, graze: 0.2, shake: 4, rest: 0.4, step: 0.25, call: 0.6, display: 0, frolic: 0, trunk: 0.5 },
      fog: { look: 3, call: 2, graze: 0.6, step: 0.6 }, haze: { rest: 3 },
    }[wx] || {};
    for (const o of list) o[2] *= more[o[0]] ?? 1;
    if (more.huddle) list.push(['huddle', 5 + r() * 4, more.huddle]);
    if (more.brace) list.push(['brace', 5 + r() * 5, more.brace]);
    if (hot) for (const o of list) if (o[0] === 'rest') o[2] *= 2; else if (o[0] === 'frolic') o[2] *= 0.6;
    if (c.now0) for (const o of list) if (o[0] === c.now0 && o[0] !== 'graze') o[2] *= 0.25;   // rarely the same thing twice
    let n = r() * list.reduce((a, o) => a + o[2], 0), pick = list[0];
    for (const o of list) if ((n -= o[2]) < 0) { pick = o; break; }
    c.now0 = pick[0];
    if (pick[0] === 'step' || pick[0] === 'frolic') {
      const shelter = c.companion && wet ? lerp(this.tree.x, c.home, 0.6) : c.home, far = this.H * (0.03 + r() * 0.06);   // in the rain, in under the tree
      c.to = this.within(c, Math.abs(c.x - shelter) > this.H * 0.04 ? shelter + (r() - 0.5) * far : shelter + far * (r() < 0.5 ? -1 : 1));
      if (Math.abs(c.to - c.x) < this.H * 0.008) { this.act(c, 'look', 2); return; }
      c.st = 'stroll'; c.dir = Math.sign(c.to - c.x); c.now = null; if (pick[0] === 'frolic') { c.run = 1.2 + r(); c.again = 1 + (r() * 3 | 0); }
      return;
    }
    if (pick[0] === 'brace') c.dir = -1;   // its back to the wind
    this.act(c, pick[0], pick[1]);
  }

  puff(x, y, n, { col, vx = 0, vy = 0, spread = 1, rad = 1, life = 1, fall = 0, grow = 0 }) {
    const r = this.r, s = this.H / 1000;
    for (let i = 0; i < n && this.puffs.length < 260; i++) this.puffs.push({ x: x + (r() - 0.5) * 6 * spread * s, y: y + (r() - 0.5) * 6 * spread * s, vx: (vx + (r() - 0.5) * 60 * spread) * s, vy: (vy + (r() - 0.5) * 60 * spread) * s, rad: rad * (0.6 + r() * 0.8) * s, life: life * (0.6 + r() * 0.6), age: 0, fall: fall * s, grow: grow * s, col });
  }

  /** a rare sighting: one by name (beast, meteors, aurora, balloon or rainbow), or whichever suits the land, hour and weather; `now` brings it on at once */
  sight(name, now) {
    const R = Math.random, W = this.W, H = this.H, X = this.pal.X, ok = Object.keys(SIGHTINGS).filter(k => SIGHTINGS[k](this, this.pal.night, X)), fresh = ok.filter(k => k !== this.lastRare);
    if (fresh.includes('beast')) fresh.push('beast');   // the animals a little oftener than the sky
    const k = ok.includes(name) ? name : (fresh.length ? fresh : ok)[Math.floor(R() * (fresh.length || ok.length))];
    if (k === 'beast' && this.herds.length) { if (!now) { this.awaited = k; this.nextRare = 2; this.nextHerd = Math.max(this.nextHerd, 30); return; } this.herds = []; }   // the bank to itself
    this.awaited = null; this.lastRare = k; this.nextRare = 200 + R() * 260;
    const s = (this.rare = { k, t: 0, told: false, d: { meteors: 9, aurora: 26, rainbow: 24, balloon: 80, beast: 1e9 }[k] });
    if (k === 'meteors') s.stars = Array.from({ length: 11 }, (_, i) => ({ at: i * 0.6 + R() * 0.5, x: W * (0.12 + R() * 0.8), y: H * (0.03 + R() * 0.2), len: H * (0.12 + R() * 0.12), v: H * (0.55 + R() * 0.3) }));
    if (k === 'balloon') Object.assign(s, { x: now ? W * 0.1 : -H * 0.08, y: H * (0.15 + R() * 0.05), hue: [this.pal.leaf, this.pal.sun] });
    if (k === 'beast') {
      const [kind, h] = PALE[this.land][Math.floor(R() * PALE[this.land].length)], dir = R() < 0.6 ? 1 : -1, c = this.critter(kind, 'bank', dir > 0 ? (now ? W * 0.2 : -H * 0.2) : now ? W * 0.68 : W + H * 0.2, { st: 'walk', rare: true });
      c.h = h; c.dir = c.face = dir; c.walk = 1; s.c = c; this.nextHerd = Math.max(this.nextHerd, 45);
    }
  }

  // the sighting goes on: the ting as it comes into the open, a stop to look about, and away
  sighting(dt) {
    const s = this.rare, W = this.W, H = this.H, c = s.c, R = Math.random; s.t += dt;
    const x = c ? c.x : s.k === 'balloon' ? (s.x += W / 70 * dt) : s.k === 'meteors' ? s.stars[0].x : W * 0.5;
    const seen = c ? x > W * 0.24 && x < W * 0.66 : s.k === 'balloon' ? x > H * 0.04 : s.t > (s.k === 'meteors' ? s.stars[0].at : 1.2);
    if (seen && !s.told) { s.told = true; this.cue?.('ting', x / W); if (c) this.puff(c.x, this.bankY(c.x) - H * c.h * 0.6, 16, { col: '#fff3c4', vy: -30, spread: 6, rad: 1.7, life: 1.6 }); }
    if (c) {
      if (!s.stop && (x - W * 0.47) * c.dir > 0) { s.stop = 7; s.way = c.dir; c.st = 'stand'; this.act(c, c.kind === 'peacock' ? 'display' : 'look', 7); }
      else if (s.stop > 0 && (s.stop -= dt) <= 0) { s.stop = -1; c.now = null; c.st = 'walk'; c.dir = s.way; }
      if (R() < dt * 9) this.puff(c.x + (R() - 0.5) * H * c.h, this.bankY(c.x) - H * c.h * R(), 1, { col: '#fff3c4', vy: -14, spread: 0.6, rad: 1.4, life: 1.5 });
      if (x < -H * 0.3 || x > W + H * 0.3) this.rare = null;
    } else if (s.t > s.d || (s.k === 'balloon' && x > W + H * 0.1)) this.rare = null;
  }

  // what is rare in the sky
  drawSighting(g) {
    const s = this.rare, W = this.W, H = this.H, P = this.pal, t = s.t, on = clamp(t / 3, 0, 1) * clamp((s.d - t) / 4, 0, 1);
    g.save();
    if (s.k === 'meteors') {
      g.lineCap = 'round';
      for (const m of s.stars) {
        const u = (t - m.at) / 0.9; if (u < 0 || u > 1) continue;
        const x = m.x - u * m.v * 0.8, y = m.y + u * m.v * 0.36, tx = x + m.len * 0.91, ty = y - m.len * 0.41, f = g.createLinearGradient(x, y, tx, ty);
        f.addColorStop(0, `rgba(255,250,225,${Math.sin(u * Math.PI)})`); f.addColorStop(1, 'rgba(255,250,225,0)');
        g.strokeStyle = f; g.lineWidth = H * 0.0028; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke();
      }
    } else if (s.k === 'aurora') {
      // curtains of light: thin upright rays side by side along a slow wave, each its own height and brightness
      const ray = this.raySprite || (this.raySprite = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const q = c.getContext('2d'), f = q.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, 'rgba(150,90,255,0)'); f.addColorStop(0.35, 'rgba(130,110,250,0.35)'); f.addColorStop(0.72, 'rgba(70,235,180,0.75)'); f.addColorStop(0.9, 'rgba(150,255,190,1)'); f.addColorStop(1, 'rgba(120,255,190,0)'); q.fillStyle = f; q.fillRect(0, 0, 4, 128); return c; })());
      const [mx, my, mr] = this.sunAt(), n = 150, w = W / n; g.globalCompositeOperation = 'lighter';
      for (const [k, y0, a] of [[0, 0.33, 0.34], [1, 0.25, 0.22]]) for (let i = 0; i < n; i++) {
        const u = i / n, x = u * W, fold = Math.sin(u * 9 + t * 0.22 + k * 2.4) + 0.5 * Math.sin(u * 21 - t * 0.31 + k), y = H * (y0 + fold * 0.022);
        const flick = 0.5 + 0.28 * Math.sin(u * 63 + t * 0.9 + k * 5) + 0.22 * Math.sin(u * 141 - t * 1.3), tall = H * (0.13 + 0.09 * flick + 0.03 * Math.sin(u * 13 + t * 0.4)), sweep = 0.35 + 0.65 * Math.sin(u * 5 - t * 0.17 + k * 2) ** 2;
        g.globalAlpha = on * a * (0.35 + 0.65 * flick) * sweep * clamp((Math.hypot(x - mx, y - tall / 2 - my) / mr - 1.2) / 1.6, 0, 1);
        g.drawImage(ray, x, y - tall, w + 0.6, tall);
      }
    } else if (s.k === 'rainbow') {
      const x = W * 0.4, y = H * 0.76, R = H * 0.56, w = H * 0.08, f = g.createRadialGradient(x, y, R - w, x, y, R);
      ['154,92,196', '91,107,209', '74,159,224', '105,192,111', '247,220,92', '245,155,66', '232,80,91'].forEach((c, i) => f.addColorStop(0.12 + i * 0.127, `rgba(${c},${0.42 * on})`)); f.addColorStop(0, 'rgba(154,92,196,0)'); f.addColorStop(1, 'rgba(232,80,91,0)');
      g.beginPath(); g.rect(0, 0, W, H * 0.715); g.clip(); g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.arc(x, y, R - w / 2, Math.PI, TAU); g.stroke();
    } else if (s.k === 'balloon') {
      const r = H * 0.036, y = s.y + Math.sin(t * 0.5) * H * 0.006, ink = P.ink; g.translate(s.x, y); g.rotate(Math.sin(t * 0.7) * 0.03);
      const skin = w => { g.beginPath(); g.moveTo(-w * 0.28, r * 1.35); g.bezierCurveTo(-w * 0.5, r * 0.8, -w, r * 0.5, -w, -r * 0.1); g.bezierCurveTo(-w, -r * 1.3, w, -r * 1.3, w, -r * 0.1); g.bezierCurveTo(w, r * 0.5, w * 0.5, r * 0.8, w * 0.28, r * 1.35); g.closePath(); g.fill(); };
      for (const [k, col] of [[1, ink], [0.68, mixHex(P.sun, ink, 0.12)], [0.34, ink]]) { g.fillStyle = col; skin(r * k); }
      const burn = Math.sin(t * 1.1) > 0.55; if (burn) { g.fillStyle = '#ffd27a'; g.beginPath(); ellipse(g, 0, r * 1.5, r * 0.07, r * 0.16); g.fill(); }
      g.strokeStyle = ink; g.lineWidth = Math.max(0.7, r * 0.035); g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * r * 0.26, r * 1.35); g.lineTo(d * r * 0.16, r * 1.85); } g.stroke();
      g.fillStyle = ink; g.beginPath(); g.roundRect(-r * 0.19, r * 1.82, r * 0.38, r * 0.28, r * 0.06); g.fill();
    }
    g.restore();
  }

  /** birds: a flock crossing high up, or (startled) rising from the grass and away */
  flock(x, y, startled) {
    const r = this.r, W = this.W, H = this.H, dir = startled ? (r() < 0.5 ? -1 : 1) : x < W / 2 ? 1 : -1, n = startled ? 6 + (r() * 5 | 0) : 5 + (r() * 4 | 0);
    const kind = startled || this.land === 'savanna' || this.land === 'jungle' ? 'bird' : this.land === 'blossom' ? 'craneFly' : 'swanFly';
    const birds = Array.from({ length: n }, (_, i) => {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      return startled ? { x: x + (r() - 0.5) * H * 0.08, y: y - r() * H * 0.02, vx: dir * (60 + r() * 60) * H / 1000, vy: -(90 + r() * 70) * H / 1000, ph: r() * TAU, s: (5 + r() * 3) * H / 1000 }
        : { x: x - dir * row * H * 0.042, y: y + side * row * H * 0.02 + (r() - 0.5) * H * 0.008, vx: dir * 48 * H / 1000, vy: (r() - 0.5) * 3 * H / 1000, ph: r() * TAU, s: (kind === 'bird' ? 6 + r() * 2 : 22 + r() * 4) * H / 1000 };
    });
    this.flocks.push({ birds, kind, dir, age: 0 });
    if (startled) this.cue?.('flutter', x / W);
  }

  thunder() {
    this.flashV = 1; const W = this.W, H = this.H, r = this.r, pts = [[W * (0.15 + r() * 0.4), 0]];
    for (let i = 1; i < 9; i++) pts.push([pts[i - 1][0] + (r() - 0.5) * W * 0.04, i * H * 0.065]);
    this.bolt = { pts, until: this.t + 0.25 };
    for (const c of this.everyone()) {   // everyone starts: some bolt, some crouch, an elephant spreads its ears and trumpets
      if (c.wait > 0) continue;
      if (LEAPERS.has(c.kind)) this.fright(c, 0.8);
      else if (c.st !== 'stand') c.run = 2 + r();
      else if (TRUNKS.has(c.kind) && this.hush < 4) this.act(c, 'call', 2.4); else this.act(c, HUNTERS.has(c.kind) ? 'cower' : 'look', 2.5);
    }
  }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X, { season } = this.look;
    this.flashV *= Math.exp(-dt * 5);
    if (this.bolt && t > this.bolt.until) this.bolt = null;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x + c.w < 0) c.x = W; }
    for (const m of this.mists) { m.x += m.v * dt; if (m.x > W + m.w / 2) m.x = -m.w / 2; else if (m.x < -m.w / 2) m.x = W + m.w / 2; }
    if (!P.night && X.clouds < 8 && (this.nextFlock -= dt) <= 0) { this.nextFlock = 16 + r() * 22; this.flock(r() < 0.5 ? -H * 0.1 : W + H * 0.1, H * (0.12 + r() * 0.16), false); }
    for (const f of this.flocks) { f.age += dt; for (const b of f.birds) { b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * (f.kind === 'bird' ? 10 : 4.5); if (b.vy < 0) b.vy *= Math.exp(-dt * 0.4); } }
    this.flocks = this.flocks.filter(f => f.age < 60 && f.birds.some(b => b.x > -H * 0.4 && b.x < W + H * 0.4 && b.y > -60));

    // the crest's group rests a while, then gets up and walks off, and another comes
    const R = this.resters;
    if (R && !this.leaving && (this.restFor -= dt) <= 0 && R.members.every(m => m.st !== 'arrive')) {
      for (const m of R.members) { m.st = 'leave'; m.dir = 1; m.now = null; }
      const next = this.pick(); this.leaving = R; this.settle(next, false);
      for (const m of this.resters.members) m.wait = 9;   // the way is clear before they come
    }
    if (this.leaving && this.leaving.members.every(m => m.x > W + H * 0.3)) this.leaving = null;
    if ((this.nextHerd -= dt) <= 0) { this.nextHerd = 9 + r() * 14; if (this.herds.length < 1) this.herd(false); }
    this.herds = this.herds.filter(h => h.members.some(m => (m.dir > 0 ? m.x < W + H * 0.3 : m.x > -H * 0.3)));
    for (const h of this.herds) {   // a herd stops now and then to graze and look about, then files on
      const lead = h.members[0], tail = h.members[h.members.length - 1], mid = Math.min(lead.x, tail.x) > W * 0.3 && Math.max(lead.x, tail.x) < W * 0.68;   // in the open, not behind the tree or the crest
      if ((h.turn = (h.turn ?? 1 + r() * 4) - dt) <= 0 && (h.halt || (mid && !X.rain && !X.dust))) {
        h.halt = !h.halt; h.turn = h.halt ? 8 + r() * 8 : 60;
        for (const m of h.members) { m.st = h.halt ? 'stand' : 'walk'; m.now = null; m.next = r() * 1.5; m.dir = h.dir; }
      }
    }
    this.hush -= dt;
    if (this.rare) this.sighting(dt); else if ((this.nextRare -= dt) <= 0) this.sight(this.awaited);
    for (const c of this.everyone()) this.live(c, dt);
    for (const f of this.puffs) { f.age += dt; f.vy += f.fall * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rad += f.grow * dt; }
    this.puffs = this.puffs.filter(f => f.age < f.life);

    if (this.owl) {
      const o = this.owl; o.t += dt; o.flap *= Math.exp(-dt * 2.5); o.turn *= Math.exp(-dt * 1.5);
      if ((o.next -= dt) <= 0) { o.next = 3 + r() * 6; o.turn = (r() - 0.5) * 2; }
    }
    for (const b of this.bats) b.ph += dt * b.f;
    for (const v of this.soarers) v.a += v.w * dt;

    // what falls: rain, snow, dust, the season's blossom or leaves, fireflies on warm nights
    const want = X.rain ? Math.round(150 * X.rain * W / 1440) : X.snow ? Math.round(190 * W / 1440) : X.dust ? 90 : 0;
    if (this.motes.length < want) for (let i = this.motes.length; i < want; i++) this.motes.push(this.mote(true));
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) {
      m.y += m.vy * dt; m.x += (m.vx + (X.snow ? Math.sin(t * m.f + m.ph) * 10 * H / 1000 : 0)) * dt;
      if (m.y > H + 10 || m.x < -20 || m.x > W + 60) Object.assign(m, this.mote(false));
    }
    const petals = FALLING[season], T = this.tree, many = season === 'sakura' ? 46 : season === 'autumn' || season === 'plum' ? 30 : 14;
    if (petals && !X.rain && !X.snow && this.fall.length < many) for (let i = this.fall.length ? 1 : many * 0.7; i > 0; i--) if (i > 1 || r() < dt * many / 9) {
      const early = i > 1 ? r() : 0;   // some are already on their way when the tab opens
      this.fall.push({ x: T.x + (r() * 1.3 - 0.4) * T.height + early * W * 0.35 * r(), y: T.base - T.height * (0.55 + r() * 0.45) + early * T.height * 0.8, vx: (14 + r() * 26) * H / 1000, vy: (13 + r() * 14) * H / 1000, ph: r() * TAU, spin: 1 + r() * 2.5, s: 0.7 + r() * 0.8, col: petals[Math.floor(r() * petals.length)] });
    }
    for (const f of this.fall) { f.x += (f.vx + Math.sin(t * 1.4 + f.ph) * 16 * H / 1000) * dt; f.y += f.vy * dt; f.ph += dt * f.spin; }
    this.fall = this.fall.filter(f => f.y < this.groundY(f.x) + 4 && f.x < W + 10);
    const warm = P.night && ['summer', 'monsoon', 'postmonsoon', 'hot', 'spring', 'sakura'].includes(season) && !X.rain && !X.snow;
    if (warm && !this.flies) this.flies = Array.from({ length: 22 }, () => ({ x: r() * W, y: H * (0.65 + r() * 0.25), ph: r() * TAU, vx: 0, vy: 0 }));
    if (this.flies) for (const f of this.flies) { f.vx += (r() - 0.5) * 30 * dt; f.vy += (r() - 0.5) * 30 * dt; f.vx *= 0.97; f.vy *= 0.97; f.x += f.vx * dt; f.y += f.vy * dt; f.ph += dt; if (f.y < H * 0.6) f.vy += 6 * dt; if (f.y > H * 0.9) f.vy -= 6 * dt; }
  }

  // one animal's moment: walking, or at whatever it is doing, its joints easing toward the pose for it
  live(c, dt) {
    const r = this.r, H = this.H, tall = H * c.h, X = this.pal.X, { wx, season } = this.look, near = c.lane === 'near', k = c.kind, [down, up] = BEND[k] || [-0.4, 0.2];
    if (c.hv < 0 || c.hop < 0) { c.hv += H * 1.9 * dt; c.hop += c.hv * dt; c.x += c.hx * dt; if (c.hop >= 0) { c.hop = 0; c.hv = 0; c.hx = 0; if (near && this.snowy) this.puff(c.x, this.groundY(c.x), 8, { col: '#ffffff', vy: -50, spread: 1.6, rad: 1.6, life: 0.6, fall: 260 }); } }
    if (c.wait > 0) { c.wait -= dt; return; }
    c.run = Math.max(0, c.run - dt); c.face = ease(c.face, c.dir, 12, dt);
    let walking = c.st !== 'stand';
    const drive = c.st === 'walk' ? { storm: 1.7, rain: 1.2, snow: 0.75, dust: 0.65, fog: 0.8 }[wx] || 1 : 1, running = c.run > 0 && walking;
    const pace = tall * (PACE[k] || 0.62) * (running ? (LEAPERS.has(k) ? 2.6 : 1.9) : c.st === 'stroll' ? 0.5 : c.st === 'walk' ? 0.8 * drive : 1);
    if (walking) {
      c.x += c.dir * pace * dt;
      if ((running && LEAPERS.has(k) || k === 'rabbit') && !c.hop) c.hv = -H * (near ? 0.2 : 0.12) * Math.sqrt(c.h / 0.2) * (k === 'rabbit' ? 1.5 : 1);   // bounding along
      if ((c.st === 'arrive' && c.x <= c.home) || (c.st === 'stroll' && (c.to - c.x) * c.dir <= 0)) {
        c.st = 'stand'; walking = false; c.next = 0.2 + r();
        if (c.again > 0) { c.again--; c.to = this.within(c, c.home + (c.x > c.home ? -1 : 1) * H * (0.03 + r() * 0.06)); c.dir = Math.sign(c.to - c.x) || 1; c.st = 'stroll'; c.run = 1.2; }   // and round again
      }
    } else if (!c.now && (c.next -= dt) <= 0) this.choose(c);

    // the pose: neck and head, trunk, how low the body is, how the ears and the tail are held
    const a = c.now, cold = this.snowy || season === 'winter' || season === 'plum', p = { neck: 0, head: 0, trunk: Math.sin(this.t * 0.9 + c.breath) * 0.14, front: 0, rear: 0, tail: 0, ear: 0, flap: 0, fan: 0, shake: 0, rate: 3 };
    if (walking) { p.neck = running ? up * 0.5 : X.rain || X.dust ? down * 0.28 : Math.sin(c.ph) * 0.035; p.ear = X.rain || X.dust ? 0.4 : 0; if (X.dust) p.front = 25; }
    else if (a) {
      const t = (a.t += dt), left = a.d - t, on = Math.min(1, t * 2, Math.max(0, left * 2));
      switch (a.k) {
        case 'look': { const side = Math.sin(t * 1.5 + a.v * 6); p.neck = up * (0.55 + 0.45 * side); p.head = side * 0.07; p.rate = 4; break; }
        case 'graze': {
          if (k === 'giraffe') { p.neck = up * 0.3 + Math.sin(t * 1.1) * 0.12; p.head = Math.sin(t * 6) * 0.05; }   // it browses high
          else if (BIRDS.has(k)) { const peck = Math.sin(t * 2.2 + a.v * 6); p.neck = down * (0.72 + 0.28 * peck); p.rate = 9; }
          else { const pause = clamp(Math.sin(t * 0.85 + a.v * 6) * 3 - 1.8, 0, 1); p.neck = down * (0.86 + 0.14 * Math.sin(t * 1.3)) * (1 - 0.75 * pause) + Math.sin(t * 9) * 0.018; p.front = KNEEL.has(k) ? 70 * (1 - pause) : 0;   // a mouthful, then its head up to chew and watch
            if (k === 'zebra') p.neck = -0.05 + Math.sin(t * 5) * 0.05; }
          if (TRUNKS.has(k)) p.trunk = 0.75 + 0.75 * Math.sin(t * 1.7);   // up to the mouth, and down for more
          break;
        }
        case 'sniff': p.neck = down * (0.75 + 0.2 * Math.sin(t * 2.4)); p.head = Math.sin(t * 13) * 0.025; p.front = 45; p.tail = 0.1; break;
        case 'call': {
          const swell = on; p.rate = 5;
          if (k === 'wolf') { p.neck = 0.34 * swell; p.head = 0.72 * swell; } else { p.neck = up * swell; p.head = 0.1 * swell; }
          if (TRUNKS.has(k)) { p.trunk = 2.1 * swell; p.flap = 0.5 + 0.5 * Math.sin(t * 9); }
          if (CATS.has(k) || k === 'bear') p.shake = Math.sin(t * 40) * 3 * swell;
          break;
        }
        case 'shake': p.neck = down * 0.25; p.shake = Math.sin(t * 46) * 16 * on; p.ear = Math.sin(t * 40) * 0.6; p.tail = Math.sin(t * 30) * 0.12; p.rate = 14;
          if (near && r() < dt * 60) this.puff(c.x + (r() - 0.5) * tall * 0.7, this.groundY(c.x) - tall * (0.5 + r() * 0.35), 2, { col: X.snow || c.snow > 0.2 ? '#ffffff' : X.rain ? '#dfe9ee' : mixHex(this.pal.hills[2], '#ffffff', 0.25), vy: -60, spread: 4, rad: 1.5, life: 0.7, fall: 420 });
          c.snow *= Math.exp(-dt * 5); break;
        case 'rest': { const low = REST[k] || 80; p.front = low; p.rear = low; p.neck = Math.sin(t * 0.6) * 0.08; p.rate = 2; break; }
        case 'stretch': p.front = 170 * on; p.neck = up * 0.6; p.tail = -0.25; break;
        case 'cower': p.front = 150; p.rear = 110; p.neck = down * 0.35; p.ear = 0.7; p.rate = 9; break;
        case 'pounce':   // down low, a wriggle, and over in an arc with its nose to the ground
          if (t < 1.1) { p.front = 150; p.rear = 60; p.neck = down * 0.2; p.tail = Math.sin(t * 16) * 0.2; p.rate = 6; }
          else { if (!a.up) { a.up = 1; c.hv = -H * 0.42 * Math.sqrt(c.h / 0.15); c.hx = c.dir * H * (Math.abs(c.x + c.dir * H * 0.1 - c.home) < H * 0.16 ? 0.2 : 0); } p.neck = down * (t < 2.5 ? 0.95 : 0.4); p.front = c.hop ? 0 : 80; p.rate = 7; }
          break;
        case 'trunk': p.trunk = 2.1 * on; p.neck = up * 0.5; p.flap = 0.5 + 0.5 * Math.sin(t * 4); p.rate = 4;   // a shower of dust, or in the wet of water
          if (c.tip && t > 0.8 && left > 0.6 && r() < dt * 50) this.puff(c.tip[0], c.tip[1], 2, { col: X.rain ? '#dfe9ee' : this.look.season === 'monsoon' ? '#cfe3dc' : mixHex(this.pal.hills[1], '#ffffff', 0.15), vx: -c.dir * 130, vy: -120, spread: 1.6, rad: 1.8, life: 1.1, fall: 330, grow: 1 });
          break;
        case 'display': p.fan = 1; p.neck = up * 0.4; p.shake = t > 1 ? Math.sin(t * 34) * 3 : 0; p.tail = -1.25; if ((t + a.v) % 3 < dt && near) c.dir = -c.dir; break;   // it spreads its train and turns about
        case 'dance': p.neck = Math.sin(t * 4.2) > 0 ? up : down * 0.5; p.rate = 8; if (!c.hop && Math.sin(t * 4.2) > 0.95) c.hv = -H * 0.26; break;
        case 'huddle': p.neck = down * 0.42; p.front = 45; p.rear = 45; p.ear = 0.6; p.tail = 0.08; p.rate = 2; break;
        case 'brace': p.neck = down * 0.5 + Math.sin(t * 2.3) * 0.04; p.front = 60; p.rear = 20; p.ear = 0.7 + Math.sin(t * 15) * 0.15; p.tail = Math.sin(t * 11) * 0.06; p.rate = 3; break;
      }
      if (left <= 0) { c.now = null; c.next = 0.15 + r() * 0.8; }
    } else p.neck = X.rain ? down * 0.2 : 0;

    // always a little life: the breath, a flick of an ear, a swish of the tail, panting in the heat
    if ((c.flick -= dt) <= 0) c.flick = 1.2 + r() * 3.5;
    if (c.flick < 0.28) p.ear += Math.sin(c.flick * 45) * 0.6;
    if (TRUNKS.has(k) && !p.flap) p.flap = Math.max(0, Math.sin(this.t * (wx === 'haze' || season === 'hot' ? 3.2 : 1.6) + c.breath)) * 0.8;
    const still = !walking && !c.hop, breathe = still ? Math.sin(this.t * 1.7 + c.breath) * 7 : 0;
    if (still && (wx === 'haze' || season === 'hot') && HUNTERS.has(k) && (!a || a.k === 'rest')) p.head += Math.sin(this.t * 17) * 0.02;
    const swing = (SWISH[k] || 0) * (0.35 + 0.65 * Math.sin(this.t * 0.31 + c.breath) ** 2);
    p.tail += Math.sin(this.t * 2.6 + c.breath * 3) * swing;
    for (const j of ['neck', 'head', 'trunk', 'front', 'rear']) c[j] = ease(c[j], p[j], p.rate, dt);
    c.ear = ease(c.ear, p.ear, 18, dt); c.flap = ease(c.flap, p.flap, 9, dt); c.tail = ease(c.tail, k === 'peacock' ? p.tail : clamp(p.tail, -0.45, 0.45), k === 'peacock' ? 2.5 : 9, dt); c.fan = ease(c.fan, p.fan, 2.5, dt); c.shake = p.shake; c.sigh = breathe;
    c.walk = ease(c.walk, walking && k !== 'rabbit' ? (c.st === 'stroll' && !running ? 0.75 : 1) : 0, 6, dt);
    if (walking) c.ph += dt * pace / tall * (running ? 5 : 7.5);
    if (near) {
      c.snow = X.snow ? Math.min(1, c.snow + dt / 22) : c.snow * Math.exp(-dt * 0.1);   // it gathers in their coats until they shake it off
      if (cold && c.mouth && (c.breath2 = (c.breath2 ?? r() * 3) - dt) <= 0 && !BIRDS.has(k) && k !== 'rabbit') { c.breath2 = running ? 0.7 : 2.2 + r(); this.puff(c.mouth[0], c.mouth[1], 5, { col: '#ffffff', vx: c.dir * (34 + (walking ? pace * 1000 / H : 0)), vy: -12, spread: 0.5, rad: 3, life: 1.5, grow: 6, fall: -10 }); }
      if (running && c.hop === 0 && r() < dt * 14 && !X.rain) this.puff(c.x - c.dir * tall * 0.2, this.groundY(c.x), 2, { col: this.snowy ? '#ffffff' : mixHex(this.pal.hills[2], '#ffffff', 0.2), vx: -c.dir * 30, vy: -26, spread: 1, rad: 2, life: 0.6, grow: 5 });
    }
  }

  mote(anywhere) {
    const r = this.r, W = this.W, H = this.H, X = this.pal.X, s = H / 1000;
    if (X.dust) return { x: anywhere ? r() * W : W + 10, y: H * (0.2 + r() * 0.7), vx: -(160 + r() * 140) * s, vy: (r() - 0.5) * 20 * s, f: 0, ph: 0, rad: (1 + r() * 1.5) * s };
    if (X.snow) return { x: r() * W, y: anywhere ? r() * H : -10, vx: -8 * s, vy: (28 + r() * 30) * s, f: 0.5 + r(), ph: r() * TAU, rad: (1.2 + r() ** 2 * 3) * s };
    return { x: r() * (W + 60), y: anywhere ? r() * H : -20, vx: -60 * s * X.rain, vy: (650 + r() * 250) * s, f: 0, ph: 0, rad: 1 };
  }

  /* ---------- drawing ---------- */

  render() {
    if (!this.pal) return;
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0);
    if (this.stars.length) {
      g.fillStyle = '#f6f0dc'; g.beginPath();
      const [mx, my, mr] = this.sunAt();
      for (const s of this.stars) { if (Math.hypot(s.x - mx, s.y - my) < mr * 1.05) continue; const rad = s.s * (0.65 + 0.35 * Math.sin(t * s.f + s.ph)); g.moveTo(s.x + rad, s.y); g.arc(s.x, s.y, rad, 0, TAU); }
      g.fill();
    }
    for (const c of this.clouds) g.drawImage(c.c, c.x, c.y - c.h / 2, c.w, c.h);

    if (this.rare && !this.rare.c) this.drawSighting(g);

    // the light on the water, under the sun
    const [sx] = this.sunAt(), shine = P.night ? 0.5 : X.sun;
    if (this.land !== 'savanna' && shine > 0.1) {
      g.fillStyle = P.sun; const y0 = H * 0.716;
      for (const d of this.glints) {
        const x = lerp(sx, W * 0.56, 0.75) + d.v * W * (0.03 + 0.05 * d.u), y = lerp(y0, H * 0.79, d.u); if (y > this.bankY(x) - 3) continue;
        g.globalAlpha = shine * 0.5 * Math.max(0, Math.sin(t * d.f + d.ph)); g.beginPath(); ellipse(g, x, y, H * (0.008 + 0.016 * d.u), H * 0.0011); g.fill();
      }
      g.globalAlpha = 1;
    }
    for (const m of this.mists) g.drawImage(this.mistSprite, m.x - m.w / 2, m.y - m.h / 2, m.w, m.h);

    // birds and bats, in the ink
    const wing = (kind, x, y, s, dir, beat, rot = 0) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(dir * s / 1000, s / 1000); g.fill(flier(kind, beat)); g.restore(); };
    g.fillStyle = mixHex(P.ink, P.hills[2], 0.15);
    for (const v of this.soarers) wing('soar', v.cx + Math.cos(v.a) * v.rad * 2, v.cy + Math.sin(v.a) * v.rad * 0.6, v.s * (1 + Math.sin(v.a) * 0.08), v.w > 0 ? 1 : -1, 1, Math.sin(v.a) * 0.18 + 0.35);
    for (const f of this.flocks) if (f.kind !== 'bird') for (const b of f.birds) wing(f.kind, b.x, b.y - Math.sin(b.ph) * b.s * 0.06, b.s, -f.dir, Math.sin(b.ph));
    for (const b of this.bats) wing('bat', b.x + Math.sin(b.ph * 2.3) * H * 0.06 + Math.sin(b.ph * 5.1) * H * 0.01, b.y + Math.sin(b.ph * 3.1) * H * 0.03, H * b.s, 1, Math.sin(t * 20 + b.ph * 7));
    g.beginPath(); for (const f of this.flocks) if (f.kind === 'bird') for (const b of f.birds) this.bird(g, b.x, b.y, b.s, Math.sin(b.ph)); g.fill();

    // the herds on the bank, then the near ground and the tree in front of them
    for (const h of this.herds) for (const c of h.members) this.draw(g, c, P.herd);
    if (this.rare?.c) {   // the pale one, in a little light of its own
      const c = this.rare.c, R = H * c.h * 1.25, y = this.bankY(c.x) - H * c.h * 0.5, f = g.createRadialGradient(c.x, y, 0, c.x, y, R); f.addColorStop(0, rgba(P.sun, P.night ? 0.26 : 0.4)); f.addColorStop(1, rgba(P.sun, 0)); g.fillStyle = f; g.fillRect(c.x - R, y - R, R * 2, R * 2);
      this.draw(g, c, mixHex(P.sun, '#ffffff', 0.6));
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.front, 0, Math.round(this.frontTop * k)); g.setTransform(k, 0, 0, k, 0, 0);
    if (this.owl && this.tree.perch) this.drawOwl(g);
    this.specks(g, true);   // breath, behind the faces it comes from
    for (const c of [...this.company, ...(this.leaving?.members || []), ...(this.resters?.members || [])]) this.draw(g, c, P.ink);

    // the ground's grass, swaying, over their feet
    const wind = this.look.wx === 'storm' || this.look.wx === 'dust' ? 2.2 : this.look.wx === 'rain' ? 1.4 : 1, lush = { savanna: 1, jungle: 1.1, forest: 0.8, blossom: 0.9, alpine: 0.42 }[this.land];
    g.fillStyle = P.ink; g.beginPath();
    const step = H * 0.0062;
    for (let x = 0, i = 0; x < W; x += step, i++) {
      const q = (i * 7919 % 13) / 13, patch = 0.55 + 0.45 * Math.sin(x / H * 11 + this.seed), y = this.groundY(x) + 1.5, hgt = H * lush * (0.005 + 0.016 * q * patch); if (lush < 0.5 && q < 0.75) continue;
      const lean = Math.sin(t * 1.3 + x * 0.02) * 0.22 * wind + (q - 0.4) * 0.5;
      g.moveTo(x - step * 0.4, y); g.quadraticCurveTo(x, y - hgt * 0.6, x + Math.sin(lean) * hgt, y - hgt * Math.cos(lean)); g.lineTo(x + step * 0.4, y);
      if (i * 31 % 97 === 0 && lush > 0.5) { const hh = hgt + H * 0.022 * lush, tx = x + Math.sin(lean * 0.7) * hh, ty = y - hh; g.moveTo(x - 0.5, y); g.lineTo(tx, ty); g.lineTo(x + 0.7, y); ellipse(g, tx, ty + H * 0.002, H * 0.0014, H * 0.0055, lean * 0.7); }   // a seed head here and there
    }
    g.fill();

    // breath in the cold, dust off a trunk, drops and snow shaken from a coat
    this.specks(g, false);
    g.globalAlpha = 1;
    // falling blossom and leaves, fireflies, rain, snow, dust
    for (const f of this.fall) { g.fillStyle = f.col; g.beginPath(); ellipse(g, f.x, f.y, H * 0.0042 * f.s, H * 0.0024 * f.s * (0.35 + 0.65 * Math.abs(Math.cos(f.ph))), f.ph * 0.6); g.fill(); }
    if (this.flies) for (const f of this.flies) { const a = 0.5 + 0.5 * Math.sin(f.ph * 2.2); g.fillStyle = `rgba(236,255,170,${a})`; g.beginPath(); g.arc(f.x, f.y, H * 0.0022, 0, TAU); g.fill(); g.fillStyle = `rgba(236,255,170,${a * 0.16})`; g.beginPath(); g.arc(f.x, f.y, H * 0.009, 0, TAU); g.fill(); }
    if (this.motes.length) {
      if (X.rain) { g.strokeStyle = rgba(P.night ? '#a9c7cc' : '#fff4e6', 0.35); g.lineWidth = 1; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x + m.vx * 0.022, m.y - m.vy * 0.022); } g.stroke(); }
      else { g.fillStyle = X.snow ? 'rgba(255,255,255,0.88)' : 'rgba(150,110,70,0.5)'; g.beginPath(); for (const m of this.motes) { g.moveTo(m.x + m.rad, m.y); g.arc(m.x, m.y, m.rad, 0, TAU); } g.fill(); }
    }
    if (this.bolt) { g.strokeStyle = 'rgba(255,250,235,0.95)'; g.lineWidth = H * 0.003; g.beginPath(); this.bolt.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
    if (this.flashV > 0.01) { g.fillStyle = `rgba(255,248,235,${this.flashV * 0.35})`; g.fillRect(0, 0, W, H); }
  }

  // the soft puffs (breath, dust underfoot), or the small drops and flakes
  specks(g, soft) {
    for (const f of this.puffs) {
      if ((f.grow > 3 * this.H / 1000) !== soft) continue;
      g.globalAlpha = (soft ? 0.34 : 0.75) * (1 - f.age / f.life); g.fillStyle = f.col; g.beginPath(); g.arc(f.x, f.y, Math.max(0.3, f.rad), 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }

  bird(g, x, y, s, flap) {
    const lift = flap * s * 0.9;
    g.moveTo(x - s * 1.6, y - lift); g.quadraticCurveTo(x - s * 0.7, y - s * 0.5 - lift * 0.3, x, y); g.quadraticCurveTo(x + s * 0.7, y - s * 0.5 - lift * 0.3, x + s * 1.6, y - lift);
    g.quadraticCurveTo(x + s * 0.7, y - s * 0.15 - lift * 0.2, x, y + s * 0.32); g.quadraticCurveTo(x - s * 0.7, y - s * 0.15 - lift * 0.2, x - s * 1.6, y - lift);
  }

  // one animal at its place: the legs behind a shade paler, the body in the ink and its fine lines; its box kept for clicks
  draw(g, c, col) {
    const W = this.W, H = this.H, P = this.pal, tall = H * c.h, s = tall / 1000, near = c.lane === 'near';
    if (c.x < -tall * 1.2 || c.x > W + tall * 1.2 || c.wait > 0) { c.box = null; return; }
    const leap = c.hop < 0 ? clamp(-c.hv / (H * 0.5), -0.6, 1) * 0.6 : 0, bob = c.walk * Math.abs(Math.sin(c.ph)) * -8;
    const p = trace(c.kind, { neck: c.neck, head: c.head, trunk: c.trunk, tail: c.tail, ear: c.ear, flap: c.flap, front: c.front + (c.sigh || 0), rear: c.rear + (c.sigh || 0) * 0.6, walk: c.walk, ph: c.ph, leap }, near || c.rare);
    const y = this.laneY(c.lane, c.x) + c.hop + (near ? H * 0.003 : H * 0.0015), slope = near && !c.hop ? clamp(Math.atan2(this.groundY(c.x + tall * 0.3) - this.groundY(c.x - tall * 0.3), tall * 0.6), -0.09, 0.09) : 0;
    const f = Math.abs(c.face) < 0.16 ? 0.16 * c.dir : c.face, l = f < 0 ? p.x0 : -p.x1, r = f < 0 ? p.x1 : -p.x0;   // it turns about edge on, like a paper cut
    c.box = [c.x + l * s, y - tall, c.x + r * s, y];
    c.mouth = [c.x - p.mouth[0] * s * f, y + p.mouth[1] * s]; c.tip = p.tip && [c.x - p.tip[0] * s * f, y + p.tip[1] * s];
    g.save(); g.translate(c.x, y); g.rotate(slope); g.scale(-s * f, s); g.translate(c.shake, bob);
    if (c.fan > 0.02) this.train(g, c.fan, col);
    if (p.behind) { g.fillStyle = mixHex(col, P.hills[1], near ? 0.08 : 0.06); g.fill(p.behind); }
    if (p.gap) { g.fillStyle = g.strokeStyle = mixHex(col, P.hills[1], 0.3); g.lineWidth = 4; g.fill(p.gap); g.stroke(p.gap); }
    g.fillStyle = col; g.fill(p.body);
    if (p.tusk) { if (near) g.fillStyle = mixHex(col, P.sun, 0.5); g.fill(p.tusk); }
    if (p.cuts) { g.save(); g.clip(p.body); g.fillStyle = mixHex(col, P.hills[1], c.kind === 'zebra' ? 0.62 : c.rare ? 0.75 : c.kind === 'tiger' ? 0.45 : 0.3); g.fill(p.cuts); g.restore(); }
    g.restore();
  }

  // a peacock's train spread in a fan behind it, each feather with its eye
  train(g, open, col) {
    const P = this.pal, n = 21, cx = -190, cy = -330, half = open * 1.75, R = 640 + 260 * open;
    const at = (i, d) => { const a = -Math.PI / 2 + 0.12 + half * (i / (n - 1) * 2 - 1); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };
    g.fillStyle = mixHex(col, P.hills[1], 0.16); g.beginPath(); g.moveTo(cx, cy);
    for (let i = 0; i < n; i++) { const [x, y] = at(i, R), [u, v] = at(i + 0.5, R * 0.95); g.lineTo(x, y); if (i < n - 1) g.lineTo(u, v); }
    g.closePath(); g.fill();
    g.strokeStyle = mixHex(col, P.hills[1], 0.55); g.lineWidth = 6; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(...at(i, 220)); g.lineTo(...at(i, R * 0.86)); } g.stroke();
    for (const [d, w] of [[0.88, 34], [0.66, 24]]) { g.fillStyle = mixHex(col, P.sun, 0.6); g.beginPath(); for (let i = d < 0.8 ? 0.5 : 0; i < n; i++) { const [x, y] = at(i, R * d); if (i > n - 1) continue; ellipse(g, x, y, w * (0.4 + 0.6 * open), w * (0.4 + 0.6 * open)); } g.fill(); g.fillStyle = col; g.beginPath(); for (let i = d < 0.8 ? 0.5 : 0; i <= n - 1; i++) { const [x, y] = at(i, R * d); ellipse(g, x, y, w * 0.45, w * 0.45); } g.fill(); }
  }

  drawOwl(g) {
    const o = this.owl, [px, py] = this.tree.perch, s = this.H * 0.05 / 1000, p = this._owl || (this._owl = still('owl'));
    g.save(); g.translate(px, py + this.H * 0.004); g.scale(s * (1 - Math.abs(o.turn) * 0.1) * (1 + o.flap * 0.25), s * (1 + o.flap * 0.08 * Math.sin(this.t * 22)));
    g.fillStyle = mixHex(this.pal.ink, this.pal.sky[2], 0.5); g.save(); g.translate(26, -22); g.fill(p.body); g.restore();
    g.fillStyle = this.pal.ink; g.fill(p.body);
    if (this.t % 5 > 0.16) { g.fillStyle = this.pal.sun; g.beginPath(); for (const x of [-315, -205]) ellipse(g, x + o.turn * 18, -845, 34, 34); g.fill(); g.fillStyle = this.pal.ink; g.beginPath(); for (const x of [-315, -205]) ellipse(g, x + o.turn * 28, -845, 15, 15); g.fill(); }   // it blinks
    g.restore();
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const busy = !this.gentle && (this.rare || this.flocks.length || this.herds.length || this.leaving || this.everyone().some(c => c.hop < 0 || c.walk > 0.05 || (c.now && c.now.k !== 'rest')) || this.flashV > 0.02 || this.motes.length > 0 || this.fall.length > 0);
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
  /** A still frame (motion off): everyone where they are, at rest. */
  renderStill() { for (let i = 0; i < 30; i++) this.step(1 / 30); for (const c of this.everyone()) { c.hop = 0; c.hv = 0; c.shake = 0; } this.render(); }

  destroy() {
    this.running = false; this.stop();
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
