// The village that does not move: hills, fields, the lane, the house with its verandah and painted wall, the coconut
// palms, the well, the tulsi and the foot of the great tree. Laid once for each look and size, in units of a hundredth
// of the window's height, w of them across. place() says where everything stands, for the people as well.

import { PI, TAU, abs, at, clamp, cord, cos, disc, dots, flower, lay, lerp, line, mango, marigold, max, min, oval, petal, rngOf, round, sin } from './pen.js';

/** Where things stand in a window w units wide. */
export function place(w) {
  const out = clamp((w - 178) * 0.12, 0, 12), tight = min(0, (w - 160) * 0.42), hx = -3 + out + tight, tx = w - 21 - out - tight, mid = w / 2;
  return { w, mid, lane: 84, house: hx, eave: hx + 43, tree: tx, crown: [tx - 1, 40], well: max(hx + 56, mid - 38), tulsi: hx + 47, swing: tx - 17, beast: tx - 38, seat: [hx + 34, 76.2], ridge: [hx + 14, 36.6], fire: mid + 26, dance: [mid, 82] };
}

const E = 0.34;   // a line of flour

const hill = (w, x0, x1, top, foot) => x => foot - (foot - top) * max(0, 1 - ((x - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 2) ** 0.8;
function bump(g, col, f, a, b, foot, bands) {   // a hill in bands, each edged in dots
  const trace = d => () => { g.moveTo(a, foot); for (let x = a; x <= b; x += 1) g.lineTo(x, min(foot, f(x) + d)); g.lineTo(b, foot); g.closePath(); };
  lay(g, col, E * 1.3, trace(0)); bands.forEach(([d, c]) => lay(g, c, 0, trace(d)));
  for (const d of [1.5]) { const p = []; for (let x = a + 1; x < b; x += 1.7) if (f(x) + d < foot) p.push([x, f(x) + d]); dots(g, 'chalk', 0.26, p); }
}

/** A leafy ball of rosettes, the way the old paintings draw a tree. */
export function rosette(g, x, y, r, dark, mid, light, turn = 0, e = E * 0.7) {
  at(g, x, y, turn, 1, () => { disc(g, dark, 0, 0, r * 0.8); round(g, 11, r * 0.34, () => { lay(g, mid, e, () => petal(g, r * 0.72, r * 0.5, 0.5)); line(g, light, e * 0.9, () => { g.moveTo(0, -r * 0.1); g.lineTo(0, -r * 0.5); }); }); round(g, 7, r * 0.04, () => lay(g, light, e * 0.6, () => petal(g, r * 0.46, r * 0.32, 0.55)), 0.5); });
}

const BEAR = {   // what hangs or blooms on the great tree
  mango: (g, x, y, s) => { line(g, 'leaf', 0.3, () => { g.moveTo(x, y - s * 1.6); g.lineTo(x, y); }); at(g, x, y + s * 1.6, 0.2, 1, () => { lay(g, 'marigold', E * 0.7, () => mango(g, s * 2, s * 1.5)); lay(g, 'red', 0, () => mango(g, s * 0.9, s * 0.6)); }); },
  guava: (g, x, y, s) => { disc(g, 'lime', x, y, s * 0.8, E * 0.6); disc(g, 'chalk', x - s * 0.25, y - s * 0.25, s * 0.18); },
  blossom: (g, x, y, s, i) => flower(g, x, y, s * 1.25, i % 3 ? 'chalk' : 'blush', 'yellow', 5, i),
  flame: (g, x, y, s, i) => at(g, x, y, i, 1, () => { round(g, 5, 0, (_, k) => lay(g, k % 2 ? 'yellow' : 'orange', E * 0.5, () => petal(g, s * 1.5, s * 0.8, 0.6))); }),
  kadamba: (g, x, y, s) => { disc(g, 'marigold', x, y, s, E * 0.6); round2(g, x, y, s); disc(g, 'orange', x, y, s * 0.5); },
  leaves: (g, x, y, s, i) => at(g, x, y, i * 1.3, 1, () => lay(g, i % 2 ? 'yellow' : 'red', E * 0.6, () => petal(g, s * 1.8, s, 0.5))),
  jasmine: (g, x, y, s, i) => flower(g, x, y, s * 0.95, 'chalk', 'orange', 6, i),
};
const round2 = (g, x, y, s) => dots(g, 'chalk', 0.16, Array.from({ length: 12 }, (_, i) => [x + cos(i / 12 * TAU) * s * 0.78, y + sin(i / 12 * TAU) * s * 0.78]));
// the crown's balls, [x, y, r] about its middle, back to front
const BALLS = [[-17, 3, 7.5], [17, 4, 8], [-9, -13, 7.5], [10, -13, 7.5], [0, -18, 7], [-20, -6, 6.5], [20, -6, 7], [0, 8, 8], [-11, 10, 7], [12, 10, 7.5], [-10, -3, 8], [10, -2, 8.5], [0, -7, 8.5]];

/** The great tree's crown, about its middle: on a picture of its own, so that the wind can move it. */
export function crown(g, look, gone = false) {
  g.lineJoin = g.lineCap = 'round';
  const [d, m, l] = look.tree, r = rngOf(17);
  for (const [x, y] of BALLS) cord(g, 'brown', 1.1, 0, [[0, 22], [x * 0.35, 12], [x, y]], true);
  if (look.bears === 'bare') {   // winter: boughs, and snow lying along them
    const twig = (x, y, a, n, s) => { const x1 = x + cos(a) * n, y1 = y + sin(a) * n; cord(g, 'brown', s, E * 0.8, [[x, y], [x1, y1]]); line(g, 'snow', s * 0.7, () => { g.moveTo(x, y - s * 0.5); g.lineTo(x1, y1 - s * 0.5); }); if (s > 0.5) { twig(x1, y1, a - 0.35 - r() * 0.35, n * 0.76, s * 0.66); twig(x1, y1, a + 0.3 + r() * 0.4, n * 0.76, s * 0.66); } else { disc(g, r() < 0.3 ? 'rose' : 'snow', x1, y1, 0.75, E * 0.5); } };
    for (const a of [-2.55, -2.05, -1.57, -1.1, -0.6]) twig(0, 20, a, 13, 2.4); return;
  }
  BALLS.forEach(([x, y, s], i) => rosette(g, x, y, s * 1.12, d, i % 3 ? m : d, l, i, E * 0.8));
  const f = BEAR[look.bears]; if (f && !gone) for (let i = 0; i < 24; i++) { const b = BALLS[i % BALLS.length], a = r() * TAU, q = r() * 0.6; f(g, b[0] + cos(a) * b[2] * q, b[1] + sin(a) * b[2] * q, look.bears === 'mango' ? 1.05 : 1.35, i); }
  if (look.white) for (const [x, y, s] of BALLS) if (y < 0) lay(g, 'snow', 0, () => { g.ellipse(x, y - s * 0.55, s * 0.8, s * 0.36, 0, 0, TAU); });
}

function palm(g, x, y, h, lean, look) {
  const tx = x + lean, ty = y - h; cord(g, 'earth', 1.7, E, [[x, y], [x + lean * 0.1, y - h * 0.5], [tx, ty]], true);
  for (let i = 1; i < 14; i++) { const u = i / 14, px = lerp(lerp(x, x + lean * 0.1, u), lerp(x + lean * 0.1, tx, u), u), py = y - h * u; line(g, 'chalk', E * 0.6, () => { g.moveTo(px - 0.8, py + 0.3); g.quadraticCurveTo(px, py - 0.2, px + 0.8, py + 0.3); }); }
  const L = look.bears === 'bare' ? 'pine' : look.tree[1] === 'leaf' ? 'leaf' : 'green';
  for (const a of [-2.9, -2.35, -1.85, -1.25, -0.75, -0.2, 0.25, 2.85]) { const ex = tx + cos(a) * 11, ey = ty + sin(a) * 8 + 4.5, mx = tx + cos(a) * 7, my = ty + sin(a) * 9 - 1; for (let i = 1; i < 10; i++) { const u = i / 9.5, px = lerp(lerp(tx, mx, u), lerp(mx, ex, u), u), py = lerp(lerp(ty, my, u), lerp(my, ey, u), u), s = 3.1 * (1 - u * 0.55); for (const k of [-1, 1]) at(g, px, py, atan(ex - tx, ey - ty) + k * 0.95 + PI / 2, 1, () => lay(g, k > 0 ? L : 'green', 0, () => petal(g, s, s * 0.42, 0.5))); } cord(g, 'lime', 0.34, 0, [[tx, ty], [mx, my], [ex, ey]], true); if (look.white) line(g, 'snow', 0.7, () => { g.moveTo(tx, ty - 0.5); g.quadraticCurveTo(mx, my - 0.5, ex, ey - 0.5); }); }
  for (const [a, b] of [[-1, 0.6], [0.9, 0.8], [0, 1.6]]) disc(g, look.season === 'hot' ? 'marigold' : 'lime', tx + a, ty + b, 1.05, E * 0.7);
}
const atan = (x, y) => Math.atan2(y, x);

function field(g, w, look, y0, y1) {   // the crop, in rows that open toward us
  const top = x => y0 + sin(x * 0.045 + 1) * 1.2, [, b, c] = look.land;
  const slab = (d0, d1, col) => lay(g, col, 0, () => { g.moveTo(0, y1); for (let x = 0; x <= w; x += 2) g.lineTo(x, lerp(top(x), y1, d0)); for (let x = w; x >= 0; x -= 2) g.lineTo(x, lerp(top(x), y1, d1)); g.closePath(); });
  slab(0, 1, b); [[0.1, 0.26], [0.42, 0.62], [0.8, 1]].forEach(([a, z]) => slab(a, z, c)); line(g, 'chalk', E * 1.2, () => { for (let x = 0; x <= w; x += 2) g[x ? 'lineTo' : 'moveTo'](x, top(x)); });
  const r = rngOf(5), rows = [0.18, 0.52, 0.9];
  rows.forEach((d, k) => { const gap = 1.9 + k * 0.7, s = 0.75 + k * 0.32; for (let x = (k % 2) * gap / 2; x < w; x += gap) { const y = lerp(top(x), y1, d) + (r() - 0.5) * 0.4;
    if (look.crop === 'wheat') { line(g, 'earth', 0.2, () => { g.moveTo(x, y + s); g.lineTo(x, y - s); }); at(g, x, y - s * 0.5, 0.12, 1, () => lay(g, 'yellow', 0.14, () => petal(g, s * 1.7, s * 0.75, 0.5))); }
    else if (look.crop === 'mustard') { line(g, 'leaf', 0.24, () => { g.moveTo(x, y + s); g.lineTo(x, y - s * 0.5); }); disc(g, 'yellow', x, y - s * 0.7, s * 0.62); disc(g, 'marigold', x + s * 0.4, y - s * 0.2, s * 0.36); }
    else if (look.crop === 'tulip') { line(g, 'leaf', 0.26, () => { g.moveTo(x, y + s); g.lineTo(x, y - s * 0.4); }); flower(g, x, y - s * 0.7, s * 0.85, ['pink', 'chalk', 'violet'][(x * 7 | 0) % 3], 'yellow', 5); }
    else if (look.crop === 'kans') { line(g, 'leaf', 0.2, () => { g.moveTo(x, y + s); g.lineTo(x + 0.5, y - s); }); at(g, x + 0.4, y - s * 0.4, 0.35, 1, () => lay(g, 'chalk', 0, () => petal(g, s * 2.2, s * 0.7, 0.5))); }
    else if (look.crop === 'snow') { if (k !== 1) disc(g, 'chalk', x, y, 0.2); else line(g, 'earth', 0.2, () => { g.moveTo(x, y); g.lineTo(x + 0.2, y - s); }); }
    else if (look.crop === 'dry') { line(g, 'rust', 0.22, () => { g.moveTo(x - 0.8, y); g.lineTo(x, y + 0.5); g.lineTo(x + 0.7, y - 0.2); }); }
    else line(g, k % 2 ? 'leaf' : 'pine', 0.3, () => { for (const a of [-0.5, 0, 0.5]) { g.moveTo(x, y + s * 0.6); g.lineTo(x + a * s, y - s * 0.8); } }); } });
}

/** The strip of border along the lane, like a sari's: peaks and dots. */
function border(g, w, y, h, a, b, c) {
  lay(g, a, 0, () => g.rect(-1, y, w + 2, h)); const s = h * 1.15; for (let x = 0; x < w + s; x += s) lay(g, b, 0, () => { g.moveTo(x - s * 0.42, y + h); g.lineTo(x, y + h * 0.22); g.lineTo(x + s * 0.42, y + h); g.closePath(); }); dots(g, c, h * 0.1, Array.from({ length: Math.ceil(w / s) + 1 }, (_, i) => [i * s + s / 2, y + h * 0.36]));
  for (const q of [y, y + h]) line(g, 'chalk', E, () => { g.moveTo(-1, q); g.lineTo(w + 1, q); });
}

/** Mango leaves and marigolds strung from (x0, y0) to (x1, y1). */
export function toran(g, x0, y0, x1, y1, sag, n) {
  const p = u => [lerp(x0, x1, u), lerp(y0, y1, u) + sin(u * PI) * sag]; line(g, 'chalk', E * 0.7, () => { g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); });
  for (let i = 0; i <= n; i++) { const [x, y] = p(i / n); if (i % 2) at(g, x, y, PI, 1, () => lay(g, 'green', E * 0.4, () => petal(g, 2.5, 1.1, 0.4))); else { marigold(g, x, y + 0.6, 0.75); marigold(g, x, y + 1.7, 0.55, 'red', 'orange'); } }
}

function house(g, x, look) {
  const y = 80, wall = look.festival ? 'cream' : 'ochre';
  lay(g, 'rust', E, () => g.rect(x - 4, 75.4, 47, y - 75.4)); lay(g, 'chalk', 0, () => g.rect(x - 4, 75.4, 47, 0.7)); for (let i = 0; i < 16; i++) at(g, x - 1.5 + i * 2.9, 79.4, 0, 1, () => { lay(g, i % 2 ? 'chalk' : 'yellow', 0, () => { g.moveTo(-1.2, 0); g.lineTo(0, -2.3); g.lineTo(1.2, 0); g.closePath(); }); });
  lay(g, 'rust', E, () => g.rect(x + 24, 77.6, 12, 2.4));   // a step
  lay(g, wall, E, () => g.rect(x - 2, 50, 41, 25.4)); lay(g, 'red', 0, () => g.rect(x - 2, 70.4, 41, 5)); line(g, 'chalk', E, () => { g.moveTo(x - 2, 70.4); g.lineTo(x + 39, 70.4); });
  for (let i = 0; i < 13; i++) { const px = x + i * 3.1; lay(g, 'chalk', 0, () => { g.moveTo(px, 72.9 - 1.6); g.lineTo(px + 1.2, 72.9); g.lineTo(px, 72.9 + 1.6); g.lineTo(px - 1.2, 72.9); g.closePath(); }); disc(g, 'teal', px, 72.9, 0.5); }
  // the wall's painting: a tree of life, and dancers hand in hand, in flour
  for (let i = 0; i < 5; i++) { const px = x + 1.2 + i * 2.6, py = 60 - sin(i / 4 * PI) * 1.4; line(g, 'chalk', 0.32, () => { g.moveTo(px - 0.7, py + 3.6); g.lineTo(px - 0.2, py + 2); g.moveTo(px + 0.7, py + 3.6); g.lineTo(px + 0.2, py + 2); g.moveTo(px, py); g.lineTo(px + 1.3, py - 0.5); g.lineTo(px + 2.6, py); }); lay(g, 'chalk', 0, () => { g.moveTo(px - 0.7, py); g.lineTo(px + 0.7, py); g.lineTo(px, py + 1.2); g.lineTo(px + 0.7, py + 2.3); g.lineTo(px - 0.7, py + 2.3); g.lineTo(px, py + 1.2); g.closePath(); }); disc(g, 'chalk', px, py - 0.8, 0.5); }
  dots(g, 'chalk', 0.22, Array.from({ length: 12 }, (_, i) => [x + i * 1.25, 66.2])); dots(g, 'rust', 0.3, Array.from({ length: 12 }, (_, i) => [x + i * 1.25, 67.4]));
  // the door, its frame, and a window
  lay(g, 'teal', E, () => g.rect(x + 23.6, 56, 10.8, 19.4)); lay(g, look.dark ? 'yellow' : 'brown', E, () => g.rect(x + 25.3, 57.8, 7.4, 17.6)); if (!look.dark) { lay(g, 'blue', E * 0.8, () => g.rect(x + 25.3, 57.8, 3.3, 17.6)); for (const q of [60, 65, 70]) disc(g, 'brass', x + 27, q, 0.55); } else lay(g, 'marigold', 0, () => g.rect(x + 25.9, 66, 6.2, 9.4));
  dots(g, 'chalk', 0.3, Array.from({ length: 9 }, (_, i) => [x + 24.45, 57.6 + i * 2])); dots(g, 'chalk', 0.3, Array.from({ length: 9 }, (_, i) => [x + 33.55, 57.6 + i * 2])); flower(g, x + 29, 56.9, 1.1, 'red', 'yellow', 6);
  // the pillars and the roof, tile by tile
  for (const px of [x - 1, x + 18.6, x + 39.6]) { lay(g, 'green', E, () => g.rect(px - 0.9, 52, 1.8, 23.4)); for (let i = 0; i < 4; i++) lay(g, 'yellow', 0, () => g.rect(px - 0.9, 55 + i * 5, 1.8, 1)); lay(g, 'red', E, () => g.rect(px - 1.7, 73.9, 3.4, 1.8)); lay(g, 'red', E, () => g.rect(px - 1.9, 51.6, 3.8, 1.8)); }
  const top = 37, foot = 52.4, L = x - 8, R = x + 45, l = x - 3, r = x + 33; lay(g, 'brown', E, () => { g.moveTo(l, top); g.lineTo(r, top); g.lineTo(R, foot); g.lineTo(L, foot); g.closePath(); });
  const rows = 6; for (let k = 0; k < rows; k++) { const u = (k + 1) / rows, yy = lerp(top, foot, u), a = lerp(l, L, u), b = lerp(r, R, u), n = 20, s = (b - a) / n; for (let i = 0; i < n; i++) lay(g, (i + k) % 3 ? (k % 2 ? 'orange' : 'rust') : 'red', E * 0.6, () => { const px = a + s * (i + 0.5); g.moveTo(px - s / 2, yy - 2.7); g.lineTo(px - s / 2, yy - 0.7); g.quadraticCurveTo(px, yy + 0.9, px + s / 2, yy - 0.7); g.lineTo(px + s / 2, yy - 2.7); g.closePath(); }); }
  lay(g, 'rust', E, () => g.roundRect(l - 1.4, top - 1, r - l + 2.8, 1.9, 0.9)); dots(g, 'chalk', 0.3, Array.from({ length: 19 }, (_, i) => [l + i * 2, top]));
  for (const px of [l + 2, r - 2]) { disc(g, 'brass', px, top - 2.2, 1.2, E * 0.7); lay(g, 'brass', E * 0.6, () => at(g, px, top - 3, 0, 1, () => petal(g, 2.4, 0.9, 0.3))); }
  if (look.white) lay(g, 'snow', E, () => { g.moveTo(l - 2, top + 1.5); g.quadraticCurveTo(l - 2, top - 2, l + 3, top - 1.8); g.lineTo(r - 3, top - 1.8); g.quadraticCurveTo(r + 3, top - 1.6, r + 3.6, top + 3); for (let i = 0; i < 9; i++) { const a = r + 3 - i * 4.8; g.quadraticCurveTo(a - 1.6, top + (i % 2 ? 7.4 : 5), a - 4.4, top + (i % 2 ? 3.4 : 4.4)); } g.closePath(); });
  toran(g, x - 1, 53.8, x + 18.6, 53.8, 1.3, 14); toran(g, x + 18.6, 53.8, x + 39.6, 53.8, 1.3, 16);
}

function well(g, x) {
  for (const s of [-1, 1]) cord(g, 'brown', 1.1, E, [[x + s * 5.6, 80], [x + s * 4.9, 61.5]]); cord(g, 'brown', 1.2, E, [[x - 6.4, 62], [x + 6.4, 62]]); disc(g, 'brass', x, 63.2, 1.5, E); disc(g, 'rust', x, 63.2, 0.5);
  oval(g, 'navy', x, 77, 6.6, 1.9, 0, E); lay(g, 'stone', E, () => { g.moveTo(x - 7, 77); g.lineTo(x - 6.6, 82.4); g.quadraticCurveTo(x, 84.6, x + 6.6, 82.4); g.lineTo(x + 7, 77); g.quadraticCurveTo(x, 80.8, x - 7, 77); g.closePath(); });
  for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const px = x - 5.4 + i * 2.15 + k * 0.4, d = 1.5 * (1 - ((px - x) / 7) ** 2); lay(g, ['sky', 'rose', 'yellow'][(i + k) % 3], E * 0.6, () => g.roundRect(px - 0.9, 78.2 + d + k * 1.9, 1.8, 1.5, 0.5)); }
}

