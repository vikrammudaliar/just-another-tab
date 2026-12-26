// The knitted animals. Each is made once, in parts (a body, a head, a wing), each part a small picture with the joint it
// turns on at its origin; draw() then puts the parts together every frame, posed by what the animal is doing. All in units
// of its own size: feet at (0, 0), facing right, a sheep about 60 tall.
//
// A pose reads a: { t, ph (its own rhythm), step (its stride, radians), go (0 still..1 walking), look (its head, up or
// down toward what it watches, radians), and how far it is into each thing it does, 0..1: down (grazing, pecking), call,
// flap, fan, wave, sleep }.

import { clamp, mixHex, TAU } from './yarn.js';

const CREAM = '#f1e6d0', WHITE = '#f4efe4', INK = '#3a2d2b', GOLD = '#e0a43a', ORANGE = '#e88434';
const { sin, cos, PI } = Math;

// how tall and how wide each is, how fast it goes, what it does when left alone, and its voice
export const KINDS = {
  sheep: { h: 60, w: 70, speed: 17, acts: ['down', 'down', 'hop', 'call'], voice: 'baa' },
  alpaca: { h: 104, w: 76, speed: 20, acts: ['down', 'call', 'call', 'hop'], voice: 'alpaca' },
  rooster: { h: 80, w: 80, speed: 20, acts: ['down', 'down', 'call', 'flap'], voice: 'rooster' },
  chick: { front: true, h: 44, w: 36, speed: 22, acts: ['down', 'hop', 'flap', 'hop'], voice: 'chick' },
  duck: { h: 56, w: 72, speed: 15, acts: ['down', 'flap', 'call'], voice: 'duck' },
  peacock: { front: true, h: 78, w: 90, speed: 13, acts: ['fan', 'fan', 'down'], voice: 'peacock' },
  parrot: { h: 84, w: 56, speed: 0, acts: ['flap', 'down', 'call', 'hop'], voice: 'parrot' },
  eagle: { front: true, h: 96, w: 84, speed: 0, acts: ['flap', 'flap', 'call'], voice: 'eagle' },
  bluebird: { h: 38, w: 42, speed: 0, acts: ['hop', 'flap', 'down', 'call'], voice: 'bluebird' },
  penguin: { front: true, h: 60, w: 48, speed: 13, acts: ['flap', 'hop', 'call', 'flap'], voice: 'penguin' },
  bear: { front: true, h: 88, w: 78, speed: 0, acts: ['wave', 'wave', 'call'], voice: 'bear' },
  whale: { h: 56, w: 118, speed: 13, swims: true, acts: ['call', 'call', 'dive'], voice: 'whale' },
  narwhal: { h: 52, w: 120, speed: 16, swims: true, acts: ['call', 'dive', 'hop'], voice: 'whale' },
  octopus: { front: true, h: 62, w: 78, speed: 6, swims: true, acts: ['wave', 'hop', 'wave'], voice: 'octopus' },
  turtle: { h: 38, w: 80, speed: 7, acts: ['call', 'down', 'wave'], voice: 'turtle' },
  fish: { h: 34, w: 60, speed: 26, swims: true, acts: ['leap', 'leap', 'call'], voice: 'plop' },
  hummingbird: { h: 34, w: 44, speed: 60, flies: true, acts: ['call'], voice: 'hummingbird' },
};

/* ---------- making them ---------- */

