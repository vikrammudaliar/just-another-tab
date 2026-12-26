// The fruit and vegetables. Each was modelled and rendered in real glass, whole and in parts (tools and models are in the
// project's glass-garden/models), and lies on a sheet of its own in fruit/, cut out by the table in parts.js. Here is how
// the parts go together, and what each one does when it is clicked: the orange peels, the pomegranate bursts, the corn pops.
//
// Lengths are garden units from the piece's own origin: where it stands, or the top of the stalk it hangs by.

import { TAU, clamp } from './glass.js';
import { PARTS } from './parts.js';

const { sin, cos, abs, max, min, PI } = Math;
const ease = q => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
const back = q => (q <= 0 ? 0 : q >= 1 ? 1 : 1 + 2.4 * (q - 1) ** 3 + 1.4 * (q - 1) ** 2);   // a little past, and home

/* ---------- the sheets ---------- */

const sheets = new Map();
/** The sheet of one kind; when it is not here yet, `then` is called once it is. */
export function sheet(kind, then) {
  let s = sheets.get(kind);
  if (!s) {
    const img = new Image(); s = { img, ready: false, wait: new Set() }; sheets.set(kind, s);
    img.onload = () => { s.ready = true; for (const f of s.wait) f(kind); s.wait.clear(); };
    img.onerror = () => sheets.delete(kind);   // asked for again with the next look
    img.src = new URL(`./fruit/${kind}.webp`, import.meta.url).href;
  }
  if (!s.ready && then) s.wait.add(then);
  return s.ready ? s.img : null;
}
export const isGlasswork = kind => kind in PARTS;

// how large each is, standing, hanging or on a vine; hang: from the origin down to where a standing one hangs by its stalk
export const SIZE = { carrot: 1.08, corn: 1.22, pineapple: 1.08, dragonfruit: 1.22, pomegranate: 1.34, pumpkin: 1.2, cauliflower: 1.08, cabbage: 1.12, strawberry: 1.6, melon: 1.2, cactus: 1.12, saguaro: 1.12, mushroom: 1.5 };
export const HUNG = { orange: 0.8, lemon: 0.76, lychee: 0.74, cherry: 0.86, mango: 0.8, grapes: 0.92, persimmon: 0.74, pomegranate: 0.62, strawberry: 0.78, tomato: 0.6, aubergine: 0.54 };
export const DROP = { strawberry: 83, aubergine: 128, pomegranate: 4 };
// other colours of the same glass
const DYE = { cabbage: { '#8a5ac8': 'hue-rotate(165deg) saturate(0.85)' }, grapes: { '#4a2a9a': 'hue-rotate(-18deg) brightness(0.9)' } };
export const dye = ([kind, col]) => DYE[kind]?.[col] || 'none';

/* ---------- those made of several parts ---------- */

