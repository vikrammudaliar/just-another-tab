// Rangoli village: an old Indian village drawn in rangoli, coloured powders laid by hand on a red-oxide floor and
// edged in lines and dots of white rice flour, inside a border of little flowers. Round hills lie behind it in bands of
// green. Along the village line stand mud houses under thatch and under country tiles, their walls ochre with a
// painted dado, mango leaves and marigolds over their doors and a kolam on each doorstep; a tulsi, a haystack, two
// coconut palms, and the great banyan with its red figs and hanging roots over a round platform where two elders sit
// and talk. The people wear saris, kurtas, dhotis and turbans in the powders' colours and live the day: at dawn a
// woman draws the kolam before her door, dot by dot; by day women carry brass pots from the well on their heads and one
// draws water, decorated bullocks with painted horns plough the field (in the monsoon it is planted, in autumn and the
// cool months it is reaped), a woman grinds grain at a quern, a cow is tethered by the haystack, a peacock struts and
// now and then fans its tail, a rooster pecks and goats graze; at dusk and at night diyas flicker in the doorways and
// the village dances in rings round a tall brass lamp, a drummer and a flute player at its foot, a ring of diyas round
// them. The sun is a mandala of petals turning slowly; at night the moon is in its phase among flowers of stars.
// Bullock carts and people on foot pass along the village road, parrots cross, and the weather comes in powder too:
// blue rain, white snow, ochre dust, grey clouds, a yellow bolt. Click someone and they answer: a jump, the bullocks' or
// the cow's bells, a goat's bleat, the rooster's crow, the peacock's call and fan, a splash in the well; click the
// dance and it quickens to the drum; click the sky or a tree and parrots fly up.
//
// Drawn on a plain 2D canvas. Each powder is a small grainy tile of its colour used as a pattern, its edges softened
// with loose grains; the floor, the border, the hills, the houses, the trees, the well and the field are laid once per
// hour, weather, season and size, and each frame adds the sun or moon, the clouds, the lamps and everyone who moves.

const TAU = Math.PI * 2;
const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
// an almond leaf or petal from (x, y) along the angle a, l long and about w / 2 wide; added to the current path
const leaf = (g, x, y, a, l, w) => {
  const c = Math.cos(a), s = Math.sin(a), mx = x + c * l / 2, my = y + s * l / 2;
  g.moveTo(x, y); g.quadraticCurveTo(mx - s * w, my + c * w, x + c * l, y + s * l); g.quadraticCurveTo(mx + s * w, my - c * w, x, y);
};

// the floor by the hour, how far the powders sink toward the night, and the sun's petals
const HOUR = {
  dawn: { floor: '#74303f', dim: 0.05, sun: '#f26b3a' },
  day: { floor: '#8c3923', dim: 0, sun: '#f5862c' },
  dusk: { floor: '#4f2140', dim: 0.12, sun: '#e8452f' },
  night: { floor: '#1d1b35', dim: 0.3, sun: '#f5862c', night: true },
};
const NIGHT = '#1d1b35';
// the powders
const POWDER = {
  pink: '#e8347c', rose: '#f283b3', orange: '#f5862c', marigold: '#f9a825', yellow: '#f7d046', lime: '#a6d24b', green: '#5cb346',
  leaf: '#2e8b3e', teal: '#16a6a8', sky: '#55bde8', blue: '#2f62c4', purple: '#8a43ad', red: '#d8342b', terracotta: '#c4532c',
  brown: '#7e4424', earth: '#a8673c', ochre: '#e5a24f', straw: '#d79c48', cream: '#f3e8d0', skin: '#a0603a', hair: '#24160f',
  brass: '#e3aa3c', grey: '#a3a7b8', cloud: '#dbe3ef', dark: '#3a2a2a',
};
const WX = {
  clear: { grey: 0, clouds: 0 }, cloudy: { grey: 0.12, clouds: 3 }, fog: { grey: 0.22, clouds: 1, fog: 1 }, haze: { grey: 0.1, clouds: 0, fog: 0.5 },
  dust: { grey: 0.16, clouds: 0, dust: 1 }, rain: { grey: 0.18, clouds: 4, rain: 1 }, snow: { grey: 0.1, clouds: 3, snow: 1 }, storm: { grey: 0.26, clouds: 5, rain: 1.6 },
};
// what the field holds by season: ploughing, planting or reaping
const FIELD = { winter: 'reap', cool: 'reap', plum: 'plough', sakura: 'plough', spring: 'plough', summer: 'plough', hot: 'plough', monsoon: 'plant', autumn: 'reap', postmonsoon: 'plant' };
const LEAVES = { winter: 0.5, cool: 0.8, plum: 0.9, sakura: 1, spring: 1, summer: 1, hot: 0.6, monsoon: 1, autumn: 0.65, postmonsoon: 1 };
// what people wear
const CLOTH = ['pink', 'orange', 'green', 'teal', 'purple', 'red', 'blue', 'marigold', 'yellow', 'rose'];