// a crocheted feather: a long tongue of stitches from (x, y), leaning a
const feather = (K, x, y, a, len, w, col, o = {}) => K.tube([[x, y, w * 0.55], [x + sin(a) * len * 0.5, y + cos(a) * len * 0.5, w], [x + sin(a) * (len - w * 0.6), y + cos(a) * (len - w * 0.6), w * 0.7]], col, { st: w * 0.95, row: w * 0.6, bend: 0.3, fuzz: 0.25, shadow: 0.55, ...o });
// rows of them, overlapping like tiles: each row [y, how many, half its width, colour, length]
function tiles(K, rows, lean = 0.12) { for (const [y, n, half, col, len, x = 0] of [...rows].reverse()) for (let i = 0; i < n; i++) { const q = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; feather(K, x + q * half, y - Math.abs(q) * 1.5, q * lean, len, Math.max(2.2, (half / n) * 1.5), col); } }
const line = (K, pts, col, w) => { const g = K.g; g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.quadraticCurveTo(...(pts[i].length > 2 ? pts[i] : [x, y, x, y])) : g.moveTo(x, y))); g.stroke(); g.restore(); };
const smile = (K, x, y, w, col, t = 0.9) => { line(K, [[x - w, y], [x - w * 0.5, y + w * 0.9, x, y]], col, t); line(K, [[x, y], [x + w * 0.5, y + w * 0.9, x + w, y]], col, t); };
const blush = (K, x, y, r) => { const g = K.g, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(232,96,110,0.42)'); gr.addColorStop(1, 'rgba(232,96,110,0)'); g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
// a scarf round a neck, striped, its end hanging; and a bobble hat
const stripes = (a, b, n) => u => (Math.floor(u * n) % 2 ? b : a);
function scarf(K, L, x, y, w, a, b) {
  K.tube([[x + w * 0.35, y + 2, 3], [x + w * 0.5, y + 10, 3.4], [x + w * 0.42, y + 18, 3.6]], stripes(L(a), L(b), 5), { st: 2.4 });
  K.tube([[x - w, y - 1, 3.6], [x, y + 2.4, 4.2], [x + w, y - 1, 3.6]], stripes(L(a), L(b), 11), { st: 2.6, bend: 0 });
}
function hat(K, L, x, y, w, a, b) {
  K.tube([[x, y - w * 1.15, w * 0.3], [x, y - w * 0.6, w * 0.82], [x, y, w]], u => (u > 0.45 && u < 0.62 ? L(b) : L(a)), { st: 2.8, caps: [1, 0] });
  K.tube([[x - w * 0.86, y + 0.6, 2.7], [x, y + 2.4, 3], [x + w * 0.86, y + 0.6, 2.7]], L(b), { st: 2.4, bend: 0 });
  K.ball(x, y - w * 1.5, w * 0.42, w * 0.42, L(b), { kind: 'loop', lift: 0.05, st: 2.4, fuzz: 1.4 });
}

// mk(w, h, ox, oy, draw) makes one part; L lights a colour for the hour; cold dresses them for it
const MAKE = {
  sheep: (mk, L, { cold, wool = CREAM, skin: bare = wool === CREAM ? WHITE : '#4a403e' }) => {
    const face = L(bare), W = L(wool), skin = { st: 2.5, row: 2.1 };
    return {
      leg: mk(14, 26, 7, 4, K => { K.tube([[0, 0, 3.6], [0, 9, 3.2], [0, 15, 3.1]], face, skin); K.tube([[0, 16.4, 3.4], [0.6, 18.4, 3.6]], L(INK), { st: 2.4, caps: [0, 0.4] }); }),
      body: mk(84, 62, 42, 31, K => { K.ball(-29, -5, 6, 6, W, { kind: 'loop', lift: 0.05, st: 4.6, fuzz: 0.6 }); K.ball(0, 0, 21, 30, W, { rot: PI / 2, kind: 'loop', lift: 0.05, st: 5, fuzz: 0.6, bend: 0 }); }),
      head: mk(56, 50, 28, 30, K => {
        K.ball(0, 0, 15, 14.4, W, { kind: 'loop', st: 4.6, fuzz: 0.6, lift: 0.05 });
        for (const d of [-1, 1]) { K.tube([[d * 11, -3, 3], [d * 17, -1, 4.4], [d * 21, 3, 2.6]], face, { ...skin, shadow: 0.5 }); K.tube([[d * 14, -1.4, 1.4], [d * 19, 1.6, 1.6]], L('#eeb0a8'), { st: 1.7, shadow: 0 }); }
        K.ball(0, 2.4, 11.6, 10.6, face, { ...skin, shadow: 0.25, lift: 0.05 });
        K.ball(0, -10.6, 10, 5.6, W, { shadow: 0.2, kind: 'loop', lift: 0.12, st: 4.4, fuzz: 0.6 });
        if (cold) hat(K, L, 0, -13, 9, '#c9423c', '#f3e9d6');
        for (const d of [-1, 1]) blush(K, d * 8, 6.4, 3.8);
        K.ball(0, 5.6, 1.9, 1.3, L('#d9837f'), { st: 1.4, shadow: 0, fuzz: 0 }); smile(K, 0, 7.8, 2.6, L(INK));
      }),
    };
  },
  alpaca: (mk, L, { cold }) => {
    const W = L('#f3ead8'), R = L('#b3574a'), T = L('#4f9a98'), Y = L('#e5ab45'), O = L('#e07a3c');
    return {
      leg: mk(26, 42, 13, 8, K => { K.tube([[0, 24, 4.6], [0.6, 28, 5]], L('#574039'), { st: 3, caps: [0, 0.5] }); K.tube([[0, 0, 8], [0, 10, 7.4], [0, 20, 6.6]], W, { kind: 'loop', lift: 0.05, st: 4.4, fuzz: 0.5 }); }),
      body: mk(84, 74, 42, 32, K => {
        K.ball(-33, -5, 6, 8, W, { kind: 'loop', lift: 0.05, st: 4.6, fuzz: 0.6 }); K.ball(0, 0, 21, 33, W, { rot: PI / 2, kind: 'loop', lift: 0.05, st: 5, fuzz: 0.6, bend: 0 });
        K.tube([[-5, -21.6, 13.6], [-5, -14, 15.4], [-5, -4, 16.4], [-5, 5, 16.8]], (u, v) => { const q = Math.floor(u * 13), z = Math.abs(v * 9 % 2 - 1); return q === 1 || q === 11 ? T : q === 2 || q === 10 ? Y : q === 6 ? (z > 0.45 ? O : Y) : (q === 5 || q === 7) && z > 0.5 ? T : R; }, { st: 2.7, caps: [0.12, 0], bend: 0.12, shadow: 0.9 });
        for (let i = 0; i < 12; i++) K.cord([[-20.4 + i * 2.8, 6.6], [-20.8 + i * 2.86, 13 + (i % 3)]], 1, [T, O, Y, R][i % 4], { shadow: 0.4 });
      }),
      head: mk(64, 86, 25, 68, K => {
        for (const d of [-1, 1]) { K.tube([[7 + d * 8, -44, 4.2], [8 + d * 11, -53, 4], [8 + d * 11.5, -59, 1.9]], W, { st: 2.8 }); K.tube([[7.4 + d * 8.6, -46, 1.9], [8.2 + d * 11.2, -54, 1.7]], L('#eeb0a0'), { st: 1.9, shadow: 0 }); }
        K.tube([[-1, 4, 13], [2, -10, 11.4], [5, -22, 11], [7, -32, 12]], W, { kind: 'loop', lift: 0.05, st: 4.6, fuzz: 0.5, bend: 0 });
        K.ball(8, -34, 16, 14.6, W, { kind: 'loop', lift: 0.05, st: 4.4, fuzz: 0.5 });
        K.ball(9, -31, 12, 10.4, L('#fbf6ea'), { st: 2.5, shadow: 0.2, lift: 0.05 });
        K.ball(8, -45, 11.6, 6, W, { shadow: 0.2, kind: 'loop', lift: 0.12, st: 4.4, fuzz: 0.5, seed: 4 });
        for (const d of [-1, 1]) blush(K, 9 + d * 8.6, -26.4, 4);
        K.ball(9, -27.6, 2, 1.4, L('#8d6158'), { st: 1.4, shadow: 0, fuzz: 0 }); smile(K, 9, -25.2, 2.8, L(INK));
        if (cold) scarf(K, L, 4, -14, 12, '#3f7fae', '#f3e9d6');
      }),
    };
  },
  rooster: (mk, L, { cold }) => {
    const teal = L('#3b8f98'), gold = L('#e7bd62'), red = L('#c22f45'), leg = L('#d89a3a'), sc = { kind: 'sc', st: 2.9 };
    const quill = (K, i, c) => { const q = i / 6, a = -0.15 + q * 1.75, l = 44 - q * 10; K.tube([[0, 0, 1.6], [-sin(a) * l * 0.5 - 4, -cos(a) * l * 0.62 - 3, 3], [-sin(a) * l - 10, -cos(a) * l * 0.72 + 1, 2.8], [-sin(a) * l - 17, -cos(a) * l * 0.5 + 12, 1.6]], c, { st: 3, row: 2.2, bend: 0.45 }); };
    return {
      leg: mk(26, 30, 11, 4, K => { K.tube([[0, 0, 5], [0, 5, 3.4]], teal, sc); K.cord([[0, 7], [0.4, 14], [0, 20]], 1.7, leg); for (const [x, y] of [[9, 22.5], [6, 24], [-5, 22.4]]) K.cord([[0, 20], [x * 0.55, 20.4], [x, y - 1]], 1.4, leg); }),
      tail: mk(74, 78, 62, 54, K => { ['#7d3f73', '#2f7f74', '#d9683a', '#2c4f96', '#d9683a', '#4fa08c', '#e9b94e'].forEach((c, i) => quill(K, 6 - i, L(c))); }),
      body: mk(64, 56, 34, 28, K => {
        K.tube([[-19, -7, 8], [-8, 0, 17], [5, 1, 20], [13, -4, 15]], teal, { ...sc, bend: 0 });
        tiles(K, [[-9, 4, 9, L('#eadfc6'), 11, -5], [-3, 4, 9, L('#8f4a7c'), 13, -8], [4, 3, 8, L('#d9683a'), 12, -11]], -0.5);
      }),
      head: mk(48, 66, 20, 48, K => {
        K.tube([[-2, 6, 14], [1, -8, 10.5], [5, -20, 7.6]], gold, { ...sc, bend: 0.3 });
        for (let i = 0; i < 13; i++) { const q = i / 12 - 0.5; K.cord([[4 + q * 11, -17], [q * 20 + 1, -3], [q * 29 - 1, 10 - Math.abs(q) * 5]], 1.25, L(i % 3 ? '#e7bd62' : '#f0d490'), { shadow: 0.35 }); }
        for (const [x, y, r] of [[0, -33, 2.6], [4, -37, 2.9], [9, -37.5, 2.9], [13, -34, 2.4]]) K.tube([[6, -27, 3.4], [x, y, r]], red, { st: 2.4 });
        K.ball(6.6, -23, 9.2, 8.8, L('#f2e8d6'), { ...sc, st: 2.4, lift: 0.04 }); blush(K, 8.4, -17.6, 3.4);
        K.tube([[13, -16, 2.4], [14, -11, 3.6], [13.4, -8, 3.2]], red, { st: 2.4 });
        if (cold) scarf(K, L, 2, -9, 11, '#d9683a', '#f3e9d6');
      }),
      beak: mk(16, 12, 3, 6, K => K.tube([[0, 0, 3], [4, 0.4, 2.3], [8.4, 1.8, 0.7]], L(GOLD), { st: 1.8, bend: 0 })),
      wing: mk(36, 34, 12, 8, K => tiles(K, [[0, 3, 6, L('#eadfc6'), 11], [6, 3, 6, L('#8f4a7c'), 13], [12, 2, 4, L('#d9683a'), 13]], 0.2)),
    };
  },
  chick: (mk, L) => {
    const Y = L('#f4cb52');
    return {
      leg: mk(12, 12, 5, 2, K => { K.cord([[0, 0], [0, 5]], 1.1, L(ORANGE)); for (const x of [-2.4, 0.6, 3.6]) K.cord([[0, 5], [x, 6.8]], 1, L(ORANGE)); }),
      body: mk(46, 48, 23, 41, K => {
        K.tube([[0, -27, 11.4], [0, -21, 14.4], [0, -11, 14.2], [0, -7, 11]], u => (u > 0.6 && u < 0.93 ? L(Math.floor(u * 27) % 2 ? '#c8353d' : '#f3e6d2') : Y), { st: 2.5, bend: 0.12, fuzz: 0.9, lift: 0.03 });
        for (const x of [-2.4, 0.2, 2.8]) K.cord([[0.2, -36], [x, -40]], 0.95, Y);
        for (const d of [-1, 1]) blush(K, d * 9.4, -18, 3.4);
        K.tube([[0, -21.4, 2], [0, -19.4, 0.6]], L(ORANGE), { st: 1.5, caps: [0.6, 0] });
      }),
      wing: mk(14, 18, 7, 3, K => K.tube([[0, 0, 3], [0.6, 6, 3.4], [0, 10, 2]], (u, v, x, y) => (y < 4 ? L(Math.floor((y + 40) / 2.6) % 2 ? '#c8353d' : '#f3e6d2') : Y), { st: 2.3, fuzz: 0.7 })),
    };
  },
  duck: (mk, L, { cold }) => {
    const blend = u => { const q = Math.round(clamp(u, 0, 1) * 6) / 6; return L(q < 0.5 ? mixHex('#48a596', '#a6d3b4', q * 2) : mixHex('#a6d3b4', '#f0d683', q * 2 - 1)); };
    return {
      leg: mk(16, 16, 6, 2, K => { K.cord([[0, 0], [0, 7]], 1.5, L(ORANGE)); K.tube([[-1, 8.6, 1.6], [4, 9.4, 2]], L(ORANGE), { st: 2, bend: 0 }); }),
      body: mk(76, 46, 36, 26, K => K.tube([[27, -5, 11], [16, 0, 15.5], [-4, 2, 16], [-20, -4, 9], [-30, -11, 3]], u => blend(u * 1.05), { st: 3, bend: 0 })),
      wing: mk(40, 28, 8, 9, K => K.tube([[0, 0, 7], [-9 + 18, 3, 8], [22, 1, 5], [27, -3, 2]].map(([x, y, r]) => [x, y, r]), u => blend(0.2 + u * 0.7), { st: 2.8, shadow: 0.6 })),
      head: mk(44, 60, 16, 50, K => {
        K.tube([[-1, 3, 9.4], [0, -8, 7], [2, -18, 6.6]], L('#48a596'), { st: 2.9, bend: 0.3 });
        K.ball(4, -22, 9.6, 9, L('#48a596'), { st: 2.7, shadow: 0.3 });
        if (cold) hat(K, L, 3.4, -27, 7, '#c8353d', '#f3e6d2');
        blush(K, 8, -18, 3.6);
      }),
      beak: mk(20, 12, 3, 6, K => K.tube([[0, 0, 3.6], [6, 1, 3], [12, 0.4, 2.8]], L(ORANGE), { st: 2, bend: 0 })),
    };
  },
  peacock: (mk, L) => {
    const B = L('#2a53b8'), G = L('#1f8a7c'), eye = (K, y, r) => { K.disc(0, y, r, L('#93b83d'), { st: 2.6 }); K.disc(0, y + r * 0.1, r * 0.68, L('#2a53b8'), { st: 2.2 }); K.disc(0, y + r * 0.2, r * 0.34, L('#142a52'), { st: 1.9 }); };
    return {
      plume: mk(24, 74, 12, 70, K => { K.tube([[0, 0, 2], [0, -30, 5.4], [0, -54, 8.6]], (u, v) => (Math.abs(v) < 0.2 && u > 0.3 ? L('#74a83c') : G), { st: 3, bend: 0.2 }); eye(K, -55, 7.2); }),
      down: mk(18, 44, 9, 40, K => { K.tube([[0, 0, 2], [0, -16, 4.6], [0, -29, 6.4]], L('#74a83c'), { st: 2.9 }); eye(K, -30, 4.8); }),
      leg: mk(18, 22, 8, 2, K => { K.cord([[0, 0], [0, 12]], 1.4, L('#8a6b52')); for (const x of [-3, 2, 6]) K.cord([[0, 12], [x, 15]], 1.1, L('#8a6b52')); }),
      body: mk(44, 58, 22, 44, K => { K.tube([[0, -34, 7], [0, -22, 12.4], [0, -8, 14.6], [0, 2, 10]], u => (u < 0.72 ? B : L('#1f4a96')), { st: 2.9 }); for (const d of [-1, 1]) K.tube([[d * 10, -20, 4.4], [d * 13.4, -9, 5.6], [d * 11, 3, 3]], G, { st: 2.8 }); }),
      head: mk(32, 44, 16, 36, K => {
        for (const q of [-1, -0.5, 0, 0.5, 1]) { K.cord([[q * 2, -17], [q * 6, -25]], 0.6, G); K.ball(q * 6.4, -26.4 + Math.abs(q) * 1.6, 1.6, 1.6, L('#93b83d'), { st: 1.7 }); }
        K.tube([[0, 4, 7], [0, -5, 6.4]], B, { st: 2.8, shadow: 0 }); K.ball(0, -10, 9.6, 8.6, B, { st: 2.4, shadow: 0.2, lift: 0.04 });
        for (const d of [-1, 1]) { K.ball(d * 4.7, -10, 3.5, 3.3, L(WHITE), { st: 1.7, shadow: 0 }); blush(K, d * 6.6, -5.6, 2.4); }
        K.tube([[0, -7.6, 1.7], [0, -5.2, 0.6]], L('#d9b25a'), { st: 1.6, caps: [0.6, 0] });
      }),
    };
  },
  parrot: (mk, L) => {
    const red = L('#d52a33'), O = L('#ef7d25'), Y = L('#f3c02f'), G = L('#4c9a45'), B = L('#2465bd'), N = L('#17448f'), sc = { kind: 'sc', st: 2.9 };
    return {
      tail: mk(40, 58, 16, 4, K => { [[-6, 42, Y], [-3, 48, O], [9, 38, B], [6, 46, red], [0, 51, N], [3, 44, B]].forEach(([x, l, c]) => K.tube([[x * 0.4, 0, 2.4], [x * 0.8 + 1, l * 0.5, 2.8], [x + 3, l, 2.1]], c, { ...sc, row: 2.3 })); }),
      body: mk(50, 74, 24, 62, K => { K.tube([[-1, -48, 11], [0, -36, 14.4], [1, -20, 15.6], [3, -7, 10.4], [4, 0, 6]], u => (u < 0.5 ? red : u < 0.6 ? O : u < 0.74 ? Y : u < 0.86 ? G : L('#2f8a86')), sc); }),
      foot: mk(16, 12, 8, 4, K => { for (const x of [-3.4, 0, 3.4]) K.tube([[x, 0, 1.8], [x, 4.4, 1.9]], L('#4a454c'), { st: 1.9 }); }),
      wing: mk(42, 54, 14, 8, K => tiles(K, [[0, 3, 6.4, O, 11], [5, 4, 8, Y, 11], [10.5, 4, 8, G, 12, 0.6], [16.5, 4, 8, B, 15, 1.4], [24, 3, 6, N, 18, 3]], 0.16)),
      head: mk(48, 44, 22, 32, K => {
        K.tube([[0, 4, 11], [0.4, -4, 12.6], [2, -12, 12.4]], red, { ...sc, shadow: 0 });
        K.ball(7, -11, 7, 7.4, L(WHITE), { ...sc, st: 2.2, shadow: 0.25 });
        K.tube([[2, -1.6, 2.4], [7, -0.8, 2.6]], Y, { st: 2, bend: 0 });
      }),
      beak: mk(22, 24, 5, 7, K => { K.tube([[1, 5, 3.4], [3.4, 9.4, 2]], L('#4b474f'), { st: 1.9 }); K.tube([[0, 0, 5], [6, 2.4, 4.4], [8.6, 8, 2.4], [7.8, 12, 0.8]], u => L(u < 0.4 ? '#a9a5a6' : u < 0.62 ? '#77737a' : '#4b474f'), { st: 2, bend: 0 }); }),
    };
  },
  eagle: (mk, L) => {
    const B = L('#6b4632'), D = L('#573726'), W = L(WHITE), Y = L('#dfa437');
    return {
      stump: mk(76, 46, 38, 6, K => { K.tube([[0, 4, 27], [0, 18, 28], [0, 34, 30]], (u, v) => L(Math.round((v + 1) * 6) % 2 ? '#8a6546' : '#765338'), { st: 4.4, caps: 0 }); K.disc(0, 3, 27, q => L(Math.floor(q * 6) % 2 ? '#c99a68' : '#b78553'), { st: 3.6, squash: 0.26, dome: 0.2, lift: 0.08 }); }),
      tail: mk(36, 30, 18, 4, K => { for (const x of [-8, 8, -4, 4, 0]) feather(K, x * 0.6, 0, x * 0.03, 22, 3.8, W); }),
      body: mk(62, 78, 31, 66, K => {
        K.tube([[0, -48, 14], [0, -36, 21], [0, -20, 20], [0, -11, 14]], D, { st: 3.4 });
        tiles(K, [[-50, 5, 12, B, 11], [-43, 6, 15, B, 11], [-36, 6, 16.4, B, 11], [-29, 6, 16, B, 11], [-22, 5, 13.6, B, 11]]);
        for (const d of [-1, 1]) { K.tube([[d * 8, -14, 7.4], [d * 8.4, -6, 6]], B, { kind: 'sc', st: 2.8 }); for (const x of [-4, 0, 4]) { K.tube([[d * 8.4 + x * 0.5, -1.4, 2.2], [d * 8.4 + x * 1.1, 3.4, 2]], Y, { st: 2 }); K.tube([[d * 8.4 + x * 1.15, 5, 1.3], [d * 8.4 + x * 1.2, 8, 0.4]], L(INK), { st: 1.6 }); } }
      }),
      wing: mk(44, 66, 12, 8, K => { K.tube([[2, 2, 8], [6, 16, 10], [8, 32, 8]], D, { st: 3.2 }); tiles(K, [[0, 3, 6, B, 12, 3], [7, 4, 8, B, 12, 5], [14, 4, 9, B, 13, 6], [22, 4, 8.6, D, 15, 7.4], [31, 3, 6, D, 20, 9.4]], 0.14); }),
      head: mk(48, 48, 24, 32, K => {
        K.tube([[0, 0, 15], [0, -11, 15], [0, -15, 13.6]], W, { kind: 'sc', st: 2.6, shadow: 0.4 });
        tiles(K, [[-4, 6, 12.6, W, 10], [1, 6, 14, W, 11]], 0.2);
        for (const d of [-1, 1]) blush(K, d * 10, -7.6, 3.4);
      }),
      beak: mk(18, 22, 9, 6, K => K.tube([[0, 0, 4.6], [0.2, 3, 3.6], [0, 6.4, 1.8], [-0.2, 8, 0.7]], Y, { st: 2 })),
    };
  },
  bluebird: (mk, L, { coat = '#4f93cf' }) => ({
    body: mk(48, 42, 24, 34, K => {
      K.tube([[-9, -8, 2.6], [-16, -4, 2.6], [-21, -1.4, 1.8]], L(mixHex(coat, '#16305e', 0.35)), { st: 2.2, bend: 0 });
      for (const x of [-1, 4]) K.cord([[x, -3], [x + 0.4, 0.4]], 0.9, L('#8a6b52'));
      K.tube([[-8, -9, 6], [0, -11, 11], [6, -14, 9]], (u, v, x, y) => (y > -6 ? L(mixHex(coat, WHITE, 0.55)) : L(coat)), { st: 2.4, bend: 0, fuzz: 0.8 });
      K.ball(8, -20, 9.6, 9, L(coat), { st: 2.3, shadow: 0.2, fuzz: 0.8, lift: 0.04 });
      K.tube([[16.6, -18.4, 1.7], [19.6, -17.8, 0.5]], L(GOLD), { st: 1.5, bend: 0 }); blush(K, 10.4, -15.4, 3.2);
    }),
    wing: mk(24, 18, 19, 5, K => K.tube([[0, 0, 4.6], [-7, 3, 4], [-15, 6, 1.6]], (u, v) => L(mixHex(coat, '#16305e', u > 0.5 ? 0.45 : 0.18)), { st: 2.2, bend: 0 })),
  }),
  penguin: (mk, L, { cold, small, i = 0 }) => {
    const N = L('#33405e'), W = L(WHITE);
    return {
      foot: mk(16, 10, 8, 4, K => K.tube([[-3.4, 0, 2.6], [3.4, 0, 2.6]], L(ORANGE), { st: 2, bend: 0 })),
      body: mk(46, 58, 23, 50, K => {
        K.tube([[0, -34, 12], [0, -26, 16], [0, -14, 18.6], [0, -7, 14.6]], (u, v, x, y) => ((x / 11.6) ** 2 + ((y + 15) / 15.5) ** 2 < 1 ? W : N), { st: 2.8 });
        if (small) { K.ball(-3, -20, 5, 4.6, L('#cf3b48'), { st: 2.2, rot: -0.5 }); K.ball(3, -20, 5, 4.6, L('#cf3b48'), { st: 2.2, rot: 0.5, shadow: 0 }); K.tube([[0, -17, 5.6], [0, -11, 0.8]], L('#cf3b48'), { st: 2.2, shadow: 0 }); }
      }),
      wing: mk(18, 34, 9, 4, K => K.tube([[0, 0, 3.6], [2, 10, 4.2], [1, 21, 2.2]], N, { st: 2.5 })),
      head: mk(48, 60, 24, 42, K => {
        K.ball(0, -10, 14, 12.6, (u, v, x, y) => (((Math.abs(x) - 5.6) / 6.6) ** 2 + ((y + 7.4) / 7.4) ** 2 < 1 ? W : N), { st: 2.4, shadow: 0.4, lift: 0.03 });
        for (const d of [-1, 1]) blush(K, d * 9.4, -3.6, 3.2);
        K.tube([[0, -6.4, 2.2], [0, -3.8, 0.7]], L(ORANGE), { st: 1.8, caps: [0.6, 0] });
        if (cold) i % 2 ? hat(K, L, 0, -17, 11, '#c8353d', '#f3e9d6') : scarf(K, L, 0, 2.4, 12, '#e0a43a', '#3f8f8a');
      }),
    };
  },
  bear: (mk, L, { cold }) => {
    const W = L('#f3eee2'), P = L('#e2d6c4');
    return {
      body: mk(80, 70, 40, 62, K => { K.tube([[0, -50, 15], [0, -34, 23], [0, -17, 25], [0, -13, 20]], W, { st: 3.4, caps: [1, 0.5] }); for (const d of [-1, 1]) { K.ball(d * 18, -8, 12, 9.6, W, { st: 3.2, shadow: 0.6 }); K.disc(d * 19, -7, 5, P, { st: 2.4 }); for (const x of [-5, 0, 5]) K.ball(d * 19 + x, -14.4, 1.9, 1.8, P, { st: 1.8 }); } }),
      arm: mk(30, 44, 15, 8, K => { K.tube([[0, 0, 7.4], [2, 14, 7.8], [1, 26, 6.8]], W, { st: 3.2, shadow: 0.7 }); }),
      head: mk(66, 58, 33, 46, K => {
        for (const d of [-1, 1]) { K.ball(d * 14.6, -28, 6.4, 6.4, W, { st: 2.8 }); K.disc(d * 14.6, -27.4, 3.4, P, { st: 2.2 }); }
        K.ball(0, -15, 22, 18.6, W, { st: 3.1, shadow: 0.5, lift: 0.03 }); K.ball(0, -7.4, 8.4, 6, L('#fbf7ee'), { st: 2.6, shadow: 0.35 });
        K.ball(0, -10.4, 2.8, 2, L(INK), { st: 1.6 }); smile(K, 0, -6.6, 3, L(INK), 1);
        for (const d of [-1, 1]) blush(K, d * 14, -7.4, 4.8);
        if (cold) scarf(K, L, 0, 3, 17, '#c8353d', '#f3e9d6');
      }),
    };
  },
  whale: (mk, L, { coat = '#5088bd', horn }) => {
    const B = L(coat), D = L(mixHex(coat, '#1b2c55', 0.2)), W = L(WHITE);
    return {
      body: mk(112, 76, 44, 54, K => {
        if (horn) K.tube([[44, -28, 3.4], [54, -37, 2.4], [63, -45, 0.8]], u => L(Math.floor(u * 9) % 2 ? '#f3e2b6' : '#d9b877'), { st: 2, bend: 0 });
        K.tube([[-32, -14, 6], [-19, -14, 17], [2, -13, 27], [24, -13, 29], [36, -12, 24]], (u, v, x, y) => (y > -1 + (x < 0 ? x * 0.16 : 0) ? W : B), { st: 3.6, bend: 0 });
        smile(K, 47, -8, 3.6, L(INK), 1.2); for (const x of [29, 57]) blush(K, x, -7.4, 5);
      }),
      tail: mk(44, 44, 38, 24, K => { K.tube([[4, 2, 6], [-8, -3, 4.4], [-14, -7, 3.4]], B, { st: 3, bend: 0 }); for (const [x, y] of [[-24, -14], [-28, 2]]) K.tube([[-13, -7, 3], [(x - 13) / 2 - 2, (y - 7) / 2 - 2, 5.6], [x, y, 2.4]], D, { st: 2.8, bend: 0 }); }),
      fin: mk(26, 26, 13, 5, K => K.tube([[2, 0, 4.4], [-2, 9, 5], [-7, 16, 2.4]], D, { st: 2.8 })),
      spout: mk(34, 34, 17, 32, K => { for (const d of [-1, 1]) K.tube([[0, 0, 1.8], [d * 3, -14, 2], [d * 9, -20, 2.4], [d * 12.6, -13, 1.9]], L('#8fc7e4'), { st: 2.4, cols: 1 }); K.tube([[0, 0, 1.8], [0, -24, 2.3]], L('#8fc7e4'), { st: 2.4, cols: 1 }); }),
    };
  },
  octopus: (mk, L, { coat = '#e8694e' }) => {
    const C = L(coat), D = L(mixHex(coat, '#7a1f3a', 0.14));
    return {
      head: mk(60, 62, 30, 54, K => {
        K.tube([[0, -31, 20], [0, -24, 24], [0, -12, 21], [0, -5, 15]], C, { st: 3.3, lift: 0.03 });
        for (const d of [-1, 1]) blush(K, d * 15, -12.6, 4.8); line(K, [[-3.6, -12.6], [0, -8, 3.6, -12.6]], L(INK), 1.2);
      }),
      arm: mk(40, 42, 8, 8, K => { K.tube([[0, 0, 5.6], [6, 10, 5], [14, 18, 4.2], [23, 17, 3.4], [25, 10, 2.8], [20, 8, 2]], (u, v) => (v < -0.35 ? L(mixHex(coat, '#ffd9bf', 0.45)) : D), { st: 3, bend: 0.1 }); }),
    };
  },
  turtle: (mk, L, { cold }) => {
    const S = L('#3f8c70'), R = L('#9fc58e'), G = L('#8db36f');
    return {
      shell: mk(70, 44, 35, 34, K => {
        K.tube([[-27, -3, 4.4], [0, -0.6, 5], [27, -3, 4.4]], L('#efe0ba'), { st: 2.8, bend: 0 });
        K.tube([[0, -27, 9], [0, -18, 22], [0, -7, 28.6]], (u, v) => { const a = Math.asin(clamp(v, -1, 1)), seam = Math.abs(((a / 0.62 + 10.5) % 1) - 0.5) < 0.1; return u > 0.42 ? (seam || u < 0.47 ? R : S) : S; }, { st: 2.8, caps: [0.6, 0], bend: 0.24 });
      }),
      head: mk(36, 40, 8, 27, K => { K.tube([[0, 2, 5.4], [8, -3, 6]], G, { st: 2.5, bend: 0 }); K.ball(12, -7, 10, 9, G, { st: 2.4, shadow: 0.2, lift: 0.04 }); smile(K, 14.4, -3.4, 2, L(INK), 0.8); for (const x of [6.6, 20]) blush(K, x, -3.6, 2.6); if (cold) hat(K, L, 12, -13, 7, '#c8353d', '#f3e9d6'); }),
      fin: mk(26, 24, 10, 5, K => K.tube([[0, 0, 4.6], [5, 7, 4.4], [9, 13, 2.8]], L('#7ba463'), { st: 2.6 })),
    };
  },
  fish: (mk, L, { coat = '#3a9fa8' }) => {
    const T = L(coat), W = L(WHITE);
    return {
      body: mk(52, 42, 24, 21, K => { K.tube([[2, -12, 3], [-3, -15, 3.4], [-9, -14, 2]], T, { st: 2.4, bend: 0 }); K.tube([[-15, 0, 6], [-6, 0, 14], [5, 0, 16.4], [12, 0, 12.6]], u => ((u > 0.2 && u < 0.34) || (u > 0.48 && u < 0.62) ? W : T), { st: 2.8, bend: 0 }); K.tube([[-1, 4, 3.4], [-6, 9, 3], [-9, 12, 1.4]], L(mixHex(coat, '#1b2c55', 0.2)), { st: 2.2 }); smile(K, 18, 5, 2, L(INK), 0.9); blush(K, 11, 5.6, 3.4); }),
      tail: mk(24, 34, 20, 17, K => { for (const d of [-1, 1]) K.tube([[0, 0, 3], [-7, d * 5, 4], [-13, d * 11, 2]], T, { st: 2.5, bend: 0 }); }),
    };
  },
  hummingbird: (mk, L) => {
    const G = L('#3f9a6b');
    return {
      body: mk(54, 40, 24, 20, K => {
        K.tube([[-6, 5, 2.6], [-14, 11, 2.4], [-19, 14, 1.4]], L('#8b6f8e'), { st: 2, bend: 0 });
        K.tube([[-6, 5, 3.4], [0, 1, 6.4], [5, -5, 5.4]], (u, v, x, y) => (v > 0.1 ? L('#e8dccb') : G), { st: 2, bend: 0 }); K.ball(8, -10, 7.6, 7, (u, v, x, y) => (y > -7 ? L('#c0306b') : G), { st: 1.9, shadow: 0 });
        K.tube([[15, -9.4, 0.9], [26, -9, 0.4]], L('#4a3b3e'), { st: 1.4, bend: 0, fuzz: 0 });
      }),
      wing: mk(20, 34, 10, 31, K => { for (const [a, l] of [[-0.5, 18], [-0.2, 23], [0.1, 26]]) feather(K, 0, 0, PI + a, l, 2.6, L('#c9a6b4')); }),
    };
  },
};
MAKE.narwhal = (mk, L, o) => MAKE.whale(mk, L, { coat: '#8fbfe0', ...o, horn: true });
export const make = (kind, mk, L, o = {}) => MAKE[kind](mk, L, o);

/* ---------- posing them ---------- */

// one part, at its joint, turned
export function part(g, s, x, y, rot = 0, sx = 1, sy = 1) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore(); }

