// The rare sightings of the knitted world. Now and then one comes by, with a soft ting: a balloon, a hummingbird at the
// flowers, a rainbow, a shooting star, butterflies, geese in a V, a long yarn dragon, a golden animal strolling through,
// and at night a whale swimming among the stars or, where it is cold, the northern lights.
//
// Each has when(c), whether it suits { night, rain, windy, cold, land }; how long it stays; make(e, R), which knits it for
// the scene e; step(e, R, q, dt), q being how far through it is, 0..1; and a drawing at one depth: behind (at the back of
// the sky), sky (in front of the clouds, behind the trees) or front (before everything). R.x, R.y is where the animals look.

import { KINDS, make, part, eye } from './animals.js';
import { clamp, mixHex, TAU } from './yarn.js';

const { sin, cos, PI } = Math;
const fair = c => !c.night && !c.rain && !c.cold && !c.windy;
const bird = (kind, parts, u, o) => ({ kind, parts, u, size: 1, x: 0, y: 0, dir: 1, face: 1, t: 0, ph: 0, step: 0, go: 0, look: 0, gx: 0.4, gy: 0, blink: 0, sq: 0, sqv: 0, lift: 0, shake: 0, leap: 0, dive: 0, down: 0, call: 0, flap: 0, fan: 0, wave: 0, sleep: 0, hide: 0, ...o });
const knit = (e, kind, u, o) => make(kind, (w, h, ox, oy, draw) => e.mk(w, h, ox, oy, u, draw), c => e.own(c), o);
const spring = (b, dt) => { b.sqv += (-b.sq * 170 - b.sqv * 8) * dt; b.sq += b.sqv * dt; };
// a calm look, straight ahead, for a creature with no pose of its own
const gaze = (e, R) => ({ gx: 0.5, gy: 0.1, sleep: 0, wide: false, blink: Math.max(0, 1 - Math.abs((R.t % 4) - 3.8) * 9), t: e.t });