export class Rangoli {
  static supported() { try { return !!document.createElement('canvas').getContext('2d'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.t = 0; this.raf = 0; this.last = 0; this.budget = 2.4e6; this.slow = 0; this.flashV = 0; this.bolt = null;
    this.seed = (Date.now() & 0xffff) + 307; this.r = rngOf(this.seed);
    this.birds = []; this.nextBirds = 5; this.motes = []; this.travellers = []; this.nextTraveller = 8; this.spin = 0; this.quick = 0; this.splash = 0;
    this.kolamP = 1; this.was = null;
    this.pops = new Map();   // who was clicked, and how long ago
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
    this.line = h * 0.63;   // the village line: where the houses and trees stand
    this.build();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const key = () => [this.look.time, this.look.wx, this.look.season, this.look.moon?.lit?.toFixed(2), this.look.moon?.waxing, this.look.south].join();
    const before = key();
    Object.assign(this.look, look);
    if (key() !== before) this.build();
    if (!this.raf) this.render();
  }

  // where the dance is: a little smaller and lower on wide screens, where the search box sits lower
  danceAt() { const W = this.W, H = this.H, wide = clamp((W / H - 1.6) / 0.8, 0, 1); return [W * 0.5, H * (0.745 + 0.015 * wide), H * 0.098 * (1 - 0.2 * wide)]; }

  build() {
    const H0 = HOUR[this.look.time] || HOUR.day, X = WX[this.look.wx] || WX.clear, night = !!H0.night;
    const grey = night ? '#1e1a2a' : '#7a7480', c = {};
    for (const [k, v] of Object.entries(POWDER)) c[k] = mixHex(mixHex(v, NIGHT, H0.dim), grey, X.grey * 0.6);
    this.pal = { X, night, c, floor: mixHex(H0.floor, grey, X.grey), chalk: mixHex('#fbf6ec', NIGHT, H0.dim * 0.4), sun: mixHex(H0.sun, grey, X.grey * 0.6) };
    this.field = FIELD[this.look.season] || 'plough';
    this.festive = this.look.time === 'dusk' || night;   // lamps and the dance at dusk and at night; the well and the field by day
    // at dawn the kolam is drawn afresh; it stays drawn the rest of the day
    if (this.look.time === 'dawn' && this.was !== 'dawn') this.kolamP = 0;
    else if (this.look.time !== 'dawn') this.kolamP = 1;
    this.was = this.look.time;
    this.paint();
    this.cast();
    this.motes = [];
    if (!this.raf) this.render();
  }

  /* ---------- powder and flour ---------- */

  // a powder of this colour: a small tile of it, grainy with lighter and darker grains, as a pattern for g
  dust(g, col) {
    const cache = g.__dust || (g.__dust = new Map());
    let p = cache.get(col);
    if (!p) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), r = rngOf(hash(col)), lo = mixHex(col, '#000000', 0.24), hi = mixHex(col, '#ffffff', 0.28);
      x.fillStyle = col; x.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? lo : hi; x.globalAlpha = 0.2 + r() * 0.5; x.fillRect(r() * 64 | 0, r() * 64 | 0, 1, 1); }
      p = g.createPattern(c, 'repeat'); cache.set(col, p);
    }
    return p;
  }

  // loose grains of this colour, scattered, as a pattern: stroked along an edge it softens it the way powder falls
  loose(g, col) {
    const cache = g.__loose || (g.__loose = new Map());
    let p = cache.get(col);
    if (!p) {
      const c = document.createElement('canvas'); c.width = c.height = 48;
      const x = c.getContext('2d'), r = rngOf(hash(col) + 1);
      x.fillStyle = col;
      for (let i = 0; i < 300; i++) { x.globalAlpha = 0.35 + r() * 0.65; const s = r() < 0.8 ? 1 : 2; x.fillRect(r() * 48 | 0, r() * 48 | 0, s, s); }
      p = g.createPattern(c, 'repeat'); cache.set(col, p);
    }
    return p;
  }

  // fill the current path with a powder, its edge loose, and with a line of rice flour round it if line is given
  lay(g, col, line = 0, soft = true) {
    g.fillStyle = this.dust(g, col); g.fill();
    if (soft) { g.lineWidth = Math.max(1.5, this.H * 0.004); g.strokeStyle = this.loose(g, col); g.stroke(); }
    if (line) this.flour(g, line);
  }

  // a line of rice flour along the current path: a firm white line with loose grains about it
  flour(g, w, soft = true) {
    g.lineWidth = w; g.strokeStyle = this.pal.chalk; g.stroke();
    if (soft) { g.lineWidth = w * 2.6; g.strokeStyle = this.loose(g, this.pal.chalk); g.stroke(); }
  }

  // white dots of rice flour at these points
  dots(g, pts, rad) {
    g.beginPath(); for (const [x, y] of pts) { g.moveTo(x + rad, y); g.arc(x, y, rad, 0, TAU); }
    g.fillStyle = this.pal.chalk; g.fill();
  }

  // a diya: a little clay saucer, its flame flickering, a glow round it
  diya(g, x, y, s, ph = 0) {
    const c = this.pal.c, t = this.t, f = 1 + Math.sin(t * 11 + ph) * 0.12 + Math.sin(t * 17.3 + ph * 2) * 0.07;
    const glow = g.createRadialGradient(x, y - s, 0, x, y - s, s * 5 * f);
    glow.addColorStop(0, 'rgba(255,214,120,0.38)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = glow; g.fillRect(x - s * 5 * f, y - s * 6 * f, s * 10 * f, s * 10 * f);
    g.beginPath(); g.ellipse(x, y - s * 0.3, s, s * 0.5, 0, 0, Math.PI); g.closePath();
    g.fillStyle = this.dust(g, c.terracotta); g.fill(); g.lineWidth = Math.max(0.8, s * 0.14); g.strokeStyle = this.pal.chalk; g.stroke();
    const fy = y - s * 0.35, fh = s * 1.7 * f, sway = Math.sin(t * 7 + ph) * s * 0.12;
    g.beginPath(); g.moveTo(x + sway, fy - fh); g.quadraticCurveTo(x + s * 0.5, fy - fh * 0.35, x, fy); g.quadraticCurveTo(x - s * 0.5, fy - fh * 0.35, x + sway, fy - fh);
    g.fillStyle = c.yellow; g.fill();
    g.beginPath(); g.moveTo(x + sway * 0.6, fy - fh * 0.6); g.quadraticCurveTo(x + s * 0.24, fy - fh * 0.2, x, fy); g.quadraticCurveTo(x - s * 0.24, fy - fh * 0.2, x + sway * 0.6, fy - fh * 0.6);
    g.fillStyle = c.orange; g.fill();
  }

  /* ---------- people ---------- */

  // a villager, drawn in a frame 100 units tall with the feet at 0, facing right (dir flips it). o: dir, walk and ph
  // (a stride), arms (swing, pot, up, dance, plough, pull, reap, drum, flute, grind, kolam, talk, rest), female, lean
  // (bent forward at the waist), carry ('pot' or 'bundle'), lift, sit, and the colours worn: c1 (the sari, or the
  // turban), c2 (the blouse or kurta), c3 (the sari's border)
  person(g, x, y, h, o = {}) {
    const { dir = 1, walk = 0, ph = 0, arms = 'swing', female = false, lean = 0, carry = null, lift = 0, sit = false, c1 = 'pink', c2 = 'yellow', c3 = 'green' } = o;
    const P = this.pal, c = P.c, t = this.t, out = P.chalk, ol = 2.6;
    g.save(); g.translate(x, y - lift); g.scale(dir * h / 100, h / 100);
    const limb = (pts, w, col) => { g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py)); g.lineWidth = w + ol * 1.3; g.strokeStyle = out; g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    const shape = (draw, col) => { g.beginPath(); draw(); g.fillStyle = this.dust(g, c[col] || col); g.fill(); g.lineWidth = ol; g.strokeStyle = out; g.stroke(); };
    const sw = Math.sin(ph) * walk;
    // below the waist
    if (sit) shape(() => g.ellipse(0, -6, 20, 7.5, 0, 0, TAU), female ? c1 : 'cream');   // crossed legs under the cloth
    else if (female) {
      for (const sd of [-1, 1]) { const s = Math.sin(ph + (sd > 0 ? Math.PI : 0)) * walk; limb([[sd * 5 + s * 5, -9], [sd * 5 + s * 8, -1], [sd * 5 + s * 8 + 4, -1]], 5, c.skin); }
      const sway = sw * 3;
      shape(() => { g.moveTo(-9, -52); g.quadraticCurveTo(-14, -30, -19 + sway, -6); g.lineTo(19 + sway, -6); g.quadraticCurveTo(14, -30, 9, -52); g.closePath(); }, c1);
      shape(() => { g.moveTo(-17.6 + sway, -14); g.lineTo(17.6 + sway, -14); g.lineTo(19 + sway, -6); g.lineTo(-19 + sway, -6); g.closePath(); }, c3);
    } else {
      for (const sd of [-1, 1]) { const s = Math.sin(ph + (sd > 0 ? Math.PI : 0)) * walk, up = Math.max(0, Math.cos(ph + (sd > 0 ? Math.PI : 0))) * walk * 4; limb([[sd * 5, -28], [sd * 5 + s * 9, -13 - up * 0.5], [sd * 5 + s * 14, -1 - up], [sd * 5 + s * 14 + 5, -1 - up]], 5.5, c.skin); }
      shape(() => { g.moveTo(-11, -48); g.lineTo(-13 - sw * 2, -25); g.quadraticCurveTo(0, -22, 13 - sw * 2, -25); g.lineTo(11, -48); g.closePath(); }, 'cream');   // the dhoti
    }
    // above the waist, bent forward by lean
    const wy = sit ? -10 : female ? -52 : -48, sy = wy - 27, hy = sy - 12;
    g.save(); g.translate(0, wy); g.rotate(lean); g.translate(0, -wy);
    const F = [8, sy + 3], B = [-8, sy + 3], s8 = sw * 8, k = Math.sin(t * 3 + ph);
    const A = {
      swing: [[B, [-10 - s8, sy + 16], [-8 - s8 * 1.5, sy + 29]], [F, [10 + s8, sy + 16], [8 + s8 * 1.5, sy + 29]]],
      pot: [[B, [-10 - s8, sy + 16], [-8 - s8 * 1.5, sy + 29]], [F, [14, sy - 6], [5, hy - 13]]],
      up: [[B, [-14, sy - 9], [-12, sy - 23]], [F, [14, sy - 9], [12, sy - 23]]],
      dance: [[B, [-17, sy + 4], [-26, sy + 1 - k * 5]], [F, [15, sy - 6 + k * 4], [13, sy - 21 + k * 6]]],
      plough: [[B, [4, sy + 14], [21, sy + 22]], [F, [16, sy + 12], [26, sy + 20]]],
      pull: [[B, [2, sy - 7], [4, sy - 18 - Math.sin(t * 2.4) * 6]], [F, [11, sy - 8], [6, sy - 22 + Math.sin(t * 2.4) * 6]]],
      reap: [[B, [4, sy + 14], [10, sy + 26]], [F, [14, sy + 12], [18 + Math.sin(t * 3 + x) * 3, sy + 28]]],
      drum: [[B, [2, sy + 13], [-3, wy - 7 - Math.abs(Math.sin(t * 7 * (1 + this.quick))) * 4]], [F, [15, sy + 11], [24, wy - 7 - Math.abs(Math.cos(t * 7 * (1 + this.quick))) * 4]]],
      flute: [[B, [7, sy + 7], [14, hy + 5]], [F, [17, sy + 2], [23, hy + 4]]],
      grind: [[B, [4, sy + 12], [12, wy]], [F, [14, sy + 10], [22 + Math.cos(t * 2.2) * 4, wy + 2 + Math.sin(t * 2.2) * 2]]],
      kolam: [[B, [2, sy + 12], [6, sy + 23]], [F, [12, sy + 14], [16 + Math.sin(t * 4) * 3, sy + 30]]],
      talk: [[B, [-6, sy + 14], [6, wy + 2]], [F, [15, sy + 5], [19 + Math.sin(t * 2 + ph) * 2, sy - 7]]],
      rest: [[B, [-2, sy + 12], [6, wy + 4]], [F, [12, sy + 12], [16, wy + 2]]],
    }[arms] || [[B, [-10, sy + 16], [-8, sy + 29]], [F, [10, sy + 16], [8, sy + 29]]];
    limb(A[0], 5, c.skin);
    if (arms === 'drum') { shape(() => { g.ellipse(10, wy - 4, 15, 7, 0, 0, TAU); }, 'red'); g.beginPath(); for (const dx of [2, 18]) { g.moveTo(10 + dx - 10, wy - 10); g.lineTo(10 + dx - 10, wy + 2); } g.lineWidth = 2.5; g.strokeStyle = c.yellow; g.stroke(); }
    if (female) {
      shape(() => { g.moveTo(-9, wy); g.lineTo(-11, sy + 3); g.quadraticCurveTo(0, sy - 2, 11, sy + 3); g.lineTo(9, wy); g.closePath(); }, c2);   // the blouse
      shape(() => { g.moveTo(-11, sy + 2); g.lineTo(-4, sy - 1); g.lineTo(10, wy + 2); g.lineTo(3, wy + 3); g.closePath(); }, c1);   // the sari's end over her shoulder
    } else shape(() => { g.moveTo(-12, wy + 8); g.lineTo(-12, sy + 3); g.quadraticCurveTo(0, sy - 2, 12, sy + 3); g.lineTo(12, wy + 8); g.closePath(); }, c2);   // the kurta
    limb([[0, sy + 1], [0, hy + 6]], 5, c.skin);
    shape(() => g.arc(0, hy, 8.5, 0, TAU), c.skin);
    g.fillStyle = c.hair;
    if (female) {
      g.beginPath(); g.arc(-1.2, hy - 1, 8.7, Math.PI * 0.55, Math.PI * 1.92); g.closePath(); g.fill();
      g.beginPath(); g.arc(-9.5, hy + 1, 4.2, 0, TAU); g.fill();
      this.dots(g, [[-12, hy - 1], [-9.5, hy - 3.5], [-7, hy - 1]], 1.3);   // jasmine in her hair
      g.beginPath(); g.arc(4.6, hy - 2.5, 1.3, 0, TAU); g.fillStyle = c.red; g.fill();   // a bindi
    } else {
      shape(() => g.ellipse(0, hy - 6.5, 10.5, 5.5, 0, 0, TAU), c1);   // the turban
      g.beginPath(); g.moveTo(-9, hy - 6); g.quadraticCurveTo(-15, hy - 2, -14, hy + 6); g.lineWidth = 3; g.strokeStyle = c[c1] || c1; g.stroke();
      g.beginPath(); g.moveTo(3, hy + 3.5); g.quadraticCurveTo(6, hy + 2, 9, hy + 4); g.lineWidth = 1.6; g.strokeStyle = c.hair; g.stroke();   // a moustache
    }
    g.beginPath(); g.arc(4, hy - 1, 1.2, 0, TAU); g.fillStyle = c.hair; g.fill();
    limb(A[1], 5, c.skin);
    if (arms === 'flute') { g.beginPath(); g.moveTo(6, hy + 3); g.lineTo(33, hy + 6); g.lineWidth = 3.4 + ol; g.strokeStyle = out; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = c.brown; g.stroke(); }
    if (arms === 'reap') { const [hx, hyy] = A[1][2]; g.beginPath(); g.arc(hx + 6, hyy - 1, 6, Math.PI * 0.9, Math.PI * 2.1); g.lineWidth = 2; g.strokeStyle = c.grey; g.stroke(); }
    if (carry === 'pot') {   // a brass pot on her head
      shape(() => { g.arc(1, hy - 17, 8.5, 0, TAU); }, 'brass');
      shape(() => { g.rect(-3.5, hy - 28, 9, 4); }, 'brass');
      g.beginPath(); g.arc(-1, hy - 19, 4.5, Math.PI * 1.1, Math.PI * 1.5); g.lineWidth = 1.6; g.strokeStyle = out; g.stroke();
    }
    if (carry === 'bundle') shape(() => g.ellipse(0, hy - 14, 14, 6, 0, 0, TAU), c3);
    g.restore(); g.restore();
  }

  // a bullock or a cow, white, decorated as for a festival: a bright cloth over the back with a border of dots, a
  // garland of marigolds, painted horns, a bell; legs walking. h is its height at the hump; dir which way it faces
  bullock(g, x, y, h, dir, ph, walk, swish = 0, cow = false) {
    const P = this.pal, c = P.c, out = P.chalk;
    g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100);
    const ln = c.brown;
    const legs = (front) => {
      for (const [lx, o] of front ? [[24, Math.PI], [34, 0]] : [[-40, 0], [-28, Math.PI]]) {
        const s = Math.sin(ph + o) * walk * 12, up = Math.max(0, Math.cos(ph + o)) * walk * 6;
        g.beginPath(); g.moveTo(lx, -50); g.lineTo(lx + s * 0.5, -25); g.lineTo(lx + s, -2 - up);
        g.lineWidth = 9 + 2.4; g.strokeStyle = ln; g.stroke(); g.lineWidth = 9; g.strokeStyle = c.cream; g.stroke();
        g.beginPath(); g.arc(lx + s, -2 - up, 4, 0, TAU); g.fillStyle = c.dark; g.fill();
      }
    };
    legs(false); legs(true);
    // the body: the rump, the back rising to the hump, the dewlap under the neck, the belly
    g.beginPath(); g.moveTo(-52, -62); g.quadraticCurveTo(-54, -82, -38, -84); g.quadraticCurveTo(0, -84, 14, -94); g.quadraticCurveTo(28, -100, 36, -86);
    g.lineTo(44, -74); g.quadraticCurveTo(40, -52, 30, -46); g.quadraticCurveTo(-10, -42, -44, -46); g.closePath();
    g.fillStyle = this.dust(g, c.cream); g.fill(); g.lineWidth = 2.4; g.strokeStyle = ln; g.stroke();
    // the cloth over its back, with a border and a fringe of tassels
    const cloth = cow ? c.purple : c.pink, rim = cow ? c.marigold : c.yellow;
    g.beginPath(); g.moveTo(-40, -82); g.quadraticCurveTo(-10, -84, 18, -90); g.lineTo(20, -60); g.quadraticCurveTo(-10, -56, -38, -58); g.closePath();
    g.fillStyle = this.dust(g, rim); g.fill(); g.lineWidth = 2; g.strokeStyle = out; g.stroke();
    g.beginPath(); g.moveTo(-35, -79); g.quadraticCurveTo(-10, -81, 14, -86); g.lineTo(15, -64); g.quadraticCurveTo(-10, -60, -33, -62); g.closePath();
    g.fillStyle = this.dust(g, cloth); g.fill();
    this.dots(g, [[-24, -71], [-12, -72], [0, -73], [-18, -66], [-6, -67], [6, -69], [-6, -77]], 1.8);
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-36 + i * 11, -56 + i * 0.2, 2.8, 0, TAU); g.fillStyle = [c.red, c.teal, c.yellow][i % 3]; g.fill(); }
    // the head, with its eye and muzzle
    g.beginPath(); g.moveTo(34, -90); g.quadraticCurveTo(46, -92, 52, -84); g.lineTo(64, -68); g.quadraticCurveTo(62, -60, 54, -62); g.lineTo(40, -70); g.closePath();
    g.fillStyle = this.dust(g, c.cream); g.fill(); g.lineWidth = 2.4; g.strokeStyle = ln; g.stroke();
    g.beginPath(); g.ellipse(60, -64, 4.5, 3.5, 0.6, 0, TAU); g.fillStyle = c.dark; g.fill();
    g.beginPath(); g.arc(48, -82, 2, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(40, -88, 7, 3, -0.5, 0, TAU); g.fillStyle = this.dust(g, c.cream); g.fill(); g.lineWidth = 2; g.strokeStyle = ln; g.stroke();   // an ear
    // the horns, painted in stripes
    g.beginPath(); g.moveTo(44, -91); g.quadraticCurveTo(42, -108, 52, -114);
    g.lineCap = 'round'; g.lineWidth = 6.5; g.strokeStyle = c.red; g.stroke(); g.setLineDash([3, 3]); g.strokeStyle = c.blue; g.stroke(); g.setLineDash([]);
    // a garland of marigolds round the neck, and a bell
    const gar = []; for (let i = 0; i <= 6; i++) { const u = i / 6; gar.push([lerp(36, 44, u) - Math.sin(u * Math.PI) * 6, lerp(-86, -58, u)]); }
    for (const [i, [gx, gy]] of gar.entries()) { g.beginPath(); g.arc(gx, gy, 3.6, 0, TAU); g.fillStyle = i % 2 ? c.orange : c.marigold; g.fill(); }
    g.beginPath(); g.arc(40, -52, cow ? 5 : 3.5, 0, TAU); g.fillStyle = this.dust(g, c.brass); g.fill(); g.lineWidth = 1.6; g.strokeStyle = out; g.stroke();
    // the tail
    g.beginPath(); g.moveTo(-52, -76); g.quadraticCurveTo(-64, -58, -60 + swish, -34); g.lineWidth = 2.6; g.strokeStyle = ln; g.stroke();
    g.beginPath(); g.ellipse(-60 + swish, -30, 3, 6, 0, 0, TAU); g.fillStyle = c.dark; g.fill();
    g.restore();
  }

  // a goat: black with a white blaze, a short tail up, horns curving back, long ears and a beard; it grazes
  goat(g, x, y, h, dir, ph, graze) {
    const P = this.pal, c = P.c, head = graze ? Math.max(0, Math.sin(ph * 0.5)) : 0, out = P.chalk;
    g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100);
    g.beginPath(); for (const lx of [-30, -20, 18, 26]) { g.moveTo(lx, -46); g.lineTo(lx + (lx > 0 ? 2 : -1), -2); }
    g.lineWidth = 7 + 2.6; g.strokeStyle = out; g.stroke(); g.lineWidth = 7; g.strokeStyle = c.dark; g.stroke();
    g.beginPath(); g.moveTo(-40, -70); g.quadraticCurveTo(-46, -82, -40, -88); g.lineWidth = 5; g.strokeStyle = c.dark; g.stroke();   // the tail
    g.beginPath(); g.ellipse(-4, -62, 38, 21, -0.05, 0, TAU); g.fillStyle = this.dust(g, c.dark); g.fill(); g.lineWidth = 2.6; g.strokeStyle = out; g.stroke();
    g.beginPath(); g.ellipse(4, -60, 14, 12, 0, 0, TAU); g.fillStyle = this.dust(g, c.cream); g.fill();   // a white patch
    const hx = 40 - head * 6, hy = -92 + head * 56;
    g.beginPath(); g.moveTo(22, -76); g.lineTo(hx - 6, hy + 2); g.lineTo(hx + 8, hy + 6); g.lineTo(34, -56); g.closePath(); g.fillStyle = this.dust(g, c.dark); g.fill(); g.lineWidth = 2.4; g.strokeStyle = out; g.stroke();
    g.beginPath(); g.ellipse(hx + 6, hy + 8, 9, 14, -0.9, 0, TAU); g.fillStyle = this.dust(g, c.dark); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(hx - 2, hy - 2); g.quadraticCurveTo(hx - 10, hy - 20, hx - 24, hy - 14); g.lineWidth = 4.5; g.strokeStyle = c.cream; g.stroke();   // a horn
    g.beginPath(); g.ellipse(hx - 6, hy + 10, 4, 11, 0.5, 0, TAU); g.fillStyle = this.dust(g, c.dark); g.fill(); g.lineWidth = 2; g.strokeStyle = out; g.stroke();   // an ear
    g.beginPath(); g.moveTo(hx + 10, hy + 20); g.lineTo(hx + 8, hy + 30); g.lineWidth = 3; g.strokeStyle = c.dark; g.stroke();   // a beard
    g.beginPath(); g.arc(hx + 6, hy + 3, 2, 0, TAU); g.fillStyle = c.yellow; g.fill();
    g.restore();
  }

  rooster(g, x, y, h, dir, ph, peck) {
    const P = this.pal, c = P.c, p = peck ? Math.max(0, Math.sin(ph * 2)) : 0;
    g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100);
    g.beginPath(); for (const lx of [-6, 8]) { g.moveTo(lx, -40); g.lineTo(lx, 0); } g.lineWidth = 4; g.strokeStyle = c.marigold; g.stroke();
    for (const [i, col] of [c.leaf, c.blue, c.teal, c.leaf, c.purple].entries()) {   // the tail, in green and blue
      const a = -Math.PI / 2 - (0.5 + i * 0.28);
      g.beginPath(); g.moveTo(-26, -66); g.quadraticCurveTo(-40, -110, -26 + Math.cos(a) * 46, -66 + Math.sin(a) * 46); g.lineWidth = 7; g.strokeStyle = col; g.stroke();
    }
    g.beginPath(); g.moveTo(-30, -70); g.quadraticCurveTo(0, -24, 30, -58); g.quadraticCurveTo(4, -84, -30, -70); g.closePath(); g.fillStyle = this.dust(g, c.orange); g.fill(); g.lineWidth = 2.4; g.strokeStyle = P.chalk; g.stroke();
    g.beginPath(); g.ellipse(-2, -58, 16, 8, -0.2, 0, TAU); g.fillStyle = this.dust(g, c.terracotta); g.fill();   // the wing
    const hx = 32 + p * 10, hy = -80 + p * 46;
    g.beginPath(); g.moveTo(22, -60); g.lineTo(hx, hy); g.lineWidth = 9; g.strokeStyle = c.orange; g.stroke();
    g.beginPath(); g.arc(hx, hy, 8, 0, TAU); g.fillStyle = this.dust(g, c.orange); g.fill(); g.lineWidth = 2; g.strokeStyle = P.chalk; g.stroke();
    g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(hx - 4 + i * 4 + 3.5, hy - 9); g.arc(hx - 4 + i * 4, hy - 9, 3.5, 0, TAU); } g.fillStyle = c.red; g.fill();   // the comb
    g.beginPath(); g.moveTo(hx + 6, hy - 2); g.lineTo(hx + 16, hy + 2); g.lineTo(hx + 6, hy + 4); g.fillStyle = c.yellow; g.fill();
    g.beginPath(); g.ellipse(hx + 2, hy + 9, 2.5, 4, 0, 0, TAU); g.fillStyle = c.red; g.fill();
    g.restore();
  }

  // the peacock: a blue neck and breast, a crest, and its train: trailing behind it, or fanned out in a great half
  // circle of eyes. fan: 0 trailing to 1 fanned
  peacock(g, x, y, h, dir, ph, fan) {
    const P = this.pal, c = P.c, out = P.chalk;
    g.save(); g.translate(x, y); g.scale(dir * h / 100, h / 100);
    const eye = (ex, ey, s) => { for (const [rad, col] of [[s, c.marigold], [s * 0.72, c.teal], [s * 0.42, c.blue]]) { g.beginPath(); g.arc(ex, ey, rad, 0, TAU); g.fillStyle = col; g.fill(); } };
    if (fan > 0.03) {   // the fan, standing up behind the body
      const n = 15, R = 150 * fan, cx = -6, cy = -52;
      for (let i = 0; i < n; i++) {
        const a = Math.PI + 0.12 + (i / (n - 1)) * (Math.PI - 0.24), sway = Math.sin(this.t * 6 + i) * 0.015 * fan;
        g.beginPath(); leaf(g, cx, cy, a + sway, R, R * 0.2); g.fillStyle = this.dust(g, i % 2 ? c.green : c.leaf); g.fill(); g.lineWidth = 1.8; g.strokeStyle = out; g.stroke();
        eye(cx + Math.cos(a + sway) * R * 0.84, cy + Math.sin(a + sway) * R * 0.84, 9 * fan + 2);
      }
    }
    if (fan < 0.97) {   // the train, trailing on the ground
      const k = 1 - fan;
      for (let i = 0; i < 5; i++) {
        const a = Math.PI - 0.08 - i * 0.06;
        g.beginPath(); leaf(g, -14, -46 + i * 2, a, 130 * k, 24); g.fillStyle = this.dust(g, i % 2 ? c.green : c.leaf); g.fill(); g.lineWidth = 1.8; g.strokeStyle = out; g.stroke();
      }
      for (let j = 0; j < 4; j++) eye(-50 - j * 26 * k, -40 + j * 4, 6);
    }
    g.beginPath(); for (const lx of [-4, 8]) { g.moveTo(lx, -34); g.lineTo(lx + 2, 0); } g.lineWidth = 3.5; g.strokeStyle = c.grey; g.stroke();
    // the body, the wing, the neck and head
    g.beginPath(); g.ellipse(0, -46, 24, 15, -0.15, 0, TAU); g.fillStyle = this.dust(g, c.blue); g.fill(); g.lineWidth = 2.2; g.strokeStyle = out; g.stroke();
    g.beginPath(); g.ellipse(-6, -48, 14, 9, -0.2, 0, TAU); g.fillStyle = this.dust(g, c.earth); g.fill();
    const nod = Math.sin(ph) * 3;
    g.beginPath(); g.moveTo(10, -56); g.quadraticCurveTo(20, -74, 18 + nod, -92); g.lineTo(26 + nod, -92); g.quadraticCurveTo(28, -70, 22, -46); g.closePath(); g.fillStyle = this.dust(g, c.blue); g.fill(); g.stroke();
    g.beginPath(); g.arc(22 + nod, -95, 7, 0, TAU); g.fillStyle = this.dust(g, c.blue); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(28 + nod, -97); g.lineTo(36 + nod, -94); g.lineTo(28 + nod, -92); g.fillStyle = c.cream; g.fill();
    g.beginPath(); g.moveTo(18 + nod, -97); g.lineTo(26 + nod, -96); g.lineWidth = 1.6; g.strokeStyle = out; g.stroke();
    for (let i = 0; i < 3; i++) { const cx = 18 + nod + i * 3, cy = -112 + Math.abs(i - 1) * 2; g.beginPath(); g.moveTo(22 + nod, -101); g.lineTo(cx, cy); g.lineWidth = 1.4; g.strokeStyle = c.blue; g.stroke(); g.beginPath(); g.arc(cx, cy, 2.4, 0, TAU); g.fillStyle = c.teal; g.fill(); }
    g.restore();
  }

  // a bullock cart: two decorated bullocks, the shafts running back to a cart under a striped hood on one big wheel,
  // its driver sitting up front
  cart(g, x, y, h, dir, ph) {
    const P = this.pal, c = P.c, lw = Math.max(1, h * 0.035), R = h * 0.42, ay = y - R, front = x + dir * h * 0.5, back = x - dir * h * 0.7;
    this.bullock(g, x + dir * h * 1.72, y + h * 0.03, h * 0.85, dir, ph + 1.3, 1);
    this.bullock(g, x + dir * h * 1.55, y - h * 0.03, h * 0.85, dir, ph, 1);
    g.beginPath(); g.moveTo(front, ay - h * 0.09); g.lineTo(x + dir * h * 1.9, y - h * 0.74);
    g.lineWidth = lw * 1.6; g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = lw; g.strokeStyle = c.brown; g.stroke();
    // the hood: a half barrel of cloth in stripes
    const x0 = Math.min(back, front), x1 = Math.max(back, front), top = ay - h * 0.62;
    g.beginPath(); g.moveTo(x0, ay - h * 0.12); g.lineTo(x0, top + h * 0.12); g.quadraticCurveTo((x0 + x1) / 2, top - h * 0.12, x1, top + h * 0.12); g.lineTo(x1, ay - h * 0.12); g.closePath();
    g.fillStyle = this.dust(g, c.teal); g.fill(); g.lineWidth = lw; g.strokeStyle = P.chalk; g.stroke();
    g.save(); g.clip(); g.beginPath(); for (let i = 1; i < 6; i++) { const sx = lerp(x0, x1, i / 6); g.moveTo(sx, ay); g.lineTo(sx, top - h * 0.2); } g.lineWidth = h * 0.06; g.strokeStyle = c.yellow; g.stroke(); g.restore();
    g.beginPath(); g.rect(x0, ay - h * 0.16, x1 - x0, h * 0.08); g.fillStyle = this.dust(g, c.brown); g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = P.chalk; g.stroke();
    // the wheel turns as it rolls: a yellow rim, red spokes
    const a0 = x / R;
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = a0 + i / 10 * TAU; g.moveTo(x + Math.cos(a) * R * 0.16, ay + Math.sin(a) * R * 0.16); g.lineTo(x + Math.cos(a) * R, ay + Math.sin(a) * R); }
    g.lineWidth = lw * 1.1; g.strokeStyle = c.red; g.stroke();
    g.beginPath(); g.arc(x, ay, R, 0, TAU); g.lineWidth = lw * 2.4; g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = lw * 1.5; g.strokeStyle = c.yellow; g.stroke();
    g.beginPath(); g.arc(x, ay, R * 0.18, 0, TAU); g.fillStyle = this.dust(g, c.brown); g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = P.chalk; g.stroke();
    this.person(g, x + dir * h * 0.42, ay - h * 0.14, h * 0.8, { dir, sit: true, arms: 'plough', c1: 'red', c2: 'cream' });
  }

  /* ---------- the still part ---------- */

  paint() {
    const W = this.W, H = this.H, k = this.k, P = this.pal, r = rngOf(this.seed + 5);
    const cv = this.back || (this.back = document.createElement('canvas'));
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    // the floor: red oxide, polished by feet, mottled, with a fine grain
    g.fillStyle = P.floor; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 220; i++) { const x = r() * W, y = r() * H, rad = H * (0.03 + r() * 0.1); const f = g.createRadialGradient(x, y, 0, x, y, rad); const col = r() < 0.55 ? '#000000' : '#ffd9b8'; f.addColorStop(0, rgba(col, 0.03 + r() * 0.03)); f.addColorStop(1, rgba(col, 0)); g.fillStyle = f; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const grain = this.grainTile(); g.globalAlpha = 0.07; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    this.lamps = []; this.doors = [];
    this.border(g);
    this.hills(g, r);
    // the village line. At the left a tiled house and a thatched one, and the banyan with its platform; at the right
    // two palms, a tiled house with a tulsi before it, a haystack and another thatched house
    const L = this.line;
    for (const [fx, s] of [[0.715, 1], [0.905, 0.9]]) this.palm(g, W * fx, L, H * 0.2 * s, r);
    this.house(g, W * 0.05, L, H * 0.105, 'tile', 1, true);
    this.house(g, W * 0.135, L, H * 0.13, 'thatch', -1);
    this.banyan(g, W * 0.25, L, H * 0.24 * clamp(W / H / 1.6, 0.82, 1), r);   // a little smaller on narrow screens, clear of the search box
    this.house(g, W * 0.79, L, H * 0.13, 'tile', 1);
    this.tulsi(g, W * 0.79 - H * 0.04, L + H * 0.04, H * 0.05);
    this.haystack(g, W * 0.872, L, H * 0.11);
    this.house(g, W * 0.955, L, H * 0.12, 'thatch', -1);
    // a kolam on every doorstep (the one at the far left is drawn in front of you at dawn)
    for (const d of this.doors) if (!d.live) this.kolam(g, d.x, L + H * 0.03, H * 0.024, 1);
    this.kolamAt = this.doors.find(d => d.live);
    // by day the well in the middle; and the field at the lower left
    if (!this.festive) this.well(g, W * 0.5, H * 0.8, H * 0.05);
    this.fieldPlot(g, r);
    if (P.X.fog) { const f = g.createLinearGradient(0, H * 0.3, 0, H); f.addColorStop(0, rgba(P.floor, 0)); f.addColorStop(1, rgba(mixHex(P.floor, '#d8c8b8', 0.3), 0.35 * P.X.fog)); g.fillStyle = f; g.fillRect(0, H * 0.3, W, H * 0.7); }
  }

  grainTile() {
    if (this._grain) return this._grain;
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d'), img = g.createImageData(160, 160), r = rngOf(17);
    for (let i = 0; i < img.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = r() * 255; }
    g.putImageData(img, 0, 0);
    return (this._grain = c);
  }

  // a border along the top and the bottom: a band of pink powder between lines of rice flour, little four-petalled
  // flowers on it in orange and yellow, a white dot between each two
  border(g) {
    const W = this.W, H = this.H, c = this.pal.c, s = H * 0.024, lw = Math.max(1, H * 0.0016);
    for (const y0 of [H * 0.003, H - s - H * 0.003]) {
      const mid = y0 + s / 2, step = s * 1.25;
      g.beginPath(); g.rect(-4, y0, W + 8, s); this.lay(g, c.pink, 0, false);
      g.beginPath(); g.moveTo(0, y0); g.lineTo(W, y0); g.moveTo(0, y0 + s); g.lineTo(W, y0 + s); this.flour(g, lw);
      let i = 0;
      for (let x = step / 2; x < W + step; x += step * 2, i++) {
        g.beginPath(); for (let j = 0; j < 4; j++) leaf(g, x, mid, j * Math.PI / 2 + Math.PI / 4, s * 0.46, s * 0.4);
        g.fillStyle = this.dust(g, i % 2 ? c.yellow : c.orange); g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = this.pal.chalk; g.stroke();
        g.beginPath(); g.arc(x, mid, s * 0.1, 0, TAU); g.fillStyle = c.red; g.fill();
        this.dots(g, [[x + step, mid]], s * 0.1);
      }
    }
  }

  // low hills far off behind the village at either side: round backs in three bands of green, each edged in a row of
  // rice-flour dots, little round trees on top
  hills(g, r) {
    const W = this.W, H = this.H, c = this.pal.c, L = this.line;
    for (const [fx, hw, hh, trees] of [[0.05, 0.3, 0.15, [0.3, 0.5, 0.74]], [0.88, 0.36, 0.14, [0.3, 0.46, 0.62]]]) {
      const x0 = W * fx, w0 = H * hw;
      let top = [];
      for (const [kk, col] of [[0, c.leaf], [0.3, c.green], [0.56, c.lime]]) {
        const w = w0 * (1 - kk * 0.3), cy = L - H * hh * (1 - kk) / 0.75;
        const at = u => { const v = 1 - u; return [v * v * v * (x0 - w) + 3 * v * v * u * (x0 - w * 0.45) + 3 * v * u * u * (x0 + w * 0.45) + u * u * u * (x0 + w), (v * v * v + u * u * u) * L + 3 * v * u * cy]; };
        if (!kk) top = at;
        g.beginPath(); g.moveTo(x0 - w, L); g.bezierCurveTo(x0 - w * 0.45, cy, x0 + w * 0.45, cy, x0 + w, L); g.closePath(); this.lay(g, col);
        const pts = []; let lx = -1e9, ly = 0;
        for (let u = 0.01; u < 0.995; u += 0.002) { const [px, py] = at(u); if (L - py < H * 0.006 || Math.hypot(px - lx, py - ly) < H * 0.012) continue; pts.push([px, py]); lx = px; ly = py; }
        this.dots(g, pts, Math.max(1, H * 0.0022));
      }
      for (const u of trees) {
        // a little tree: a trunk, a crown of three clumps edged in white, a leaf of lighter green on it
        const [px, py] = top(u + (r() - 0.5) * 0.05), th = H * (0.034 + r() * 0.01), cr = th * 0.3, ty = py - th * 0.62;
        g.beginPath(); g.moveTo(px, py + 1); g.lineTo(px, ty); g.lineWidth = Math.max(1.5, H * 0.0035); g.strokeStyle = c.brown; g.stroke();
        const blobs = [[px - cr * 0.7, ty - cr * 0.5, cr], [px + cr * 0.7, ty - cr * 0.5, cr], [px, ty - cr * 1.3, cr * 1.1]];
        const crown = () => { g.beginPath(); for (const [bx, by, br] of blobs) { g.moveTo(bx + br, by); g.arc(bx, by, br, 0, TAU); } };
        crown(); g.lineWidth = Math.max(2, H * 0.0035); g.strokeStyle = this.pal.chalk; g.stroke();
        crown(); g.fillStyle = this.dust(g, c.green); g.fill();
        g.beginPath(); leaf(g, px, ty - cr * 0.4, -Math.PI / 2 - 0.3, cr * 1.4, cr * 0.9); g.fillStyle = this.dust(g, c.lime); g.fill();
      }
    }
  }

  // a house of mud seen from its long side, on a red plinth dotted with white: ochre walls with a teal dado, a door in
  // a yellow frame with mango leaves and marigolds strung over it, a blue window with white bars, and a roof of thatch
  // or of country tiles. door: the side the door is on. live: its doorstep's kolam is drawn at dawn
  house(g, x, y, s, kind, door, live = false) {
    const P = this.pal, c = P.c, lw = Math.max(1, s * 0.016), w = s, h = s * 0.42, pl = s * 0.07, wy = y - pl, top = wy - h;
    g.beginPath(); g.rect(x - w * 0.56, wy, w * 1.12, pl); this.lay(g, c.red, lw);
    const pd = []; for (let ex = -w * 0.5; ex <= w * 0.5; ex += w * 0.06) pd.push([x + ex, wy + pl / 2]); this.dots(g, pd, Math.max(0.8, s * 0.01));
    g.beginPath(); g.rect(x - w / 2, top, w, h); this.lay(g, c.ochre, lw);
    g.beginPath(); g.rect(x - w / 2, wy - h * 0.16, w, h * 0.16); this.lay(g, c.teal, lw * 0.8, false);
    const wav = []; for (let ex = -w * 0.47; ex <= w * 0.47; ex += w * 0.045) wav.push([x + ex, wy - h * 0.08]); this.dots(g, wav, Math.max(0.8, s * 0.009));
    // the door
    const dx = x + door * w * 0.18, dw = w * 0.16, dh = h * 0.7;
    g.beginPath(); g.rect(dx - dw * 0.72, wy - dh - dw * 0.3, dw * 1.44, dh + dw * 0.3); this.lay(g, c.yellow, lw * 0.8, false);
    g.beginPath(); g.moveTo(dx - dw / 2, wy); g.lineTo(dx - dw / 2, wy - dh); g.lineTo(dx + dw / 2, wy - dh); g.lineTo(dx + dw / 2, wy); g.closePath(); this.lay(g, c.brown, lw * 0.8, false);
    g.beginPath(); g.moveTo(dx, wy); g.lineTo(dx, wy - dh); g.lineWidth = lw * 0.7; g.strokeStyle = c.dark; g.stroke();
    // the toran: mango leaves hanging, a marigold between each two
    const ty = wy - dh - dw * 0.34, n = 7;
    g.beginPath(); for (let i = 0; i < n; i++) { const lx = lerp(dx - dw * 0.8, dx + dw * 0.8, i / (n - 1)); leaf(g, lx, ty, Math.PI / 2, s * 0.06, s * 0.04); }
    g.fillStyle = this.dust(g, c.green); g.fill();
    g.beginPath(); for (let i = 0; i < n - 1; i++) { const lx = lerp(dx - dw * 0.8, dx + dw * 0.8, (i + 0.5) / (n - 1)); g.moveTo(lx + s * 0.014, ty + s * 0.012); g.arc(lx, ty + s * 0.012, s * 0.014, 0, TAU); }
    g.fillStyle = c.orange; g.fill();
    g.beginPath(); g.moveTo(dx - dw * 0.85, ty); g.lineTo(dx + dw * 0.85, ty); g.lineWidth = lw * 0.6; g.strokeStyle = P.chalk; g.stroke();
    // the window
    const vx = x - door * w * 0.24, vw = w * 0.14, vh = h * 0.3, vy = top + h * 0.26;
    g.beginPath(); g.rect(vx - vw / 2, vy, vw, vh); this.lay(g, c.blue, lw * 0.8, false);
    g.beginPath(); for (const u of [0.25, 0.5, 0.75]) { g.moveTo(vx - vw / 2 + vw * u, vy); g.lineTo(vx - vw / 2 + vw * u, vy + vh); } g.lineWidth = lw * 0.8; g.strokeStyle = P.chalk; g.stroke();
    // a flower painted on the wall under the window
    const fy = vy + vh + h * 0.16;
    g.beginPath(); for (let i = 0; i < 6; i++) leaf(g, vx, fy, i / 6 * TAU, s * 0.035, s * 0.03); g.fillStyle = this.dust(g, c.pink); g.fill();
    this.dots(g, [[vx, fy]], Math.max(0.8, s * 0.011));
    // the roof
    if (kind === 'tile') {
      const eh = s * 0.26, ex = w * 0.62, rx = w * 0.44, ey = top + h * 0.06, ry = ey - eh;
      g.beginPath(); g.moveTo(x - ex, ey); g.lineTo(x - rx, ry); g.lineTo(x + rx, ry); g.lineTo(x + ex, ey); g.closePath(); this.lay(g, c.terracotta, lw);
      const m = Math.round(ex * 2 / (s * 0.06)), at = (u, v) => [lerp(lerp(x - rx, x + rx, u), lerp(x - ex, x + ex, u), v), lerp(ry, ey, v)];
      g.beginPath();
      for (const v of [0.25, 0.5, 0.75, 1]) for (let i = 0; i < m; i++) { const [ax, ay] = at(i / m, v), [bx] = at((i + 1) / m, v), hm = (bx - ax) / 2; g.moveTo(ax, ay); g.quadraticCurveTo(ax + hm, ay + hm * 1.3, bx, ay); }
      g.lineWidth = lw * 0.8; g.strokeStyle = P.chalk; g.stroke();
      g.beginPath(); g.moveTo(x - rx - s * 0.02, ry); g.lineTo(x + rx + s * 0.02, ry); g.lineWidth = lw * 3; g.strokeStyle = c.brown; g.stroke(); this.flour(g, lw * 0.7, false);
    } else {
      const eh = s * 0.36, ex = w * 0.64, rx = w * 0.4, ey = top + h * 0.1, ry = ey - eh, sag = s * 0.025;
      g.beginPath(); g.moveTo(x - ex, ey);
      g.quadraticCurveTo(x - ex + (ex - rx) * 0.12, ry + eh * 0.18, x - rx, ry);
      g.quadraticCurveTo(x, ry + sag * 2, x + rx, ry);
      g.quadraticCurveTo(x + ex - (ex - rx) * 0.12, ry + eh * 0.18, x + ex, ey);
      g.closePath(); this.lay(g, c.straw, lw);
      // the thatch: darker strokes from the ridge down, bound across in red, its ends a fringe under the eaves
      const m = Math.round(ex * 2 / (s * 0.032)), at = (u, v) => { const b = 2 * u - 1, rp = [x + b * rx, ry + sag * (1 - b * b)]; return [lerp(rp[0], x + b * ex, v), lerp(rp[1], ey, v)]; };
      g.beginPath();
      for (let i = 1; i < m; i++) { const u = i / m, [ax, ay] = at(u, 0.05), [bx, by] = at(u, 1); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx + (u - 0.5) * s * 0.03, by + s * 0.03); }
      g.lineWidth = lw * 0.7; g.strokeStyle = c.earth; g.stroke();
      for (const v of [0.38, 0.72]) { g.beginPath(); for (let i = 0; i <= 20; i++) { const [ax, ay] = at(i / 20, v); i ? g.lineTo(ax, ay) : g.moveTo(ax, ay); } g.lineWidth = lw * 2.2; g.strokeStyle = c.red; g.stroke(); }
      g.beginPath(); for (let i = 0; i <= 16; i++) { const [ax, ay] = at(i / 16, 0); i ? g.lineTo(ax, ay) : g.moveTo(ax, ay); } g.lineWidth = lw * 3; g.strokeStyle = c.brown; g.stroke(); this.flour(g, lw * 0.7, false);
      const kn = []; for (let i = 1; i < 6; i++) kn.push(at(i / 6, 0)); this.dots(g, kn, lw * 1.8);
    }
    if (this.festive) this.lamps.push([dx - door * dw * 1.15, wy, s * 0.03]);
    this.doors.push({ x: dx, live });
  }

  // the tulsi before a house: a little square stand painted pink with a niche in it, holy basil growing from its top
  tulsi(g, x, y, s) {
    const c = this.pal.c, lw = Math.max(1, s * 0.03);
    g.beginPath(); g.moveTo(x - s * 0.24, y); g.lineTo(x - s * 0.2, y - s * 0.5); g.lineTo(x + s * 0.2, y - s * 0.5); g.lineTo(x + s * 0.24, y); g.closePath(); this.lay(g, c.pink, lw);
    g.beginPath(); g.rect(x - s * 0.27, y - s * 0.58, s * 0.54, s * 0.08); this.lay(g, c.yellow, lw, false);
    g.beginPath(); g.moveTo(x - s * 0.08, y - s * 0.1); g.lineTo(x - s * 0.08, y - s * 0.28); g.arc(x, y - s * 0.28, s * 0.08, Math.PI, 0); g.lineTo(x + s * 0.08, y - s * 0.1); g.closePath(); this.lay(g, c.dark, lw, false);
    g.beginPath(); g.moveTo(x, y - s * 0.58); g.lineTo(x, y - s * 1.05); g.lineWidth = lw * 1.3; g.strokeStyle = c.brown; g.stroke();
    g.beginPath(); for (let i = 0; i < 7; i++) { const sd = i % 2 ? 1 : -1; leaf(g, x, y - s * (0.66 + i * 0.055), -Math.PI / 2 + sd * (1.1 - i * 0.1), s * 0.2, s * 0.16); } leaf(g, x, y - s * 1.04, -Math.PI / 2, s * 0.14, s * 0.12);
    g.fillStyle = this.dust(g, c.green); g.fill();
    if (this.festive) this.lamps.push([x, y - s * 0.12, s * 0.07]);
  }

  // the banyan at the heart of the village: a stout trunk rising from a round platform, its limbs spreading wide
  // under a broad crown of leaves in two greens, red figs among them, roots hanging from the limbs
  banyan(g, x, y, h, r) {
    const P = this.pal, c = P.c, lw = Math.max(1, h * 0.011), dense = LEAVES[this.look.season] ?? 0.9, figs = [];
    const pw = h * 0.3, ph = h * 0.06, py = y - ph, fork = [x, y - h * 0.42], cx = x, cy = y - h * 0.72, rx = h * 0.5, ry = h * 0.25;
    // the limbs, grown first so the roots know where to hang from; none reaches out of the crown
    const limbs = [];
    const inside = (px, py0) => { const q = Math.hypot((px - cx) / rx, (py0 - cy) / (py0 < cy ? ry : ry * 1.6)); return q > 0.92 ? [cx + (px - cx) * 0.92 / q, cy + (py0 - cy) * 0.92 / q] : [px, py0]; };
    const grow = (px, py0, ang, len, depth) => {
      const bend = (r() - 0.5) * 0.3, [ex, ey] = inside(px + Math.cos(ang) * len, py0 + Math.sin(ang) * len);
      limbs.push([px, py0, ex, ey, depth]);
      if (depth === 0) return;
      for (const sd of [-1, 1]) grow(ex, ey, ang + bend + sd * (0.32 + r() * 0.22), len * (0.66 + r() * 0.1), depth - 1);
    };
    for (const a of [-2.45, -2.05, -1.75, -1.57, -1.39, -1.09, -0.69]) grow(fork[0], fork[1], a + (r() - 0.5) * 0.1, h * (0.12 + 0.075 * Math.abs(Math.cos(a))), 3);
    // the roots, hanging in strands from under the crown; over the platform they stop above the elders' heads
    for (let i = 0; i < 9; i++) {
      const hx = x + (i / 8 - 0.5) * rx * 1.6 + (r() - 0.5) * h * 0.03, hy = cy + ry * 0.4, over = Math.abs(hx - x) < pw * 0.92;
      if (Math.abs(hx - x) < h * 0.06) continue;
      const end = over ? Math.min(hy + h * (0.12 + r() * 0.1), py - h * 0.36) : hy + h * (0.14 + r() * 0.16);
      g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + h * 0.01, (hy + end) / 2, hx - h * 0.004, end);
      g.lineWidth = lw * 0.9; g.strokeStyle = c.earth; g.stroke();
      if (r() < 0.6) { g.beginPath(); g.moveTo(hx + h * 0.012, hy); g.lineTo(hx + h * 0.014, hy + (end - hy) * 0.6); g.stroke(); }
    }
    // the platform: a band of red with white dots, a yellow top edged in white
    g.beginPath(); g.rect(x - pw, py, pw * 2, ph); this.lay(g, c.red, lw);
    const pd = []; for (let dx = -pw * 0.92; dx <= pw * 0.92; dx += h * 0.03) pd.push([x + dx, py + ph * 0.6]); this.dots(g, pd, lw);
    g.beginPath(); g.ellipse(x, py, pw, ph * 0.38, 0, 0, TAU); this.lay(g, c.yellow, lw, false);
    this.platform = { x, y: py, pw };
    if (this.festive) for (const sd of [-1, 1]) this.lamps.push([x + sd * pw * 0.6, py + ph * 0.1, h * 0.02]);
    // the trunk, flaring at its foot, with lines of bark
    g.beginPath(); g.moveTo(x - h * 0.07, py); g.quadraticCurveTo(x - h * 0.035, py - h * 0.05, x - h * 0.04, py - h * 0.18); g.lineTo(x - h * 0.03, fork[1]); g.lineTo(x + h * 0.03, fork[1]); g.lineTo(x + h * 0.04, py - h * 0.18); g.quadraticCurveTo(x + h * 0.035, py - h * 0.05, x + h * 0.07, py); g.closePath();
    this.lay(g, c.brown, lw);
    g.beginPath(); for (const dx of [-0.02, 0, 0.02]) { g.moveTo(x + h * dx, py - h * 0.02); g.lineTo(x + h * dx * 0.8, fork[1] + h * 0.03); } g.lineWidth = lw * 0.8; g.strokeStyle = c.earth; g.stroke();
    for (const [ax, ay, bx, by, depth] of limbs) { g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineWidth = lw * (0.8 + depth * 0.9); g.strokeStyle = depth === 3 ? c.brown : c.earth; g.stroke(); }
    // the crown: clumps of dark green over the limbs, lighter clumps on them, leaves edged in white, red figs
    const clumps = [];
    for (let i = 0; i < 44; i++) {
      const a = i < 18 ? Math.PI + (i + 0.5) / 18 * Math.PI : r() * TAU, d = i < 18 ? 0.84 : Math.sqrt(r()) * 0.75;   // a ring round the top, then the inside
      clumps.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * (Math.sin(a) > 0 ? 0.7 : 1), h * (0.09 + r() * 0.04) * (0.7 + dense * 0.3)]);
    }
    // stroked in white first and filled over, so only the crown's scalloped outline stays white
    const crown = () => { g.beginPath(); for (const [px, py0, cr] of clumps) { g.moveTo(px + cr, py0); g.arc(px, py0, cr, 0, TAU); } };
    crown(); g.lineWidth = lw * 3; g.strokeStyle = P.chalk; g.stroke();
    crown(); this.lay(g, c.leaf, 0, false);
    g.beginPath(); for (const [px, py0, cr] of clumps) { const q = cr * 0.55; g.moveTo(px - cr * 0.2 + q, py0 - cr * 0.25); g.arc(px - cr * 0.2, py0 - cr * 0.25, q, 0, TAU); } g.fillStyle = this.dust(g, c.green); g.fill();
    g.beginPath();
    for (let i = 0; i < 70 * dense; i++) {
      const [px, py0, cr] = clumps[i % clumps.length], a = r() * TAU, d = r() * cr * 0.9, lx = px + Math.cos(a) * d, ly = py0 + Math.sin(a) * d;
      leaf(g, lx, ly, -Math.PI / 2 + (lx - cx) / rx * 1.1 + (r() - 0.5) * 0.7, h * 0.045, h * 0.034);
      if (i % 3 === 0) figs.push([lx + h * 0.012, ly + h * 0.02]);
    }
    g.fillStyle = this.dust(g, c.lime); g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = P.chalk; g.stroke();
    g.beginPath(); for (const [fx, fy] of figs) { g.moveTo(fx + h * 0.008, fy); g.arc(fx, fy, h * 0.008, 0, TAU); } g.fillStyle = c.red; g.fill();
  }

  palm(g, x, y, h, r) {
    const P = this.pal, c = P.c, lw = Math.max(1, h * 0.014), top = [x + h * 0.06, y - h];
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - h * 0.04, y - h * 0.5, top[0], top[1]);
    g.lineWidth = lw * 3.6; g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = lw * 2.6; g.strokeStyle = c.brown; g.stroke();
    g.beginPath(); for (let i = 1; i < 12; i++) { const u = i / 12, px = lerp(x, top[0], u) - Math.sin(u * Math.PI) * h * 0.02, py = lerp(y, top[1], u); g.moveTo(px - h * 0.014, py); g.lineTo(px + h * 0.014, py); }
    g.lineWidth = lw * 0.8; g.strokeStyle = c.ochre; g.stroke();
    // the fronds: long leaves arching out and down, each with a white rib
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI - 0.05 + i / 7 * (Math.PI + 0.1) + (r() - 0.5) * 0.12, len = h * (0.26 + r() * 0.06);
      const ex = top[0] + Math.cos(a) * len, ey = top[1] + Math.sin(a) * len * 0.5 + len * 0.28, mx = top[0] + Math.cos(a) * len * 0.5, my = top[1] - len * 0.22;
      g.beginPath(); g.moveTo(top[0], top[1]); g.quadraticCurveTo(mx, my - h * 0.06, ex, ey); g.quadraticCurveTo(mx, my + h * 0.06, top[0], top[1]);
      this.lay(g, i % 2 ? c.green : c.leaf, 0, false);
      g.beginPath(); g.moveTo(top[0], top[1]); g.quadraticCurveTo(mx, my, ex, ey);
      for (let j = 1; j < 7; j++) {   // the leaflets, ticked off the rib
        const u = j / 7, v = 1 - u, bx = v * v * top[0] + 2 * v * u * mx + u * u * ex, by = v * v * top[1] + 2 * v * u * my + u * u * ey, tx = 2 * v * (mx - top[0]) + 2 * u * (ex - mx), ty = 2 * v * (my - top[1]) + 2 * u * (ey - my), tl = Math.hypot(tx, ty) || 1, wv = h * 0.028 * Math.sin(u * Math.PI);
        for (const sd of [-1, 1]) { g.moveTo(bx, by); g.lineTo(bx + (-ty / tl * sd) * wv + tx / tl * wv * 0.6, by + (tx / tl * sd) * wv + ty / tl * wv * 0.6); }
      }
      g.lineWidth = lw * 0.6; g.strokeStyle = P.chalk; g.stroke();
    }
    g.beginPath(); for (let i = 0; i < 4; i++) { const px = top[0] + (i - 1.5) * h * 0.025; g.moveTo(px + h * 0.013, top[1] + h * 0.04); g.arc(px, top[1] + h * 0.04, h * 0.013, 0, TAU); }
    this.lay(g, c.earth, lw * 0.6, false);
  }

  // a haystack: a golden dome on a low base, combed in lines and roped round in red, its pole standing out of the top
  haystack(g, x, y, s) {
    const c = this.pal.c, lw = Math.max(1, s * 0.018), bw = s * 0.28, bh = s * 0.2, dw = s * 0.36, dh = s * 0.46, by = y - bh;
    g.beginPath(); g.moveTo(x - bw, y); g.lineTo(x - bw * 1.1, by); g.lineTo(x + bw * 1.1, by); g.lineTo(x + bw, y); g.closePath(); this.lay(g, c.earth, lw);
    g.beginPath(); g.ellipse(x, by, dw, dh, 0, Math.PI, 0); g.closePath(); this.lay(g, c.straw, lw);
    g.beginPath();
    for (let i = -3; i <= 3; i++) { g.moveTo(x, by - dh); g.quadraticCurveTo(x + i / 4 * dw * 1.15, by - dh * 0.75, x + i / 4 * dw, by); }
    for (let i = -4; i <= 4; i++) { g.moveTo(x + i / 5 * bw, by + 2); g.lineTo(x + i / 5 * bw * 0.95, y - 2); }
    g.lineWidth = lw * 0.7; g.strokeStyle = c.brown; g.stroke();
    g.beginPath(); g.ellipse(x, by, dw * 0.94, dh * 0.5, 0, Math.PI * 1.04, Math.PI * 1.96); g.lineWidth = lw * 2; g.strokeStyle = c.red; g.stroke();
    g.beginPath(); g.moveTo(x, by - dh); g.lineTo(x + s * 0.015, by - dh - s * 0.14); g.lineWidth = lw * 1.6; g.strokeStyle = c.brown; g.stroke();
  }

  // the well: a ring of grey stone dotted in white round dark blue water, two posts, a beam and a yellow pulley
  well(g, x, y, s) {
    const P = this.pal, c = P.c, lw = Math.max(1, s * 0.05);
    g.beginPath(); g.ellipse(x, y, s * 1.1, s * 0.42, 0, 0, TAU); this.lay(g, c.grey, lw);
    g.beginPath(); g.ellipse(x, y, s * 0.78, s * 0.27, 0, 0, TAU); this.lay(g, c.blue, lw * 0.8, false);
    const rim = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; rim.push([x + Math.cos(a) * s * 0.94, y + Math.sin(a) * s * 0.345]); } this.dots(g, rim, lw * 0.6);
    g.beginPath(); g.moveTo(x - s * 0.9, y); g.lineTo(x - s * 0.9, y - s * 1.6); g.moveTo(x + s * 0.9, y); g.lineTo(x + s * 0.9, y - s * 1.6); g.moveTo(x - s * 1.05, y - s * 1.6); g.lineTo(x + s * 1.05, y - s * 1.6);
    g.lineWidth = lw * 2.4; g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = lw * 1.4; g.strokeStyle = c.brown; g.stroke();
    g.beginPath(); g.arc(x, y - s * 1.6, s * 0.17, 0, TAU); this.lay(g, c.yellow, lw * 0.6, false);
  }

  // the field at the lower left: bands of earth between banks of rice-flour dashes, and the season's crop (furrows,
  // seedlings in rows, or ripe grain with its ears hanging, half of it cut and tied into sheaves)
  fieldPlot(g, r) {
    const W = this.W, H = this.H, c = this.pal.c, x0 = W * 0.025, x1 = W * 0.3, y0 = H * 0.71, y1 = H * 0.875, lw = Math.max(1, H * 0.0016);
    this.plot = { x0, x1, y0, y1 };
    for (let i = 0; i < 5; i++) { g.beginPath(); g.rect(x0, lerp(y0, y1, i / 5), x1 - x0, (y1 - y0) / 5); this.lay(g, i % 2 ? c.earth : mixHex(c.earth, c.brown, 0.4), 0, false); }
    g.setLineDash([H * 0.008, H * 0.006]); g.beginPath();
    for (let i = 0; i <= 5; i++) { const y = lerp(y0, y1, i / 5); g.moveTo(x0, y); g.lineTo(x1, y); }
    g.moveTo(x0, y0); g.lineTo(x0, y1); g.moveTo(x1, y0); g.lineTo(x1, y1);
    g.lineWidth = lw * 1.4; g.strokeStyle = this.pal.chalk; g.stroke(); g.setLineDash([]);
    if (this.field === 'plough') {
      g.beginPath(); for (let i = 0; i < 5; i++) for (const v of [0.35, 0.7]) { const y = lerp(y0, y1, (i + v) / 5); g.moveTo(x0 + H * 0.008, y); g.lineTo(x1 - H * 0.008, y); }
      g.lineWidth = lw; g.strokeStyle = c.brown; g.stroke();
    } else if (this.field === 'plant') {
      g.beginPath();
      for (let i = 0; i < 5; i++) for (let x = x0 + H * 0.012; x < x1 - H * 0.006; x += H * 0.018) {
        const y = lerp(y0, y1, (i + 0.5) / 5) + H * 0.008, ht = H * (0.013 + r() * 0.003);
        g.moveTo(x, y); g.lineTo(x, y - ht);
        g.moveTo(x, y); g.quadraticCurveTo(x - ht * 0.15, y - ht * 0.6, x - ht * 0.55, y - ht * 0.8);
        g.moveTo(x, y); g.quadraticCurveTo(x + ht * 0.15, y - ht * 0.6, x + ht * 0.55, y - ht * 0.8);
      }
      g.lineWidth = lw * 1.5; g.strokeStyle = c.lime; g.stroke();
    } else if (this.field === 'reap') {
      const ears = [];
      g.beginPath();
      for (let i = 0; i < 5; i++) for (let x = lerp(x0, x1, 0.36); x < x1 - H * 0.006; x += H * 0.014) {
        const y = lerp(y0, y1, (i + 0.5) / 5) + H * 0.01, ht = H * (0.022 + r() * 0.004);
        g.moveTo(x, y); g.quadraticCurveTo(x - H * 0.002, y - ht * 0.7, x + H * 0.001, y - ht);
        ears.push([x + H * 0.001, y - ht, ht]);
      }
      g.lineWidth = lw * 1.3; g.strokeStyle = c.yellow; g.stroke();
      g.beginPath(); for (const [x, y, ht] of ears) leaf(g, x, y, 0.75, ht * 0.5, ht * 0.34); g.fillStyle = this.dust(g, c.marigold); g.fill();
      // sheaves on the cut part: stalks bound at the waist in red, splaying out above and below
      for (const fx of [0.1, 0.2]) {
        const sx = lerp(x0, x1, fx / 0.3), base = y1 - H * 0.012, tie = base - H * 0.02;
        g.beginPath();
        for (let j = -3; j <= 3; j++) { g.moveTo(sx + j * H * 0.0028, base); g.lineTo(sx + j * H * 0.0012, tie); g.quadraticCurveTo(sx + j * H * 0.0015, tie - H * 0.015, sx + j * H * 0.006, tie - H * 0.032); }
        g.lineWidth = lw * 1.6; g.strokeStyle = c.yellow; g.stroke();
        g.beginPath(); for (let j = -3; j <= 3; j++) leaf(g, sx + j * H * 0.006, tie - H * 0.032, -Math.PI / 2 + j * 0.22, H * 0.01, H * 0.007); g.fillStyle = this.dust(g, c.marigold); g.fill();
        g.beginPath(); g.moveTo(sx - H * 0.006, tie); g.lineTo(sx + H * 0.006, tie); g.lineWidth = lw * 2.6; g.strokeStyle = c.red; g.stroke();
      }
    }
  }

  // a kolam on the ground before a door, seen a little from above: rings of white dots, petals of pink and orange
  // round a yellow middle with green leaves between, a ring of white loops round it all. p (0 to 1) is how much of it
  // has been drawn: the dots first, then the petals, then the rest
  kolam(g, x, y, R, p) {
    const P = this.pal, c = P.c, q = (a, b) => clamp((p - a) / (b - a), 0, 1), lw = Math.max(0.8, R * 0.05);
    g.save(); g.translate(x, y); g.scale(1, 0.5);
    const np = Math.floor(8 * q(0.25, 0.6) + 1e-6);
    for (let i = 0; i < np; i++) { const a = i / 8 * TAU - Math.PI / 2; g.beginPath(); leaf(g, Math.cos(a) * R * 0.18, Math.sin(a) * R * 0.18, a, R * 0.62, R * 0.46); g.fillStyle = this.dust(g, i % 2 ? c.orange : c.pink); g.fill(); g.lineWidth = lw; g.strokeStyle = P.chalk; g.stroke(); }
    const nl = Math.floor(8 * q(0.6, 0.75) + 1e-6);
    if (nl) { g.beginPath(); for (let i = 0; i < nl; i++) { const a = (i + 0.5) / 8 * TAU - Math.PI / 2; leaf(g, Math.cos(a) * R * 0.3, Math.sin(a) * R * 0.3, a, R * 0.4, R * 0.26); } g.fillStyle = this.dust(g, c.green); g.fill(); }
    if (p > 0.75) { g.beginPath(); g.arc(0, 0, R * 0.2, 0, TAU); g.fillStyle = this.dust(g, c.yellow); g.fill(); g.lineWidth = lw; g.strokeStyle = P.chalk; g.stroke(); }
    const nr = Math.floor(16 * q(0.8, 1) + 1e-6);
    if (nr) { g.beginPath(); for (let i = 0; i < nr; i++) { const a = i / 16 * TAU - Math.PI / 2; g.moveTo(Math.cos(a - 0.17) * R * 0.92, Math.sin(a - 0.17) * R * 0.92); g.quadraticCurveTo(Math.cos(a) * R * 1.18, Math.sin(a) * R * 1.18, Math.cos(a + 0.17) * R * 0.92, Math.sin(a + 0.17) * R * 0.92); } g.lineWidth = lw * 1.2; g.strokeStyle = P.chalk; g.stroke(); }
    const pts = [], nd = Math.floor(24 * q(0, 0.25) + 1e-6);
    for (let i = 0; i < nd; i++) pts.push(i < 16 ? [Math.cos(i / 16 * TAU) * R * 0.92, Math.sin(i / 16 * TAU) * R * 0.92] : [Math.cos((i - 16 + 0.5) / 8 * TAU) * R * 0.62, Math.sin((i - 16 + 0.5) / 8 * TAU) * R * 0.62]);
    this.dots(g, pts, R * 0.06);
    g.restore();
  }

  /* ---------- the people ---------- */

  // who is about, for the hour and the season
  cast() {
    const W = this.W, H = this.H, r = this.r, p = this.plot, L = this.line;
    const dress = () => { const pick = () => CLOTH[r() * CLOTH.length | 0], a = pick(); let b = pick(), d = pick(); while (b === a) b = pick(); while (d === a || d === b) d = pick(); return { c1: a, c2: b, c3: d }; };
    this.people = [];
    if (!this.festive) {
      // women carrying pots between the well and the houses, one drawing water
      for (let i = 0; i < 3; i++) this.people.push({ kind: 'carrier', u: i / 3, speed: 0.022 + r() * 0.004, h: H * 0.1, female: true, ...dress() });
      this.people.push({ kind: 'drawer', x: W * 0.5 - H * 0.085, y: H * 0.815, h: H * 0.1, female: true, ...dress() });
      if (this.field === 'plough') this.people.push({ kind: 'plough', u: 0, dir: 1, h: H * 0.085, ...dress() });
      else if (this.field === 'plant') for (let i = 0; i < 4; i++) this.people.push({ kind: 'planter', x: lerp(p.x0, p.x1, 0.2 + i * 0.2), y: lerp(p.y0, p.y1, 0.42 + (i % 2) * 0.42), h: H * 0.08, female: true, ph: r() * TAU, ...dress() });
      else for (let i = 0; i < 3; i++) this.people.push({ kind: 'reaper', x: lerp(p.x0, p.x1, 0.42 + i * 0.2), y: lerp(p.y0, p.y1, 0.45 + (i % 2) * 0.4), h: H * 0.08, female: i !== 1, dir: -1, ...dress() });
      this.people.push({ kind: 'grinder', x: W * 0.79, y: H * 0.84, h: H * 0.095, female: true, ...dress() });
      this.people.push({ kind: 'rooster', x: W * 0.9, y: H * 0.865, h: H * 0.045, dir: -1, ph: 0, home: W * 0.9 });
      this.people.push({ kind: 'peacock', x: W * 0.615, y: H * 0.85, h: H * 0.075, dir: 1, ph: r() * TAU, fan: 0, until: 0, next: 12 + r() * 20 });
      // two elders talking on the banyan's platform
      const pf = this.platform;
      if (pf) for (const sd of [-1, 1]) this.people.push({ kind: 'elder', x: pf.x + sd * pf.pw * 0.58, y: pf.y, h: H * 0.075, dir: -sd, ph: r() * TAU, c1: sd < 0 ? 'orange' : 'red', c2: sd < 0 ? 'cream' : 'teal' });
      // at dawn a woman draws the kolam before her door
      const k = this.kolamAt;
      if (k && this.look.time === 'dawn') this.people.push({ kind: 'kolam', x: k.x + H * 0.055, y: L + H * 0.04, h: H * 0.08, female: true, dir: -1, ...dress() });
    } else this.people.push({ kind: 'dance', dancers: Array.from({ length: 28 }, dress) });
    this.people.push({ kind: 'cow', x: W * 0.85, y: L + H * 0.075, h: H * 0.062, dir: 1, ph: r() * TAU });
    this.people.push({ kind: 'goat', x: W * 0.665, y: H * 0.875, h: H * 0.06, dir: 1, ph: r() * TAU });
    this.people.push({ kind: 'goat', x: W * 0.93, y: H * 0.775, h: H * 0.055, dir: -1, ph: r() * TAU });
  }

  // where each moving person is this frame (for drawing and for clicks)
  where(p) {
    const W = this.W, H = this.H, L = this.line;
    if (p.kind === 'carrier') {
      // a loop: from the houses down to the well and back, along a curving path
      const u = (p.u % 1), go = u < 0.5, v = go ? u * 2 : (1 - u) * 2, x = lerp(W * 0.13, W * 0.47, v), y = lerp(L + H * 0.03, H * 0.8, v) - Math.sin(v * Math.PI) * H * 0.03;
      return { x, y, dir: go ? 1 : -1, carry: go ? null : 'pot', arms: go ? 'swing' : 'pot', walk: 1 };
    }
    if (p.kind === 'plough') {
      const pl = this.plot, x = lerp(pl.x0 + H * 0.1, pl.x1 - H * 0.03, (Math.sin(p.u) + 1) / 2), dir = Math.cos(p.u) >= 0 ? 1 : -1;
      return { x, y: lerp(pl.y0, pl.y1, 0.62), dir, walk: 1 };
    }
    return { x: p.x, y: p.y, dir: p.dir ?? 1 };
  }

  /* ---------- living ---------- */

  poke(x, y) {
    const W = this.W, H = this.H, pan = x / W;
    // the dance: it quickens to the drum
    const [dx, dy, dr] = this.danceAt();
    if (this.festive && Math.hypot(x - dx, y - dy) < dr * 1.5) { this.quick = 1; this.cue?.('drum', pan); return; }
    // someone near the click answers
    let best = null, bd = H * 0.06;
    for (const p of this.people) {
      if (p.kind === 'dance') continue;
      const w = this.where(p), d = Math.hypot(w.x - x, w.y - (p.h || H * 0.05) * 0.5 - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      this.pops.set(best, this.t);
      if (best.kind === 'peacock') best.until = this.t + 6;
      if (best.kind === 'drawer') this.splash = 1;
      this.cue?.({ goat: 'baa', rooster: 'rooster', plough: 'tinkle', cow: 'tinkle', drawer: 'plop', peacock: 'peacock' }[best.kind] || 'drip', pan);
      return;
    }
    if (!this.festive && Math.hypot(x - W * 0.5, y - H * 0.8) < H * 0.07) { this.splash = 1; this.cue?.('plop', pan); return; }
    // the sky or a tree: parrots fly up
    if (y < this.line + H * 0.02) { this.flock(x, y, true); this.cue?.('flutter', pan); return; }
    this.cue?.('tinkle', pan);
  }

  flock(x, y, startled) {
    const r = this.r, H = this.H, W = this.W, dir = startled ? (r() < 0.5 ? -1 : 1) : x < W / 2 ? 1 : -1, n = 4 + (r() * 4 | 0);
    for (let i = 0; i < n; i++) this.birds.push({ x: x + (startled ? (r() - 0.5) * H * 0.06 : -dir * i * H * 0.04), y: y + (startled ? (r() - 0.5) * H * 0.04 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * H * 0.02), vx: dir * H * (0.06 + r() * 0.03), vy: startled ? -H * (0.05 + r() * 0.05) : 0, ph: r() * TAU, s: H * (0.01 + r() * 0.004) });
  }

  thunder() {
    this.flashV = 1; const W = this.W, H = this.H, r = this.r, pts = [[W * (0.35 + r() * 0.4), H * 0.04]];
    for (let i = 1; i < 6; i++) pts.push([pts[i - 1][0] + (r() < 0.5 ? -1 : 1) * W * 0.02, pts[i - 1][1] + H * 0.06]);
    this.bolt = { pts, until: this.t + 0.3 };
  }

  step(dt) {
    const t = (this.t += dt), r = this.r, W = this.W, H = this.H, P = this.pal, X = P.X;
    this.flashV *= Math.exp(-dt * 5);
    if (this.bolt && t > this.bolt.until) this.bolt = null;
    this.quick = Math.max(0, this.quick - dt * 0.25);
    this.spin += dt * (0.12 + this.quick * 0.5) * (P.night ? 1.2 : 1);
    this.splash = Math.max(0, this.splash - dt * 1.2);
    if (this.look.time === 'dawn') this.kolamP = Math.min(1, this.kolamP + dt / 45);
    for (const p of this.people) {
      if (p.kind === 'carrier') p.u += dt * p.speed;
      if (p.kind === 'plough') p.u += dt * 0.08;
      if (p.kind === 'planter') { p.x -= dt * H * 0.0025; if (p.x < this.plot.x0 + H * 0.03) p.x = this.plot.x1 - H * 0.02; p.ph += dt; }
      if (p.kind === 'elder' || p.kind === 'cow' || p.kind === 'kolam') p.ph = (p.ph || 0) + dt;
      if (p.kind === 'peacock') {
        p.ph += dt * 2.2;
        if ((p.next -= dt) <= 0) { p.next = 30 + r() * 40; p.until = t + 5; }   // now and then it fans its tail
        p.fan = ease(p.fan, t < p.until ? 1 : 0, 2.2, dt);
      }
      if (p.kind === 'goat' || p.kind === 'rooster') {
        p.ph += dt * (p.kind === 'rooster' ? 2.5 : 1);
        if (p.kind === 'rooster' && !P.night) { p.x += Math.sin(t * 0.3 + p.home) * dt * H * 0.01 * p.dir; if (r() < dt * 0.15) p.dir = -p.dir; }
      }
    }
    for (const [p, at] of this.pops) if (t - at > 1.2) this.pops.delete(p);
    // someone on foot along the village road, or now and then a bullock cart
    if ((this.nextTraveller -= dt) <= 0) {
      this.nextTraveller = 25 + r() * 25; const dir = r() < 0.5 ? 1 : -1, cart = r() < 0.4, off = cart ? H * 0.2 : H * 0.05;
      const pick = () => CLOTH[r() * CLOTH.length | 0];
      this.travellers.push({ cart, x: dir > 0 ? -off : W + off, dir, h: cart ? H * 0.072 : H * 0.065, female: r() < 0.5, carry: r() < 0.5 ? 'bundle' : null, ph: 0, c1: pick(), c2: pick(), c3: pick() });
    }
    for (const tr of this.travellers) { tr.x += tr.dir * H * (tr.cart ? 0.022 : 0.03) * dt; tr.ph += dt * (tr.cart ? 3.5 : 5); }
    this.travellers = this.travellers.filter(tr => tr.x > -H * 0.25 && tr.x < W + H * 0.25);
    // parrots by day
    if (!P.night && !X.rain && (this.nextBirds -= dt) <= 0) { this.nextBirds = 14 + r() * 18; this.flock(r() < 0.5 ? -H * 0.05 : W + H * 0.05, H * (0.12 + r() * 0.2), false); }
    for (const b of this.birds) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy *= Math.exp(-dt * 0.6); b.ph += dt * 9; }
    this.birds = this.birds.filter(b => b.x > -H * 0.2 && b.x < W + H * 0.2 && b.y > -H * 0.1);
    // the weather
    const want = X.rain ? Math.round(110 * X.rain * W / 1440) : X.snow ? 120 : X.dust ? 60 : 0;
    while (this.motes.length < want) this.motes.push({ x: r() * W, y: r() * H, v: (X.rain ? 500 + r() * 200 : X.dust ? 20 : 30 + r() * 25) * H / 1000, a: r() * TAU });
    if (this.motes.length > want) this.motes.length = want;
    for (const m of this.motes) { m.y += m.v * dt * (X.dust ? 0.3 : 1); m.x += (X.dust ? -120 : X.rain ? -60 : Math.sin(t + m.a) * 12) * dt * H / 1000; if (m.y > H + 10 || m.x < -20) { m.y = X.dust ? r() * H : -10; m.x = X.dust ? W + 10 : r() * (W + 40); } }
  }

  /* ---------- drawing ---------- */

  sunAt() {
    const { time } = this.look, u = clamp(this.look.u ?? 0.5, 0, 1), W = this.W, H = this.H;
    if (time === 'dawn') return [W * 0.83, H * (0.44 - 0.12 * u)];
    if (time === 'dusk') return [W * 0.83, H * (0.3 + 0.12 * u)];
    return [W * (0.72 + 0.12 * u), H * (0.25 - 0.04 * Math.sin(Math.PI * u))];
  }

  // the sun as a mandala: a ring of long petals turning one way, a ring of round yellow ones the other, a red middle
  // ringed with white dots
  sun(g, x, y, R) {
    const P = this.pal, c = P.c, t = this.t, lw = Math.max(1, R * 0.03);
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = t * 0.08 + i / 16 * TAU; leaf(g, x + Math.cos(a) * R * 0.72, y + Math.sin(a) * R * 0.72, a, R * 0.85, R * 0.46); }
    g.fillStyle = this.dust(g, P.sun); g.fill(); g.lineWidth = lw; g.strokeStyle = P.chalk; g.stroke();
    g.beginPath(); for (let i = 0; i < 12; i++) { const a = -t * 0.12 + (i + 0.5) / 12 * TAU, px = x + Math.cos(a) * R * 0.7, py = y + Math.sin(a) * R * 0.7; g.moveTo(px + R * 0.2, py); g.arc(px, py, R * 0.2, 0, TAU); }
    g.fillStyle = this.dust(g, c.yellow); g.fill(); g.stroke();
    g.beginPath(); g.arc(x, y, R * 0.52, 0, TAU); g.fillStyle = this.dust(g, c.marigold); g.fill(); g.stroke();
    g.beginPath(); g.arc(x, y, R * 0.32, 0, TAU); g.fillStyle = this.dust(g, c.red); g.fill(); g.stroke();
    const d = []; for (let i = 0; i < 12; i++) { const a = t * 0.08 + i / 12 * TAU; d.push([x + Math.cos(a) * R * 0.42, y + Math.sin(a) * R * 0.42]); } this.dots(g, d, R * 0.035);
  }

  render() {
    const g = this.ctx, k = this.k, W = this.W, H = this.H, P = this.pal, X = P.X, c = P.c, t = this.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    g.drawImage(this.back, 0, 0);
    g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    // the sun, or the moon in its phase among flowers of stars
    const [sx, sy] = this.sunAt(), R = H * 0.05;
    if (P.night) this.moonAndStars(g, sx, sy, R);
    else if (X.grey < 0.15 && !X.rain) { g.globalAlpha = 1 - X.grey * 3; this.sun(g, sx, sy, R); g.globalAlpha = 1; }
    // clouds of grey-blue powder with white edges and a curl
    if (X.clouds) {
      const r = rngOf(this.seed + 41), col = mixHex(c.cloud, c.grey, clamp(X.grey * 2.5, 0, 1));
      for (let i = 0; i < X.clouds; i++) {
        const cx = ((r() * W + t * H * 0.006 * (0.5 + r())) % (W + H * 0.3)) - H * 0.15, cy = H * (0.11 + r() * 0.06), rr = H * 0.022, n = 3 + (r() * 2 | 0);
        g.beginPath(); for (let j = 0; j < n; j++) { const bx = cx + j * rr * 1.4, br = rr * (j % 2 ? 1.25 : 1); g.moveTo(bx + br, cy); g.arc(bx, cy, br, Math.PI, 0); } g.rect(cx - rr, cy - 1, (n - 1) * rr * 1.4 + rr * 2, rr * 0.5);
        g.fillStyle = this.dust(g, col); g.fill();
        g.beginPath(); for (let j = 0; j < n; j++) { const bx = cx + j * rr * 1.4, br = rr * (j % 2 ? 1.25 : 1); g.moveTo(bx - br, cy); g.arc(bx, cy, br, Math.PI, 0); }
        g.lineWidth = Math.max(1, H * 0.002); g.strokeStyle = P.chalk; g.stroke();
        g.beginPath(); g.arc(cx + rr * 1.4, cy - rr * 0.1, rr * 0.45, Math.PI * 0.2, Math.PI * 1.7); g.stroke();
      }
    }
    // parrots: green wings, a red beak
    for (const b of this.birds) {
      const f = Math.sin(b.ph) * 0.6, dir = Math.sign(b.vx) || 1;
      g.beginPath(); leaf(g, b.x, b.y, -Math.PI / 2 - 0.9 - f, b.s * 1.2, b.s * 0.7); leaf(g, b.x, b.y, -Math.PI / 2 + 0.9 + f, b.s * 1.2, b.s * 0.7);
      g.fillStyle = c.green; g.fill();
      g.beginPath(); g.ellipse(b.x, b.y, b.s * 0.6, b.s * 0.3, 0, 0, TAU); g.fillStyle = c.lime; g.fill();
      g.beginPath(); g.arc(b.x + dir * b.s * 0.6, b.y, b.s * 0.18, 0, TAU); g.fillStyle = c.red; g.fill();
    }
    // travellers on the village road
    for (const tr of this.travellers) {
      if (tr.cart) this.cart(g, tr.x, this.line + H * 0.014, tr.h, tr.dir, tr.ph);
      else this.person(g, tr.x, this.line + H * 0.006, tr.h, { dir: tr.dir, walk: 1, ph: tr.ph, female: tr.female, carry: tr.carry, arms: tr.carry ? 'pot' : 'swing', c1: tr.c1, c2: tr.c2, c3: tr.c3 });
    }
    // the kolam at the far left doorstep, being drawn at dawn
    if (this.kolamAt) this.kolam(g, this.kolamAt.x, this.line + H * 0.03, H * 0.03, this.kolamP);
    // the lamps in the doorways, by the tulsi and on the platform
    if (this.festive) this.lamps.forEach(([lx, ly, ls], i) => this.diya(g, lx, ly, ls, i * 1.7));
    // the well's bucket and a splash
    if (!this.festive) {
      const wy = H * 0.8 - H * 0.08 + Math.sin(t * 2.4) * H * 0.01;
      g.beginPath(); g.moveTo(W * 0.5, H * 0.8 - H * 0.08); g.lineTo(W * 0.5, wy + H * 0.03); g.lineWidth = Math.max(1, H * 0.002); g.strokeStyle = P.chalk; g.stroke();
      g.beginPath(); g.rect(W * 0.5 - H * 0.008, wy + H * 0.03, H * 0.016, H * 0.014); g.fillStyle = this.dust(g, c.brass); g.fill();
      if (this.splash > 0) { const d = []; for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.15 + i / 6 * 0.7), dd = H * 0.03 * (1 - this.splash) + H * 0.01; d.push([W * 0.5 + Math.cos(a) * dd, H * 0.8 + Math.sin(a) * dd * 1.4]); } g.beginPath(); for (const [px, py] of d) { g.moveTo(px + H * 0.004, py); g.arc(px, py, H * 0.004, 0, TAU); } g.fillStyle = c.sky; g.fill(); }
    }
    // everyone, the nearer in front
    const order = this.people.map(p => [p.kind === 'dance' ? this.danceAt()[1] : this.where(p).y, p]).sort((a, b) => a[0] - b[0]);
    for (const [, p] of order) this.drawOne(g, p);
    // the weather, in powder
    if (this.motes.length) {
      if (X.rain) { g.lineWidth = Math.max(1.2, H * 0.0022); g.beginPath(); for (const m of this.motes) { g.moveTo(m.x, m.y); g.lineTo(m.x - H * 0.004, m.y - H * 0.016); } g.strokeStyle = c.sky; g.stroke(); }
      else { g.beginPath(); for (const m of this.motes) { g.moveTo(m.x + 2, m.y); g.arc(m.x, m.y, X.snow ? H * 0.0032 : H * 0.002, 0, TAU); } g.fillStyle = X.snow ? P.chalk : c.ochre; g.fill(); }
    }
    if (this.bolt) {
      g.beginPath(); this.bolt.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.lineWidth = Math.max(4, H * 0.008); g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = Math.max(2, H * 0.004); g.strokeStyle = c.yellow; g.stroke();
    }
    if (this.flashV > 0.01) { g.fillStyle = rgba(P.chalk, this.flashV * 0.25); g.fillRect(0, 0, W, H); }
  }

  moonAndStars(g, x, y, R) {
    const P = this.pal, c = P.c, m = this.look.moon || { lit: 1, waxing: true }, right = m.waxing !== !!this.look.south, t = this.t, r = rngOf(this.seed + 61), W = this.W, H = this.H;
    // stars: little four-petalled flowers and dots, twinkling
    for (let i = 0; i < 60; i++) {
      const sx = r() * W, sy = H * 0.05 + r() ** 1.3 * H * 0.48, tw = 0.6 + 0.4 * Math.sin(t * (0.5 + r() * 2) + i), s = H * 0.004 * tw * (0.6 + r() * 0.8), flower = r() < 0.35, col = r() < 0.3 ? c.yellow : P.chalk;
      g.beginPath();
      if (flower) for (let j = 0; j < 4; j++) leaf(g, sx, sy, j * Math.PI / 2 + t * 0.05, s * 2.6, s * 1.6);
      else g.arc(sx, sy, s * 0.8, 0, TAU);
      g.fillStyle = col; g.fill();
    }
    // a halo of blue dots, then the moon in white powder, its dark part in the floor's colour
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, px = x + Math.cos(a) * R * 1.35, py = y + Math.sin(a) * R * 1.35; g.moveTo(px + R * 0.07, py); g.arc(px, py, R * 0.07, 0, TAU); } g.fillStyle = c.sky; g.fill();
    g.beginPath(); g.arc(x, y, R, 0, TAU); g.fillStyle = this.dust(g, mixHex(P.floor, c.blue, 0.3)); g.fill(); g.lineWidth = Math.max(1, H * 0.002); g.strokeStyle = P.chalk; g.stroke();
    if (m.lit > 0.03) {
      g.save(); g.beginPath();
      const tx = (1 - 2 * m.lit) * R;
      if (right) { g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, Math.PI / 2, -Math.PI / 2, tx > 0); }
      else { g.arc(x, y, R, Math.PI / 2, -Math.PI / 2); g.ellipse(x, y, Math.abs(tx), R, 0, -Math.PI / 2, Math.PI / 2, tx > 0); }
      g.fillStyle = this.dust(g, c.cream); g.fill(); g.restore();
    }
  }

  drawOne(g, p) {
    const H = this.H, W = this.W, t = this.t, popped = this.pops.has(p) ? 1 - (t - this.pops.get(p)) / 1.2 : 0, jump = popped > 0 ? Math.sin(popped * Math.PI) * H * 0.02 : 0, P = this.pal;
    const wear = { female: p.female, c1: p.c1, c2: p.c2, c3: p.c3, lift: jump };
    switch (p.kind) {
      case 'carrier': { const w = this.where(p); this.person(g, w.x, w.y, p.h, { ...wear, dir: w.dir, walk: 1, ph: p.u * 120, carry: w.carry, arms: popped > 0 ? 'up' : w.arms }); break; }
      case 'drawer': this.person(g, p.x, p.y, p.h, { ...wear, dir: 1, arms: popped > 0 ? 'up' : 'pull' }); break;
      case 'plough': {
        const w = this.where(p), h = p.h, ph = p.u * 40;
        this.bullock(g, w.x + w.dir * h * 1.05, w.y + h * 0.05, h * 0.7, w.dir, ph + 1, 1);
        this.bullock(g, w.x + w.dir * h * 0.9, w.y - h * 0.04, h * 0.7, w.dir, ph, 1);
        g.beginPath(); g.moveTo(w.x + w.dir * h * 0.65, w.y - h * 0.35); g.lineTo(w.x + w.dir * h * 0.2, w.y - h * 0.08); g.lineTo(w.x + w.dir * h * 0.1, w.y + h * 0.04); g.moveTo(w.x + w.dir * h * 0.2, w.y - h * 0.08); g.lineTo(w.x + w.dir * h * 0.05, w.y - h * 0.32);
        g.lineWidth = Math.max(2, h * 0.06); g.strokeStyle = P.chalk; g.stroke(); g.lineWidth = Math.max(1, h * 0.035); g.strokeStyle = P.c.brown; g.stroke();
        this.person(g, w.x - w.dir * h * 0.08, w.y, h, { ...wear, dir: w.dir, walk: 1, ph, arms: popped > 0 ? 'up' : 'plough' });
        break;
      }
      case 'planter': this.person(g, p.x, p.y, p.h, { ...wear, dir: -1, lean: popped > 0 ? 0 : 1.05 + Math.sin(p.ph * 2) * 0.08, arms: popped > 0 ? 'up' : 'swing' }); break;
      case 'reaper': this.person(g, p.x, p.y, p.h, { ...wear, dir: p.dir, lean: popped > 0 ? 0 : 0.9, arms: popped > 0 ? 'up' : 'reap' }); break;
      case 'grinder': {
        const h = p.h;
        g.beginPath(); g.ellipse(p.x + h * 0.36, p.y - h * 0.04, h * 0.17, h * 0.06, 0, 0, TAU); g.fillStyle = this.dust(g, P.c.grey); g.fill(); g.lineWidth = 1.2; g.strokeStyle = P.chalk; g.stroke();
        g.beginPath(); g.ellipse(p.x + h * 0.36, p.y - h * 0.11, h * 0.15, h * 0.05, 0, 0, TAU); g.fill(); g.stroke();
        this.person(g, p.x, p.y, h, { ...wear, dir: 1, sit: true, arms: popped > 0 ? 'up' : 'grind' });
        break;
      }
      case 'elder': this.person(g, p.x, p.y, p.h, { ...wear, dir: p.dir, sit: true, arms: popped > 0 ? 'up' : Math.sin(p.ph * 0.7 + p.x) > 0.3 ? 'talk' : 'rest' }); break;
      case 'kolam': {
        const done = this.kolamP >= 1;
        this.person(g, p.x, p.y, p.h, { ...wear, dir: -1, lean: done || popped > 0 ? 0 : 0.95, arms: popped > 0 ? 'up' : done ? 'swing' : 'kolam' });
        break;
      }
      case 'cow': {
        const h = p.h, peg = [p.x + p.dir * h * 0.85, p.y];
        g.beginPath(); g.moveTo(p.x + p.dir * h * 0.44, p.y - h * 0.6); g.quadraticCurveTo(p.x + p.dir * h * 0.8, p.y - h * 0.1, peg[0], peg[1] - h * 0.12); g.moveTo(peg[0], peg[1]); g.lineTo(peg[0], peg[1] - h * 0.16);
        g.lineWidth = Math.max(1, h * 0.03); g.strokeStyle = P.c.cream; g.stroke();
        this.bullock(g, p.x, p.y - jump, h, p.dir, p.ph, 0, Math.sin(p.ph * 1.7) * 8, true);
        break;
      }
      case 'peacock': this.peacock(g, p.x, p.y - jump, p.h, p.dir, p.ph, p.fan); break;
      case 'rooster': this.rooster(g, p.x, p.y - jump, p.h, p.dir, p.ph, !P.night); break;
      case 'goat': this.goat(g, p.x, p.y - jump, p.h, p.dir, p.ph, !P.night); break;
      case 'dance': { const [dx, dy, dr] = this.danceAt(); this.dance(g, dx, dy, dr, p.dancers); break; }
    }
  }

  // the dance: rings of dancers turning round a tall brass lamp, feet in and heads out like the petals of a rangoli,
  // the outer ring one way and the inner the other; a drummer and a flute player at the lamp's foot; diyas round it all
  dance(g, cx, cy, R, dancers) {
    const t = this.t, c = this.pal.c, P = this.pal;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; this.diya(g, cx + Math.cos(a) * R * 1.42, cy + Math.sin(a) * R * 1.42 + R * 0.06, R * 0.06, i * 2.1); }
    let d = 0;
    for (const [rad, n, sense, h] of [[R, 18, 1, R * 0.42], [R * 0.58, 10, -1, R * 0.34]]) {
      for (let i = 0; i < n; i++, d++) {
        const a = this.spin * sense + i / n * TAU, w = dancers[d % dancers.length];
        g.save(); g.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); g.rotate(a + Math.PI / 2);
        this.person(g, 0, 0, h, { dir: sense, walk: 0.6, ph: t * 5 * (1 + this.quick) + i, female: i % 3 !== 2, arms: 'dance', ...w });
        g.restore();
      }
    }
    // the lamp: a brass stand with a ring of flames
    const ly = cy + R * 0.02;
    g.beginPath(); g.moveTo(cx - R * 0.1, ly + R * 0.05); g.lineTo(cx - R * 0.03, ly - R * 0.3); g.lineTo(cx + R * 0.03, ly - R * 0.3); g.lineTo(cx + R * 0.1, ly + R * 0.05); g.closePath();
    g.fillStyle = this.dust(g, c.brass); g.fill(); g.lineWidth = 1.2; g.strokeStyle = P.chalk; g.stroke();
    for (const dx of [-0.08, 0, 0.08]) this.diya(g, cx + R * dx, ly - R * 0.3 - (dx ? 0 : R * 0.04), R * 0.05, dx * 40);
    this.person(g, cx - R * 0.26, cy + R * 0.22, R * 0.42, { dir: 1, arms: 'flute', walk: 0.3, ph: t * 3, c1: 'marigold', c2: 'teal' });
    this.person(g, cx + R * 0.28, cy + R * 0.24, R * 0.4, { dir: -1, arms: 'drum', walk: 0.2, ph: t * 4, c1: 'red', c2: 'yellow' });
  }

  start() {
    this.running = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      const dt = (now - this.last) / 1000;
      if (dt < 1 / 31) return;   // a picture: thirty frames a second is plenty
      this.last = now;
      this.slow = dt > 1 / 22 ? this.slow + 1 : Math.max(0, this.slow - 1);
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
    removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVis);
  }
}