// a bead eye, glinting; a line of thread when it blinks, a curve when it sleeps
export function eye(g, a, x, y, r, L) {
  if (a.sleep > 0.5 || a.blink > 0.4) { g.strokeStyle = L('#2a1e1c'); g.lineWidth = r * 0.5; g.lineCap = 'round'; g.beginPath(); if (a.sleep > 0.5) g.arc(x, y - r * 0.4, r * 0.95, 0.3, PI - 0.3); else { g.moveTo(x - r, y); g.lineTo(x + r, y); } g.stroke(); return; }
  const R = r * (a.wide ? 1.25 : 1);
  const gr = g.createRadialGradient(x, y + R * 0.75, 0, x, y + R * 0.5, R * 1.1); gr.addColorStop(0, '#7a4a30'); gr.addColorStop(0.55, '#2a1813'); gr.addColorStop(1, '#130c0b');
  g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, R * 0.94, R * 1.06, 0, 0, TAU); g.fill();
  const lx = x + a.gx * R * 0.2, ly = y + a.gy * R * 0.16;
  g.fillStyle = 'rgba(255,255,255,0.96)'; g.beginPath(); g.arc(lx - R * 0.28, ly - R * 0.38, R * 0.36, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(lx + R * 0.36, ly + R * 0.3, R * 0.17, 0, TAU); g.fill();
}
// turn and move into a joint, draw there, and come back
// (s: how much larger to draw it: the heads are big, as a small animal's are)
const joint = (g, x, y, rot, draw, s = 1) => { g.save(); g.translate(x, y); g.rotate(rot); if (s !== 1) g.scale(s, s); draw(); g.restore(); };
const legs = (g, P, a, at, y, swing = 0.5, tall = 1) => at.forEach(([x, k]) => { const s = a.step + k * PI; part(g, P, x, y - Math.max(0, cos(s)) * 2.6 * a.go, sin(s) * swing * a.go, 1, tall); });
const beat = (a, rate = 16) => a.flap * (0.75 + 0.75 * sin(a.t * rate));

