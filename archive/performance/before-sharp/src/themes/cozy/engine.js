// Cozy room: a desk by a big window onto the real sky and weather, with a lamp, a record turning, a mug of cocoa and a
// ginger cat. The room and the town outside were modelled and lit in Blender (models/), one picture per light, so the
// lamp's light on the desk is the lamp's own and any hour is a mix of them (room.js); the sky, the weather and the
// rain on the glass are painted live (view.js), and the cat is a furry thing with bones and habits of its own
// (cat.js, habits.js). Curtains and leaves are cloth.js. sights.js has the rare visitors. This file sets the hour and says what a click does.
//
// Click the lamp, the candle or the fairy lights to switch them, the mug to warm it, the record to stop or start it,
// the cat to wake or stroke it, the window for a bird (a shooting star at night), curtains and plants to stir them.
import { CAM, target, project, camera } from './gl.js';
import { View } from './view.js';
import { Room, PLATES } from './room.js';
import { Cloth } from './cloth.js';
import { Cat } from './cat.js';
import { Habits } from './habits.js';
import { SIGHTS, THINGS } from './sights.js';

const rngOf = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)), times = (a, k) => a.map(v => v * k);
const hex = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });

// where things are in the room (models/room.py), metres: x to the right, y toward the window, z up from the desk
export const AT = { lamp: [-0.773, 0.4, 0.558], shade: [-0.775, 0.4, 0.60], mug: [0.13, 0.27, 0.10], disc: [-0.628, 0.5, 0.083], candle: [1.19, 0.459, 0.192], cat: { x: 0.64, y: 0.36, z: 0.036, size: 1.28 }, sill: 0.12 };
const BULBS = Array.from({ length: 20 }, (_, i) => { const u = (1 + i * 3) / 60; return [lerp(-1.08, 1.08, u), 0.865 - 0.012 * Math.sin(u * 40), 1.143 - 0.062 * Math.abs(Math.sin(u * Math.PI * 5)) ** 0.8 - 0.012]; });
const WIN = { x: 0.2719, y: 0.0708, w: 0.4562, h: 0.5222 };   // the glass, in the picture

// the hour: the strength and colour of each light in the room, and the sky outside
const HOUR = {
  dawn: { sky: [0.62, 0.60, 0.74], sun: ['dawn', [1.0, 0.62, 0.40]], fill: [0.62, 0.54, 0.54], top: '#7f9fd6', low: '#ffd2b4', glow: [1.0, 0.48, 0.26], disc: [3, 2.2, 1.5], lit: '#ffe3d2', dim: '#a99bbd', mist: '#e8cfca', town: [0.62, 0.58, 0.74], townSun: [0.95, 0.55, 0.34], lamps: 0.10, gain: 1.12, foot: 0.46, topShade: 2.3 },
  day: { sky: [0.98, 1.0, 1.06], sun: ['day', [1.05, 0.96, 0.80]], fill: [0.96, 0.92, 0.88], top: '#4f9be8', low: '#cfe9fa', glow: [0.42, 0.38, 0.28], disc: [4, 3.8, 3], lit: '#ffffff', dim: '#b4c4d8', mist: '#d6e2ec', town: [0.80, 0.90, 1.05], townSun: [1.05, 0.95, 0.76], lamps: 0, gain: 1.16, foot: 0.34, topShade: 1.5 },
  dusk: { sky: [0.24, 0.15, 0.25], sun: ['dusk', [0.75, 0.27, 0.10]], fill: [0.07, 0.045, 0.075], top: '#26265e', low: '#c4643f', glow: [0.55, 0.17, 0.07], disc: [3, 1.4, 0.6], lit: '#ff9d70', dim: '#5a3f74', mist: '#8c5560', town: [0.25, 0.19, 0.36], townSun: [0.72, 0.27, 0.12], lamps: 0.55, gain: 1.0, foot: 0.44, topShade: 0.40 },
  night: { sky: [0.022, 0.034, 0.075], sun: ['day', [0.020, 0.030, 0.060]], fill: [0.016, 0.015, 0.024], top: '#050a20', low: '#1a2650', glow: [0, 0, 0], disc: [0, 0, 0], lit: '#38456f', dim: '#121a38', mist: '#26304e', town: [0.050, 0.070, 0.16], townSun: [0.03, 0.045, 0.09], lamps: 0.72, gain: 1.05, foot: 0.42, topShade: 0.42, stars: 1 },
};
const WARM = { lamp: [1.0, 0.60, 0.29], fairy: [1.15, 0.66, 0.28], candle: [1.25, 0.60, 0.22] };
const WX = {   // cover of cloud, how grey, mist, and what falls
  clear: { cover: 0.16, grey: 0, mist: 0.10 }, cloudy: { cover: 0.80, grey: 0.45, mist: 0.18 }, fog: { cover: 0.3, grey: 0.6, mist: 0.95 }, haze: { cover: 0.1, grey: 0.25, mist: 0.6, warm: 1 },
  dust: { cover: 0.1, grey: 0.45, mist: 0.7, warm: 1, dust: 1, wind: 0.8 }, rain: { cover: 0.95, grey: 0.75, mist: 0.36, rain: 0.8, wind: 0.25 }, snow: { cover: 0.85, grey: 0.5, mist: 0.2, snow: 1, wind: 0.08 }, storm: { cover: 1, grey: 0.95, mist: 0.42, rain: 1.4, wind: 0.9 },
};
// the tree by the house: how full of leaves, their colours, what comes down from it; how cold the glass is
const TREE = {
  winter: { full: 0, frost: 0.55 }, cool: { full: 0.72, c: ['#66803c', '#93954a', '#b39a4a'], frost: 0.12 }, plum: { full: 0.55, c: ['#d9668f', '#ef9dbb', '#f9cfdc'], fall: 0.25, fc: '#f3b3ca', frost: 0.15 }, sakura: { full: 0.97, c: ['#f0a3bd', '#f9c6d6', '#fff0f3'], fall: 1, fc: '#fbd3de' }, spring: { full: 0.95, c: ['#6fae44', '#9cca5a', '#d3e07a'] },
  summer: { full: 1, c: ['#3f8238', '#5fa045', '#8cbc55'] }, hot: { full: 0.8, c: ['#7d8a34', '#a89a42', '#cf7a2c'], fall: 0.25, fc: '#c98a3c' }, monsoon: { full: 1, c: ['#23743a', '#3b9447', '#6cb552'] }, autumn: { full: 0.88, c: ['#b8391f', '#e0752a', '#f2b23c'], fall: 0.8, fc: '#e58a34' }, postmonsoon: { full: 0.98, c: ['#3f8a3f', '#6aa948', '#a9c45a'] },
};
const PICS = [...PLATES.map(n => 'room_' + n), 'room_glass', 'room_front', 'soft', 'town_sky', 'town_sun', 'town_mask', 'leaf', 'bark', 'things'];