const BUNCH = [4, 5, 4, 5, 4, 3, 2, 1].flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 19 + (r % 3 - 1) * 1.5, 27 + r * 15, r]));
const cherries = (put, a, b, g) => { for (const [q, i] of [[a, 0], [b, 1]]) { const l = i ? 52 : 45, x = sin(q) * l, y = cos(q) * l; g.strokeStyle = '#4fa85a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x * 0.3, y * 0.6, x, y); g.stroke(); put('cherry', x, y, 1, -q * 0.8); } };
/** [width, height, origin x, origin y, how]: put(part, x, y, size, turn, stretch x, stretch y) */
export const WHOLE = {
  carrot: [150, 226, 75, 217, put => { put('top', 0, 0); put('body', 0, 0); }],
  pineapple: [150, 212, 75, 203, put => { put('crown', 0, 0); put('body', 0, 0); }],
  corn: [200, 186, 100, 176, put => { put('husk', 0, 0, 1, 0.12); put('husk', 0, 0, 1, -0.12, -1); put('cob', 0, 0); put('front', 0, 0); }],
  cherry: [120, 116, 60, 4, (put, g) => cherries(put, 0.36, -0.42, g)],
  grapes: [116, 160, 58, 6, put => { for (const [x, y] of BUNCH) put('one', x, y); put('top', 0, 14); }],
};

/* ---------- what they do ---------- */

// Each: len seconds; draw(c) with c = { put, g, o: how far open 0..1, T: seconds in, E: the garden, p, heat, band }, and
// at: [[second, c => …]] for what flies off (c.toss) or is heard (c.cue). At the end `o` runs back to 0 while the parts
// glow, and everything that was thrown comes home: the piece is made whole again in the heat.
const many = (from, to, n, f) => Array.from({ length: n }, (_, i) => [from + (to - from) * i / max(1, n - 1), c => f(c, i)]);
const rnd = c => c.E.r() - 0.5;
export const REACT = {
  // the peel comes away in one long curl and hangs there like a spring; the segments open into a flower
  orange: { len: 7.5, draw({ put, o, T }) {
    const n = 9, two = ease((T - 1.5) / 1) * o, bob = sin(T * 3.4) * 5 * o, at = k => [sin(T * 2.6 - k * 0.7) * 5 * o * (k / 4 + 0.3), o * (6 + k * (15 + 2.2 * bob * 0.4)) + two * 62];
    for (let k = 0; k < 5; k++) { const u = ease(o * 2.2 - k * 0.2); put(`p${k}b`, at(k)[0] * u, at(k)[1] * u); }
    if (two < 1) put('core', 0, 0, 1, 0, 1, 1, 1 - two);
    if (two > 0) for (let i = 0; i < n; i++) { const a = i / n * TAU + T * 0.35; put('seg', cos(a) * 13 * two, 53 + sin(a) * 13 * two, 0.55 + 0.27 * two, a, 1, 1, min(1, two * 2)); }
    for (let k = 0; k < 5; k++) { const u = ease(o * 2.2 - k * 0.2); put(`p${k}f`, at(k)[0] * u, at(k)[1] * u); }
  }, at: [[0.1, c => c.cue('squeak')], ...many(1.6, 2.6, 7, c => c.toss({ col: '#ff9a26', x: rnd(c) * 50, y: 55, vx: rnd(c) * 260, vy: -120, r: 4 })), [1.6, c => c.cue('plop')]] },

  // the rind opens like a flower and the seeds leap out and scatter
  pomegranate: { len: 8, draw({ put, o, T, hung }) {
    const q = hung ? PI : 0, y = hung ? 4 : 0, A = (i, k) => (i - 2) * k * o;
    for (const i of [0, 4, 1, 3, 2]) put('petal', sin(A(i, 0.46)) * 12 * (hung ? -1 : 1), y, 1, A(i, 0.46) + q, 0.75 + 0.25 * o, 1);
    put('heap', 0, y, 0.94 + sin(T * 22) * 0.012 * (T < 1.6 ? 1 : 0), q);
    if (o < 0.35) put('whole', 0, 0, 1, 0, 1, 1, 1 - o / 0.35);
  }, at: [[0.25, c => c.cue('pop')], ...many(0.3, 1.5, 38, c => c.toss({ part: 'aril', x: rnd(c) * 60, y: c.hung ? 40 : -58, vx: rnd(c) * 620, vy: c.hung ? -160 - c.E.r() * 160 : -330 - c.E.r() * 380, r: 5, s: 0.85 + c.E.r() * 0.35 })), ...many(0.8, 1.7, 4, c => c.cue('tinkle', 0.5)), [2.2, c => c.crab()]] },

  // it falls into wheels, and drips
  lemon: { len: 6, draw({ put, o, T, band }) {
    band('whole', -10, 34, 0, -26 * o, -0.12 * o); band('whole', 62, 120, 0, 26 * o, 0.1 * o);
    for (let i = 0; i < 5; i++) { const k = i - 2, w = ease(o * 1.8 - abs(k) * 0.25); put('slice', k * 27 * w, 48 + abs(k) * 3 * w + sin(T * 3 + i) * 2 * o, 0.92, sin(T * 1.4 + i) * 0.25 * o + k * 0.1, 0.2 + 0.8 * w, 1, min(1, o * 4)); }
    if (o < 0.12) band('whole', 30, 66, 0, 0);
  }, at: [[0.05, c => c.cue('squeak')], ...many(0.7, 3.6, 13, (c, i) => { c.toss({ col: '#ffe03a', x: rnd(c) * 110, y: 74, vx: rnd(c) * 30, vy: 20, r: 3.6 }); if (i % 3 === 0) c.cue('drip', 0.6); })] },

  // the rough shell pops off its pearl, which wobbles and lets go of its stone
  lychee: { len: 6, draw({ put, o, T }) {
    const w = sin(T * 13) * 0.07 * Math.exp(-max(0, T - 0.4) * 0.9) * (T > 0.3 ? 1 : 0); put('pearl', 0, 28 * (1 - 1) + sin(T * 2) * 2 * o, 1, 0, 1 + w, 1 - w);
    put('cap', 26 * o, -34 * o, 1, 0.55 * o); put('cup', -8 * o, 34 * o + sin(T * 2.4) * 2 * o, 1, -0.3 * o);
  }, at: [[0.05, c => c.cue('pop')], [0.5, c => c.cue('blip')], ...many(0.2, 0.5, 7, c => c.toss({ col: '#ffd8dc', x: rnd(c) * 50, y: 56, vx: rnd(c) * 380, vy: -180, r: 3.4 })), [2, c => { c.toss({ part: 'seed', x: 0, y: 62, vx: 60, vy: -60, r: 9, s: 1.7 }); c.cue('plop'); }]] },

  // the pair swings apart and clacks
  cherry: { len: 5.5, draw({ g, put, T, len }) { const A = 1.25 * Math.exp(-T * 0.42) * (1 - ease((T - len + 1) / 1)), w = cos(T * 6.2 + 1.2), a = 0.36, s = min(1, T * 5) * A; cherries(put, a + max(0, w) * s, -a - 0.06 - max(0, -w) * s, g); },
    at: [0.06, 0.57, 1.08, 1.58, 2.09, 2.6, 3.1].map((t, i) => [t, c => { c.cue(i % 2 ? 'blip' : 'tinkle', 0.8 - i * 0.08); for (let k = 0; k < 3; k++) c.spark(rnd(c) * 14, 74 + rnd(c) * 20); }]) },

  // one cheek swings out, scored, and turns inside out into a hedgehog of cubes
  mango: { len: 6.5, draw({ put, o, T }) { const q = ease((T - 0.7) / 0.7) * o; put('half', -26 * o, 0, 1, 0.1 * o); if (o < 0.3) put('whole', 0, 0, 1, 0, 1, 1, 1 - o / 0.3); put('hog', 46 * o - 6, 54 + 6 * o - sin(clamp(T * 1.4, 0, 1) * PI) * 26, 0.5 + 0.5 * q + sin(T * 9) * 0.02 * q, 0.16 * o, 0.25 + 0.75 * q, 1, min(1, o * 3)); },
    at: [[0.05, c => c.cue('squeak')], [0.9, c => c.cue('pop')], ...many(0.8, 1.6, 7, c => c.toss({ col: '#ffb82a', x: 40 + rnd(c) * 40, y: 50, vx: rnd(c) * 300, vy: -160, r: 4.5 }))] },

  // they let go one by one, bounce away, and are blown again one by one
  grapes: { len: 8, own: true, draw({ put, T, len }) {
    BUNCH.forEach(([x, y], i) => { const n = BUNCH.length, off = 0.15 + (n - 1 - i) * 0.1, on = len - 2.6 + i * 0.075; if (T < off) put('one', x + sin(T * 40 + i) * 0.7, y); else if (T > on) { const q = back(clamp((T - on) / 0.45, 0, 1)); put('one', x, y, q, 0, 1, 1, 1, 1 - ease((T - on - 0.25) / 0.6)); } }); put('top', 0, 14, 1, sin(T * 5) * 0.1 * Math.exp(-T * 0.4));
  }, at: BUNCH.map(([x, y], i) => [0.15 + (BUNCH.length - 1 - i) * 0.1, c => { c.toss({ part: 'one', x, y, vx: x * 4 + rnd(c) * 160, vy: -40 - c.E.r() * 90, r: 11, bounce: 0.62 }); if (i % 4 === 0) c.cue('blip', 0.7); }]) },

  // its lid lifts off, spinning, and light comes from the star inside
  persimmon: { len: 6, draw({ put, o, T, glow }) { put('bot', 0, 0); glow(0, 40, 90, '#ffc46a', o * (0.75 + 0.25 * sin(T * 6))); put('top', sin(T * 2.2) * 9 * o, -46 * o + sin(T * 4) * 4 * o, 1, sin(T * 7) * 0.16 * o, 1 - 0.22 * o * (0.5 + 0.5 * sin(T * 11)), 1); },
    at: [[0.05, c => c.cue('blip')], ...many(0.5, 3.8, 15, (c, i) => { c.toss({ glow: '#ffb84a', x: rnd(c) * 40, y: 32, vx: rnd(c) * 240, vy: -140 - c.E.r() * 120, r: 3, g: 0.35, life: 1.6 }); if (i % 5 === 0) c.cue('tinkle', 0.5); })] },

  // cut into coins from the top down
  carrot: { len: 6.5, draw({ put, o, T, band }) {
    const cut = [6, -16, -32, -48, -65, -82, -100, -130], R = [14, 19, 23, 26, 29, 31]; put('top', sin(T * 3) * 3 * o, -74 * back(o), 1, sin(T * 4) * 0.07 * o);
    for (let i = 0; i < 7; i++) { const w = ease(o * 1.9 - (6 - i) * 0.13), x = (i % 2 ? 1 : -1) * 17 * w + sin(T * 2 + i) * 2 * o, y = -i * 11 * w; band('body', cut[i + 1], cut[i], x, y, 0, 1, 0, i && w > 0.03 ? R[i - 1] : 0); if (w > 0.03 && i < 6) put('coin', x, cut[i + 1] + y, R[i] / 28, 0, 1, 0.34); }
  }, at: [...many(0.05, 0.75, 7, (c, i) => c.cue('blip', 0.5 + i * 0.05)), ...many(0.6, 1.1, 3, (c, i) => c.toss({ part: 'coin', x: 0, y: -90, vx: (i - 1) * 210 + 60, vy: -240, r: 17, s: 0.62, bounce: 0.45, roll: true }))] },

  // the husks peel down and the kernels go off
  corn: { len: 7.5, draw({ put, o, T }) {
    const j = T > 0.7 && T < 4.2 ? sin(T * 70) * 1.3 : 0, b = back(o); put('husk', 0, 0, 1, 0.12 + 0.85 * b); put('husk', 0, 0, 1, -0.12 - 0.85 * b, -1); put('husk', 0, 0, 0.8, 0.1 + 0.36 * b, 1, 1, o); put('husk', 0, 0, 0.8, -0.1 - 0.36 * b, -1, 1, o);
    put('cob', j, 0, 1, j * 0.006); put('front', 0, 0, 1, 0, 1 + 0.1 * o, 1 - 0.52 * o);
  }, at: [[0.05, c => c.cue('squeak')], ...many(0.75, 4, 26, (c, i) => { c.toss({ part: 'pop', x: rnd(c) * 40, y: -40 - c.E.r() * 100, vx: rnd(c) * 560, vy: -260 - c.E.r() * 260, r: 12, s: 0.5 + c.E.r() * 0.25, g: 0.7, bounce: 0.4, grow: true }); if (i % 2 === 0) c.cue('pop', 0.6); }), [3, c => c.crab()]] },

  // the crown takes off like a spinning top and the rest comes apart in rings
  pineapple: { len: 6.5, draw({ put, o, T, band }) {
    const cut = [6, -26, -54, -82, -130], R = [44, 47, 43, 30]; put('crown', sin(T * 2.3) * 8 * o, -64 * back(o) + sin(T * 5) * 4 * o, 1, sin(T * 3.1) * 0.12 * o, 1 - o * (0.5 - 0.5 * cos(T * 15)) * 0.55, 1);
    for (let i = 0; i < 4; i++) { const w = ease(o * 1.7 - (3 - i) * 0.2), x = sin(T * 2.4 + i * 1.3) * 11 * w, y = -i * 15 * w; band('body', cut[i + 1], cut[i], x, y, 0, 1, 0, i && w > 0.03 ? R[i - 1] : 0); if (w > 0.03 && i < 3) put('ring', x, cut[i + 1] + y, R[i] / 47, 0, 1, 0.36); }
  }, at: [[0.05, c => c.cue('pop')], ...many(0.4, 2.4, 5, c => c.cue('flutter', 0.35)), ...many(0.7, 1.6, 9, c => c.toss({ col: '#ffd83a', x: rnd(c) * 70, y: -60, vx: rnd(c) * 340, vy: -150, r: 4.5 }))] },

  // it splits, and the black seeds run out of the white
  dragonfruit: { len: 7, draw({ put, o, T }) { const b = back(o); for (const d of [-1, 1]) put('half', d * 40 * b, 0, 1 - 0.14 * o, d * (0.2 * b + sin(T * 2.6) * 0.03 * o), d * (0.45 + 0.55 * o), 1); if (o < 0.3) put('whole', 0, 0, 1, 0, 1, 1, 1 - o / 0.3); },
    at: [[0.05, c => c.cue('pop')], ...many(0.4, 2.6, 44, (c, i) => { c.toss({ part: 'seed', x: (i % 2 ? 1 : -1) * 40 + rnd(c) * 50, y: -30 - c.E.r() * 40, vx: rnd(c) * 300, vy: -120 - c.E.r() * 200, r: 2.5, s: 0.42 }); if (i % 11 === 0) c.cue('tinkle', 0.4); }), [2.6, c => c.crab()]] },

  // someone is at home
  pumpkin: { len: 7, draw({ put, o, T, glow }) {
    const l = T > 0.6 && T < 5.6 ? 1 : 0, ha = l * max(0, sin(T * 4.2)) * abs(sin(T * 17)), a = sin(T * 17) * 0.022 * l; if (o < 0.35) put('whole', 0, 0); glow(0, -40, 150, '#ffb03a', o * (0.45 + 0.15 * sin(T * 9))); put('jack', 0, 0, 1, a, 1 + ha * 0.02, 1 - ha * 0.035, min(1, o * 3)); put('lid', sin(T * 3) * 4 * o, -80 - (12 + ha * 26) * o, 1, a * 5 + 0.1 * o, 1, 1, min(1, o * 3));
  }, at: [[0.05, c => c.cue('pop')], ...many(0.8, 4.2, 3, c => c.cue('hoot', 0.8)), ...many(0.9, 4.4, 16, c => c.toss({ glow: '#ffe07a', x: rnd(c) * 60, y: -90, vx: rnd(c) * 130, vy: -110 - c.E.r() * 70, r: 3.4, g: -0.05, life: 3, sway: 1 }))] },

  // a fan of slices
  aubergine: { len: 6, vine: true, draw({ put, o, T }) { for (const i of [0, 4, 1, 3, 2]) put('slice', 0, 18, 1, (i - 2) * 0.44 * back(o) + sin(T * 2.4 + i * 0.4) * 0.07 * o, 0.72, 1, min(1, o * 5)); if (o < 0.25) put('whole', 0, 128, 1, 0, 1, 1, 1 - o / 0.25); put('cap', 0, 18, 1); }, at: [0, 1, 2, 3, 4].map(i => [0.05 + i * 0.18, c => c.cue('flutter', 0.5)]) },

  // its florets drift up out of the leaves like small clouds
  cauliflower: { len: 8, draw({ put, o, T }) {
    const F = [[0, 72, 27], [-28, 62, 24], [29, 62, 24], [-42, 42, 20], [43, 42, 20], [-16, 55, 24], [17, 53, 24], [-27, 33, 19], [28, 32, 19], [0, 36, 22]]; put('bowl', 0, 0, 1, 0, 1 + 0.1 * o, 1 - 0.07 * o);
    F.forEach(([x, y, r], i) => { const w = ease(o * 1.8 - (i * 0.37 % 0.8)); put('floret', x * (1 + 0.55 * w) + sin(T * 1.3 + i * 2) * 7 * w, -y - w * (34 + (i * 29) % 62) + sin(T * 1.9 + i) * 6 * w, r / 24 * (1 - 0.1 * w), sin(T * 1.1 + i) * 0.16 * w); });
    if (o < 0.2) put('whole', 0, 0, 1, 0, 1, 1, 1 - o / 0.2);
  }, at: many(0.05, 1.3, 6, c => c.cue('mist', 0.5)) },

  // the leaves open, one after another, and something was asleep inside
  cabbage: { len: 7.5, draw({ put, o, T }) {
    const L = [[0.12, 0.62, 1], [0.3, 0.95, 0.96], [0.5, 1.25, 0.9]], leaf = (i, d) => { const [a, b, s] = L[i], w = back(clamp(o * 1.7 - (2 - i) * 0.3, 0, 1)); put('leaf', 0, 0, s, d * ((a - 0.55) + (b - a) * w + sin(T * 2 + i) * 0.02 * o), d, 1); };
    if (o < 0.3) put('whole', 0, 0, 1, 0, 1, 1, 1); const f = min(1, o * 4); if (f > 0) { for (const i of [0, 1]) for (const d of [-1, 1]) leaf(i, d); put('heart', 0, 0, 1 - 0.16 * ease((T - 1.2) * 2) * o + sin(T * 8) * 0.01, 0, 1, 1, f); for (const d of [-1, 1]) leaf(2, d); } if (o < 0.3) put('whole', 0, 0, 1, 0, 1, 1, 1 - o / 0.3);
  }, at: [0.05, 0.4, 0.75].map(t => [t, c => c.cue('flutter', 0.6)]).concat([[1.7, c => { c.hatch(0, -60); c.cue('tinkle'); }]]) },

  // they drop one after another, bounce, and burst
  tomato: { len: 7, vine: true, own: true, draw({ put, T, len, i }) { const off = 0.1 + (4 - i) * 0.32, on = len - 2.4 + i * 0.25; if (T < off) put('whole', sin(T * 40) * 1.4, 0); else if (T > on) put('whole', 0, 0, back(clamp((T - on) / 0.7, 0, 1)), 0, 1, 1, 1, 1 - ease((T - on - 0.4) / 0.9)); },
    at: [4, 3, 2, 1, 0].map((n, k) => [0.1 + k * 0.32, c => { c.toss({ part: 'whole', at: n, x: 0, y: 40, oy: 40, vx: rnd(c) * 200, vy: -30, r: 30, bounce: 0.6, burst: '#ff3a2a' }); c.cue('blip', 0.6); }]) },

  // two halves of a heart, and more where they came from
  strawberry: { len: 6, draw({ put, o, T, hung }) { const y = hung ? 83 : 0, b = back(o); for (const d of [-1, 1]) put('half', d * 27 * b, y, 1 - 0.06 * o, d * (0.24 * b + sin(T * 3) * 0.04 * o), d * (0.4 + 0.6 * o), 1); if (o < 0.3) put('whole', 0, y, 1, 0, 1, 1, 1 - o / 0.3); },
    at: [[0.05, c => c.cue('pop')], ...many(0.4, 3.4, 13, (c, i) => { c.toss({ part: 'heart', x: rnd(c) * 50, y: c.hung ? 30 : -50, vx: rnd(c) * 90, vy: -90 - c.E.r() * 50, r: 8, s: 0.45 + c.E.r() * 0.4, g: -0.05, life: 2.6, sway: 1, upright: true }); if (i % 4 === 0) c.cue('blip', 0.5); })] },

  // it cracks in two and spits its pips
  melon: { len: 7, draw({ put, o, T, side }) { const b = back(o), k = T > 0.7 && T < 3.6 ? max(0, sin((T - 0.7) * 11)) : 0; for (const d of [-1, 1]) { side('whole', d, d * 30 * b, 0, d * 0.13 * b); if (o > 0.02) put('half', d * 30 * b - d * 0, 0, 1, d * 0.13 * b, d * (0.28 + 0.5 * o + 0.06 * k), 0.98); } },
    at: [[0.05, c => c.cue('pop')], ...many(0.75, 3.5, 24, (c, i) => { const d = i % 2 ? 1 : -1; c.toss({ part: 'seed', x: d * 34, y: -56, vx: d * (180 + c.E.r() * 260), vy: -220 - c.E.r() * 200, r: 4, s: 0.95 }); if (i % 3 === 0) c.cue('pop', 0.45); }), [2.8, c => c.crab()]] },

  // all over in flower
  cactus: { len: 7, draw({ put, o, T, bloom }) { const w = sin(T * 5) * 0.035 * o; put('whole', 0, 0, 1, w); [[-10, 78], [22, 70], [4, 50], [-30, 104], [-6, 104], [-20, 84], [8, 138], [28, 122], [16, 108], [-36, 88]].forEach(([x, y], i) => bloom(['#ff6ab0', '#ffb03a', '#ff5a5a', '#c88aff'][i % 4], x + y * w, -y, 0.62 * back(clamp(o * 2.6 - i * 0.16, 0, 1)), T * 0.5 + i)); }, at: many(0.1, 1.2, 6, c => c.cue('blip', 0.5)) },
  // a dance, in a hat of flowers
  saguaro: { len: 6.5, draw({ put, o, T, bloom, band }) { const w = sin(T * 6.4) * 0.13 * o, h = abs(sin(T * 6.4)) * 9 * o; band('whole', -36, 20, 0, 0); band('whole', -200, -36, 0, -h, 0, 1, w); for (const [x, y, i] of [[0, 150, 0], [-28, 116, 1], [29, 134, 2]]) bloom(['#ffffff', '#ff8ac0', '#ffd23a'][i], x + (y - 36) * w, -y - h, 0.8 * back(clamp(o * 2 - i * 0.3, 0, 1)), T + i); }, at: many(0.1, 4.9, 11, (c, i) => c.cue(i % 2 ? 'tinkle' : 'blip', 0.4)) },
  // a puff of glowing spores, and where they land there are more
  mushroom: { len: 7.5, draw({ put, o, T }) { const q = sin(min(1, T * 2.2) * PI) * 0.16; for (const [x, y, s, i] of [[-58, 4, 0.34, 0], [54, -3, 0.42, 1], [-34, 10, 0.24, 2], [30, 11, 0.27, 3], [74, 7, 0.22, 4]]) { const w = back(clamp(o * 1 * ease((T - 1.3 - i * 0.22) * 2.4), 0, 1)); if (w > 0.01) put('whole', x, y, s * w, sin(T * 3 + i) * 0.08, 1, 1, 1, 1 - ease((T - 1.6 - i * 0.22) / 0.9)); } put('whole', 0, 0, 1, 0, 1 + q, 1 - q); },
    at: [[0.1, c => c.cue('mist')], ...many(0.2, 1, 26, c => c.toss({ glow: '#ffd8a0', x: rnd(c) * 74, y: -60, vx: rnd(c) * 200, vy: -110 - c.E.r() * 90, r: 3, g: 0.03, life: 2.6, sway: 1 })), ...many(1.4, 2.4, 5, c => c.cue('blip', 0.5))] },
};