const POSE = {
  sheep(g, P, a, L) {
    legs(g, P.leg, a, [[-13, 0.5], [15, 0]], -15.4, 0.5, 0.78); legs(g, P.leg, a, [[-19, 0], [9, 0.5]], -14, 0.5, 0.78);
    const bob = Math.abs(sin(a.step)) * 1.8 * a.go + sin(a.t * 1.7 + a.ph) * 0.5;
    part(g, P.body, -2, -29 - bob, 0, 0.92, 1 + 0.012 * sin(a.t * 1.7 + a.ph));
    joint(g, 20 + a.down * 5, -41 - bob + a.down * 20 + a.sleep * 9, a.look * 0.22 + 0.05 * sin(a.t * 1.1 + a.ph) + a.down * (0.3 + 0.07 * sin(a.t * 7)) - a.call * 0.24 + a.sleep * 0.24, () => { part(g, P.head, 0, 0); for (const d of [-1, 1]) eye(g, a, d * 5.8, 0.8, 2.9, L); }, 1.2);
  },
  alpaca(g, P, a, L) {
    legs(g, P.leg, a, [[-15, 0.5], [19, 0]], -23.5, 0.4, 0.8); legs(g, P.leg, a, [[-22, 0], [12, 0.5]], -22, 0.4, 0.8);
    const bob = Math.abs(sin(a.step)) * 2 * a.go + sin(a.t * 1.4 + a.ph) * 0.6;
    joint(g, 18 + a.down * 2, -49 - bob + a.down * 11, a.look * 0.24 + sin(a.step) * 0.05 * a.go + sin(a.t * 0.9 + a.ph) * 0.04 + a.down * (1.2 + 0.03 * sin(a.t * 6)) - a.call * 0.16 + a.sleep * 0.4, () => { part(g, P.head, 0, 0); for (const d of [-1, 1]) eye(g, a, 9 + d * 6.6, -33, 3.1, L); }, 1.14);
    part(g, P.body, -3, -43 - bob, 0, 0.95, 1);
  },
  rooster(g, P, a, L) {
    const bob = Math.abs(sin(a.step)) * 1.6 * a.go;
    part(g, P.tail, -15, -39 - bob, 0.07 * sin(a.t * 1.8 + a.ph) + 0.08 * sin(a.step * 2) * a.go - a.call * 0.16 + a.down * 0.2, 0.92, 0.92);
    legs(g, P.leg, a, [[-3, 0.5]], -19, 0.55, 0.78); legs(g, P.leg, a, [[6, 0]], -18.6, 0.55, 0.78);
    part(g, P.body, 0, -34 - bob, a.down * 0.26 - a.call * 0.1);
    if (a.flap > 0.05) part(g, P.wing, -4, -42 - bob, 0.5 + 1.7 * beat(a), 1, 1);
    joint(g, 10 + a.go * 2.4 * sin(a.step * 2), -37 - bob + a.down * 9, a.look * 0.26 + a.down * (1.2 + 0.28 * sin(a.t * 11)) - a.call * 0.3 + a.sleep * 0.6, () => {
      if (a.call > 0.3) part(g, P.beak, 12.6, -18.4, 0.5 * a.call, 0.8, 0.9); part(g, P.head, 0, 0); part(g, P.beak, 12.6, -20.6, -0.34 * a.call, 0.8, 0.9); eye(g, a, 7.8, -23.6, 3.7, L);
    }, 1.24);
  },
  chick(g, P, a, L) {
    legs(g, P.leg, a, [[-4, 0.5], [4, 0]], -7, 0.6);
    joint(g, 0, 0, sin(a.step) * 0.12 * a.go + a.down * (0.5 + 0.2 * sin(a.t * 10)), () => {
      part(g, P.body, 0, -5); for (const d of [-1, 1]) part(g, P.wing, d * 13, -18, -d * (0.25 + 1.5 * beat(a, 24) + a.go * 0.3), d, 1);
      for (const d of [-1, 1]) eye(g, a, d * 5.8, -28.4, 3, L);
    });
  },
  duck(g, P, a, L) {
    const rock = a.swim ? sin(a.t * 1.6 + a.ph) * 0.05 : sin(a.step) * 0.09 * a.go, y = a.swim ? -11 : -23;
    if (!a.swim) legs(g, P.leg, a, [[-3, 0.5], [5, 0]], -9, 0.6);
    joint(g, 0, y, rock + a.down * 0.1, () => {
      joint(g, 14, -2 + a.down * 7, a.look * 0.35 + a.down * (1.25 + 0.12 * sin(a.t * 8)) - a.call * 0.14 + a.sleep * 0.7, () => { part(g, P.beak, 11.4, -19.6, -0.2 * a.call, 0.72, 0.9); if (a.call > 0.2) part(g, P.beak, 11, -18, 0.35 * a.call * (0.6 + 0.4 * sin(a.t * 14)), 0.72, 0.9); part(g, P.head, 0, 0); eye(g, a, 7.2, -23.4, 3, L); }, 1.3);
      part(g, P.body, 0, 0, 0, 0.8, 1.08); part(g, P.wing, 3, -5, -0.1 - 1.1 * beat(a), -1, 1);
    });
  },
  peacock(g, P, a, L) {
    // the train: folded, the plumes lie together behind it; displaying, they open into a fan and quiver
    const f = a.fan, n = 13, y = -30, tremble = f * 0.018 * sin(a.t * 26);
    for (const [s, k, m] of [[P.plume, 1.3, n], [P.down, 1.14, 9]]) for (let i = 0; i < m; i++) { const q = (i / (m - 1)) * 2 - 1, shut = -2.02 + q * 0.26, open = q * k; part(g, s, -4 * (1 - f), y + 6 * f, shut + (open - shut) * f + tremble * (i % 2 ? 1 : -1) + 0.02 * sin(a.t * 1.4 + i), 0.72 + 0.28 * f, 0.92 + 0.08 * f); }
    legs(g, P.leg, a, [[-5, 0.5], [5, 0]], -11.4, 0.5, 0.8);
    const bob = Math.abs(sin(a.step)) * 1.4 * a.go; part(g, P.body, 0, -17 - bob, sin(a.step) * 0.04 * a.go, 1.05, 0.92);
    joint(g, a.look * 1.5, -42 - bob + a.down * 12, a.down * 0.5 + sin(a.step * 2) * 0.05 * a.go + a.sleep * 0.4, () => { part(g, P.head, 0, 0); for (const d of [-1, 1]) eye(g, a, d * 4.5, -10, 2.6, L); }, 1.4);
  },
  parrot(g, P, a, L) {
    const sway = sin(a.t * 1.2 + a.ph) * 0.05 + a.call * sin(a.t * 9) * 0.08 + a.down * 0.3;
    joint(g, 0, 0, sway, () => {
      part(g, P.tail, 0, -4, 0.12 - sway * 1.4); if (a.flap > 0.05) part(g, P.wing, -2, -44, 0.5 + 1.6 * beat(a, 18), -1, 1);
      part(g, P.body, 0, 0); for (const x of [-3, 6]) part(g, P.foot, x, 0);
      part(g, P.wing, -5, -42, 0.14 + 1.5 * beat(a, 18));
      joint(g, 0, -49, a.look * 0.35 + a.down * 0.35 - a.call * 0.2 + a.sleep * 0.4, () => { part(g, P.head, 0, 0); part(g, P.beak, 13.4, -9.4, -0.16 * a.call, 0.74, 0.78); eye(g, a, 7.6, -12, 3.9, L); }, 1.2);
    });
  },
  eagle(g, P, a, L) {
    part(g, P.stump, 0, 0); const up = a.flap * (1.35 + 0.5 * sin(a.t * 7)), br = 1 + 0.012 * sin(a.t * 1.5 + a.ph), y = 1 - a.flap * 3 * (1 + sin(a.t * 7));
    part(g, P.tail, 0, -12 + y); for (const d of a.flap > 0.3 ? [-1, 1] : []) part(g, P.wing, d * 15, -51 + y, -d * up, d, 1);
    part(g, P.body, 0, y, 0, 1, br); if (a.flap <= 0.3) for (const d of [-1, 1]) part(g, P.wing, d * 14, -51 + y, -d * (0.05 + up), d, 1);
    joint(g, a.look * 2, -50 + y, a.look * 0.18 + 0.04 * sin(a.t * 0.8 + a.ph) - a.call * 0.12 + a.sleep * 0.3, () => { const s = clamp(a.gx, -1, 1) * 2.4; part(g, P.head, 0, 0); for (const d of [-1, 1]) { eye(g, a, d * 6.8 + s * 0.6, -12.6, 3.3, L); } part(g, P.beak, s, -8.6 - a.call * 1.2, a.call * 0.1, 0.86, 0.86); }, 1.24);
  },
  bluebird(g, P, a, L) { joint(g, 0, 0, a.down * 0.5 - a.call * 0.25 + sin(a.t * 2 + a.ph) * 0.03, () => { part(g, P.body, 0, 0); part(g, P.wing, -1, -11.6, 0.05 + 1.5 * beat(a, 26)); eye(g, a, 11.4, -21, 2.8, L); }); },
  penguin(g, P, a, L) {
    for (const d of [-1, 1]) part(g, P.foot, d * 7.4, -2.2 - Math.max(0, d * sin(a.step)) * 3 * a.go);
    joint(g, 0, -5, sin(a.step) * 0.13 * a.go + sin(a.t * 1.3 + a.ph) * 0.02, () => {
      part(g, P.body, 0, 0);
      for (const d of [-1, 1]) part(g, P.wing, d * 16, -28, -d * (0.2 + 0.25 * a.go + 1.25 * beat(a, 13)), d, 1);
      joint(g, a.look * 2.4, -33, a.look * 0.22 - a.call * 0.12 + a.sleep * 0.24, () => { part(g, P.head, 0, 0); for (const d of [-1, 1]) eye(g, a, d * 6, -8.8, 3, L); }, 1.24);
    });
  },
  bear(g, P, a, L) {
    part(g, P.body, 0, 0, 0, 1, 1 + 0.012 * sin(a.t * 1.5 + a.ph));
    part(g, P.arm, -20, -47, 0.24 + 0.05 * sin(a.t + a.ph), -1, 1); part(g, P.arm, 20, -47, -0.24 - a.wave * (2.1 + 0.35 * sin(a.t * 9)));
    joint(g, a.look * 2.4, -45, a.look * 0.22 + sin(a.t * 0.8 + a.ph) * 0.03 - a.call * 0.1 + a.sleep * 0.24, () => { part(g, P.head, 0, 0); for (const d of [-1, 1]) eye(g, a, d * 9, -15.4, 3.5, L); }, 1.16);
  },
  whale(g, P, a, L) {
    joint(g, 0, 6 + sin(a.t * 1.1 + a.ph) * 2.4, sin(a.t * 0.9 + a.ph) * 0.05 - a.call * 0.06, () => {
      if (a.call > 0.05) part(g, P.spout, 14, -36, sin(a.t * 6) * 0.05, a.call, a.call * (0.92 + 0.12 * sin(a.t * 13)));
      part(g, P.tail, -36, -15, 0.2 * sin(a.t * 2.4 + a.ph)); part(g, P.body, 0, 0); part(g, P.fin, 12, 3, 0.3 * sin(a.t * 2 + a.ph)); eye(g, a, 36, -14.6, 4.2, L); eye(g, a, 53, -14.6, 3.7, L);
    });
  },
  octopus(g, P, a, L) {
    const w = i => sin(a.t * 1.9 + i * 1.1 + a.ph);
    for (const [x, d, r, i] of [[-13, -1, -0.5, 0], [13, 1, 0.5, 1], [-9, -1, 0.1, 2], [9, 1, -0.1, 3]]) part(g, P.arm, x, -11, d * (0.12 * w(i) - (i < 2 ? a.wave * (0.95 + 0.3 * sin(a.t * 8)) : 0)) + r * 0.5, d, 1);
    part(g, P.head, 0, -4, sin(a.t * 1.3 + a.ph) * 0.05, 1, 1 + 0.025 * sin(a.t * 1.9 + a.ph)); for (const d of [-1, 1]) eye(g, a, d * 8.6, -21.4, 4.2, L);
    for (const [x, d, i] of [[-4, -1, 4], [4, 1, 5]]) part(g, P.arm, x, -8, 0.14 * w(i) + d * 0.5, d * 0.8, 0.8);
  },
  turtle(g, P, a, L) {
    const s = a.swim ? a.t * 2.2 : a.step; part(g, P.fin, -20, -7, 0.7 + 0.35 * sin(s) * (a.swim ? 1 : a.go)); part(g, P.fin, 20, -7, -0.1 - 0.4 * sin(s) * (a.swim ? 1 : a.go) - a.wave * (1.5 + 0.3 * sin(a.t * 8)));
    joint(g, 20 + a.call * 3 - a.sleep * 11 - a.hide * 17, -11, a.look * 0.3 + a.down * 0.4 - a.call * 0.3, () => { part(g, P.head, 0, 0); if (a.hide < 0.6) for (const x of [8.8, 18.6]) eye(g, a, x, -8.6, 2.8, L); }, 1.24);
    part(g, P.shell, 0, -5 - Math.abs(sin(s)) * a.go, sin(s) * 0.03 * a.go); part(g, P.fin, -14, -6, 0.5 - 0.4 * sin(s + 1) * (a.swim ? 1 : a.go));
  },
  fish(g, P, a, L) { const w = sin(a.t * 7 + a.ph); part(g, P.tail, -15, -12, 0.3 * w); part(g, P.body, 0, -12, 0.03 * w); eye(g, a, 12, -15, 3.8, L); },
  hummingbird(g, P, a, L) { const w = sin(a.t * 58); part(g, P.wing, -1, -18, 0.1 + 0.75 * w, 0.8, 1); part(g, P.body, 0, -17); part(g, P.wing, -3, -16, -0.75 + 0.75 * w); eye(g, a, 10, -27.6, 2.4, L); },
};
POSE.narwhal = POSE.whale;
export const pose = (g, kind, parts, a, L) => POSE[kind](g, parts, a, L);