export const SIGHTS = {
  balloon: {
    len: 48, pan: 0.1, when: c => !c.rain,
    make(e, R) {
      const K = e.K, own = c => e.own(c); R.s = 0.95 * e.land.z; R.x = -80; R.y = e.H * 0.36;
      R.pic = e.mk(100, 150, 50, 60, R.s, () => { for (const x of [-12, 12]) K.cord([[x * 1.6, 34], [x, 62]], 0.8, own('#a37a50')); K.tube([[0, -30, 26], [0, -16, 36], [0, -2, 38], [0, 14, 33], [0, 30, 21], [0, 40, 13]], (u, v) => own(['#d9434e', '#f3e9d6', '#e6b13a', '#3f8fb0'][Math.floor((Math.asin(clamp(v, -1, 1)) / PI + 0.5) * 7) % 4]), { st: 4.2, caps: [1, 0] }); K.tube([[0, 62, 13], [0, 76, 11]], own('#a8743f'), { st: 4, kind: 'sc', caps: [0, 0.3] }); });
    },
    step(e, R, q) { R.x = -80 + (e.W + 160) * q; R.y = e.H * 0.36 - e.H * 0.12 * sin(q * PI) + sin(R.t * 0.8) * 6; },
    sky(e, g, R) { part(g, R.pic, R.x, R.y, sin(e.t * 0.7) * 0.05, R.s, R.s); },
  },

  hummingbird: {
    len: 26, pan: 0.1, when: c => fair(c) && c.land !== 'ice',
    make(e, R) { const u = e.u * 0.9; R.stops = e.land.flowers.filter(f => f.on).sort(() => e.r() - 0.5).slice(0, 4); R.bird = bird('hummingbird', knit(e, 'hummingbird', u), u, { x: -40, y: e.H * 0.5 }); },
    step(e, R, q, dt) {
      const b = R.bird, f = R.stops[Math.floor(q * (R.stops.length + 1))], to = f ? [f.x - 27 * b.u, f.y + 26 * b.u] : [e.W + 80, e.H * 0.3], dx = to[0] - b.x, dy = to[1] - b.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d * 2.2, 330) * dt;
      b.x += (dx / d) * v; b.y += (dy / d) * v + sin(R.t * 5) * 0.35; b.t = e.t; spring(b, dt); b.dir = dx < -30 ? -1 : 1; b.face += clamp(b.dir - b.face, -dt * 6, dt * 6);
      R.x = b.x; R.y = b.y;
    },
    front(e, g, R) { e.draw(g, R.bird); },
  },

  rainbow: {
    len: 24, pan: 0.5, calm: true, when: c => !c.night && !c.cold && !(c.windy && !c.rain),
    make(e, R) {
      const K = e.K, s = e.H / 900;
      R.pic = e.mk(780, 400, 390, 390, s, () => { ['#d5404a', '#ec8436', '#f0c342', '#5fa85a', '#3f86c4', '#7a5bb0'].forEach((c, i) => { const q = 366 - i * 15; K.tube(Array.from({ length: 15 }, (_, j) => { const a = PI + (j / 14) * PI; return [cos(a) * q, sin(a) * q, 7.6]; }), e.lit(c), { st: 8, cols: 2, caps: 0, bend: 0, fuzz: 0.3, shadow: 0 }); }); });
    },
    behind(e, g, R) { const { W, H } = e, s = H / 900; g.globalAlpha = clamp(Math.min(R.t / 3, (R.len - R.t) / 3), 0, 1) * 0.92; part(g, R.pic, W * 0.5, H * 0.66, 0, s * Math.max(1, (W / H) * 0.82), s); },
  },

  star: {
    len: 3.2, pan: 0.5, when: c => c.night && !c.rain,
    make(e, R) { R.size = 15 * e.land.z; R.pic = e.hanging({ kind: 'star', size: R.size }); },
    at: (e, q) => [e.W * (0.2 + 0.75 * q), e.H * (0.08 + 0.3 * q * q)],
    step(e, R, q) { [R.x, R.y] = this.at(e, q); },
    behind(e, g, R) {
      const n = 16; for (let i = n; i > 0; i--) { const [x, y] = this.at(e, Math.max(0, R.t / R.len - i * 0.012)); g.fillStyle = `rgba(247,216,120,${(0.6 * (1 - i / n)).toFixed(2)})`; g.beginPath(); g.arc(x, y + R.size, R.size * 0.4 * (1 - i / n) + 1, 0, TAU); g.fill(); }
      g.globalAlpha = clamp((R.len - R.t) * 2, 0, 1); g.translate(R.x, R.y + R.size); g.rotate(R.t * 4); g.scale(R.size, R.size); part(g, R.pic, 0, -1);
    },
  },

  // a cloud of butterflies wandering across over the flowers
  butterflies: {
    len: 30, pan: 0.1, when: c => fair(c) && c.land !== 'ice',
    make(e, R) {
      const K = e.K, own = c => e.own(c), s = R.s = 1.15 * e.land.z;
      R.wings = [['#ef8a3c', '#f7d45e'], ['#5f9fd8', '#f3e9d6'], ['#e8708f', '#f9d3dc'], ['#f3c23c', '#e0692f'], ['#a583d0', '#f3e9d6']].map(([a, b]) => e.mk(32, 42, 3, 23, s, () => {
        K.tube([[1, 2, 2], [9, 8, 7.4], [12, 13, 4.4]], own(a), { st: 2.6 }); K.tube([[1, 0, 2], [11, -9, 9], [18, -15, 5.6]], own(a), { st: 2.8 });
        K.disc(13, -10, 4.4, own(b), { st: 1.9 }); K.disc(9.4, 8.6, 2.8, own(b), { st: 1.6 });
      }));
      R.body = e.mk(18, 40, 9, 24, s, () => { const g = K.g; g.strokeStyle = own('#4a3730'); g.lineWidth = 1; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(d * 2, -18, d * 5, -20); g.stroke(); } K.tube([[0, -9, 3.4], [0, 0, 2.8], [0, 10, 1.4]], own('#5a4238'), { st: 2 }); });
      R.flock = Array.from({ length: 9 }, (_, i) => ({ c: i % 5, ph: e.r() * TAU, dx: (e.r() - 0.5) * 300, dy: (e.r() - 0.5) * 170, s: 0.75 + e.r() * 0.5, v: 0.8 + e.r() * 0.5 }));
    },
    step(e, R, q) { R.x = -200 + (e.W + 400) * q; R.y = e.H * (0.62 - 0.1 * sin(q * PI * 3)); },
    front(e, g, R) {
      const z = e.land.z; for (const b of R.flock) {
        const t = R.t * b.v + b.ph, open = 0.2 + 0.8 * Math.abs(sin(R.t * 7 * b.v + b.ph)), s = R.s * b.s;
        g.save(); g.translate(R.x + (b.dx + sin(t * 1.3) * 46) * z, R.y + (b.dy + sin(t * 2.1) * 34) * z - open * 5); g.rotate(0.35 + sin(t * 1.7) * 0.25); g.scale(s, s);
        for (const d of [-1, 1]) part(g, R.wings[b.c], 0, 0, 0, d * open, 1); part(g, R.body, 0, 0); g.restore();
      }
    },
  },

  // seven geese in a V, the first in a red scarf
  geese: {
    len: 30, pan: 0.1, when: c => !c.rain && !c.night,
    make(e, R) {
      const K = e.K, own = c => e.own(c), s = R.s = 1.05 * e.land.z, white = own('#f4efe4'), grey = own('#8d8f98'), dark = own('#5d5f6b');
      R.wing = e.mk(40, 62, 20, 8, s, () => { for (const [x, l, c] of [[-10, 38, dark], [-4, 44, dark], [3, 42, grey], [8, 34, grey]]) K.tube([[2, 0, 5], [(x + 2) / 2, l / 2, 6], [x, l, 3]], c, { st: 3.2 }); });
      R.geese = [true, false].map(first => e.mk(112, 50, 52, 30, s, () => {
        K.tube([[-44, -3, 3], [-30, 0, 8]], dark, { st: 3 }); K.tube([[-32, 0, 7], [-12, 2, 14], [10, 0, 12], [24, -5, 6]], white, { st: 3.4 }); K.tube([[18, -4, 7], [32, -10, 5], [40, -12, 5]], white, { st: 3 });
        K.tube([[50, -12, 3], [57, -10.6, 1.6]], own('#e88434'), { st: 2 }); K.ball(43, -13, 9.4, 9, white, { st: 2.8, lift: 0.04 });
        if (first) { K.tube([[26, -5, 2.6], [16, -13, 3], [4, -17, 3.4]], own('#c9423c'), { st: 2.4 }); K.tube([[29, -15, 3.4], [32, -3, 3.6]], own('#c9423c'), { st: 2.4 }); }
      }));
    },
    step(e, R, q) { R.x = -80 + (e.W + 720 * e.land.z) * q; R.y = e.H * (0.3 - 0.13 * q) + sin(R.t * 0.7) * 8; },
    sky(e, g, R) {
      const z = e.land.z; for (const i of [6, 5, 4, 3, 2, 1, 0]) {
        const n = Math.ceil(i / 2), d = i % 2 ? 1 : -1, f = sin(R.t * 6.5 - n * 0.7), s = R.s * (d > 0 ? 1 : 0.92);
        g.save(); g.translate(R.x - n * 98 * z, R.y + d * n * (d > 0 ? 46 : 38) * z + sin(R.t * 1.4 + i) * 4 - f * 3); g.scale(s, s);
        part(g, R.wing, 0, -3, 0.25, 0.85, -f * 0.9); part(g, R.geese[i ? 1 : 0], 0, 0, -0.04); part(g, R.wing, -4, 0, 0.1, 1, -f); eye(g, gaze(e, R), 45, -14.5, 2.5, c => e.own(c)); g.restore();
      }
    },
  },

  // a long, friendly dragon of red yarn, rippling across the sky
  dragon: {
    len: 34, pan: 0.1, when: () => true,
    make(e, R) {
      const K = e.K, own = c => e.own(c), s = R.s = 1.05 * e.land.z, red = own('#d8504a'), belly = own('#f6ddb0'), gold = own('#efb53c'), teal = own('#3f9c94');
      R.seg = e.mk(48, 62, 24, 36, s, () => { K.tube([[-1, -13, 6], [-5, -21, 4], [-10, -27, 1]], gold, { st: 2.8 }); K.tube([[-16, 0, 16], [16, 0, 16]], (u, v) => (v < -0.52 ? belly : Math.floor(u * 6) % 3 === 2 ? own('#c4403f') : red), { st: 3.6, caps: 0.35, bend: 0 }); });
      R.leg = e.mk(26, 32, 11, 4, s, () => { K.tube([[0, 0, 5.4], [-3, 9, 4.6], [1, 17, 4]], red, { st: 3 }); for (const x of [-3, 2, 7]) K.ball(x, 20, 2.6, 2.6, gold, { st: 1.8 }); });
      R.tail = e.mk(56, 48, 46, 24, s, () => { for (const [x, y, c] of [[-34, -13, gold], [-34, 13, gold], [-39, 0, teal]]) K.tube([[-6, 0, 4], [x * 0.6, y * 0.9, 6.4], [x, y, 1.4]], c, { st: 3 }); });
      R.head = e.mk(112, 100, 50, 62, s, () => {
        for (const [x, y] of [[-32, -18], [-38, -3], [-34, 12], [-24, 22]]) K.tube([[-8, 0, 7], [x * 0.7, y * 0.7, 7], [x, y, 2]], teal, { st: 3.2 });
        for (const [x, d] of [[-10, 0], [8, 1]]) { K.tube([[x, -16, 4], [x - 5, -30, 3.2], [x - 13 + d * 3, -42, 1.6]], gold, { st: 2.4 }); K.tube([[x - 4, -28, 2.4], [x + 5, -36, 1.4]], gold, { st: 2 }); }
        K.ball(0, 0, 25, 22, red, { st: 3.4, lift: 0.04 }); K.tube([[14, 7, 13], [30, 8, 12.6]], (u, v) => (v < -0.35 ? belly : red), { st: 3.2, lift: 0.04, bend: 0 });
        for (const x of [29, 38]) K.ball(x, 0, 3.2, 2.8, own('#ec7a66'), { st: 1.8 });
        const g = K.home(); g.lineCap = 'round'; g.strokeStyle = own('#3a2d2b'); g.lineWidth = 1.5; g.beginPath(); g.moveTo(15, 12); g.quadraticCurveTo(25, 19, 37, 12); g.stroke();
        for (const [x, y] of [[-9, 8], [14, 5]]) { const gr = g.createRadialGradient(x, y, 0, x, y, 6); gr.addColorStop(0, 'rgba(255,170,150,0.7)'); gr.addColorStop(1, 'rgba(255,170,150,0)'); g.fillStyle = gr; g.fillRect(x - 6, y - 6, 12, 12); }
      });
      R.path = d => { const z = e.land.z; return [d, e.H * 0.27 + sin(d / (84 * z) - R.t * 0.9) * 40 * z + sin(d / (310 * z)) * 30 * z]; };
    },
    step(e, R, q) { const z = e.land.z; R.d = -70 * z + (e.W + 760 * z) * q; [R.x, R.y] = R.path(R.d); },
    sky(e, g, R) {
      const n = 22, gap = 25 * e.land.z, at = i => { const d = R.d - 30 * e.land.z - i * gap, [x, y] = R.path(d), [x1, y1] = R.path(d + 4); return [x, y, Math.atan2(y1 - y, x1 - x)]; };
      for (let i = n; i >= 0; i--) {
        const [x, y, a] = at(i), w = i > n - 9 ? 0.34 + (0.66 * (n - i)) / 9 : 1; g.save(); g.translate(x, y); g.rotate(a); g.scale(R.s, R.s);
        if (i === n) part(g, R.tail, -4, 0, sin(R.t * 4) * 0.2, 0.9, 0.9);
        if (i === 3 || i === 11) part(g, R.leg, 6, 11, 0.5 + sin(R.t * 3 + i) * 0.35, 0.9, 0.9);
        part(g, R.seg, 0, 0, 0, 1, w); if (i === 4 || i === 12) part(g, R.leg, 0, 9, 0.5 - sin(R.t * 3 + i) * 0.35); g.restore();
      }
      const [x0, y0] = R.path(R.d - 8), a = Math.atan2(R.y - y0, R.x - x0); g.save(); g.translate(R.x, R.y); g.rotate(a * 0.6); g.scale(R.s * 1.35, R.s * 1.35); part(g, R.head, 0, 0);
      g.strokeStyle = e.own('#efb53c'); g.lineWidth = 2.2; g.lineCap = 'round'; for (const d of [0, 1]) { const w = sin(R.t * 3 + d) * 5; g.beginPath(); g.moveTo(36, 5 + d * 3); g.bezierCurveTo(48, 12 + w, 38, 26 + w, 26 - d * 8, 32 + w); g.stroke(); }
      const l = gaze(e, R); eye(g, l, -1, -5, 5.6, c => e.own(c)); eye(g, l, 18, -6, 5, c => e.own(c)); g.restore();
    },
  },

  // one of the land's own in golden wool: a sheep over the grass, a whale at sea
  golden: {
    len: 90, pan: 0.05, when: () => true,
    make(e, R) {
      const sea = e.land.sea, a = R.guest = e.animal(sea ? 'whale' : 'sheep', sea ? 'sea' : 'near', 0, sea ? 0.85 : 0.95, sea ? { row: 0, coat: '#ecb83a' } : { wool: '#f0bd3c', skin: '#fbeed0' });
      Object.assign(a, { guest: true, owl: true, lane: 0.06, dir: 1, face: 1, x: -KINDS[a.kind].w * a.u * 0.6, pace: sea ? 3.2 : 2.1 }); a.to = e.W * 0.3;
      e.animals.push(a); e.dress(a); e.place(a);
    },
    step(e, R) {   // it strolls right across, stopping twice to do something
      const a = R.guest, W = e.W, off = KINDS[a.kind].w * a.u * 0.7; a.wait = Math.max(a.wait, 0.2); R.x = a.x; R.y = a.y - 40;
      if (a.to == null && !a.act) { const n = (R.stop = (R.stop || 0) + 1); if (n % 2 && n < 4) e.act(a, a.kind === 'sheep' ? 'hop' : 'call'); else a.to = n < 4 ? W * 0.68 : W + off; }
      if (a.x > W + off - 6) R.t = R.len;
    },
    front(e, g, R) {
      const a = R.guest, [w, h] = e.size(a); for (let i = 0; i < 8; i++) { const on = sin(R.t * 2.2 + i * 2.4); if (on < 0.1) continue; const x = a.x + sin(i * 2.7) * w * 0.62, y = a.y - a.lift - h * (0.55 + 0.6 * cos(i * 1.9)), s = on * 6 * e.land.z; g.fillStyle = 'rgba(255,236,160,0.95)'; g.beginPath(); for (let j = 0; j < 8; j++) { const q = (j / 8) * TAU, l = j % 2 ? s * 0.28 : s; g.lineTo(x + cos(q) * l, y + sin(q) * l); } g.fill(); }
    },
  },

  // a whale that has mistaken the night sky for the sea
  skywhale: {
    len: 46, pan: 0.1, when: c => c.night && !c.rain,
    make(e, R) { const u = e.u * 1.15; R.bird = bird('whale', knit(e, 'whale', u, { coat: '#8f9bea' }), u, { swim: true }); R.pic = e.hanging({ kind: 'star', size: 9 * e.land.z }); R.size = 9 * e.land.z; },
    step(e, R, q, dt) {
      const b = R.bird, off = 130 * b.u; b.t = e.t; b.x = -off * 0.6 + (e.W + off * 2.6) * q; b.y = e.H * (0.36 - 0.1 * sin(q * PI)) + sin(R.t * 0.7) * 16; spring(b, dt); b.look = 0;
      b.call += (((R.t % 9) > 5 && (R.t % 9) < 7.4 ? 1 : 0) - b.call) * (1 - Math.exp(-dt * 5)); R.x = b.x; R.y = b.y - 40;
    },
    sky(e, g, R) {
      const b = R.bird; for (let i = 0; i < 9; i++) { const s = R.size * (1.15 - i * 0.09), x = b.x - (72 + i * 15) * b.u, y = b.y - 14 * b.u + sin(R.t * 1.6 - i * 0.6) * 12 * b.u; g.save(); g.globalAlpha = (1 - i / 10) * (0.6 + 0.4 * sin(R.t * 4 + i * 2)); g.translate(x, y); g.rotate(R.t + i); g.scale(s, s); part(g, R.pic, 0, -1); g.restore(); }
      e.draw(g, b);
    },
  },

  // the northern lights, in curtains of stitches that ripple
  lights: {
    len: 40, pan: 0.5, when: c => c.night && !c.rain && (c.cold || c.land === 'peaks'),
    make(e, R) {
      const { W, H, K } = e, st = 9 * e.land.z; R.x = W * 0.5; R.y = H * 0.1;
      R.curtains = [['#7df0b0', '#4fc4b8', '#7a6ee0'], ['#a8f59a', '#52d0a0', '#c06ad0']].map(([a, b, c], n) => {
        const h = H * 0.3, pic = e.mk(W, h, 0, 0, 1, () => {
          const g = K.g; for (let i = 0, x = st / 2; x < W + st; x += st, i++) {
            const top = h * (0.14 + 0.1 * sin(i * 0.31 + n * 2) + 0.07 * sin(i * 0.83)), low = h * (0.86 + 0.1 * sin(i * 0.17 + n)), ray = 0.55 + 0.28 * sin(i * 0.47 + n) + 0.17 * sin(i * 1.9);
            for (let y = top; y < low; y += st * 0.8) { const q = (y - top) / (low - top); g.globalAlpha = clamp(ray * Math.min(1, q * 1.5) * Math.min(1, (1 - q) * 9), 0, 1); K.lay('plain', q < 0.5 ? mixHex(c, b, q * 2) : mixHex(b, a, q * 2 - 1), 0.6, x, y, st * 1.04, 0, 0, st, st * K.D); }
          } g.globalAlpha = 1; });
        return { pic, h, y: H * (0.05 + n * 0.12) };
      });
    },
    behind(e, g, R) {
      const W = e.W, n = 48, w = W / n, fade = clamp(Math.min(R.t / 4, (R.len - R.t) / 4), 0, 1), k = e.k; g.globalCompositeOperation = 'screen';
      R.curtains.forEach((c, j) => { for (let i = 0; i < n; i++) { const x = i * w; g.globalAlpha = fade * (0.6 + 0.25 * sin(R.t * 0.8 + i * 0.28 + j * 2)); const y = c.y + (sin(x / 150 + R.t * 0.5 + j * 2) * 24 + sin(x / 64 - R.t * 0.7) * 8) * e.land.z, a = Math.round(x * k), b = Math.round((x + w) * k); g.drawImage(c.pic.c, a, 0, b - a, c.pic.c.height, a / k, y, (b - a) / k, c.h); } });
    },
  },
};