export class CozyRoom {
  static supported() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

  /** @param {HTMLCanvasElement} canvas @param {{interactive?: boolean}} opts */
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!this.gl) throw new Error('no WebGL 2');
    this.look = { time: 'day', wx: 'clear', season: 'summer', u: 0.5, moon: { lit: 1, waxing: true }, south: false };
    this.seed = (Date.now() & 0xffffff) + 307; this.r = rngOf(this.seed); this.t = this.r() * 600; this.raf = 0; this.last = 0; this.budget = 3.2e6; this.slow = 0; this.warm = 0;
    this.on = { lamp: 0, fairy: 0, candle: 0, record: 1 }; this.lit = { lamp: 0, fairy: 0, candle: 0 }; this.spin = 0; this.spinV = 0; this.steam = 0.6; this.draught = 0; this.flash = 0; this.shed = 0; this.gust = 0; this.wind = 0; this.blow = 0;
    this.birds = Array.from({ length: 7 }, () => null); this.streaks = Array.from({ length: 5 }, () => null); this.hearts = []; this.pointer = null; this.wiggle = 0; this.motes = Array.from({ length: 60 }, () => [this.r(), this.r(), this.r(), this.r()]);
    this.rare = null; this.had = []; this.nextRare = this.r() < 1 / 12 ? 8 + this.r() * 10 : 180 + this.r() * 300; this.cut = new Float32Array([0, 0, 1, 1]);
    const free = e => !e.target.closest?.('button, a, input, textarea, select, label, form, [data-calm], .panel, .drawer, .details');
    this.onDown = e => { if (free(e)) { const r = canvas.getBoundingClientRect(); this.poke(e.clientX - r.left, e.clientY - r.top); } };
    this.onMove = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (this.pointer) { const [px, py] = this.toPicture(x, y); this.cloth?.push(px, py, clamp((x - this.pointer.x) / this.W * 7, -0.35, 0.35)); } if (this.pointer) this.wiggle += Math.hypot(x - this.pointer.x, y - this.pointer.y) / this.H; this.pointer = { x, y, age: 0 }; };
    this.onVis = () => (document.hidden ? this.stop() : this.running && this.start());
    this.onLost = e => { e.preventDefault(); this.lost = true; this.stop(); }; this.onBack = () => { this.lost = false; this.setUp(); if (this.running) this.start(); };
    if (interactive) { addEventListener('pointerdown', this.onDown, { passive: true }); addEventListener('pointermove', this.onMove, { passive: true }); }
    document.addEventListener('visibilitychange', this.onVis); canvas.addEventListener('webglcontextlost', this.onLost); canvas.addEventListener('webglcontextrestored', this.onBack);
    this.setUp(); this.resize();
  }

  setUp() {
    const gl = this.gl; this.ready = false; this.view = new View(gl); this.room = new Room(gl); this.tex = {}; this.pane = null; this.cat = null; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const url = n => new URL('./art/' + n, import.meta.url).href, flip = /^(town|leaf|bark)/;
    const bin = n => fetch(url(n)).then(r => r.arrayBuffer());
    const pics = PICS.map(async n => {
      const b = await createImageBitmap(await (await fetch(url(n + '.webp'))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: flip.test(n) ? 'flipY' : 'none' }); if (this.gone || this.lost) return;
      const t = this.tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const F = n === 'room_glass' || n === 'room_front' ? [gl.R8, gl.RED] : /^room|town|soft/.test(n) && n !== 'town_mask' ? [gl.RGB8, gl.RGB] : [gl.RGBA8, gl.RGBA]; gl.texImage2D(gl.TEXTURE_2D, 0, F[0], F[1], gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); b.close();
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    // everything there: the picture can be drawn
    this.loaded = Promise.all([bin('cat.bin'), bin('soft.bin'), ...pics]).then(([b, s]) => { if (this.gone || this.lost) return; this.cloth = new Cloth(gl, s, this.r); this.cat = new Cat(gl, b); this.habits = new Habits(this.cat, this.r, AT.cat); this.ready = true; if (!this.raf) this.renderStill(); }).catch(e => { if (!this.gone) console.warn('Cozy room could not load', e); });
  }

  resize() {
    const r = this.canvas.getBoundingClientRect(), w = Math.max(1, r.width || innerWidth), h = Math.max(1, r.height || innerHeight), dpr = Math.min(2, devicePixelRatio || 1), k = Math.min(dpr, Math.sqrt(this.budget / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    this.W = w; this.H = h;
    // the picture covers the window: sides or top and bottom are cut away; a tall window keeps the glass and the cat
    const a = w / h, A = CAM.aspect; let x = 0, y = 0, cx = 1, cy = 1;
    if (a < A) { cx = a / A; x = (1 - cx) / 2 + clamp((1 - cx - 0.25) * 0.4, 0, 0.19); } else { cy = A / a; y = (1 - cy) * 0.42; }
    this.cut = new Float32Array([x, y, cx, cy]); this.cam = camera({ x, y, w: cx, h: cy });
    const vw = clamp(Math.round(WIN.w / cx * cw), 320, 1100); if (!this.pane || this.pane.w !== vw) this.pane = target(this.gl, vw, Math.round(vw / 1.553), this.pane);
    if (!this.raf) this.render();
  }

  /** @param {{time?: string, wx?: string, season?: string, u?: number, moon?: object, south?: boolean}} look */
  setLook(look) {
    const t0 = this.look.time, first = !this.set; Object.assign(this.look, look); this.set = true;
    if (first || t0 !== this.look.time) { const dark = this.look.time === 'night' || this.look.time === 'dusk', dim = (WX[this.look.wx] || WX.clear).grey > 0.6; Object.assign(this.on, { lamp: dark || dim ? 1 : 0, fairy: dark ? 1 : 0, candle: dark ? 1 : 0 }); }
    if (first) for (const k in this.lit) this.lit[k] = this.on[k];
    if (this.rare && SIGHTS[this.rare.id].when && !SIGHTS[this.rare.id].when(this.look)) this.leave();
    if (!this.raf) this.render();
  }

  /* ---------- what a click does ---------- */

  toPicture(x, y) { const c = this.cut; return [c[0] + x / this.W * c[2], c[1] + y / this.H * c[3]]; }
  poke(x, y) {
    if (!this.ready) return; const [px, py] = this.toPicture(x, y), pan = x / this.W, by = (at, r, up = 0) => { const [a, b, s] = project(at); return Math.hypot(px - a, (py - b) / CAM.aspect + up * s) < r * s; }, say = n => this.cue?.(n, pan), C = AT.cat;
    if (this.rare && SIGHTS[this.rare.id].poke?.(this, this.rare, px, py, say)) return;
    if (by([C.x, C.y, C.z + 0.12], 0.17)) { const woke = this.habits.pet(); say(woke ? 'meow' : 'purr'); for (let i = 0; i < 3; i++) this.hearts.push({ t: -i * 0.35, x: (this.r() - 0.5) * 0.06, s: 0.7 + this.r() * 0.5 }); return; }
    if (by(AT.shade, 0.13)) { this.on.lamp = 1 - this.on.lamp; say('drip'); return; }
    if (by([AT.candle[0], AT.candle[1], 0.12], 0.10)) { this.on.candle = 1 - this.on.candle; say(this.on.candle ? 'tinkle' : 'mist'); if (!this.on.candle) this.blow = 1; return; }
    if (by(AT.mug, 0.075)) { this.steam = 2.6; say('pour'); return; }
    if (by(AT.disc, 0.17)) { this.on.record = 1 - this.on.record; say(this.on.record ? 'drip' : 'squeak'); return; }
    if (BULBS.some(b => by(b, 0.05))) { this.on.fairy = 1 - this.on.fairy; say('tinkle'); return; }
    if ((px > 0.135 && px < 0.262 || px > 0.738 && px < 0.865) && py > 0.03 && py < 0.66 && !(px < 0.31 && py > 0.36 && px > 0.25)) { this.cloth.shove(px, py, px < 0.5 ? -1.3 : 1.3, -0.9); this.draught = Math.max(this.draught, 0.35); say('gust'); return; }
    if (px > 0.24 && px < 0.38 && py > 0.36 && py < 0.60 || px > 0.93 && py > 0.18 && py < 0.56) { this.cloth.shove(px, py, this.r() < 0.5 ? -1.2 : 1.2, 0.5); say('mist'); return; }
    if (px > WIN.x && px < WIN.x + WIN.w && py > WIN.y && py < WIN.y + WIN.h) {
      if (px < 0.40) { this.shed = 1; this.gust = 1; say('gust'); return; }
      if (this.look.time === 'night') { this.streak((px - WIN.x) / WIN.w + 0.15, 1 - (py - WIN.y) / WIN.h); say('tinkle'); this.notice([0.2, 1.4, 0.8], 4); } else { this.flock(1 + Math.floor(this.r() * 4), 1 - (py - WIN.y) / WIN.h); say('flutter'); }
    }
  }
  streak(x, y) { const i = this.streaks.findIndex(s => !s); if (i >= 0) this.streaks[i] = { x, y, t: 0, v: 0.35 + this.r() * 0.2 }; }
  flock(n, y) { const d = this.r() < 0.5 ? 1 : -1, s = 0.022 + this.r() * 0.016; for (let i = 0; i < n; i++) { const k = this.birds.findIndex(b => !b); if (k < 0) return; this.birds[k] = { x: (d > 0 ? -0.06 : 1.06) - d * i * 0.045, y: clamp(y + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.030, 0.3, 0.95), d, s: s * (0.85 + this.r() * 0.3), ph: this.r() * 6, v: 0.075 + s }; } this.notice(() => { const b = this.birds.find(q => q); return b && [lerp(-0.73, 0.73, b.x), 1.3, lerp(0.12, 1.06, b.y)]; }, 7); }
  /** Something the cat looks at for a while. */
  notice(at, time) { this.seen = { at, t: time }; }
  thunder() { this.flash = 1; this.habits?.jump(); }

  sight(id) {
    const ids = Object.keys(SIGHTS).filter(k => !SIGHTS[k].when || SIGHTS[k].when(this.look)); let pick = ids.includes(id) ? id : null;
    if (!pick) { let left = ids.filter(k => !this.had.includes(k)); if (!left.length) { this.had = []; left = ids; } pick = left[Math.floor(this.r() * left.length)]; }
    if (!pick) return; this.had.push(pick); this.rare = { id: pick, t: 0, d: this.r() < 0.5 ? 1 : -1 }; SIGHTS[pick].make?.(this, this.rare); this.cue?.('ting', 0.5); if (this.habits && this.habits.asleep) this.habits.go('lie');
  }
  leave() { this.rare = null; this.nextRare = 180 + this.r() * 300; }

  /* ---------- time passing ---------- */

  step(dt) {
    const t = (this.t += dt), r = this.r, X = WX[this.look.wx] || WX.clear, night = this.look.time === 'night'; if (!this.ready) return;
    for (const k in this.lit) this.lit[k] = ease(this.lit[k], this.on[k], k === 'candle' ? 5 : 9, dt);
    this.spinV = ease(this.spinV, this.on.record, 1.4, dt); this.spin = (this.spin + dt * 3.49 * this.spinV) % 6.28318; this.steam = ease(this.steam, 0.6, 0.25, dt); this.draught *= Math.exp(-dt * 0.9); this.flash *= Math.exp(-dt * 4.5); this.shed *= Math.exp(-dt * 0.35); this.gust *= Math.exp(-dt * 0.5); this.blow *= Math.exp(-dt * 0.9);
    this.wind = ease(this.wind, (X.wind || 0.04) * (0.7 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1)) + this.gust * 0.8, 1.5, dt);
    if (this.look.wx === 'storm' && r() < dt / 9) this.draught = 0.7;   // a gust finds its way in
    this.cloth.step(dt, this.wind * 0.55 + this.draught);
    if (!night && !X.rain && !X.dust && r() < dt / 26) this.flock(1 + Math.floor(r() * 5), 0.5 + r() * 0.4);
    this.birds.forEach((b, i) => { if (!b) return; b.x += b.d * b.v * dt; b.y += Math.sin(t * 0.9 + b.ph) * dt * 0.012; if (b.x < -0.4 || b.x > 1.4) this.birds[i] = null; });
    this.streaks.forEach((s, i) => { if (s && (s.t += dt) > 1.1) this.streaks[i] = null; });
    for (const h of this.hearts) h.t += dt; this.hearts = this.hearts.filter(h => h.t < 2.2);
    if (this.rare) { const S = SIGHTS[this.rare.id]; this.rare.t += dt; if (this.rare.t >= S.len) this.leave(); else S.step?.(this, this.rare, this.rare.t / S.len, dt); } else if ((this.nextRare -= dt) < 0) this.sight();
    // what the cat looks at: a visitor, else something just noticed, else the pointer while it moves
    let look = null; if (this.rare?.see) look = this.rare.see; else if (this.seen && (this.seen.t -= dt) > 0) look = typeof this.seen.at === 'function' ? this.seen.at() : this.seen.at;
    const P = this.pointer; if (P) { P.age += dt; if (!look && P.age < 5) { const [px, py] = this.toPicture(P.x, P.y), y = -0.25, d = y - CAM.y; look = [(px - 0.5) * CAM.width * d / CAM.dist, y, CAM.z - (py - CAM.horizon) * CAM.width * d / CAM.dist / CAM.aspect]; const [cx, cy] = project([AT.cat.x, AT.cat.y, 0.16]); if (this.wiggle > 1.6 && Math.hypot(px - cx, (py - cy) / CAM.aspect) < 0.17 && !this.habits.asleep && this.habits.what !== 'play') { this.habits.go('play'); this.wiggle = 0; } } } this.wiggle = Math.max(0, this.wiggle - dt * 1.1);
    this.habits.update(dt, look); this.cat.pupil = ease(this.cat.pupil, this.habits.what === 'play' ? 1 : night ? 0.85 : this.look.time === 'day' ? 0.28 : 0.6, 2, dt);
  }

  /* ---------- drawing ---------- */

  /** The lights now, from the hour, how far through it, the weather and what is switched on. */
  lights() {
    const L = this.look, h = HOUR[L.time] || HOUR.day, X = WX[L.wx] || WX.clear, u = clamp(L.u ?? 0.5, 0, 1), night = !!h.stars, g = X.grey, t = this.t;
    // dawn brightens and dusk fades as they go
    const way = L.time === 'dawn' ? lerp(0.72, 1.08, u) : L.time === 'dusk' ? lerp(1.35, 0.62, u) : 1, grey = c => { const m = (c[0] + c[1] + c[2]) / 3; return mix(c, X.warm ? [m * 1.15, m * 0.98, m * 0.72] : [m * 0.93, m, m * 1.08], g * 0.75); };
    const sunny = (1 - g) ** 1.6 * (night ? (this.look.moon?.lit ?? 1) : 1), fl = this.lit.candle * (0.90 + 0.07 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 23.7)), tw = 0.94 + 0.06 * Math.sin(t * 0.9);
    const c = { sky: times(grey(h.sky), way * (1 - g * 0.22)), fill: times(grey(h.fill), way * (1 - g * 0.18)), lamp: times(WARM.lamp, this.lit.lamp * (night ? 0.92 : L.time === 'dusk' ? 0.85 : 0.55)), fairy: times(WARM.fairy, this.lit.fairy * tw * (night ? 1 : 0.8)), candle: times(WARM.candle, fl), dawn: [0, 0, 0], day: [0, 0, 0], dusk: [0, 0, 0] };
    c[h.sun[0]] = times(h.sun[1], sunny * (L.time === 'day' ? 1 : way)); return { c, h, X, g, night, sunny, way, grey, u };
  }

  render() {
    const gl = this.gl; if (this.lost || !this.set) return;
    if (!this.ready) return;
    const { c, h, X, g, night, sunny, way, grey, u } = this.lights(), L = this.look, T = TREE[L.season] || TREE.summer, t = this.t, moon = L.moon || { lit: 1, waxing: true };
    const gloom = X.warm ? hex('#c9a470') : hex(night ? '#141a2c' : L.time === 'dusk' ? '#6a5a78' : L.time === 'dawn' ? '#b9b4c2' : '#b4bec9'), sky = q => mix(hex(q), gloom, g * 0.85), R = this.rare?.sky || {};
    const sun = L.time === 'dawn' ? [0.80, lerp(0.30, 0.52, u)] : L.time === 'dusk' ? [0.80, lerp(0.50, 0.25, u)] : [lerp(0.68, 0.90, u), 0.74 + 0.15 * Math.sin(Math.PI * u)], side = (moon.waxing !== !!L.south ? 1 : -1) * Math.max(0.02, moon.lit);
    const streaks = new Float32Array(20), birds = new Float32Array(28);
    this.streaks.forEach((s, i) => { if (s) { const k = s.t / 1.1; streaks.set([s.x + k * s.v, s.y - k * s.v * 0.55, 1, Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.7], i * 4); } });
    this.birds.forEach((b, i) => { if (b) birds.set([b.x, b.y, b.s, Math.sin(t * (9 - b.s * 90) + b.ph) * (Math.sin(t * 0.7 + b.ph) > 0.4 ? 0.25 : 1)], i * 4); });
    const outside = {
      T: t, Aspect: 1.553, Night: night ? 1 : 0, Cover: X.cover, Mist: X.mist, Snow: L.wx === 'snow' ? 1 : L.season === 'winter' ? 0.62 : 0, Leaves: T.full, Wind: this.wind, Rain: X.rain || 0, Flakes: X.snow || 0, Dust: X.dust || 0,
      Petals: (T.fall || 0) * (X.rain ? 0.2 : 1) + this.shed * (T.full ? 0.8 : 0), Shed: this.shed * (T.full ? 0.25 : 0), LampsOn: clamp(h.lamps + (L.time === 'dusk' ? (u - 0.5) * 0.4 : 0) + g * 0.18, 0, 0.9), Flash: this.flash, Stars: h.stars ? (1 - g) ** 1.3 : L.time === 'dusk' ? clamp(u - 0.6, 0, 0.4) * (1 - g) : 0, Aurora: R.aurora || 0, Whale: R.whale || 0,
      Top: sky(h.top), Low: sky(h.low), Glow: times(h.glow, way), SunCol: h.disc, CloudLit: sky(h.lit), CloudDim: times(sky(h.dim), 1 - g * 0.25), MistCol: mix(hex(h.mist), gloom, X.warm ? 0.8 : g * 0.6), TownLight: times(grey(h.town), way), TownSunCol: times(h.townSun, sunny * way),
      L1: hex(T.c?.[0] || '#000000'), L2: hex(T.c?.[1] || '#000000'), L3: hex(T.c?.[2] || '#000000'), Petal: hex(T.fc || T.c?.[1] || '#ffffff'), SunAt: [...sun, 0.075, night ? 0 : (1 - g) ** 1.4 * (1 - 0.7 * X.mist)], Moon: [lerp(0.62, 0.90, u), 0.60 + 0.28 * Math.sin(Math.PI * u), side, night ? (1 - g) ** 0.8 : 0], BirdCol: night ? [0.1, 0.12, 0.2] : mix([0.10, 0.10, 0.15], sky(h.low), 0.25), Streaks: streaks, Birds: birds,
    };
    this.view.draw(this.pane, outside, this.tex);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT);
    const colours = new Float32Array(24); PLATES.forEach((n, i) => colours.set(c[n], i * 3)); const cut = this.cut, C = AT.cat, H = this.habits;
    const V = { T: t, Gain: h.gain, Cut: cut, Win: [WIN.x, WIN.y, WIN.w, WIN.h], CatAt: [...this.cat.ground.slice(0, 2), 0.04, 1], CatR: this.cat.ground.slice(2), CatLamp: [0.9, -0.1, this.lit.lamp * (night ? 1 : 0.5)], RainOn: X.rain ? Math.min(1, 0.55 + X.rain * 0.3) : 0, Frost: (T.frost || 0) * (L.wx === 'snow' ? 1.5 : 1) + (L.wx === 'fog' ? 0.25 : 0), Spin: this.spin, Disc: AT.disc, Foot: h.foot, TopShade: h.topShade, FlashIn: this.flash, ViewGain: night ? 1 : L.time === 'dusk' ? 0.60 : 0.92, Warm: times(WARM.lamp, this.lit.lamp * (night ? 1 : 0.4)), Beam: times(c[h.sun[0]], night ? 0 : 0.25) };
    this.room.draw(V, colours, this.tex, this.pane); this.cloth.draw(this.cam, V, colours, this.tex, AT.lamp, AT.candle);

    // things on the sill for the season, and any visitor behind the cat
    const lit = [c.sky.map((v, i) => v + (c.dawn[i] + c.day[i] + c.dusk[i]) * 0.7), c.lamp, c.fill.map((v, i) => v + c.fairy[i] * 0.10 + c.candle[i] * 0.04)];
    this.put = (name, at, o = {}) => { const k = THINGS.cells[name + (o.frame !== undefined ? o.frame : '')]; if (!k) return; const [x, y, s] = o.flat || project(at), w = k.w * s * (o.size || 1), [U, V] = THINGS.size; const cell = [k.x / U, k.y / V, k.pw / U, k.ph / V]; if (o.flip) { cell[0] += cell[2]; cell[2] *= -1; } this.room.picture(this.tex.things, cell, k.pw / U, [x, y + (o.flat ? 0 : 0.012 * s * CAM.aspect * (o.size || 1)), w, w * k.ph / k.pw * CAM.aspect], o.lit || lit, cut, h.gain, o); };
    { const [x, y, s] = project([0.585, 0.89, AT.sill]); this.room.dot(x, y, 0.075 * s, 0.014 * s, [0.05, 0.03, 0.03], 0.55, 4, 0, 0, 1); this.room.flush(cut, t); }
    this.put('sill_' + (THINGS.seasons[L.season] || 'summer'), [0.585, 0.905, AT.sill]);
    if (L.season === 'postmonsoon') {   // the little oil lamps there after the monsoon
      [[-0.075, 0.032], [0, 0.03], [0.075, 0.032], [-0.038, 0.048], [0.04, 0.048], [-0.023, 0.214], [0, 0.212], [0.023, 0.214]].forEach(([dx, z], i) => { const w = 1 + 0.12 * Math.sin(t * (9 + i) + i * 2), [x, y, s] = project([0.585 + dx, 0.85, AT.sill + z]); this.room.dot(x, y, 0.0055 * s, 0.013 * w * s, [1, 0.8, 0.4], 1, 2); this.room.dot(x, y, 0.05 * w * s, 0.05 * w * s, [1, 0.52, 0.2], night || L.time === 'dusk' ? 0.28 : 0.08, 0); }); this.room.flush(cut, t);
    }
    if (this.rare) SIGHTS[this.rare.id].back?.(this, this.rare, c);
    // the cat
    const Lc = { LampAt: AT.lamp, Lamp: times(c.lamp, 1.25), CandleAt: AT.candle, Candle: times(c.candle, 0.085), Sky: times(c.sky, 0.95), Fill: times(c.fill, 0.62), Fairy: times(c.fairy, 0.20), SunTo: h.sun[0] === 'dawn' ? [0.5, 0.79, 0.35] : h.sun[0] === 'dusk' ? [-0.5, 0.79, 0.35] : [0.34, 0.65, 0.68], Sun: times(c[h.sun[0]], 0.70), gain: h.gain };
    this.cat.draw(this.cam, Lc);
    this.glows(c, night); if (this.rare) SIGHTS[this.rare.id].front?.(this, this.rare, c); this.room.flush(cut, t);
  }

  glows(c, night) {
    const O = this.room, t = this.t, d = (at, w, h, col, a, kind, seed, turn, solid) => { const [x, y, s] = project(at); O.dot(x, y, w * s, h * s, col, a, kind, seed, turn, solid); }, dark = night ? 1 : this.look.time === 'dusk' ? 0.8 : 0.35;
    if (this.lit.lamp > 0.01) { d([AT.lamp[0] + 0.012, 0.4, AT.lamp[2] - 0.012], 0.30, 0.26, [1, 0.62, 0.30], 0.34 * this.lit.lamp * dark, 0); d([AT.lamp[0] + 0.02, 0.4, AT.lamp[2] - 0.045], 0.085, 0.03, [1, 0.90, 0.70], 0.6 * this.lit.lamp, 0, 0, 0.18); }
    if (this.lit.fairy > 0.01) BULBS.forEach((b, i) => { const k = this.lit.fairy * (0.72 + 0.28 * Math.sin(t * 1.3 + i * 2.1)); d(b, 0.0075, 0.010, [1, 0.82, 0.50], k, 1); d(b, 0.055, 0.055, [1, 0.56, 0.20], 0.42 * k * dark, 0); });
    if (this.lit.candle > 0.02) { const f = this.lit.candle, w = 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 29); d([AT.candle[0], AT.candle[1], AT.candle[2] + 0.004], 0.0095 * f, 0.021 * f * w, [1, 0.8, 0.4], 1, 2); d(AT.candle, 0.15 * w, 0.15 * w, [1, 0.50, 0.18], 0.40 * f * dark, 0); }
    if (this.blow > 0.05) for (let i = 0; i < 1; i++) d([AT.candle[0], AT.candle[1], AT.candle[2] + 0.09], 0.05, 0.10, [0.6, 0.6, 0.65], this.blow * 0.6, 3, 4);
    // steam off the cocoa, brighter where the light catches it
    const st = c.sky.map((v, i) => 0.10 + v * 0.5 + c.lamp[i] * 0.45); d([AT.mug[0], AT.mug[1], AT.mug[2] + 0.095], 0.055, 0.105, st, clamp(this.steam * 0.62, 0, 1.2), 3, 1); if (this.steam > 1) d([AT.mug[0] + 0.01, AT.mug[1], AT.mug[2] + 0.13], 0.09, 0.15, st, (this.steam - 1) * 0.35, 3, 7);
    // motes: in the sun from the window by day, under the lamp by night
    const day = c.dawn[0] + c.day[0] + c.dusk[0], glow = night ? this.lit.lamp : Math.min(1, day * 1.2) + this.lit.lamp * 0.4;
    if (glow > 0.05) for (const [a, b, e, f] of this.motes) { const u = (a + t * 0.004 * (e - 0.3)) % 1, v = (b + t * 0.003 * (0.4 + f)) % 1, z = 0.62 - v * 0.6, x = night ? AT.lamp[0] + (u - 0.45) * 0.75 : lerp(-0.85, 0.5, u) - 0.2 * z, y = lerp(0.1, 0.7, f), k = Math.sin(v * Math.PI) * (0.5 + 0.5 * Math.sin(t * (0.5 + e) + a * 40)); d([x + 0.02 * Math.sin(t * 0.3 + b * 9), y, z], 0.0022 + 0.0022 * e, 0.0022 + 0.0022 * e, night ? [1, 0.75, 0.45] : [1, 0.94, 0.82], 0.5 * k * glow, 4); }
    for (const h of this.hearts) if (h.t > 0) { const u = h.t / 2.2, C = AT.cat; d([C.x - 0.05 + h.x + 0.02 * Math.sin(h.t * 4), C.y - 0.1, C.z + 0.30 + u * 0.14], 0.013 * h.s, 0.013 * h.s, [1, 0.42, 0.42], Math.min(1, u * 6) * (1 - u) * 1.3, 5, 0, 0.15 * Math.sin(h.t * 5), 1); }
  }

  start() {
    this.running = true; if (this.raf || document.hidden || this.lost) return; this.last = performance.now();
    const loop = now => {
      this.raf = requestAnimationFrame(loop); const dt = (now - this.last) / 1000; const calm = this.gentle || this.ready && this.habits.still && this.cloth.fast < 0.05 && !this.rare; if (dt < (calm ? 1 / 34 : 1 / 64)) return;   // half the frames while all is quiet
      this.last = now; if (!this.ready) return;
      // a slow machine: fewer shells of fur first, then a smaller picture, once or twice near the start
      if (this.warm < 40) this.warm++; else { this.slow = dt > 1 / 24 && dt < 0.4 ? this.slow + 1 : Math.max(0, this.slow - 0.5); if (this.slow > 18) { this.slow = 0; this.warm = 0; if (this.cat.shells > 12) this.cat.shells = 12; else if (this.budget > 7e5) { this.budget *= 0.6; this.resize(); } } }
      this.step(Math.min(dt, 0.05)); this.render();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  /** A still frame (motion off). */
  renderStill() { if (!this.ready) return; for (let i = 0; i < 6; i++) this.step(1 / 60); for (const k in this.lit) this.lit[k] = this.on[k]; this.render(); }

  destroy() {
    this.running = false; this.gone = true; this.stop();
    removeEventListener('pointerdown', this.onDown); removeEventListener('pointermove', this.onMove); document.removeEventListener('visibilitychange', this.onVis);
    this.canvas.removeEventListener('webglcontextlost', this.onLost); this.canvas.removeEventListener('webglcontextrestored', this.onBack); this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