function tulsi(g, x) {
  lay(g, 'pink', E, () => { g.moveTo(x - 2.7, 82.5); g.lineTo(x - 2, 77); g.lineTo(x + 2, 77); g.lineTo(x + 2.7, 82.5); g.closePath(); }); lay(g, 'yellow', E, () => g.rect(x - 2.7, 75.8, 5.4, 1.5)); flower(g, x, 79.8, 1.3, 'chalk', 'orange', 6);
  for (const [a, b, s] of [[0, 71, 2.1], [-1.7, 73.4, 1.7], [1.8, 73.3, 1.7], [0, 74.4, 1.6]]) rosette(g, x + a, b, s, 'pine', 'leaf', 'green', a, 0.1);
}

/** Lay it all. @param {CanvasRenderingContext2D} g in units @param {object} S from place() @param {object} look from dress() */
export function village(g, S, look) {
  const { w } = S, [a, b, c] = look.land; g.lineJoin = g.lineCap = 'round';
  // hills either side, sunk in the middle so that the great rangoli stands clear
  const L = S.house + 16, R = S.tree + 6, far = [hill(w, L - 34, L + 58, 52, 74), hill(w, R - 58, R + 40, 50, 74)], nearH = [hill(w, L - 60, L + 40, 60, 75), hill(w, R - 36, R + 60, 59, 75)];
  far.forEach((f, i) => { const m = i ? R - 9 : L + 12; bump(g, a, f, m - 48, m + 48, 74, [[2.8, b], [5.6, a], [8.4, b]]); });
  for (const [x, i, s] of [[L + 26, 0, 2.6], [L + 38, 0, 2], [R - 34, 1, 2.6], [R - 45, 1, 2], [R + 14, 1, 2.4]]) { const y = far[i](x); if (y < 72) { cord(g, 'brown', 0.6, 0, [[x, y + 0.6], [x, y - 3]]); rosette(g, x, y - 3.6, s, look.tree[0], look.tree[1], look.tree[2], x, 0.1); } }
  nearH.forEach((f, i) => { const m = i ? R + 12 : L - 10; bump(g, b, f, m - 49, m + 51, 75, [[2.6, c], [5.2, b], [7.8, c]]); });
  field(g, w, look, 71.5, 79.2);
  border(g, w, 79.2, 2.3, look.rings[2], look.rings[0], 'chalk');
  border(g, w, 98, 2.4, look.rings[4], look.rings[1], 'chalk');
  palm(g, S.house + 6, 60, 36, 5, look); palm(g, S.eave + 3, 74, 33, 6, look);
  house(g, S.house, look);
  // the great tree's foot: a painted trunk in a round platform
  const x = S.tree; lay(g, 'brown', E, () => { g.moveTo(x - 5.4, 78); g.quadraticCurveTo(x - 2.6, 70, x - 3, 58); g.lineTo(x + 3, 58); g.quadraticCurveTo(x + 2.8, 70, x + 5.6, 78); g.closePath(); }); lay(g, 'rust', 0, () => { g.moveTo(x - 3.7, 73); g.lineTo(x - 3.1, 69.4); g.lineTo(x + 3.1, 69.4); g.lineTo(x + 3.7, 73); g.closePath(); }); lay(g, 'chalk', 0, () => g.rect(x - 3, 66.8, 6, 2.6)); for (const s of [-1.4, 0.2, 1.6]) line(g, 'earth', 0.34, () => { g.moveTo(x + s, 66); g.quadraticCurveTo(x + s * 0.7, 63, x + s, 59); });
  lay(g, 'rust', E, () => { g.moveTo(x - 14, 78); g.lineTo(x - 13.4, 82.6); g.quadraticCurveTo(x, 85.4, x + 13.4, 82.6); g.lineTo(x + 14, 78); g.closePath(); }); oval(g, 'ochre', x, 78, 14, 2.1, 0, E); oval(g, 'earth', x, 77.9, 7, 1); for (let i = 0; i < 11; i++) { const q = (i - 5) / 5.6, px = x + q * 13, d = 2.3 * (1 - q * q); at(g, px, 82.4 + d * 0.8, 0, 1, () => lay(g, i % 2 ? 'chalk' : 'yellow', 0, () => { g.moveTo(-1, 0); g.lineTo(0, -2.3); g.lineTo(1, 0); g.closePath(); })); }
  // a branch for the swing, out to the left
  cord(g, 'brown', 1.7, E, [[x - 1, 61], [x - 10, 54], [S.swing - 7, 53]], true);
  well(g, S.well); tulsi(g, S.tulsi);
  if (look.white) for (const [px, py, s] of [[S.well, 61.2, 6], [x - 9, 77.4, 5], [S.tulsi, 75.6, 2.6]]) oval(g, 'snow', px, py, s, s * 0.17);
  if (look.festival === 'pongal') for (const [px, s] of [[S.eave - 3, 1], [S.house - 2, -1]]) for (const k of [0, 1.3, 2.6]) { cord(g, 'violet', 0.9, E * 0.7, [[px + k, 80], [px + k + s, 46]]); for (let i = 0; i < 7; i++) line(g, 'chalk', E * 0.7, () => { g.moveTo(px + k - 0.5 + s * i / 7, 78 - i * 4.8); g.lineTo(px + k + 0.5 + s * i / 7, 78 - i * 4.8); }); for (const q of [-0.7, -0.2, 0.4, 0.9]) at(g, px + k + s, 46, q, 1, () => lay(g, 'green', E * 0.4, () => petal(g, 8, 1.4, 0.4))); }
}
/** Where lamps stand once it is dark: along the plinth, on the steps, round the tulsi, the well and the tree. */
export function lampsOf(S, look) {
  const l = [[S.tulsi, 75.6, 1.5], [S.house + 21, 75.2, 1.5], [S.house + 37, 75.2, 1.5], [S.tree - 9, 78.6, 1.6], [S.tree + 8, 79, 1.6]];
  if (look.festival === 'diwali') { for (let i = 0; i < 11; i++) l.push([S.house + i * 4.2, 81.6, 1.4]); for (let i = 0; i < 7; i++) l.push([S.house - 1 + i * 5.6, 36, 1.3]); for (let i = 0; i < 7; i++) l.push([S.tree - 12 + i * 4, 80.6 + 1.6 * (1 - ((i - 3) / 3) ** 2), 1.4]); for (let i = 0; i < 5; i++) l.push([S.well - 6 + i * 3, 77.6, 1.2]); for (let x = 6; x < S.w; x += 9) if (abs(x - S.mid) > 34) l.push([x, 89.5, 1.4]); }
  return l;
}

